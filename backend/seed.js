import "dotenv/config";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const config = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "travelnav_db",
  multipleStatements: true
};
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fallbackImage = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85";

const domestic = [
  ["Ooty","India","Tamil Nadu",15999],["Kodaikanal","India","Tamil Nadu",17499],["Munnar","India","Kerala",18999],["Goa","India","Goa",21999],["Manali","India","Himachal Pradesh",26999],
  ["Kashmir","India","Jammu and Kashmir",35999],["Jaipur","India","Rajasthan",16999],["Kerala","India","Kerala",24999],["Coorg","India","Karnataka",17999],["Rameswaram","India","Tamil Nadu",14999],
  ["Kanyakumari","India","Tamil Nadu",13999],["Pondicherry","India","Puducherry",15999],["Chennai","India","Tamil Nadu",12999],["Bangalore","India","Karnataka",12999],["Hyderabad","India","Telangana",14999],
  ["Mysore","India","Karnataka",13999],["Agra","India","Uttar Pradesh",15999],["Darjeeling","India","West Bengal",23999],["Shimla","India","Himachal Pradesh",22999],["Andaman Islands","India","Andaman and Nicobar Islands",42999]
];
const international = [
  ["Paris","France","Ile-de-France",129999],["Switzerland","Switzerland","Bern",159999],["Bali","Indonesia","Bali",89999],["Dubai","United Arab Emirates","Dubai",79999],["Maldives","Maldives","Kaafu Atoll",99999],
  ["London","United Kingdom","England",139999],["Rome","Italy","Lazio",129999],["Tokyo","Japan","Tokyo",149999],["Singapore","Singapore","Singapore",89999],["Thailand","Thailand","Bangkok",69999],
  ["New York","United States","New York",169999],["Australia","Australia","New South Wales",189999],["Greece","Greece","South Aegean",149999],["Malaysia","Malaysia","Kuala Lumpur",74999],["Vietnam","Vietnam","Quang Ninh",79999]
];
const destinationDetails = {
  "Ooty": { season: "October – June", attractions: ["Nilgiri Mountain Railway", "Doddabetta Peak", "Ooty Lake"] },
  "Kodaikanal": { season: "October – June", attractions: ["Coaker's Walk", "Pillar Rocks", "Bryant Park"] },
  "Munnar": { season: "September – March", attractions: ["Eravikulam National Park", "Mattupetty Dam", "Kannan Devan Tea Museum"] },
  "Goa": { season: "November – February", attractions: ["Baga Beach", "Old Goa churches", "Dudhsagar Falls"] },
  "Manali": { season: "March – June", attractions: ["Solang Valley", "Hadimba Temple", "Old Manali"] },
  "Kashmir": { season: "March – October", attractions: ["Dal Lake", "Gulmarg Gondola", "Pahalgam valley"] },
  "Jaipur": { season: "October – March", attractions: ["Amber Fort", "Hawa Mahal", "City Palace"] },
  "Kerala": { season: "September – March", attractions: ["Alleppey backwaters", "Fort Kochi", "Periyar Tiger Reserve"] },
  "Coorg": { season: "October – March", attractions: ["Abbey Falls", "Raja's Seat", "Dubare Elephant Camp"] },
  "Rameswaram": { season: "October – April", attractions: ["Ramanathaswamy Temple", "Pamban Bridge", "Dhanushkodi"] },
  "Kanyakumari": { season: "October – March", attractions: ["Vivekananda Rock Memorial", "Thiruvalluvar Statue", "Sunset Point"] },
  "Pondicherry": { season: "October – March", attractions: ["French Quarter", "Promenade Beach", "Auroville"] },
  "Chennai": { season: "November – February", attractions: ["Marina Beach", "Kapaleeshwarar Temple", "Fort St. George"] },
  "Bangalore": { season: "October – February", attractions: ["Lalbagh Botanical Garden", "Bangalore Palace", "Cubbon Park"] },
  "Hyderabad": { season: "October – February", attractions: ["Charminar", "Golconda Fort", "Salar Jung Museum"] },
  "Mysore": { season: "October – March", attractions: ["Mysore Palace", "Chamundi Hill", "Brindavan Gardens"] },
  "Agra": { season: "October – March", attractions: ["Taj Mahal", "Agra Fort", "Fatehpur Sikri"] },
  "Darjeeling": { season: "March – May", attractions: ["Tiger Hill", "Darjeeling Himalayan Railway", "Happy Valley Tea Estate"] },
  "Shimla": { season: "March – June", attractions: ["The Ridge", "Viceregal Lodge", "Jakhoo Temple"] },
  "Andaman Islands": { season: "October – May", attractions: ["Radhanagar Beach", "Cellular Jail", "Mahatma Gandhi Marine National Park"] },
  "Paris": { season: "April – June", attractions: ["Eiffel Tower", "Louvre Museum", "Montmartre"] },
  "Switzerland": { season: "June – September", attractions: ["Jungfraujoch", "Lake Geneva", "Zermatt and the Matterhorn"] },
  "Bali": { season: "April – October", attractions: ["Ubud", "Uluwatu Temple", "Tanah Lot"] },
  "Dubai": { season: "November – March", attractions: ["Burj Khalifa", "Al Fahidi Historical District", "Dubai Creek"] },
  "Maldives": { season: "November – April", attractions: ["North Malé Atoll", "Baa Atoll", "Maafushi"] },
  "London": { season: "May – September", attractions: ["Tower of London", "Westminster and Big Ben", "British Museum"] },
  "Rome": { season: "April – June", attractions: ["Colosseum", "Vatican Museums", "Trevi Fountain"] },
  "Tokyo": { season: "March – May", attractions: ["Senso-ji Temple", "Shibuya Crossing", "Shinjuku Gyoen"] },
  "Singapore": { season: "February – April", attractions: ["Gardens by the Bay", "Marina Bay", "Sentosa Island"] },
  "Thailand": { season: "November – February", attractions: ["Grand Palace", "Chiang Mai Old City", "Phuket beaches"] },
  "New York": { season: "April – June", attractions: ["Central Park", "Statue of Liberty", "The Metropolitan Museum of Art"] },
  "Australia": { season: "September – November", attractions: ["Sydney Opera House", "Blue Mountains", "Bondi Beach"] },
  "Greece": { season: "April – June", attractions: ["Acropolis of Athens", "Santorini caldera", "Meteora monasteries"] },
  "Malaysia": { season: "December – April", attractions: ["Petronas Twin Towers", "George Town", "Langkawi"] },
  "Vietnam": { season: "February – April", attractions: ["Ha Long Bay", "Hoi An Ancient Town", "Hanoi Old Quarter"] }
};
const imageIds = ["photo-1502602898657-3e91760cbb34","photo-1530789253388-582c481c54b0","photo-1518548419970-58e3b4079ab2","photo-1512453979798-5ea266f8880c","photo-1514282401047-d79a71a590e8","photo-1513635269975-59663e0ac1ad","photo-1515542622106-78bda8ba0e5b","photo-1488646953014-85cb44e25828","photo-1525625293386-3f8f99389edd","photo-1528181304800-259b08848526","photo-1534430480872-3498386e7856","photo-1506973035872-a4ec16b8e8d9"];
const imageFor = (index) => `https://images.unsplash.com/${imageIds[index % imageIds.length]}?auto=format&fit=crop&w=1200&q=85`;

function assertSeedAccounts() {
  const required = ["SEED_ADMIN_PASSWORD", "SEED_PASSENGER_PASSWORD"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Configure ${missing.join(" and ")} in backend/.env.`);
  if (required.some((key) => process.env[key].length < 8)) console.warn("Warning: the requested demo login password is shorter than recommended. Replace it before exposing this app to a network.");
}

async function main() {
  assertSeedAccounts();
  const bootstrap = await mysql.createConnection({ host: config.host, port: config.port, user: config.user, password: config.password });
  await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${config.database.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await bootstrap.end();
  const connection = await mysql.createConnection(config);
  try {
    const schema = await fs.readFile(path.join(__dirname, "..", "database", "travelnav_db.sql"), "utf8");
    const statements = schema.split(";").map((part) => part.trim()).filter((part) => part && !/^CREATE DATABASE/i.test(part) && !/^USE\s/i.test(part));
    for (const statement of statements) await connection.query(statement);

    const adminHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);
    const passengerHash = await bcrypt.hash(process.env.SEED_PASSENGER_PASSWORD, 12);
    await connection.execute("INSERT INTO users (username,email,password_hash,role,full_name,phone) VALUES (?,?,?,'admin','TravelNav Administrator','+1 555 0100') ON DUPLICATE KEY UPDATE role='admin',password_hash=VALUES(password_hash)", [process.env.SEED_ADMIN_USERNAME || "ADMIN", "admin@travelnav.local", adminHash]);
    for (let index = 1; index <= 10; index += 1) {
      const username = index === 1 ? process.env.SEED_PASSENGER_USERNAME || "Passenger" : `traveler${String(index).padStart(2, "0")}`;
      const email = index === 1 ? "passenger@travelnav.local" : `traveler${index}@travelnav.local`;
      await connection.execute("INSERT INTO users (username,email,password_hash,role,full_name,phone) VALUES (?,?,?,'passenger',?,?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash)", [username, email, passengerHash, ["Avery Morgan","Jordan Lee","Taylor Brooks","Casey Patel","Riley Chen","Morgan Diaz","Jamie Wilson","Alex Kim","Sam Rivera","Cameron Singh"][index - 1], `+1 555 01${String(index).padStart(2, "0")}`]);
    }

    const destinationIds = [];
    for (const [index, item] of [...domestic.map((row) => [...row, "domestic"]), ...international.map((row) => [...row, "international"])].entries()) {
      const [name, country, state, price, category] = item;
      const { season, attractions } = destinationDetails[name];
      await connection.execute("INSERT INTO destinations (name,country,state,description,image_url,starting_price,best_season,attractions,duration_days,category,rating) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE description=VALUES(description),image_url=VALUES(image_url),starting_price=VALUES(starting_price),best_season=VALUES(best_season),attractions=VALUES(attractions),category=VALUES(category)", [name, country, state, `Discover ${name} through ${attractions[0]}, ${attractions[1]}, and a taste of the local food scene.`, imageFor(index), price, season, JSON.stringify(attractions), 4 + index % 4, category, (4.2 + (index % 8) / 10).toFixed(1)]);
      const [rows] = await connection.execute("SELECT id FROM destinations WHERE name=? AND country=?", [name, country]);
      destinationIds.push({ id: rows[0].id, name, category, price, image: imageFor(index), attractions });
    }

    const packages = [];
    const packageStart = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const packageEnd = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
    for (let index = 0; index < 20; index += 1) {
      const destination = destinationIds[index];
      const name = `${destination.name} ${["Escape","Discovery","Signature","Explorer","Getaway"][index % 5]}`;
      const [existing] = await connection.execute("SELECT id FROM packages WHERE destination_id=? AND name=?", [destination.id, name]);
      let id = existing[0]?.id;
      const days = 4 + index % 4;
      const nights = days - 1;
      if (!id) {
        const [result] = await connection.execute("INSERT INTO packages (destination_id,name,image_url,description,price_per_person,days,nights,hotel_details,transportation_details,food_details,sightseeing,available_seats,travel_start,travel_end) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [destination.id, name, destination.image, `A thoughtfully planned ${index % 2 ? "guided" : "flexible"} journey to ${destination.name}, including ${destination.attractions[0]} and ${destination.attractions[1]}.`, Math.round(destination.price * (1 + index % 4 * 0.14)), days, nights, "Carefully selected 3–4 star hotel with daily breakfast", "Airport transfers and local air-conditioned transport", "Daily breakfast and selected regional meals", destination.attractions.join(", "), 24, packageStart, packageEnd]);
        id = result.insertId;
      }
      await connection.execute("UPDATE packages SET travel_start=COALESCE(travel_start,?),travel_end=COALESCE(travel_end,?) WHERE id=?", [packageStart, packageEnd, id]);
      packages.push({ id, destination });
      for (let day = 1; day <= days; day += 1) {
        const highlight = destination.attractions[(day - 2 + destination.attractions.length) % destination.attractions.length];
        const title = day === 1 ? "Arrive & settle in" : day === days ? "A day at your own pace" : `Discover ${highlight}`;
        const details = day === 1 ? `Meet your host, check in, and enjoy an easy welcome evening in ${destination.name}.` : day === days ? "Choose an optional local experience or enjoy a relaxed departure." : `Visit ${highlight}, enjoy local cuisine, and discover more of ${destination.name}.`;
        await connection.execute("INSERT INTO package_itineraries (package_id,day_number,title,details) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE title=VALUES(title),details=VALUES(details)", [id, day, title, details]);
      }
    }

    const [passengers] = await connection.execute("SELECT id FROM users WHERE role='passenger' ORDER BY id LIMIT 10");
    for (let index = 0; index < 15; index += 1) {
      const passenger = passengers[index % passengers.length];
      const selectedPackage = packages[index % packages.length];
      const bookingCode = `TN-SEED-${String(index + 1).padStart(4, "0")}`;
      const departure = new Date(Date.now() + (45 + index * 6) * 86400000).toISOString().slice(0, 10);
      const returnDate = new Date(new Date(`${departure}T00:00:00Z`).getTime() + 4 * 86400000).toISOString().slice(0, 10);
      const status = index < 10 ? "Confirmed" : "Pending";
      const paymentStatus = index < 10 ? "Paid" : "Pending";
      const amount = Math.round(selectedPackage.destination.price * (1 + index % 4 * 0.14)) * (1 + index % 3);
      const [bookingInsert] = await connection.execute("INSERT IGNORE INTO bookings (booking_code,user_id,package_id,passenger_name,email,phone,departure_date,return_date,adults,children,passenger_count,total_amount,status,payment_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [bookingCode, passenger.id, selectedPackage.id, `Traveler ${index + 1}`, `traveler${index + 1}@example.test`, `+1 555 02${String(index + 1).padStart(2, "0")}`, departure, returnDate, 1 + index % 2, index % 2, 1 + index % 2 + index % 2, amount, status, paymentStatus]);
      if (bookingInsert.affectedRows) await connection.execute("UPDATE packages SET available_seats=GREATEST(0,available_seats-?) WHERE id=?", [1 + index % 2 + index % 2, selectedPackage.id]);
      const [bookings] = await connection.execute("SELECT id FROM bookings WHERE booking_code=?", [bookingCode]);
      if (index < 10) {
        const transactionId = `TN-SEED-TXN-${String(index + 1).padStart(4, "0")}`;
        await connection.execute("INSERT IGNORE INTO payments (booking_id,transaction_id,amount,method,status,processed_at) VALUES (?,?,?,'Demo card','Paid',NOW())", [bookings[0].id, transactionId, amount]);
        const [payments] = await connection.execute("SELECT id FROM payments WHERE transaction_id=?", [transactionId]);
        await connection.execute("INSERT IGNORE INTO receipts (payment_id,booking_id,receipt_number) VALUES (?,?,?)", [payments[0].id, bookings[0].id, `TN-SEED-RCP-${String(index + 1).padStart(4, "0")}`]);
        await connection.execute("INSERT IGNORE INTO tickets (booking_id,ticket_number,verification_token) VALUES (?,?,?)", [bookings[0].id, `TN-SEED-TKT-${String(index + 1).padStart(4, "0")}`, cryptoToken()]);
      }
    }

    for (let index = 0; index < 10; index += 1) {
      const passenger = passengers[index % passengers.length];
      const destination = destinationIds[index];
      await connection.execute("INSERT IGNORE INTO reviews (user_id,destination_id,rating,title,body,is_approved) VALUES (?,?,?,?,?,1)", [passenger.id, destination.id, 4 + index % 2, "A wonderful trip", `A memorable visit to ${destination.name}. The planning made everything feel easy.`]);
      await connection.execute("INSERT IGNORE INTO travel_stories (user_id,destination_id,image_url,caption,is_approved) SELECT ?,?,?,?,1 WHERE NOT EXISTS (SELECT 1 FROM travel_stories WHERE user_id=? AND caption=?)", [passenger.id, destination.id, destination.image, `A little postcard from ${destination.name} — already dreaming of coming back.`, passenger.id, `A little postcard from ${destination.name} — already dreaming of coming back.`]);
      await connection.execute("INSERT INTO notifications (user_id,title,message) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE user_id=? AND title=?)", [passenger.id, "Welcome to TRAVELNAV", "Your next memorable journey starts here.", passenger.id, "Welcome to TRAVELNAV"]);
    }
    await connection.ping();
    console.log(`Database ${config.database} initialized. Seeded ${destinationIds.length} destinations, ${packages.length} packages, 15 bookings and demo accounts.`);
    console.log("Set SEED_ADMIN_PASSWORD and SEED_PASSENGER_PASSWORD in backend/.env, then sign in with the usernames configured there.");
  } finally { await connection.end(); }
}

function cryptoToken() {
  return crypto.randomBytes(32).toString("hex");
}

main().catch((error) => {
  console.error(`Database initialization failed: ${error.message}`);
  if (error.code === "ECONNREFUSED") console.error("Start MySQL and verify DB_HOST, DB_PORT and DB_USER in backend/.env.");
  if (error.code === "ER_ACCESS_DENIED_ERROR") console.error("MySQL rejected the configured user or password. Check backend/.env.");
  process.exitCode = 1;
});
