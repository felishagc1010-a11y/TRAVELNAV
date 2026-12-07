import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api, { assetUrl } from "../services/api.js";

const errorText = (error) => error.response?.data?.message || "We couldn't complete that request. Please try again.";
const dateText = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" }) : "—";
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const useLoad = (url) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = () => { setLoading(true); api.get(url).then(({ data: value }) => { setData(value); setError(""); }).catch((issue) => setError(errorText(issue))).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, [url]);
  return { data, error, loading, load, setData };
};
const PageHead = ({ eyebrow, title, action }) => <div className="workspace-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>{action}</div>;
const StatusBadge = ({ status }) => <span className={`status-badge status-${String(status || "").toLowerCase()}`}>{status}</span>;
const EmptyRow = ({ columns, message = "Nothing to show just yet." }) => <tr><td colSpan={columns} className="text-center text-muted py-5">{message}</td></tr>;
const fileForm = (fields, file) => {
  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => body.append(key, value == null ? "" : String(value)));
  if (file) body.append("image", file);
  return body;
};

export function AdminDashboard() {
  const { data, error, loading } = useLoad("/admin/dashboard");
  const { data: report } = useLoad("/admin/reports");
  const stats = data || {};
  const statsList = [["Passengers",stats.passengers,"bi-people"],["Destinations",stats.destinations,"bi-globe2"],["Travel packages",stats.packages,"bi-luggage"],["Total bookings",stats.bookings,"bi-calendar-check"],["Revenue",money(stats.revenue),"bi-currency-rupee"],["Awaiting action",stats.pendingBookings,"bi-hourglass"],["Confirmed",stats.confirmedBookings,"bi-check-circle"],["Cancelled",stats.cancelledBookings,"bi-x-circle"]];
  const revenue = (report?.monthlyRevenue || []).map((row) => ({ ...row, label: row.month?.slice(5) }));
  return <div><PageHead eyebrow="TRAVELNAV OPERATIONS" title="Good morning, admin." action={<Link className="btn btn-teal" to="/admin/reports">Open reports <i className="bi bi-arrow-up-right ms-1" /></Link>} /><p className="workspace-subtitle">A clear view of the journeys being planned and the people behind them.</p>{error && <div className="alert alert-warning">{error}</div>}
    <div className="stats-grid admin-stats">{statsList.map(([label,value,icon]) => <div className="stat-card admin-stat" key={label}><span className="stat-icon"><i className={`bi ${icon}`} /></span><span className="stat-label">{label}</span><strong>{loading ? "—" : value || 0}</strong></div>)}</div>
    <div className="admin-charts"><section className="surface-card chart-card"><div className="surface-heading"><div><span className="eyebrow">BOOKING MOMENTUM</span><h2>Recent months</h2></div></div><div className="chart-area">{data?.monthlyBookings?.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthlyBookings}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8eef2" /><XAxis dataKey="month" axisLine={false} tickLine={false} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="bookings" fill="#148f8b" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer> : <div className="chart-empty">{loading ? "Loading booking data..." : "Booking activity will appear here as trips are created."}</div>}</div></section>
      <section className="surface-card chart-card"><div className="surface-heading"><div><span className="eyebrow">WHERE PEOPLE ARE GOING</span><h2>Popular destinations</h2></div></div>{data?.popularDestinations?.length ? <div className="popular-list">{data.popularDestinations.map((item,index) => <div key={item.destination}><span className="popular-rank">0{index+1}</span><strong>{item.destination}</strong><span>{item.bookings} trips</span></div>)}</div> : <div className="chart-empty">{loading ? "Loading destinations..." : "Popular destinations will appear after the first booking."}</div>}</section></div>
    <section className="surface-card recent-bookings"><div className="surface-heading"><div><span className="eyebrow">FRESH OFF THE PRESS</span><h2>Recent bookings</h2></div><Link className="text-link" to="/admin/bookings">All bookings <i className="bi bi-arrow-right" /></Link></div><div className="table-responsive"><table className="table align-middle"><thead><tr><th>BOOKING</th><th>TRAVELLER</th><th>DEPARTURE</th><th>STATUS</th><th>AMOUNT</th></tr></thead><tbody>{report?.bookings?.slice(0, 5).map((booking) => <tr key={booking.booking_code}><td><strong>{booking.booking_code}</strong><small className="d-block text-muted">{booking.destination}</small></td><td>{booking.passenger_name}</td><td>{dateText(booking.departure_date)}</td><td><StatusBadge status={booking.status} /></td><td>{money(booking.total_amount)}</td></tr>) || <EmptyRow columns={5} message={loading ? "Loading bookings..." : "No bookings have been created yet."} />}</tbody></table></div></section>
  </div>;
}

export function AdminBookingsPage() {
  const { data, error, loading, load } = useLoad("/bookings");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const bookings = (data || []).filter((item) => `${item.bookingCode} ${item.passengerName} ${item.destination}`.toLowerCase().includes(search.toLowerCase()));
  const action = async (id, status) => {
    try { const { data: result } = await api.put(`/bookings/${id}/status`, { status }); setNotice(result.message); load(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  const cancel = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    try { const { data: result } = await api.put(`/bookings/${id}/cancel`); setNotice(result.message); load(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  return <div><PageHead eyebrow="TRIP OPERATIONS" title="Booking management" /><div className="admin-toolbar"><label className="filter-search"><i className="bi bi-search" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, passenger or destination" /></label><span>{bookings.length} bookings</span></div>{notice && <div className="alert alert-info py-2">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}
    <div className="surface-card data-surface table-responsive"><table className="table align-middle"><thead><tr><th>REFERENCE</th><th>TRAVELLER</th><th>JOURNEY</th><th>DEPARTURE</th><th>PASSENGERS</th><th>PAYMENT</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{loading ? <EmptyRow columns={8} message="Loading bookings..." /> : bookings.map((item) => <tr key={item.id}><td><strong>{item.bookingCode}</strong><small className="d-block text-muted">{dateText(item.createdAt)}</small></td><td>{item.passengerName}<small className="d-block text-muted">{item.email}</small></td><td>{item.destination}<small className="d-block text-muted">{item.packageName}</small></td><td>{dateText(item.departureDate)}</td><td>{item.passengerCount}</td><td><StatusBadge status={item.paymentStatus} /></td><td><StatusBadge status={item.status} /></td><td><div className="admin-action-buttons">{item.status === "Pending" && item.paymentStatus === "Paid" && <button className="table-action" onClick={() => action(item.id,"Confirmed")}>Confirm</button>}{item.status === "Confirmed" && <button className="table-action" onClick={() => action(item.id,"Completed")}>Complete</button>}{item.status !== "Cancelled" && item.status !== "Completed" && <button className="table-action text-danger" onClick={() => cancel(item.id)}>Cancel</button>}</div></td></tr>)}{!loading && bookings.length === 0 && <EmptyRow columns={8} />}</tbody></table></div>
  </div>;
}

const emptyDestination = { name:"",country:"India",state:"",description:"",imageUrl:"",startingPrice:"",bestSeason:"October – March",attractions:"",durationDays:5,category:"domestic",rating:4.7 };
export function AdminDestinationsPage() {
  const { data, error, loading, load } = useLoad("/destinations");
  const [form, setForm] = useState(emptyDestination);
  const [editing, setEditing] = useState(null);
  const [image, setImage] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setNotice("");
    const body = fileForm({ ...form, attractions: JSON.stringify(form.attractions.split(",").map((item) => item.trim()).filter(Boolean)) }, image);
    try { const { data: result } = await api.request({ method: editing ? "put" : "post", url: `/destinations${editing ? `/${editing.id}` : ""}`, data: body, headers: { "Content-Type": "multipart/form-data" } }); setNotice(result.message); setForm(emptyDestination); setEditing(null); setImage(null); load(); }
    catch (issue) { setNotice(errorText(issue)); }
    finally { setBusy(false); }
  };
  const edit = (item) => { setEditing(item); setForm({ ...item, startingPrice: item.startingPrice, attractions: (item.attractions || []).join(", ") }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const remove = async (item) => { if (!window.confirm(`Delete ${item.name}? Destinations linked to packages cannot be removed.`)) return; try { const { data: result } = await api.delete(`/destinations/${item.id}`); setNotice(result.message); load(); } catch (issue) { setNotice(errorText(issue)); } };
  const change = (event) => setForm((state) => ({ ...state, [event.target.name]: event.target.value }));
  return <div><PageHead eyebrow="CURATE THE MAP" title="Destinations" /><div className="admin-edit-grid"><form className="surface-card admin-form" onSubmit={save}><div className="surface-heading"><div><span className="eyebrow">{editing ? "UPDATE A PLACE" : "ADD SOMEWHERE NEW"}</span><h2>{editing ? `Edit ${editing.name}` : "Destination details"}</h2></div>{editing && <button className="btn btn-link" type="button" onClick={() => { setEditing(null); setForm(emptyDestination); }}>Cancel</button>}</div>
      <label>Name<input name="name" required value={form.name} onChange={change} /></label><div className="form-two"><label>Country<input name="country" required value={form.country} onChange={change} /></label><label>State / region<input name="state" value={form.state || ""} onChange={change} /></label></div><label>Description<textarea name="description" rows="3" required value={form.description} onChange={change} /></label><div className="form-two"><label>Starting price<input name="startingPrice" type="number" min="0" required value={form.startingPrice} onChange={change} /></label><label>Best season<input name="bestSeason" value={form.bestSeason || ""} onChange={change} /></label></div><div className="form-two"><label>Category<select name="category" value={form.category} onChange={change}><option value="domestic">India</option><option value="international">International</option></select></label><label>Suggested days<input name="durationDays" type="number" min="1" value={form.durationDays} onChange={change} /></label></div><label>Popular attractions <small>(comma separated)</small><input name="attractions" value={form.attractions} onChange={change} /></label><label>Image <small>(JPG, PNG, WebP · 5 MB max)</small><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /></label><button className="btn btn-teal" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Add destination"}</button></form>
      <section className="surface-card admin-list"><div className="surface-heading"><div><span className="eyebrow">YOUR TRAVEL MAP</span><h2>{data?.length || 0} destinations</h2></div></div>{error && <div className="alert alert-warning">{error}</div>}{loading ? <div className="loading-line" /> : <div className="admin-destination-list">{(data || []).map((item) => <div className="admin-destination-row" key={item.id}><img src={assetUrl(item.imageUrl)} alt="" /><span><strong>{item.name}</strong><small>{item.country} · {money(item.startingPrice)}</small></span><button className="table-action" onClick={() => edit(item)}>Edit</button><button className="table-action text-danger" onClick={() => remove(item)}><i className="bi bi-trash" /></button></div>)}</div>}</section></div>{notice && <div className="alert alert-info mt-3">{notice}</div>}</div>;
}

const emptyPackage = { destinationId:"",name:"",imageUrl:"",description:"",pricePerPerson:"",days:5,nights:4,hotelDetails:"",transportationDetails:"",foodDetails:"",sightseeing:"",availableSeats:20,travelStart:"",travelEnd:"",itinerary:"Day 1|Arrival & welcome|Meet your host and settle in.\nDay 2|Discover the highlights|Explore local sights and flavours." };
export function AdminPackagesPage() {
  const { data: packages, error, loading, load } = useLoad("/packages");
  const { data: destinations } = useLoad("/destinations");
  const [form, setForm] = useState(emptyPackage);
  const [editing, setEditing] = useState(null);
  const [image, setImage] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (event) => setForm((state) => ({ ...state, [event.target.name]: event.target.value }));
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setNotice("");
    const itinerary = form.itinerary.split("\n").filter(Boolean).map((line, index) => { const [dayNumber, title, ...details] = line.split("|"); return { dayNumber: Number(dayNumber) || index + 1, title: title?.trim(), details: details.join("|").trim() }; });
    const body = fileForm({ ...form, itinerary: JSON.stringify(itinerary) }, image);
    try { const { data: result } = await api.request({ method: editing ? "put" : "post", url: `/packages${editing ? `/${editing.id}` : ""}`, data: body, headers: { "Content-Type": "multipart/form-data" } }); setNotice(result.message); setForm(emptyPackage); setEditing(null); setImage(null); load(); }
    catch (issue) { setNotice(errorText(issue)); }
    finally { setBusy(false); }
  };
  const edit = async (item) => {
    try { const { data } = await api.get(`/packages/${item.id}`); setEditing(data); setForm({ ...data, travelStart: data.travelStart?.slice(0,10) || "", travelEnd: data.travelEnd?.slice(0,10) || "", itinerary: (data.itinerary || []).map((day) => `${day.dayNumber}|${day.title}|${day.details}`).join("\n") }); window.scrollTo({ top: 0, behavior: "smooth" }); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  const archive = async (item) => { if (!window.confirm(`Archive ${item.name}?`)) return; try { const { data } = await api.delete(`/packages/${item.id}`); setNotice(data.message); load(); } catch (issue) { setNotice(errorText(issue)); } };
  return <div><PageHead eyebrow="MAKE THE JOURNEY" title="Travel packages" /><div className="admin-edit-grid"><form className="surface-card admin-form" onSubmit={save}><div className="surface-heading"><div><span className="eyebrow">{editing ? "UPDATE THIS PACKAGE" : "PUT A TRIP TOGETHER"}</span><h2>{editing ? "Edit package" : "Package details"}</h2></div>{editing && <button className="btn btn-link" type="button" onClick={() => { setEditing(null); setForm(emptyPackage); }}>Cancel</button>}</div>
      <label>Destination<select name="destinationId" required value={form.destinationId} onChange={change}><option value="">Choose destination</option>{(destinations || []).map((item) => <option value={item.id} key={item.id}>{item.name}, {item.country}</option>)}</select></label><label>Package name<input name="name" required value={form.name} onChange={change} /></label><label>Description<textarea name="description" rows="3" required value={form.description} onChange={change} /></label><div className="form-two"><label>Price / person<input name="pricePerPerson" required type="number" min="1" value={form.pricePerPerson} onChange={change} /></label><label>Available seats<input name="availableSeats" required type="number" min="0" value={form.availableSeats} onChange={change} /></label></div><div className="form-two"><label>Days<input name="days" required type="number" min="1" value={form.days} onChange={change} /></label><label>Nights<input name="nights" required type="number" min="0" value={form.nights} onChange={change} /></label></div><div className="form-two"><label>Travel start<input name="travelStart" type="date" value={form.travelStart} onChange={change} /></label><label>Travel end<input name="travelEnd" type="date" value={form.travelEnd} onChange={change} /></label></div><label>Hotel details<input name="hotelDetails" value={form.hotelDetails} onChange={change} /></label><label>Transportation<input name="transportationDetails" value={form.transportationDetails} onChange={change} /></label><label>Food details<input name="foodDetails" value={form.foodDetails} onChange={change} /></label><label>Sightseeing<textarea name="sightseeing" rows="2" value={form.sightseeing} onChange={change} /></label><label>Itinerary <small>(one day per line: day|title|details)</small><textarea name="itinerary" rows="4" value={form.itinerary} onChange={change} /></label><label>Package image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /></label><button className="btn btn-teal" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Add package"}</button></form>
      <section className="surface-card admin-list"><div className="surface-heading"><div><span className="eyebrow">READY TO GO</span><h2>{packages?.length || 0} packages</h2></div></div>{error && <div className="alert alert-warning">{error}</div>}{loading ? <div className="loading-line" /> : (packages || []).map((item) => <div className="package-admin-row" key={item.id}><span><strong>{item.name}</strong><small>{item.destination} · {money(item.pricePerPerson)} / person · {item.availableSeats} seats</small></span><button className="table-action" onClick={() => edit(item)}>Edit</button><button className="table-action text-danger" onClick={() => archive(item)}>Archive</button></div>)}</section></div>{notice && <div className="alert alert-info mt-3">{notice}</div>}</div>;
}

export function AdminPassengersPage() {
  const [search, setSearch] = useState("");
  const { data, error, loading, load } = useLoad(`/passengers?search=${encodeURIComponent(search)}`);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ fullName:"",username:"",email:"",phone:"",password:"" });
  const [busy, setBusy] = useState(false);
  const addPassenger = async (event) => {
    event.preventDefault(); setBusy(true); setNotice("");
    try { const { data: result } = await api.post("/passengers", form); setNotice(result.message); setForm({ fullName:"",username:"",email:"",phone:"",password:"" }); load(); }
    catch (issue) { setNotice(errorText(issue)); }
    finally { setBusy(false); }
  };
  const toggle = async (item) => {
    try { const { data: result } = await api.put(`/passengers/${item.id}`, { isActive: !item.isActive }); setNotice(result.message); load(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  return <div><PageHead eyebrow="PEOPLE MAKE THE JOURNEY" title="Passenger management" /><form className="surface-card passenger-create-form" onSubmit={addPassenger}><div className="surface-heading"><div><span className="eyebrow">WELCOME SOMEONE NEW</span><h2>Add a passenger</h2></div></div><div className="passenger-create-grid"><label>Full name<input required value={form.fullName} onChange={(event) => setForm({ ...form, fullName:event.target.value })} /></label><label>Username<input required value={form.username} onChange={(event) => setForm({ ...form, username:event.target.value })} /></label><label>Email<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email:event.target.value })} /></label><label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone:event.target.value })} /></label><label>Temporary password<input type="password" minLength="8" required value={form.password} onChange={(event) => setForm({ ...form, password:event.target.value })} /></label><button className="btn btn-teal align-self-end" disabled={busy}>{busy ? "Creating..." : "Add passenger"}</button></div></form><div className="admin-toolbar"><label className="filter-search"><i className="bi bi-search" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, username or email" /></label><span>{data?.length || 0} passengers</span></div>{notice && <div className="alert alert-info">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}
    <div className="surface-card data-surface table-responsive"><table className="table align-middle"><thead><tr><th>PASSENGER</th><th>USERNAME</th><th>PHONE</th><th>JOINED</th><th>ACCOUNT</th><th>ACTIONS</th></tr></thead><tbody>{loading ? <EmptyRow columns={6} message="Loading passengers..." /> : (data || []).map((item) => <tr key={item.id}><td><strong>{item.fullName}</strong><small className="d-block text-muted">{item.email}</small></td><td>{item.username}</td><td>{item.phone || "—"}</td><td>{dateText(item.createdAt)}</td><td><span className={`status-badge ${item.isActive ? "status-confirmed" : "status-cancelled"}`}>{item.isActive ? "Active" : "Deactivated"}</span></td><td><button className={`table-action ${item.isActive ? "text-danger" : ""}`} onClick={() => toggle(item)}>{item.isActive ? "Deactivate" : "Reactivate"}</button><button className="table-action ms-2" onClick={async () => { try { const { data: detail } = await api.get(`/passengers/${item.id}`); window.alert(`${detail.fullName}\n${detail.email}\n${detail.bookings.length} bookings`); } catch (issue) { setNotice(errorText(issue)); } }}>Booking history</button></td></tr>)}{!loading && !data?.length && <EmptyRow columns={6} />}</tbody></table></div></div>;
}

export function AdminDocumentsPage() {
  const { data: tickets, error: ticketError } = useLoad("/tickets");
  const { data: receipts, error: receiptError } = useLoad("/receipts");
  const { data: payments, error: paymentError } = useLoad("/payments");
  const [term, setTerm] = useState("");
  const filteredTickets = (tickets || []).filter((item) => `${item.ticketNumber} ${item.bookingCode} ${item.passengerName}`.toLowerCase().includes(term.toLowerCase()));
  const filteredReceipts = (receipts || []).filter((item) => `${item.receiptNumber} ${item.bookingCode} ${item.passengerName}`.toLowerCase().includes(term.toLowerCase()));
  const download = async (url, filename) => {
    try { const { data } = await api.get(url, { responseType: "blob" }); const link = document.createElement("a"); const objectUrl = URL.createObjectURL(data); link.href = objectUrl; link.download = filename; link.click(); URL.revokeObjectURL(objectUrl); }
    catch (issue) { window.alert(errorText(issue)); }
  };
  return <div><PageHead eyebrow="DOCUMENTS & PAYMENTS" title="Tickets and receipts" /><div className="admin-toolbar"><label className="filter-search"><i className="bi bi-search" /><input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search ticket, receipt or booking ID" /></label></div>
    <section className="surface-card data-surface mb-4"><div className="surface-heading"><div><span className="eyebrow">ALL PAYMENT ATTEMPTS</span><h2>Transactions</h2></div><span>{payments?.length || 0}</span></div>{paymentError && <div className="alert alert-warning">{paymentError}</div>}<div className="table-responsive"><table className="table align-middle"><thead><tr><th>TRANSACTION</th><th>BOOKING</th><th>AMOUNT</th><th>METHOD</th><th>STATUS</th><th>PROCESSED</th></tr></thead><tbody>{(payments || []).filter((item) => `${item.transactionId} ${item.bookingCode}`.toLowerCase().includes(term.toLowerCase())).map((item) => <tr key={item.id}><td>{item.transactionId}</td><td>{item.bookingCode}</td><td>{money(item.amount)}</td><td>{item.method}</td><td><StatusBadge status={item.status} /></td><td>{dateText(item.processedAt)}</td></tr>)}{!payments?.length && <EmptyRow columns={6} />}</tbody></table></div></section>
    <section className="surface-card data-surface mb-4"><div className="surface-heading"><div><span className="eyebrow">CONFIRMED TRIPS</span><h2>Tickets</h2></div><span>{filteredTickets.length}</span></div>{ticketError && <div className="alert alert-warning">{ticketError}</div>}<div className="table-responsive"><table className="table align-middle"><thead><tr><th>TICKET</th><th>BOOKING</th><th>PASSENGER</th><th>DESTINATION</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{filteredTickets.map((item) => <tr key={item.id}><td>{item.ticketNumber}</td><td>{item.bookingCode}</td><td>{item.passengerName}</td><td>{item.destination}</td><td><StatusBadge status={item.status} /></td><td><button className="table-action" onClick={() => download(`/tickets/${item.id}/pdf`, `${item.ticketNumber}.pdf`)}>Download PDF</button></td></tr>)}{!filteredTickets.length && <EmptyRow columns={6} />}</tbody></table></div></section>
    <section className="surface-card data-surface"><div className="surface-heading"><div><span className="eyebrow">SUCCESSFUL PAYMENTS ONLY</span><h2>Receipts</h2></div><span>{filteredReceipts.length}</span></div>{receiptError && <div className="alert alert-warning">{receiptError}</div>}<div className="table-responsive"><table className="table align-middle"><thead><tr><th>RECEIPT</th><th>TRANSACTION</th><th>BOOKING</th><th>PASSENGER</th><th>AMOUNT</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{filteredReceipts.map((item) => <tr key={item.id}><td>{item.receiptNumber}</td><td>{item.transactionId}</td><td>{item.bookingCode}</td><td>{item.passengerName}</td><td>{money(item.amount)}</td><td><StatusBadge status={item.paymentStatus} /></td><td><button className="table-action" onClick={() => download(`/receipts/${item.id}/pdf`, `${item.receiptNumber}.pdf`)}>Download PDF</button></td></tr>)}{!filteredReceipts.length && <EmptyRow columns={7} />}</tbody></table></div></section>
  </div>;
}

export function AdminModerationPage() {
  const { data, error, loading, load } = useLoad("/admin/moderation");
  const [notice, setNotice] = useState("");
  const moderate = async (kind, id, isApproved) => {
    try { const { data: result } = await api.put(`/admin/${kind}/${id}`, { isApproved }); setNotice(result.message); load(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  const remove = async (id) => {
    if (!window.confirm("Permanently delete this story?")) return;
    try { const { data: result } = await api.delete(`/admin/stories/${id}`); setNotice(result.message); load(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  return <div><PageHead eyebrow="COMMUNITY CARE" title="Reviews & stories" />{notice && <div className="alert alert-info">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}{loading && <div className="loading-line" />}
    <section className="surface-card moderation-section"><div className="surface-heading"><div><span className="eyebrow">TRAVELER VOICES</span><h2>Reviews</h2></div></div>{data?.reviews?.map((item) => <article className="moderation-row" key={`review-${item.id}`}><div><div className="rating"><i className="bi bi-star-fill" /> {item.rating} <strong>{item.title}</strong></div><p>{item.body}</p><small>{item.author} · {item.destination} · {dateText(item.createdAt)}</small></div><div><StatusBadge status={item.isApproved ? "Confirmed" : "Pending"} /><button className="table-action ms-2" onClick={() => moderate("reviews",item.id,!item.isApproved)}>{item.isApproved ? "Hide" : "Approve"}</button><button className="table-action text-danger" onClick={() => api.delete(`/admin/reviews/${item.id}`).then(() => load()).catch((issue) => setNotice(errorText(issue)))}>Delete</button></div></article>)}</section>
    <section className="surface-card moderation-section mt-4"><div className="surface-heading"><div><span className="eyebrow">POSTCARDS FROM SOMEWHERE</span><h2>Travel stories</h2></div></div>{data?.stories?.map((item) => <article className="moderation-row" key={`story-${item.id}`}><img className="moderation-image" src={assetUrl(item.imageUrl)} alt="" /><div className="moderation-copy"><strong>{item.author} · {item.destination || "Somewhere lovely"}</strong><p>{item.caption}</p><small>{dateText(item.createdAt)}</small></div><div><StatusBadge status={item.isApproved ? "Confirmed" : "Pending"} /><button className="table-action ms-2" onClick={() => moderate("stories",item.id,!item.isApproved)}>{item.isApproved ? "Hide" : "Approve"}</button><button className="table-action text-danger" onClick={() => remove(item.id)}>Delete</button></div></article>)}</section>
  </div>;
}

export function AdminReportsPage() {
  const { data, error, loading } = useLoad("/admin/reports");
  const [tab, setTab] = useState("bookings");
  const rows = data?.bookings || [];
  const exportCsv = () => {
    const columns = ["booking_code","passenger_name","destination","package","departure_date","total_amount","status","payment_status"];
    const csv = [columns.join(","), ...rows.map((row) => columns.map((key) => `"${String(row[key] ?? "").replaceAll('"','""')}"`).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `travelnav-bookings-${new Date().toISOString().slice(0,10)}.csv`; link.click(); URL.revokeObjectURL(url);
  };
  const revenue = useMemo(() => (data?.monthlyRevenue || []).map((row) => ({ ...row, month: row.month?.slice(5) })), [data]);
  return <div><PageHead eyebrow="SEE THE WHOLE PICTURE" title="Travel reports" action={<button className="btn btn-teal" onClick={exportCsv} disabled={!rows.length}><i className="bi bi-download me-2" />Export bookings CSV</button>} />{error && <div className="alert alert-warning">{error}</div>}
    <div className="report-tabs"><button className={tab === "bookings" ? "active" : ""} onClick={() => setTab("bookings")}>Bookings</button><button className={tab === "revenue" ? "active" : ""} onClick={() => setTab("revenue")}>Revenue</button></div>
    {tab === "revenue" ? <section className="surface-card chart-card"><div className="surface-heading"><div><span className="eyebrow">PAID DEMO TRANSACTIONS</span><h2>Monthly revenue</h2></div></div><div className="chart-area">{revenue.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={revenue}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8eef2" /><XAxis dataKey="month" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip formatter={(value) => money(value)} /><Line dataKey="revenue" stroke="#148f8b" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer> : <div className="chart-empty">{loading ? "Loading revenue..." : "Revenue will appear here after successful demo payments."}</div>}</div></section>
      : <section className="surface-card data-surface table-responsive"><table className="table align-middle"><thead><tr><th>BOOKING</th><th>PASSENGER</th><th>DESTINATION</th><th>PACKAGE</th><th>DEPARTURE</th><th>AMOUNT</th><th>BOOKING STATUS</th><th>PAYMENT</th></tr></thead><tbody>{loading ? <EmptyRow columns={8} message="Loading report..." /> : rows.map((row) => <tr key={row.booking_code}><td>{row.booking_code}</td><td>{row.passenger_name}</td><td>{row.destination}</td><td>{row.package}</td><td>{dateText(row.departure_date)}</td><td>{money(row.total_amount)}</td><td><StatusBadge status={row.status} /></td><td><StatusBadge status={row.payment_status} /></td></tr>)}{!loading && !rows.length && <EmptyRow columns={8} />}</tbody></table></section>}
  </div>;
}
