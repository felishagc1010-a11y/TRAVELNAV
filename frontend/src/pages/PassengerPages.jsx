import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { assetUrl } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const errorText = (error) => error.response?.data?.message || "We couldn't complete that request. Please try again.";
const dateText = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" }) : "—";
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const useLoad = (url) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const reload = () => { setLoading(true); api.get(url).then(({ data: value }) => { setData(value); setError(""); }).catch((issue) => setError(errorText(issue))).finally(() => setLoading(false)); };
  useEffect(() => { reload(); }, [url]);
  return { data, error, loading, reload, setData };
};
const PageHead = ({ eyebrow, title, action }) => <div className="workspace-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>{action}</div>;
const StatusBadge = ({ status }) => <span className={`status-badge status-${String(status || "").toLowerCase()}`}>{status}</span>;

export function PassengerDashboard() {
  const { user } = useAuth();
  const { data, error, loading } = useLoad("/passenger/dashboard");
  return <div><PageHead eyebrow="YOUR TRAVEL SPACE" title={`Good to see you, ${user?.fullName?.split(" ")[0] || "traveller"}.`} action={<Link className="btn btn-teal" to="/destinations">Find your next trip <i className="bi bi-arrow-up-right ms-1" /></Link>} />
    <p className="workspace-subtitle">A little space for all the places you’ve been — and the ones still to come.</p>
    {error && <div className="alert alert-warning">{error}</div>}
    <div className="stats-grid passenger-stats">{[["Your bookings",data?.totalBookings,"bi-suitcase","/passenger/bookings"],["Upcoming trips",data?.upcomingTripCount,"bi-airplane","/passenger/bookings"],["Journeys completed",data?.completedTrips,"bi-check2-circle","/passenger/bookings"],["Saved places",data?.wishlistCount,"bi-heart","/passenger/wishlist"]].map(([label,value,icon,to]) => <Link className="stat-card" to={to} key={label}><span className="stat-icon"><i className={`bi ${icon}`} /></span><span className="stat-label">{label}</span><strong>{loading ? "—" : value || 0}</strong><i className="bi bi-arrow-up-right stat-arrow" /></Link>)}</div>
    <div className="dashboard-columns"><section className="surface-card"><div className="surface-heading"><div><span className="eyebrow">MARK YOUR CALENDAR</span><h2>Coming up next</h2></div><Link className="text-link" to="/passenger/bookings">All bookings <i className="bi bi-arrow-right" /></Link></div>
      {data?.upcomingTrips?.length ? data.upcomingTrips.map((trip) => <Link to={`/passenger/bookings/${trip.id}`} className="trip-row" key={trip.id}><span className="trip-date"><strong>{new Date(`${String(trip.departureDate).slice(0, 10)}T00:00:00`).toLocaleDateString("en", { day: "2-digit" })}</strong><small>{new Date(`${String(trip.departureDate).slice(0, 10)}T00:00:00`).toLocaleDateString("en", { month: "short" })}</small></span><span className="trip-info"><strong>{trip.destination}</strong><small>{trip.packageName} · {trip.bookingCode}</small></span><StatusBadge status={trip.status} /><i className="bi bi-chevron-right" /></Link>) : <div className="inline-empty"><i className="bi bi-sun" /><p>Your next adventure is waiting to happen.</p><Link to="/packages">Explore our packages</Link></div>}
    </section>
    <section className="surface-card"><div className="surface-heading"><div><span className="eyebrow">A GENTLE NUDGE</span><h2>Little updates</h2></div><i className="bi bi-bell text-teal fs-4" /></div>
      {data?.notifications?.length ? data.notifications.map((item) => <div className="notification-row" key={item.id}><span className="notification-dot" /><div><strong>{item.title}</strong><p>{item.message}</p><small>{dateText(item.createdAt)}</small></div></div>) : <div className="inline-empty"><i className="bi bi-bell" /><p>It’s wonderfully quiet here.</p></div>}
    </section></div>
    <div className="dashboard-callout"><div><span className="eyebrow">THE GOOD KIND OF DAYDREAMING</span><h2>Somewhere new<br />is calling.</h2><p>Browse places you haven’t been yet. You might find one that feels like yours.</p><Link className="btn btn-light" to="/destinations">Find your somewhere <i className="bi bi-arrow-up-right ms-2" /></Link></div><img src="https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=1200&q=85" alt="A mountain lake at golden hour" /></div>
  </div>;
}

export function BookingsPage() {
  const { data, error, loading, reload } = useLoad("/bookings");
  const [notice, setNotice] = useState("");
  const cancel = async (event, booking) => {
    event.preventDefault();
    if (!window.confirm(`Cancel booking ${booking.bookingCode}?`)) return;
    try { const { data: response } = await api.put(`/bookings/${booking.id}/cancel`); setNotice(response.message); reload(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  const list = data || [];
  return <div><PageHead eyebrow="YOUR JOURNEYS" title="My bookings" action={<Link className="btn btn-teal" to="/packages">Plan a new trip <i className="bi bi-plus-lg ms-1" /></Link>} />
    {notice && <div className="alert alert-info py-2">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}
    {loading ? <div className="loading-line" /> : list.length ? <div className="table-responsive surface-card data-surface"><table className="table align-middle"><thead><tr><th>TRIP</th><th>TRAVEL DATES</th><th>TRAVELLERS</th><th>BOOKING</th><th>PAYMENT</th><th>AMOUNT</th><th /></tr></thead><tbody>{list.map((booking) => <tr key={booking.id}><td><strong>{booking.destination}</strong><small className="d-block text-muted">{booking.packageName}</small><small className="text-muted">{booking.bookingCode}</small></td><td>{dateText(booking.departureDate)}<small className="d-block text-muted">to {dateText(booking.returnDate)}</small></td><td>{booking.passengerCount}</td><td><StatusBadge status={booking.status} /></td><td><StatusBadge status={booking.paymentStatus} /></td><td>{money(booking.totalAmount)}</td><td><div className="d-flex gap-2"><Link className="table-action" to={`/passenger/bookings/${booking.id}`}>Details</Link>{booking.status !== "Cancelled" && booking.status !== "Completed" && <button className="table-action text-danger" onClick={(event) => cancel(event, booking)}>Cancel</button>}</div></td></tr>)}</tbody></table></div> : <div className="empty-state"><i className="bi bi-suitcase" /><h2>No bookings yet.</h2><p>There’s a whole world ready to be explored.</p><Link className="btn btn-teal" to="/packages">Discover a trip</Link></div>}
  </div>;
}

export function BookingPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad(`/bookings/${id}`);
  const [notice, setNotice] = useState("");
  const [paying, setPaying] = useState(false);
  const cancel = async () => {
    if (!window.confirm("Cancel this booking?")) return;
    try { const { data: response } = await api.put(`/bookings/${id}/cancel`); setNotice(response.message); reload(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  const retryPayment = async () => {
    setPaying(true); setNotice("");
    try { const { data: result } = await api.post("/payments", { bookingId: Number(id), method: "TRAVELNAV demo checkout", outcome: "success" }); setNotice(result.message); reload(); }
    catch (issue) { setNotice(errorText(issue)); }
    finally { setPaying(false); }
  };
  if (loading) return <div><PageHead eyebrow="BOOKING" title="Loading journey..." /><div className="loading-line" /></div>;
  if (error) return <div><PageHead eyebrow="BOOKING" title="Journey details" /><div className="alert alert-warning">{error}</div></div>;
  return <div><PageHead eyebrow={data.bookingCode} title={data.destination} action={<Link className="btn btn-outline-navy" to="/passenger/bookings"><i className="bi bi-arrow-left me-2" />All bookings</Link>} />
    {notice && <div className="alert alert-info">{notice}</div>}<div className="surface-card booking-detail-card"><div className="booking-detail-top"><div><span className="eyebrow">YOUR TRIP</span><h2>{data.packageName}</h2><p>{data.country}</p></div><StatusBadge status={data.status} /></div>    <div className="booking-detail-grid">{[["Booking ID",data.bookingCode],["Lead traveller",data.passengerName],["Email",data.email],["Mobile",data.phone],["Departure",dateText(data.departureDate)],["Return",dateText(data.returnDate)],["Travellers",`${data.adults} adults · ${data.children} children`],["Total",money(data.totalAmount)],["Payment",data.paymentStatus]].map(([label,value]) => <span key={label}><small>{label}</small><strong>{value}</strong></span>)}</div>{data.specialRequirements && <p className="mt-4"><strong>Special requests: </strong>{data.specialRequirements}</p>}<div className="booking-detail-actions">{data.status === "Confirmed" && <Link className="btn btn-teal" to="/passenger/tickets">View your ticket <i className="bi bi-arrow-right ms-2" /></Link>}{data.status === "Pending" && data.paymentStatus !== "Paid" && <button className="btn btn-teal" disabled={paying} onClick={retryPayment}>{paying ? "Processing demo payment..." : "Complete demo payment"} <i className="bi bi-arrow-right ms-2" /></button>}{data.status === "Pending" && <button className="btn btn-outline-navy text-danger" onClick={cancel}>Cancel booking</button>}</div></div>
  </div>;
}

export function PaymentsPage() {
  const { data, error, loading } = useLoad("/payments");
  return <div><PageHead eyebrow="YOUR TRANSACTION HISTORY" title="Payments" action={<Link className="btn btn-outline-navy" to="/passenger/receipts">View receipts <i className="bi bi-arrow-right ms-1" /></Link>} /><p className="workspace-subtitle">A transparent record of demo payment attempts and their status.</p>{error && <div className="alert alert-warning">{error}</div>}
    {loading ? <div className="loading-line" /> : data?.length ? <div className="surface-card data-surface table-responsive"><table className="table align-middle"><thead><tr><th>TRANSACTION</th><th>BOOKING</th><th>AMOUNT</th><th>METHOD</th><th>STATUS</th><th>DATE</th></tr></thead><tbody>{data.map((payment) => <tr key={payment.id}><td><strong>{payment.transactionId}</strong></td><td><Link to={`/passenger/bookings/${payment.bookingId}`}>{payment.bookingCode}</Link></td><td>{money(payment.amount)}</td><td>{payment.method}</td><td><StatusBadge status={payment.status} /></td><td>{dateText(payment.processedAt)}</td></tr>)}</tbody></table></div> : <div className="empty-state"><i className="bi bi-credit-card" /><h2>No transactions to show.</h2><p>Payment attempts will appear here with their latest status.</p></div>}
  </div>;
}

export function TicketsPage() {
  const { data, error, loading } = useLoad("/tickets");
  return <div><PageHead eyebrow="READY TO GO" title="My tickets" /><p className="workspace-subtitle">Your confirmed journeys, ready when you are.</p>{error && <div className="alert alert-warning">{error}</div>}
    {loading ? <div className="loading-line" /> : data?.length ? <div className="document-list">{data.map((ticket) => <div className="document-row" key={ticket.id}><span className="document-icon"><i className="bi bi-ticket-perforated" /></span><span className="document-main"><strong>{ticket.destination}, {ticket.country}</strong><small>{ticket.ticketNumber} · {ticket.packageName} · {dateText(ticket.departureDate)}</small></span><StatusBadge status={ticket.status} /><Link className="btn btn-teal btn-sm" to={`/passenger/tickets/${ticket.id}`}>View ticket <i className="bi bi-arrow-right ms-1" /></Link></div>)}</div> : <div className="empty-state"><i className="bi bi-ticket-perforated" /><h2>Your ticket will find its way here.</h2><p>Tickets are created once a booking is confirmed after successful payment.</p><Link to="/passenger/bookings">View my bookings</Link></div>}</div>;
}

export function TicketDetailPage() {
  const { id } = useParams();
  const { data, error, loading } = useLoad(`/tickets/${id}`);
  const [downloadError, setDownloadError] = useState("");
  const download = async () => {
    try { const response = await api.get(`/tickets/${id}/pdf`, { responseType: "blob" }); saveBlob(response.data, `travelnav-ticket-${data.ticketNumber}.pdf`); }
    catch (issue) { setDownloadError(errorText(issue)); }
  };
  const share = async () => {
    const url = `${window.location.origin}/tickets/verify/${data.verificationToken}`;
    if (navigator.share) await navigator.share({ title: "My TRAVELNAV ticket", text: `My trip to ${data.destination}`, url });
    else { await navigator.clipboard.writeText(url); setDownloadError("Ticket verification link copied to clipboard."); }
  };
  useEffect(() => { if (data) document.title = `Ticket ${data.ticketNumber} · TRAVELNAV`; return () => { document.title = "TRAVELNAV — Find your somewhere"; }; }, [data]);
  if (loading) return <div><PageHead eyebrow="YOUR TICKET" title="Getting things ready..." /><div className="loading-line" /></div>;
  if (error) return <div><PageHead eyebrow="YOUR TICKET" title="Ticket details" /><div className="alert alert-warning">{error}</div></div>;
  return <div><PageHead eyebrow="CONFIRMED & READY" title="Your travel ticket" action={<Link className="btn btn-outline-navy no-print" to="/passenger/tickets"><i className="bi bi-arrow-left me-2" />All tickets</Link>} />
    {downloadError && <div className="alert alert-info no-print">{downloadError}</div>}
    <article className="print-document ticket-paper"><div className="ticket-top"><div className="document-logo"><span className="brand-mark"><i className="bi bi-compass-fill" /></span>TRAVEL<span>NAV</span></div><span className="ticket-stamp"><i className="bi bi-patch-check-fill" /> CONFIRMED</span></div>
      <div className="ticket-title"><span>YOUR JOURNEY IS WAITING</span><h2>{data.destination}, {data.country}</h2><p>{data.packageName}</p></div>
      <div className="ticket-route"><span><small>DEPARTURE</small><strong>{dateText(data.departureDate)}</strong></span><i className="bi bi-airplane" /><span><small>RETURN</small><strong>{dateText(data.returnDate)}</strong></span></div>
      <div className="ticket-fields">{[["Ticket number",data.ticketNumber],["Booking reference",data.bookingCode],["Lead traveller",data.passengerName],["Email",data.email],["Phone",data.phone],["Passengers",data.passengerCount],["Ticket status",data.status],["Issued",dateText(data.issuedAt)]].map(([label,value]) => <span key={label}><small>{label}</small><strong>{value}</strong></span>)}</div>
      <div className="ticket-qr"><img src={data.qrCode} alt="Secure ticket verification QR code" /><span><strong>YOUR TICKET, VERIFIED.</strong><small>Scan to check ticket validity.<br />Keep this with you while travelling.</small></span></div>
      <div className="ticket-bottom"><span>TRAVELNAV · TRAVEL A LITTLE FURTHER</span><span>Valid only while booking is confirmed</span></div>
    </article>
    <div className="document-actions no-print"><button className="btn btn-teal" onClick={() => window.print()}><i className="bi bi-printer me-2" />Print ticket</button><button className="btn btn-outline-navy" onClick={download}><i className="bi bi-download me-2" />Download PDF</button><button className="btn btn-outline-navy" onClick={share}><i className="bi bi-share me-2" />Share ticket</button></div>
  </div>;
}

export function ReceiptsPage() {
  const { data, error, loading } = useLoad("/receipts");
  return <div><PageHead eyebrow="EVERYTHING IN ITS PLACE" title="My receipts" /><p className="workspace-subtitle">A clear record of every successful demo payment.</p>{error && <div className="alert alert-warning">{error}</div>}
    {loading ? <div className="loading-line" /> : data?.length ? <div className="document-list">{data.map((receipt) => <div className="document-row" key={receipt.id}><span className="document-icon receipt-icon"><i className="bi bi-receipt" /></span><span className="document-main"><strong>{receipt.destination}, {receipt.country}</strong><small>{receipt.receiptNumber} · {receipt.transactionId} · {dateText(receipt.paymentDate)}</small></span><strong>{money(receipt.amount)}</strong><StatusBadge status={receipt.paymentStatus} /><Link className="btn btn-teal btn-sm" to={`/passenger/receipts/${receipt.id}`}>View receipt <i className="bi bi-arrow-right ms-1" /></Link></div>)}</div> : <div className="empty-state"><i className="bi bi-receipt" /><h2>No paid receipts yet.</h2><p>Receipts are generated only after a successful payment.</p></div>}</div>;
}

export function ReceiptDetailPage() {
  const { id } = useParams();
  const { data, error, loading } = useLoad(`/receipts/${id}`);
  const [downloadError, setDownloadError] = useState("");
  const download = async () => {
    try { const response = await api.get(`/receipts/${id}/pdf`, { responseType: "blob" }); saveBlob(response.data, `travelnav-receipt-${data.receiptNumber}.pdf`); }
    catch (issue) { setDownloadError(errorText(issue)); }
  };
  useEffect(() => { if (data) document.title = `Receipt ${data.receiptNumber} · TRAVELNAV`; return () => { document.title = "TRAVELNAV — Find your somewhere"; }; }, [data]);
  if (loading) return <div><PageHead eyebrow="PAYMENT RECEIPT" title="Loading receipt..." /><div className="loading-line" /></div>;
  if (error) return <div><PageHead eyebrow="PAYMENT RECEIPT" title="Receipt details" /><div className="alert alert-warning">{error}</div></div>;
  return <div><PageHead eyebrow="PAYMENT RECEIVED" title="Your receipt" action={<Link className="btn btn-outline-navy no-print" to="/passenger/receipts"><i className="bi bi-arrow-left me-2" />All receipts</Link>} />
    {downloadError && <div className="alert alert-info no-print">{downloadError}</div>}
    <article className="print-document receipt-paper"><div className="receipt-head"><div className="document-logo"><span className="brand-mark"><i className="bi bi-compass-fill" /></span>TRAVEL<span>NAV</span></div><div><span className="eyebrow">PAYMENT RECEIPT</span><h2>{data.receiptNumber}</h2></div></div><div className="receipt-thanks"><i className="bi bi-check-circle-fill" /><div><strong>Payment received. Thank you.</strong><small>This receipt confirms your TRAVELNAV demo payment.</small></div></div>
      <div className="receipt-details"><div><span className="eyebrow">PAID BY</span><strong>{data.passengerName}</strong><span>{data.email}</span><span>{data.destination}, {data.country}</span></div><div><span className="eyebrow">PAYMENT DETAILS</span><strong>Transaction {data.transactionId}</strong><span>{data.paymentMethod} · {dateText(data.paymentDate)}</span><StatusBadge status={data.paymentStatus} /></div></div>
      <div className="receipt-line"><span>Booking reference</span><strong>{data.bookingCode}</strong></div><div className="receipt-line"><span>Journey</span><strong>{data.packageName}</strong></div><div className="receipt-line"><span>Travel dates</span><strong>{dateText(data.departureDate)} – {dateText(data.returnDate)}</strong></div><div className="receipt-line"><span>Travellers</span><strong>{data.passengerCount}</strong></div><div className="receipt-line"><span>Price per person</span><strong>{money(data.pricePerPerson)}</strong></div><div className="receipt-total"><span>Total paid</span><strong>{money(data.amount)}</strong></div>
      <div className="receipt-footnote">TRAVELNAV demo payment system · No real payment was collected.<br />For your records, retain this receipt with your booking reference.</div>
    </article>
    <div className="document-actions no-print"><button className="btn btn-teal" onClick={() => window.print()}><i className="bi bi-printer me-2" />Print receipt</button><button className="btn btn-outline-navy" onClick={download}><i className="bi bi-download me-2" />Download PDF</button><button className="btn btn-outline-navy" onClick={async () => { await navigator.clipboard.writeText(window.location.href); setDownloadError("Receipt link copied to clipboard."); }}><i className="bi bi-share me-2" />Copy receipt link</button></div>
  </div>;
}

export function WishlistPage() {
  const { data, error, loading, reload } = useLoad("/wishlist");
  const [notice, setNotice] = useState("");
  const remove = async (id) => {
    try { await api.delete(`/wishlist/${id}`); setNotice("Removed from your wishlist."); reload(); }
    catch (issue) { setNotice(errorText(issue)); }
  };
  return <div><PageHead eyebrow="KEEP A LITTLE DAYDREAM CLOSE" title="Your wishlist" action={<Link className="btn btn-teal" to="/destinations">Find more places <i className="bi bi-arrow-up-right ms-1" /></Link>} />{notice && <div className="alert alert-info">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}
    {loading ? <div className="loading-line" /> : data?.length ? <div className="destination-grid">{data.map((item) => item.destinationId ? <article className="destination-card" key={item.id}><Link to={`/destinations/${item.destinationId}`}><img src={assetUrl(item.imageUrl)} alt={item.destination} /></Link><div className="destination-card-body"><h3><Link to={`/destinations/${item.destinationId}`}>{item.destination}, {item.country}</Link></h3><div className="card-bottom"><span>From <strong>{money(item.startingPrice)}</strong></span><button className="icon-button" onClick={() => remove(item.id)} aria-label="Remove from wishlist"><i className="bi bi-trash" /></button></div></div></article> : <article className="destination-card package-wish" key={item.id}><div className="destination-card-body"><span className="eyebrow">SAVED PACKAGE</span><h3>{item.packageName}</h3><strong>{money(item.pricePerPerson)}</strong><div className="card-bottom"><Link to="/packages">Explore packages</Link><button className="icon-button" onClick={() => remove(item.id)} aria-label="Remove from wishlist"><i className="bi bi-trash" /></button></div></div></article>)}</div> : <div className="empty-state"><i className="bi bi-heart" /><h2>A lovely place to start.</h2><p>Save a destination or package and it’ll be right here.</p><Link className="btn btn-teal" to="/destinations">Browse destinations</Link></div>}</div>;
}

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ fullName: "", phone: "" });
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "" });
  const [image, setImage] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get("/auth/profile").then(({ data }) => { setForm({ fullName: data.fullName, phone: data.phone || "" }); setUser(data); }).catch((issue) => setError(errorText(issue))); }, [setUser]);
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const body = new FormData(); body.append("fullName", form.fullName); body.append("phone", form.phone); if (image) body.append("image", image);
      const { data } = await api.put("/auth/profile", body, { headers: { "Content-Type": "multipart/form-data" } });
      setUser((previous) => ({ ...previous, ...data.user })); setNotice(data.message); setImage(null);
    } catch (issue) { setError(errorText(issue)); }
    finally { setBusy(false); }
  };
  const changePassword = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { const { data } = await api.put("/auth/change-password", password); setNotice(data.message); setPassword({ currentPassword: "", newPassword: "" }); }
    catch (issue) { setError(errorText(issue)); }
    finally { setBusy(false); }
  };
  return <div><PageHead eyebrow="A LITTLE ABOUT YOU" title="Your profile" />{notice && <div className="alert alert-success">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}
    <div className="profile-layout"><section className="surface-card"><div className="profile-card-top"><span className="profile-avatar">{user?.profileImage ? <img src={assetUrl(user.profileImage)} alt="" /> : user?.fullName?.slice(0, 1)}</span><div><strong>{user?.fullName}</strong><small>{user?.email}</small></div></div><form onSubmit={save} className="profile-form"><label>Full name<input required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label><label>Username<input value={user?.username || ""} readOnly /></label><label>Email<input value={user?.email || ""} readOnly /></label><label>Mobile number<input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>Profile picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /><small>JPG, PNG or WebP · 5 MB maximum</small></label><button className="btn btn-teal" disabled={busy}>Save profile</button></form></section>
      <section className="surface-card"><span className="eyebrow">KEEP YOUR ACCOUNT YOURS</span><h2>Change password</h2><form onSubmit={changePassword} className="profile-form"><label>Current password<input type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} /></label><label>New password <small>(at least 8 characters)</small><input type="password" autoComplete="new-password" minLength="8" required value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} /></label><button className="btn btn-outline-navy" disabled={busy}>Update password</button></form><hr /><p className="text-muted small">Password changes are protected by your current password and securely hashed before storage.</p></section></div>
  </div>;
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}
