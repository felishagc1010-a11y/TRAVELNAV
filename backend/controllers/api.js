import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { pool, query } from "../config/db.js";

const fail = (res, status, message) => res.status(status).json({ message });
const userFields = "id,username,email,role,full_name AS fullName,phone,profile_image AS profileImage";
const makeCode = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
const ticketFields = `t.id,t.ticket_number AS ticketNumber,t.verification_token AS verificationToken,t.issued_at AS issuedAt,
 b.id AS bookingId,b.booking_code AS bookingCode,b.passenger_name AS passengerName,b.email,b.phone,
 b.departure_date AS departureDate,b.return_date AS returnDate,b.passenger_count AS passengerCount,b.status,
 p.name AS packageName,d.name AS destination,d.country`;
const receiptFields = `r.id,r.receipt_number AS receiptNumber,r.created_at AS paymentDate,pay.transaction_id AS transactionId,
 pay.amount,pay.method AS paymentMethod,pay.status AS paymentStatus,b.booking_code AS bookingCode,
 b.passenger_name AS passengerName,b.email,b.departure_date AS departureDate,b.return_date AS returnDate,
 b.passenger_count AS passengerCount,p.price_per_person AS pricePerPerson,p.name AS packageName,d.name AS destination,pay.id AS paymentId`;

function issueTicket(connection, bookingId) {
  return connection.execute(
    "INSERT IGNORE INTO tickets (booking_id,ticket_number,verification_token) VALUES (?,?,?)",
    [bookingId, makeCode("TN-TKT"), crypto.randomBytes(32).toString("hex")]
  );
}

export async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username?.trim() || !password) return fail(res, 400, "Username and password are required.");
    const [users] = await pool.execute(`SELECT ${userFields},password_hash AS passwordHash,is_active AS isActive FROM users WHERE username=? OR email=? LIMIT 1`, [username.trim(), username.trim()]);
    const user = users[0];
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) return fail(res, 401, "The username or password is incorrect.");
    const token = jwt.sign({ id: user.id, role: user.role, username: user.username }, process.env.JWT_SECRET, { expiresIn: "12h" });
    delete user.passwordHash;
    delete user.isActive;
    return res.json({ token, user });
  } catch (error) { return next(error); }
}

export async function register(req, res, next) {
  try {
    const { username, email, password, fullName, phone } = req.body;
    if (!username?.trim() || !email?.trim() || !password || !fullName?.trim()) return fail(res, 400, "Name, username, email and password are required.");
    if (password.length < 8) return fail(res, 400, "Password must contain at least 8 characters.");
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      "INSERT INTO users (username,email,password_hash,full_name,phone,role) VALUES (?,?,?,?,?,'passenger')",
      [username.trim(), email.trim().toLowerCase(), passwordHash, fullName.trim(), phone || null]
    );
    return res.status(201).json({ id: result.insertId, message: "Account created. You can now sign in." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return fail(res, 409, "That username or email is already registered.");
    return next(error);
  }
}

export async function getProfile(req, res, next) {
  try {
    const rows = await query(`SELECT ${userFields},created_at AS createdAt FROM users WHERE id=? AND is_active=1`, [req.user.id]);
    return rows[0] ? res.json(rows[0]) : fail(res, 404, "Account not found.");
  } catch (error) { return next(error); }
}

export async function updateProfile(req, res, next) {
  try {
    const { fullName, phone } = req.body;
    await pool.execute("UPDATE users SET full_name=COALESCE(?,full_name),phone=COALESCE(?,phone),profile_image=COALESCE(?,profile_image) WHERE id=?", [fullName?.trim() || null, phone ?? null, req.file ? `/uploads/${req.file.filename}` : null, req.user.id]);
    return res.json({ message: "Profile updated.", user: (await query(`SELECT ${userFields} FROM users WHERE id=?`, [req.user.id]))[0] });
  } catch (error) { return next(error); }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) return fail(res, 400, "Enter your current password and a new password of at least 8 characters.");
    const [rows] = await pool.execute("SELECT password_hash FROM users WHERE id=?", [req.user.id]);
    if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) return fail(res, 400, "Current password is incorrect.");
    await pool.execute("UPDATE users SET password_hash=? WHERE id=?", [await bcrypt.hash(newPassword, 12), req.user.id]);
    return res.json({ message: "Password changed successfully." });
  } catch (error) { return next(error); }
}

export async function listDestinations(req, res, next) {
  try {
    const clauses = ["1=1"];
    const params = [];
    if (req.query.category && ["domestic", "international"].includes(req.query.category)) { clauses.push("category=?"); params.push(req.query.category); }
    if (req.query.country) { clauses.push("country=?"); params.push(req.query.country); }
    if (req.query.maxPrice && Number.isFinite(Number(req.query.maxPrice))) { clauses.push("starting_price<=?"); params.push(Number(req.query.maxPrice)); }
    if (req.query.search?.trim()) { clauses.push("(name LIKE ? OR country LIKE ? OR state LIKE ?)"); params.push(...Array(3).fill(`%${req.query.search.trim()}%`)); }
    const order = req.query.sort === "price" ? "starting_price ASC" : req.query.sort === "rating" ? "rating DESC" : "rating DESC, name ASC";
    const rows = await query(`SELECT id,name,country,state,description,image_url AS imageUrl,starting_price AS startingPrice,best_season AS bestSeason,attractions,duration_days AS durationDays,category,rating FROM destinations WHERE ${clauses.join(" AND ")} ORDER BY ${order}`, params);
    return res.json(rows.map((item) => ({ ...item, attractions: typeof item.attractions === "string" ? JSON.parse(item.attractions) : item.attractions })));
  } catch (error) { return next(error); }
}

export async function getDestination(req, res, next) {
  try {
    const rows = await query("SELECT id,name,country,state,description,image_url AS imageUrl,starting_price AS startingPrice,best_season AS bestSeason,attractions,duration_days AS durationDays,category,rating FROM destinations WHERE id=?", [req.params.id]);
    if (!rows[0]) return fail(res, 404, "Destination not found.");
    const packages = await query("SELECT id,name,description,image_url AS imageUrl,price_per_person AS pricePerPerson,days,nights,available_seats AS availableSeats FROM packages WHERE destination_id=? AND is_active=1 ORDER BY price_per_person", [req.params.id]);
    const item = rows[0];
    return res.json({ ...item, attractions: typeof item.attractions === "string" ? JSON.parse(item.attractions) : item.attractions, packages });
  } catch (error) { return next(error); }
}

export async function saveDestination(req, res, next) {
  try {
    const { name, country, state, description, startingPrice, bestSeason, attractions, durationDays, category, rating } = req.body;
    if (!name || !country || !description || !["domestic", "international"].includes(category) || Number(startingPrice) < 0) return fail(res, 400, "Name, country, description, valid category and price are required.");
    let attractionList = attractions;
    if (typeof attractionList === "string") {
      try { attractionList = JSON.parse(attractionList); } catch { attractionList = attractionList.split(",").map((item) => item.trim()).filter(Boolean); }
    }
    const values = [name, country, state || null, description, req.file ? `/uploads/${req.file.filename}` : req.body.imageUrl || null, Number(startingPrice), bestSeason || null, JSON.stringify(Array.isArray(attractionList) ? attractionList : []), Number(durationDays) || 3, category, Number(rating) || 4.5];
    let result;
    if (req.params.id) {
      [result] = await pool.execute("UPDATE destinations SET name=?,country=?,state=?,description=?,image_url=COALESCE(?,image_url),starting_price=?,best_season=?,attractions=?,duration_days=?,category=?,rating=? WHERE id=?", [...values, req.params.id]);
      if (!result.affectedRows) return fail(res, 404, "Destination not found.");
      return res.json({ message: "Destination updated.", id: Number(req.params.id) });
    }
    [result] = await pool.execute("INSERT INTO destinations (name,country,state,description,image_url,starting_price,best_season,attractions,duration_days,category,rating) VALUES (?,?,?,?,?,?,?,?,?,?,?)", values);
    return res.status(201).json({ message: "Destination created.", id: result.insertId });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return fail(res, 409, "That destination already exists.");
    return next(error);
  }
}

export async function deleteDestination(req, res, next) {
  try {
    const [result] = await pool.execute("DELETE FROM destinations WHERE id=?", [req.params.id]);
    return result.affectedRows ? res.json({ message: "Destination deleted." }) : fail(res, 404, "Destination not found.");
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") return fail(res, 409, "This destination has packages or bookings and cannot be deleted.");
    return next(error);
  }
}

export async function listPackages(req, res, next) {
  try {
    const params = [];
    const clauses = ["p.is_active=1"];
    if (req.query.destinationId) { clauses.push("p.destination_id=?"); params.push(req.query.destinationId); }
    if (req.query.maxPrice && Number.isFinite(Number(req.query.maxPrice))) { clauses.push("p.price_per_person<=?"); params.push(Number(req.query.maxPrice)); }
    const rows = await query(`SELECT p.id,p.destination_id AS destinationId,d.name AS destination,d.country,p.name,p.image_url AS imageUrl,p.description,p.price_per_person AS pricePerPerson,p.days,p.nights,p.hotel_details AS hotelDetails,p.transportation_details AS transportationDetails,p.food_details AS foodDetails,p.sightseeing,p.available_seats AS availableSeats,p.travel_start AS travelStart,p.travel_end AS travelEnd FROM packages p JOIN destinations d ON d.id=p.destination_id WHERE ${clauses.join(" AND ")} ORDER BY p.price_per_person`, params);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function getPackage(req, res, next) {
  try {
    const rows = await query("SELECT p.id,p.destination_id AS destinationId,d.name AS destination,d.country,p.name,p.image_url AS imageUrl,p.description,p.price_per_person AS pricePerPerson,p.days,p.nights,p.hotel_details AS hotelDetails,p.transportation_details AS transportationDetails,p.food_details AS foodDetails,p.sightseeing,p.available_seats AS availableSeats,p.travel_start AS travelStart,p.travel_end AS travelEnd FROM packages p JOIN destinations d ON d.id=p.destination_id WHERE p.id=? AND p.is_active=1", [req.params.id]);
    if (!rows[0]) return fail(res, 404, "Package not found.");
    rows[0].itinerary = await query("SELECT day_number AS dayNumber,title,details FROM package_itineraries WHERE package_id=? ORDER BY day_number", [req.params.id]);
    return res.json(rows[0]);
  } catch (error) { return next(error); }
}

export async function savePackage(req, res, next) {
  const { destinationId, name, description, pricePerPerson, days, nights, hotelDetails, transportationDetails, foodDetails, sightseeing, availableSeats, travelStart, travelEnd, itinerary } = req.body;
  if (!destinationId || !name || !description || Number(pricePerPerson) <= 0 || Number(days) < 1 || Number(availableSeats) < 0) return fail(res, 400, "Destination, name, description, valid price, duration and seat count are required.");
  if (travelStart && travelEnd && travelEnd < travelStart) return fail(res, 400, "Package end date must be on or after its start date.");
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const values = [destinationId, name, req.file ? `/uploads/${req.file.filename}` : req.body.imageUrl || null, description, Number(pricePerPerson), Number(days), Number(nights) || 0, hotelDetails || null, transportationDetails || null, foodDetails || null, sightseeing || null, Number(availableSeats), travelStart || null, travelEnd || null];
    let id;
    if (req.params.id) {
      const [result] = await connection.execute("UPDATE packages SET destination_id=?,name=?,image_url=COALESCE(?,image_url),description=?,price_per_person=?,days=?,nights=?,hotel_details=?,transportation_details=?,food_details=?,sightseeing=?,available_seats=?,travel_start=?,travel_end=? WHERE id=?", [...values, req.params.id]);
      if (!result.affectedRows) { await connection.rollback(); return fail(res, 404, "Package not found."); }
      id = Number(req.params.id);
      await connection.execute("DELETE FROM package_itineraries WHERE package_id=?", [id]);
    } else {
      const [result] = await connection.execute("INSERT INTO packages (destination_id,name,image_url,description,price_per_person,days,nights,hotel_details,transportation_details,food_details,sightseeing,available_seats,travel_start,travel_end) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", values);
      id = result.insertId;
    }
    let items = itinerary;
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch { await connection.rollback(); return fail(res, 400, "Itinerary must be valid JSON or a list of itinerary days."); }
    }
    if (items != null && !Array.isArray(items)) { await connection.rollback(); return fail(res, 400, "Itinerary must be a list of itinerary days."); }
    items = Array.isArray(items) ? items : [];
    for (let index = 0; index < items.length; index += 1) {
      if (items[index]?.title && items[index]?.details) await connection.execute("INSERT INTO package_itineraries (package_id,day_number,title,details) VALUES (?,?,?,?)", [id, Number(items[index].dayNumber) || index + 1, items[index].title, items[index].details]);
    }
    await connection.commit();
    return res.status(req.params.id ? 200 : 201).json({ message: req.params.id ? "Package updated." : "Package created.", id });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally { connection.release(); }
}

export async function deletePackage(req, res, next) {
  try {
    const [result] = await pool.execute("UPDATE packages SET is_active=0 WHERE id=?", [req.params.id]);
    return result.affectedRows ? res.json({ message: "Package archived." }) : fail(res, 404, "Package not found.");
  } catch (error) { return next(error); }
}

export async function listBookings(req, res, next) {
  try {
    const where = req.user.role === "admin" ? "1=1" : "b.user_id=?";
    const params = req.user.role === "admin" ? [] : [req.user.id];
    const rows = await query(`SELECT b.id,b.booking_code AS bookingCode,b.package_id AS packageId,b.passenger_name AS passengerName,b.email,b.phone,b.departure_date AS departureDate,b.return_date AS returnDate,b.adults,b.children,b.passenger_count AS passengerCount,b.total_amount AS totalAmount,b.status,b.payment_status AS paymentStatus,b.created_at AS createdAt,p.name AS packageName,d.name AS destination,d.country FROM bookings b JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE ${where} ORDER BY b.created_at DESC`, params);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function getBooking(req, res, next) {
  try {
    const rows = await query(`SELECT b.id,b.booking_code AS bookingCode,b.user_id AS userId,b.package_id AS packageId,b.passenger_name AS passengerName,b.email,b.phone,b.departure_date AS departureDate,b.return_date AS returnDate,b.adults,b.children,b.passenger_count AS passengerCount,b.special_requirements AS specialRequirements,b.total_amount AS totalAmount,b.status,b.payment_status AS paymentStatus,p.name AS packageName,d.name AS destination,d.country FROM bookings b JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE b.id=?`, [req.params.id]);
    if (!rows[0] || (req.user.role !== "admin" && rows[0].userId !== req.user.id)) return fail(res, 404, "Booking not found.");
    return res.json(rows[0]);
  } catch (error) { return next(error); }
}

export async function createBooking(req, res, next) {
  const { packageId, passengerName, email, phone, departureDate, returnDate, adults, children = 0, specialRequirements } = req.body;
  const adultCount = Number(adults);
  const childCount = Number(children);
  const headCount = adultCount + childCount;
  if (!packageId || !passengerName?.trim() || !email?.trim() || !phone?.trim() || !departureDate || !returnDate || !Number.isInteger(adultCount) || adultCount < 1 || adultCount > 12 || !Number.isInteger(childCount) || childCount < 0 || childCount > 10 || headCount > 15) return fail(res, 400, "Complete all passenger details and choose 1–12 adults and 0–10 children (15 travelers maximum).");
  if (new Date(`${departureDate}T00:00:00`) < new Date(new Date().toISOString().slice(0, 10)) || new Date(`${returnDate}T00:00:00`) <= new Date(`${departureDate}T00:00:00`)) return fail(res, 400, "Choose a future departure date and a return date after departure.");
  const key = String(req.get("Idempotency-Key") || req.body.idempotencyKey || "").trim().slice(0, 100) || null;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (key) {
      const [existing] = await connection.execute("SELECT id,booking_code AS bookingCode FROM bookings WHERE user_id=? AND idempotency_key=?", [req.user.id, key]);
      if (existing[0]) { await connection.commit(); return res.status(200).json({ ...existing[0], message: "This booking was already received." }); }
    }
    const [packages] = await connection.execute("SELECT id,price_per_person AS price,available_seats AS seats,travel_start AS travelStart,travel_end AS travelEnd FROM packages WHERE id=? AND is_active=1 FOR UPDATE", [packageId]);
    const trip = packages[0];
    if (!trip) { await connection.rollback(); return fail(res, 404, "Package not found."); }
    if (trip.seats < headCount) { await connection.rollback(); return fail(res, 409, "There are not enough seats remaining for this package."); }
    if (trip.travelStart && departureDate < String(trip.travelStart).slice(0, 10) || trip.travelEnd && departureDate > String(trip.travelEnd).slice(0, 10)) { await connection.rollback(); return fail(res, 400, "Departure date is outside this package's available travel dates."); }
    const bookingCode = makeCode("TN");
    const total = Number((trip.price * headCount).toFixed(2));
    const [result] = await connection.execute("INSERT INTO bookings (booking_code,user_id,package_id,passenger_name,email,phone,departure_date,return_date,adults,children,passenger_count,special_requirements,total_amount,idempotency_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [bookingCode, req.user.id, packageId, passengerName.trim(), email.trim(), phone.trim(), departureDate, returnDate, adultCount, childCount, headCount, specialRequirements || null, total, key]);
    await connection.execute("UPDATE packages SET available_seats=available_seats-? WHERE id=?", [headCount, packageId]);
    await connection.execute("INSERT INTO notifications (user_id,title,message) VALUES (?,?,?)", [req.user.id, "Booking received", `Your booking ${bookingCode} is pending payment.`]);
    await connection.commit();
    return res.status(201).json({ id: result.insertId, bookingCode, totalAmount: total, status: "Pending", paymentStatus: "Pending", message: "Booking created. Complete demo payment to confirm your trip." });
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY" && key) {
      const rows = await query("SELECT id,booking_code AS bookingCode FROM bookings WHERE user_id=? AND idempotency_key=?", [req.user.id, key]);
      if (rows[0]) return res.status(200).json(rows[0]);
    }
    return next(error);
  } finally { connection.release(); }
}

export async function updateBookingStatus(req, res, next) {
  const { status } = req.body;
  if (!["Pending", "Confirmed", "Cancelled", "Completed"].includes(status)) return fail(res, 400, "Invalid booking status.");
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT user_id,status,package_id,passenger_count FROM bookings WHERE id=? FOR UPDATE", [req.params.id]);
    if (!rows[0]) { await connection.rollback(); return fail(res, 404, "Booking not found."); }
    const booking = rows[0];
    if (booking.status === "Cancelled" && status !== "Cancelled") { await connection.rollback(); return fail(res, 409, "Cancelled bookings cannot be reactivated."); }
    if (status === "Confirmed") {
      const [payments] = await connection.execute("SELECT id FROM payments WHERE booking_id=? AND status='Paid'", [req.params.id]);
      if (!payments.length) { await connection.rollback(); return fail(res, 409, "A booking can only be confirmed after successful payment."); }
      await connection.execute("UPDATE bookings SET status=? WHERE id=?", [status, req.params.id]);
      await issueTicket(connection, req.params.id);
    } else {
      await connection.execute("UPDATE bookings SET status=? WHERE id=?", [status, req.params.id]);
      if (status === "Cancelled" && booking.status !== "Cancelled") await connection.execute("UPDATE packages SET available_seats=available_seats+? WHERE id=?", [booking.passenger_count, booking.package_id]);
    }
    await connection.execute("INSERT INTO notifications (user_id,title,message) VALUES (?,?,?)", [booking.user_id, `Booking ${status.toLowerCase()}`, `Your booking status is now ${status}.`]);
    await connection.commit();
    return res.json({ message: `Booking ${status.toLowerCase()}.` });
  } catch (error) { await connection.rollback(); return next(error); }
  finally { connection.release(); }
}

export async function cancelBooking(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT user_id,status,package_id,passenger_count,departure_date FROM bookings WHERE id=? FOR UPDATE", [req.params.id]);
    const booking = rows[0];
    if (!booking || (req.user.role !== "admin" && booking.user_id !== req.user.id)) { await connection.rollback(); return fail(res, 404, "Booking not found."); }
    if (booking.status === "Cancelled") { await connection.commit(); return res.json({ message: "Booking is already cancelled." }); }
    if (booking.status === "Completed" || new Date(String(booking.departure_date).slice(0, 10)) <= new Date(new Date().toISOString().slice(0, 10))) { await connection.rollback(); return fail(res, 409, "This booking can no longer be cancelled."); }
    await connection.execute("UPDATE bookings SET status='Cancelled',payment_status=IF(payment_status='Paid','Refunded',payment_status) WHERE id=?", [req.params.id]);
    await connection.execute("UPDATE packages SET available_seats=available_seats+? WHERE id=?", [booking.passenger_count, booking.package_id]);
    await connection.execute("UPDATE payments SET status='Refunded' WHERE booking_id=? AND status='Paid'", [req.params.id]);
    await connection.execute("INSERT INTO notifications (user_id,title,message) VALUES (?,?,?)", [booking.user_id, "Booking cancelled", "Your booking was cancelled. Any successful demo payment is marked refunded in the booking record."]);
    await connection.commit();
    return res.json({ message: "Booking cancelled." });
  } catch (error) { await connection.rollback(); return next(error); }
  finally { connection.release(); }
}

export async function listTickets(req, res, next) {
  try {
    const sql = `SELECT ${ticketFields} FROM tickets t JOIN bookings b ON b.id=t.booking_id JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id ${req.user.role === "admin" ? "" : "WHERE b.user_id=? AND b.status='Confirmed'"} ORDER BY t.issued_at DESC`;
    const rows = await query(sql, req.user.role === "admin" ? [] : [req.user.id]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function getTicket(req, res, next) {
  try {
    const rows = await query(`SELECT ${ticketFields} FROM tickets t JOIN bookings b ON b.id=t.booking_id JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE t.id=? ${req.user.role === "admin" ? "" : "AND b.user_id=? AND b.status='Confirmed'"}`, req.user.role === "admin" ? [req.params.id] : [req.params.id, req.user.id]);
    if (!rows[0]) return fail(res, 404, "Ticket not found.");
    return res.json({ ...rows[0], qrCode: await QRCode.toDataURL(`${req.protocol}://${req.get("host")}/api/tickets/verify/${rows[0].verificationToken}`) });
  } catch (error) { return next(error); }
}

export async function verifyTicket(req, res, next) {
  try {
    const rows = await query("SELECT t.ticket_number AS ticketNumber,b.booking_code AS bookingCode,b.departure_date AS departureDate,b.return_date AS returnDate,b.status AS bookingStatus,p.name AS packageName,d.name AS destination,d.country FROM tickets t JOIN bookings b ON b.id=t.booking_id JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE t.verification_token=?", [req.params.token]);
    if (!rows[0] || rows[0].bookingStatus !== "Confirmed") return fail(res, 404, "Ticket is invalid or no longer confirmed.");
    const ticket = rows[0];
    ticket.status = ticket.bookingStatus;
    delete ticket.bookingStatus;
    return res.json({ valid: true, ticket });
  } catch (error) { return next(error); }
}

function sendPdf(res, title, rows, type, qrImage) {
  const row = rows[0];
  if (!row) return res.status(404).json({ message: `${type} not found.` });
  const doc = new PDFDocument({ size: "A4", margin: 56 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${title.toLowerCase().replace(/\s+/g, "-")}.pdf"`);
  doc.pipe(res);
  doc.rect(0, 0, 595, 120).fill("#0c2544");
  doc.fillColor("#ffffff").fontSize(13).text("TRAVELNAV  /  YOUR NEXT CHAPTER", 56, 35, { characterSpacing: 1 });
  doc.fontSize(27).text(title, 56, 60);
  doc.moveDown(3);
  doc.fillColor("#102b47").fontSize(11);
  for (const [label, value] of Object.entries(row)) {
    if (["id", "paymentId", "verificationToken"].includes(label) || value == null) continue;
    const printable = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 100);
    doc.font("Helvetica-Bold").text(`${label.replace(/([A-Z])/g, " $1")}: `, { continued: true });
    doc.font("Helvetica").text(printable);
    doc.moveDown(0.35);
  }
  if (qrImage) {
    doc.image(qrImage, doc.page.width - 132, doc.page.height - 155, { width: 76, height: 76 });
    doc.fillColor("#008c89").fontSize(8).text("SCAN TO VERIFY", doc.page.width - 142, doc.page.height - 72, { width: 96, align: "center" });
  }
  doc.moveDown();
  doc.fillColor("#008c89").fontSize(9).text("TravelNav demo document • Please carry valid identification for your journey.");
  doc.end();
}

export async function downloadTicket(req, res, next) {
  try {
    const rows = await query(`SELECT ${ticketFields} FROM tickets t JOIN bookings b ON b.id=t.booking_id JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE t.id=? AND b.status='Confirmed' ${req.user.role === "admin" ? "" : "AND b.user_id=?"}`, req.user.role === "admin" ? [req.params.id] : [req.params.id, req.user.id]);
    if (!rows[0]) return fail(res, 404, "Confirmed ticket not found.");
    const verificationUrl = `${req.protocol}://${req.get("host")}/api/tickets/verify/${rows[0].verificationToken}`;
    return sendPdf(res, `Travel ticket ${rows[0].ticketNumber}`, rows, "Ticket", await QRCode.toBuffer(verificationUrl));
  } catch (error) { return next(error); }
}

export async function listReceipts(req, res, next) {
  try {
    const rows = await query(`SELECT ${receiptFields},r.id AS id FROM receipts r JOIN payments pay ON pay.id=r.payment_id JOIN bookings b ON b.id=r.booking_id JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE pay.status='Paid' ${req.user.role === "admin" ? "" : "AND b.user_id=?"} ORDER BY r.created_at DESC`, req.user.role === "admin" ? [] : [req.user.id]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function getReceipt(req, res, next) {
  try {
    const rows = await query(`SELECT ${receiptFields},r.id AS id FROM receipts r JOIN payments pay ON pay.id=r.payment_id JOIN bookings b ON b.id=r.booking_id JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE r.id=? AND pay.status='Paid' ${req.user.role === "admin" ? "" : "AND b.user_id=?"}`, req.user.role === "admin" ? [req.params.id] : [req.params.id, req.user.id]);
    return rows[0] ? res.json(rows[0]) : fail(res, 404, "Paid receipt not found.");
  } catch (error) { return next(error); }
}

export async function downloadReceipt(req, res, next) {
  try {
    const rows = await query(`SELECT ${receiptFields},r.id AS id FROM receipts r JOIN payments pay ON pay.id=r.payment_id JOIN bookings b ON b.id=r.booking_id JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE r.id=? AND pay.status='Paid' ${req.user.role === "admin" ? "" : "AND b.user_id=?"}`, req.user.role === "admin" ? [req.params.id] : [req.params.id, req.user.id]);
    if (!rows[0]) return fail(res, 404, "Paid receipt not found.");
    return sendPdf(res, `Payment receipt ${rows[0].receiptNumber}`, rows, "Receipt");
  } catch (error) { return next(error); }
}

export async function listPayments(req, res, next) {
  try {
    const rows = await query(`SELECT pay.id,pay.booking_id AS bookingId,pay.transaction_id AS transactionId,pay.amount,pay.method,pay.status,pay.processed_at AS processedAt,b.booking_code AS bookingCode FROM payments pay JOIN bookings b ON b.id=pay.booking_id ${req.user.role === "admin" ? "" : "WHERE b.user_id=?"} ORDER BY pay.created_at DESC`, req.user.role === "admin" ? [] : [req.user.id]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function processPayment(req, res, next) {
  const { bookingId, outcome = "success", method = "Demo card" } = req.body;
  if (!bookingId || !["success", "fail"].includes(outcome)) return fail(res, 400, "Booking ID and a success or fail demo outcome are required.");
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT id,user_id,booking_code,total_amount,status,payment_status FROM bookings WHERE id=? FOR UPDATE", [bookingId]);
    const booking = rows[0];
    if (!booking || (req.user.role !== "admin" && booking.user_id !== req.user.id)) { await connection.rollback(); return fail(res, 404, "Booking not found."); }
    if (booking.payment_status === "Paid") {
      const [existing] = await connection.execute("SELECT id,transaction_id AS transactionId,status FROM payments WHERE booking_id=? AND status='Paid' LIMIT 1", [bookingId]);
      const [receipt] = await connection.execute("SELECT id,receipt_number AS receiptNumber FROM receipts WHERE payment_id=?", [existing[0].id]);
      await connection.commit();
      return res.json({ message: "Payment has already been processed.", payment: existing[0], receipt: receipt[0] });
    }
    if (booking.status !== "Pending") { await connection.rollback(); return fail(res, 409, "Only pending bookings can be paid."); }
    const status = outcome === "success" ? "Paid" : "Failed";
    const transactionId = makeCode("TN-TXN");
    const [payment] = await connection.execute("INSERT INTO payments (booking_id,transaction_id,amount,method,status,processed_at) VALUES (?,?,?,?,?,IF(?='Paid',NOW(),NULL))", [bookingId, transactionId, booking.total_amount, method.slice(0, 50), status, status]);
    if (status === "Paid") {
      await connection.execute("UPDATE bookings SET status='Confirmed',payment_status='Paid' WHERE id=?", [bookingId]);
      await issueTicket(connection, bookingId);
      const receiptNumber = makeCode("TN-RCP");
      await connection.execute("INSERT INTO receipts (payment_id,booking_id,receipt_number) VALUES (?,?,?)", [payment.insertId, bookingId, receiptNumber]);
      await connection.execute("INSERT INTO notifications (user_id,title,message) VALUES (?,?,?)", [booking.user_id, "Trip confirmed", `Payment received for booking ${booking.booking_code}. Your ticket is ready.`]);
      await connection.commit();
      return res.status(201).json({ message: "Demo payment successful. Booking confirmed; ticket and receipt generated.", transactionId, paymentStatus: "Paid", ticket: (await query("SELECT id,ticket_number AS ticketNumber FROM tickets WHERE booking_id=?", [bookingId]))[0] });
    }
    await connection.execute("UPDATE bookings SET payment_status='Failed' WHERE id=?", [bookingId]);
    await connection.commit();
    return res.status(402).json({ message: "Demo payment failed. No ticket or receipt was generated.", transactionId, paymentStatus: "Failed" });
  } catch (error) { await connection.rollback(); return next(error); }
  finally { connection.release(); }
}

export async function listWishlist(req, res, next) {
  try {
    const rows = await query("SELECT w.id,w.destination_id AS destinationId,w.package_id AS packageId,d.name AS destination,d.country,d.image_url AS imageUrl,d.starting_price AS startingPrice,p.name AS packageName,p.price_per_person AS pricePerPerson FROM wishlists w LEFT JOIN destinations d ON d.id=w.destination_id LEFT JOIN packages p ON p.id=w.package_id WHERE w.user_id=? ORDER BY w.created_at DESC", [req.user.id]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function addWishlist(req, res, next) {
  try {
    const { destinationId, packageId } = req.body;
    if ((!destinationId && !packageId) || (destinationId && packageId)) return fail(res, 400, "Choose one destination or package to save.");
    const [result] = await pool.execute("INSERT INTO wishlists (user_id,destination_id,package_id) VALUES (?,?,?)", [req.user.id, destinationId || null, packageId || null]);
    return res.status(201).json({ id: result.insertId, message: "Saved to wishlist." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return fail(res, 409, "This item is already in your wishlist.");
    if (error.code === "ER_NO_REFERENCED_ROW_2") return fail(res, 404, "Item not found.");
    return next(error);
  }
}

export async function removeWishlist(req, res, next) {
  try {
    const [result] = await pool.execute("DELETE FROM wishlists WHERE id=? AND user_id=?", [req.params.id, req.user.id]);
    return result.affectedRows ? res.json({ message: "Removed from wishlist." }) : fail(res, 404, "Wishlist item not found.");
  } catch (error) { return next(error); }
}

export async function listReviews(req, res, next) {
  try {
    const rows = await query("SELECT r.id,r.rating,r.title,r.body,r.created_at AS createdAt,u.full_name AS author,d.name AS destination,d.id AS destinationId FROM reviews r JOIN users u ON u.id=r.user_id JOIN destinations d ON d.id=r.destination_id WHERE r.is_approved=1 ORDER BY r.created_at DESC");
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function listMyReviews(req, res, next) {
  try {
    const rows = await query("SELECT r.id,r.destination_id AS destinationId,d.name AS destination,r.rating,r.title,r.body,r.is_approved AS isApproved,r.created_at AS createdAt,r.updated_at AS updatedAt FROM reviews r JOIN destinations d ON d.id=r.destination_id WHERE r.user_id=? ORDER BY r.updated_at DESC", [req.user.id]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function addReview(req, res, next) {
  try {
    const { destinationId, rating, title, body } = req.body;
    if (!destinationId || !Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5 || !body?.trim()) return fail(res, 400, "Choose a destination, rate it from 1–5, and write a review.");
    const [result] = await pool.execute("INSERT INTO reviews (user_id,destination_id,rating,title,body,is_approved) VALUES (?,?,?,?,?,0) ON DUPLICATE KEY UPDATE rating=VALUES(rating),title=VALUES(title),body=VALUES(body),is_approved=0", [req.user.id, destinationId, rating, title || null, body.trim()]);
    return res.status(201).json({ id: result.insertId, message: "Review submitted for moderation." });
  } catch (error) { return next(error); }
}

export async function deleteReview(req, res, next) {
  try {
    const [result] = await pool.execute("DELETE FROM reviews WHERE id=? AND (user_id=? OR ?='admin')", [req.params.id, req.user.id, req.user.role]);
    return result.affectedRows ? res.json({ message: "Review deleted." }) : fail(res, 404, "Review not found.");
  } catch (error) { return next(error); }
}

export async function listStories(req, res, next) {
  try {
    const rows = await query("SELECT s.id,s.caption,s.image_url AS imageUrl,s.created_at AS createdAt,u.full_name AS author,u.profile_image AS profileImage,d.name AS destination,COUNT(DISTINCT l.user_id) AS likeCount,COUNT(DISTINCT c.id) AS commentCount FROM travel_stories s JOIN users u ON u.id=s.user_id LEFT JOIN destinations d ON d.id=s.destination_id LEFT JOIN story_likes l ON l.story_id=s.id LEFT JOIN story_comments c ON c.story_id=s.id WHERE s.is_approved=1 GROUP BY s.id ORDER BY s.created_at DESC");
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function addStory(req, res, next) {
  try {
    const { caption, destinationId } = req.body;
    if (!caption?.trim() || !req.file) return fail(res, 400, "A caption and travel photograph are required.");
    const [result] = await pool.execute("INSERT INTO travel_stories (user_id,destination_id,image_url,caption) VALUES (?,?,?,?)", [req.user.id, destinationId || null, `/uploads/${req.file.filename}`, caption.trim()]);
    return res.status(201).json({ id: result.insertId, message: "Story submitted for approval." });
  } catch (error) { return next(error); }
}

export async function toggleLike(req, res, next) {
  try {
    const [rows] = await pool.execute("SELECT story_id FROM story_likes WHERE story_id=? AND user_id=?", [req.params.id, req.user.id]);
    if (rows[0]) await pool.execute("DELETE FROM story_likes WHERE story_id=? AND user_id=?", [req.params.id, req.user.id]);
    else await pool.execute("INSERT INTO story_likes (story_id,user_id) SELECT id,? FROM travel_stories WHERE id=? AND is_approved=1", [req.user.id, req.params.id]);
    return res.json({ liked: !rows[0] });
  } catch (error) { return next(error); }
}

export async function addComment(req, res, next) {
  try {
    if (!req.body.comment?.trim() || req.body.comment.length > 1000) return fail(res, 400, "Comment must contain 1–1000 characters.");
    const [result] = await pool.execute("INSERT INTO story_comments (story_id,user_id,comment) SELECT id,?,? FROM travel_stories WHERE id=? AND is_approved=1", [req.user.id, req.body.comment.trim(), req.params.id]);
    return result.affectedRows ? res.status(201).json({ id: result.insertId, message: "Comment added." }) : fail(res, 404, "Story not found.");
  } catch (error) { return next(error); }
}

export async function listStoryComments(req, res, next) {
  try {
    const rows = await query("SELECT c.id,c.comment,c.created_at AS createdAt,u.full_name AS author FROM story_comments c JOIN users u ON u.id=c.user_id JOIN travel_stories s ON s.id=c.story_id WHERE c.story_id=? AND s.is_approved=1 ORDER BY c.created_at ASC", [req.params.id]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function adminModeration(req, res, next) {
  try {
    const reviews = await query("SELECT r.id,r.rating,r.title,r.body,r.is_approved AS isApproved,r.created_at AS createdAt,u.full_name AS author,d.name AS destination FROM reviews r JOIN users u ON u.id=r.user_id JOIN destinations d ON d.id=r.destination_id ORDER BY r.is_approved,r.created_at DESC");
    const stories = await query("SELECT s.id,s.caption,s.image_url AS imageUrl,s.is_approved AS isApproved,s.created_at AS createdAt,u.full_name AS author,d.name AS destination FROM travel_stories s JOIN users u ON u.id=s.user_id LEFT JOIN destinations d ON d.id=s.destination_id ORDER BY s.is_approved,s.created_at DESC");
    return res.json({ reviews, stories });
  } catch (error) { return next(error); }
}

export async function moderateReview(req, res, next) {
  try {
    const { isApproved } = req.body;
    if (typeof isApproved !== "boolean") return fail(res, 400, "Provide an approval decision.");
    const [result] = await pool.execute("UPDATE reviews SET is_approved=? WHERE id=?", [isApproved, req.params.id]);
    return result.affectedRows ? res.json({ message: isApproved ? "Review approved." : "Review hidden." }) : fail(res, 404, "Review not found.");
  } catch (error) { return next(error); }
}

export async function moderateStory(req, res, next) {
  try {
    const { isApproved } = req.body;
    if (typeof isApproved !== "boolean") return fail(res, 400, "Provide an approval decision.");
    const [result] = await pool.execute("UPDATE travel_stories SET is_approved=? WHERE id=?", [isApproved, req.params.id]);
    return result.affectedRows ? res.json({ message: isApproved ? "Story approved." : "Story hidden." }) : fail(res, 404, "Story not found.");
  } catch (error) { return next(error); }
}

export async function deleteStory(req, res, next) {
  try {
    const [result] = await pool.execute("DELETE FROM travel_stories WHERE id=?", [req.params.id]);
    return result.affectedRows ? res.json({ message: "Story deleted." }) : fail(res, 404, "Story not found.");
  } catch (error) { return next(error); }
}

export async function getDashboard(req, res, next) {
  try {
    if (req.user.role === "admin") {
      const stats = await query("SELECT (SELECT COUNT(*) FROM users WHERE role='passenger' AND is_active=1) AS passengers,(SELECT COUNT(*) FROM destinations) AS destinations,(SELECT COUNT(*) FROM packages WHERE is_active=1) AS packages,(SELECT COUNT(*) FROM bookings) AS bookings,(SELECT COALESCE(SUM(amount),0) FROM payments WHERE status='Paid') AS revenue,(SELECT COUNT(*) FROM bookings WHERE status='Pending') AS pendingBookings,(SELECT COUNT(*) FROM bookings WHERE status='Confirmed') AS confirmedBookings,(SELECT COUNT(*) FROM bookings WHERE status='Cancelled') AS cancelledBookings");
      const popular = await query("SELECT d.name AS destination,COUNT(b.id) AS bookings FROM bookings b JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id GROUP BY d.id ORDER BY bookings DESC LIMIT 5");
      const monthly = await query("SELECT DATE_FORMAT(created_at,'%b') AS month,COUNT(*) AS bookings FROM bookings WHERE created_at>=DATE_SUB(CURDATE(),INTERVAL 6 MONTH) GROUP BY DATE_FORMAT(created_at,'%Y-%m'),month ORDER BY MIN(created_at)");
      return res.json({ ...stats[0], popularDestinations: popular, monthlyBookings: monthly });
    }
    const stats = await query("SELECT COUNT(*) AS totalBookings,COALESCE(SUM(status='Confirmed' AND departure_date>=CURDATE()),0) AS upcomingTripCount,COALESCE(SUM(status='Completed'),0) AS completedTrips,(SELECT COUNT(*) FROM wishlists WHERE user_id=?) AS wishlistCount FROM bookings WHERE user_id=?", [req.user.id, req.user.id]);
    const upcoming = await query("SELECT b.id,b.booking_code AS bookingCode,b.departure_date AS departureDate,b.status,p.name AS packageName,d.name AS destination FROM bookings b JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id WHERE b.user_id=? ORDER BY b.departure_date LIMIT 4", [req.user.id]);
    const notifications = await query("SELECT id,title,message,is_read AS isRead,created_at AS createdAt FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 8", [req.user.id]);
    return res.json({ ...stats[0], upcomingTrips: upcoming, notifications });
  } catch (error) { return next(error); }
}

export async function adminReports(req, res, next) {
  try {
    const monthlyRevenue = await query("SELECT DATE_FORMAT(processed_at,'%Y-%m') AS month,SUM(amount) AS revenue FROM payments WHERE status='Paid' AND processed_at>=DATE_SUB(CURDATE(),INTERVAL 12 MONTH) GROUP BY month ORDER BY month");
    const rows = await query("SELECT b.booking_code,b.passenger_name,d.name AS destination,p.name AS package,b.departure_date,b.total_amount,b.status,b.payment_status FROM bookings b JOIN packages p ON p.id=b.package_id JOIN destinations d ON d.id=p.destination_id ORDER BY b.created_at DESC");
    return res.json({ monthlyRevenue, bookings: rows });
  } catch (error) { return next(error); }
}

export async function listPassengers(req, res, next) {
  try {
    const search = `%${String(req.query.search || "").slice(0, 100)}%`;
    const rows = await query(`SELECT ${userFields},is_active AS isActive,created_at AS createdAt FROM users WHERE role='passenger' AND (full_name LIKE ? OR email LIKE ? OR username LIKE ?) ORDER BY created_at DESC`, [search, search, search]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

export async function getPassenger(req, res, next) {
  try {
    const rows = await query(`SELECT ${userFields},is_active AS isActive,created_at AS createdAt FROM users WHERE id=? AND role='passenger'`, [req.params.id]);
    if (!rows[0]) return fail(res, 404, "Passenger not found.");
    rows[0].bookings = await query("SELECT id,booking_code AS bookingCode,status,payment_status AS paymentStatus,departure_date AS departureDate,total_amount AS totalAmount FROM bookings WHERE user_id=? ORDER BY created_at DESC", [req.params.id]);
    return res.json(rows[0]);
  } catch (error) { return next(error); }
}

export async function updatePassenger(req, res, next) {
  try {
    const [result] = await pool.execute("UPDATE users SET full_name=COALESCE(?,full_name),phone=COALESCE(?,phone),is_active=COALESCE(?,is_active) WHERE id=? AND role='passenger'", [req.body.fullName?.trim() || null, req.body.phone ?? null, typeof req.body.isActive === "boolean" ? req.body.isActive : null, req.params.id]);
    return result.affectedRows ? res.json({ message: "Passenger updated." }) : fail(res, 404, "Passenger not found.");
  } catch (error) { return next(error); }
}

export async function deletePassenger(req, res, next) {
  try {
    const [result] = await pool.execute("UPDATE users SET is_active=0 WHERE id=? AND role='passenger'", [req.params.id]);
    return result.affectedRows ? res.json({ message: "Passenger deactivated." }) : fail(res, 404, "Passenger not found.");
  } catch (error) { return next(error); }
}

export async function createContact(req, res, next) {
  try {
    const { name, email, subject, message } = req.body;
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) return fail(res, 400, "Complete all contact fields.");
    await pool.execute("INSERT INTO contact_messages (name,email,subject,message) VALUES (?,?,?,?)", [name.trim(), email.trim(), subject.trim(), message.trim()]);
    return res.status(201).json({ message: "Thanks for reaching out. Our travel team will be in touch." });
  } catch (error) { return next(error); }
}

export async function subscribeNewsletter(req, res, next) {
  try {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.email || "")) return fail(res, 400, "Enter a valid email address.");
    await pool.execute("INSERT IGNORE INTO newsletter_subscribers (email) VALUES (?)", [req.body.email.toLowerCase()]);
    return res.status(201).json({ message: "You’re on the list. Look out for your next travel idea." });
  } catch (error) { return next(error); }
}
