import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function SiteLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const dash = location.pathname.startsWith("/admin") || location.pathname.startsWith("/passenger");
  return (
    <>
      <header className="site-header no-print">
        <nav className="navbar navbar-expand-lg container">
          <Link className="navbar-brand travel-brand" to="/"><span className="brand-mark"><i className="bi bi-compass-fill" /></span>TRAVEL<span>NAV</span></Link>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNavigation" aria-label="Toggle navigation"><i className="bi bi-list" /></button>
          <div className="collapse navbar-collapse" id="mainNavigation">
            <div className="navbar-nav mx-auto">
              <NavLink className="nav-link" to="/">Home</NavLink>
              <NavLink className="nav-link" to="/destinations">Explore</NavLink>
              <NavLink className="nav-link" to="/packages">Packages</NavLink>
              <NavLink className="nav-link" to="/stories">Stories</NavLink>
              <a className="nav-link" href="/#about">About</a>
              <a className="nav-link" href="/#contact">Contact</a>
              {user && !dash && <NavLink className="nav-link" to="/passenger/bookings">My bookings</NavLink>}
            </div>
            {user ? <div className="d-flex align-items-center gap-2"><Link className="btn btn-link nav-profile" to={user.role === "admin" ? "/admin/dashboard" : "/passenger/dashboard"}><i className="bi bi-person-circle me-1" />{user.fullName?.split(" ")[0] || "My account"}</Link><button className="btn btn-outline-light btn-sm" onClick={logout}>Sign out</button></div>
              : <Link className="btn btn-teal btn-sm px-4" to="/login">Sign in <i className="bi bi-arrow-up-right ms-1" /></Link>}
          </div>
        </nav>
      </header>
      <main><Outlet /></main>
      {!dash && <footer className="site-footer no-print"><div className="container footer-grid">
        <div><Link className="travel-brand footer-brand" to="/"><span className="brand-mark"><i className="bi bi-compass-fill" /></span>TRAVEL<span>NAV</span></Link><p className="mt-3">Thoughtful journeys. Stories worth keeping.</p></div>
        <div><h6>Explore</h6><Link to="/destinations">Destinations</Link><Link to="/packages">Travel packages</Link><Link to="/stories">Travel stories</Link></div>
        <div><h6>Get in touch</h6><a href="mailto:hello@travelnav.example">hello@travelnav.example</a><a href="tel:+15550102000">+1 (555) 010-2000</a><span>Mon–Fri, 9am–6pm</span></div>
        <div><h6>Follow the journey</h6><div className="social-links"><a href="https://instagram.com" aria-label="Instagram"><i className="bi bi-instagram" /></a><a href="https://facebook.com" aria-label="Facebook"><i className="bi bi-facebook" /></a><a href="https://youtube.com" aria-label="YouTube"><i className="bi bi-youtube" /></a></div></div>
      </div><div className="container footer-bottom">© {new Date().getFullYear()} TRAVELNAV. Made for the curious.</div></footer>}
    </>
  );
}
