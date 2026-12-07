import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const passengerLinks = [
  ["Overview", "/passenger/dashboard", "bi-grid-1x2"], ["My bookings", "/passenger/bookings", "bi-suitcase"], ["Payments", "/passenger/payments", "bi-credit-card"], ["My tickets", "/passenger/tickets", "bi-ticket-perforated"], ["My receipts", "/passenger/receipts", "bi-receipt"], ["Wishlist", "/passenger/wishlist", "bi-heart"], ["Travel stories", "/stories", "bi-camera"], ["My profile", "/passenger/profile", "bi-person"]
];
const adminLinks = [
  ["Overview", "/admin/dashboard", "bi-grid-1x2"], ["Bookings", "/admin/bookings", "bi-calendar-check"], ["Destinations", "/admin/destinations", "bi-globe2"], ["Packages", "/admin/packages", "bi-luggage"], ["Passengers", "/admin/passengers", "bi-people"], ["Tickets & receipts", "/admin/documents", "bi-files"], ["Reviews & stories", "/admin/moderation", "bi-shield-check"], ["Reports", "/admin/reports", "bi-graph-up"], ["Admin settings", "/admin/settings", "bi-gear"]
];

export default function WorkspaceLayout() {
  const { user } = useAuth();
  const links = user?.role === "admin" ? adminLinks : passengerLinks;
  return <div className="workspace container-fluid"><aside className="workspace-sidebar no-print"><div className="sidebar-user"><span className="avatar">{(user?.fullName || "T").slice(0, 1)}</span><div><strong>{user?.fullName}</strong><small>{user?.role === "admin" ? "Travel administrator" : "Explorer account"}</small></div></div><nav>{links.map(([label, to, icon]) => <NavLink end className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`} to={to} key={to}><i className={`bi ${icon}`} />{label}</NavLink>)}</nav><div className="sidebar-note"><i className="bi bi-stars" /><span>Every journey tells a story. Make yours unforgettable.</span></div></aside><section className="workspace-main"><Outlet /></section></div>;
}
