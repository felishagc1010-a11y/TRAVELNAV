import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { assetUrl } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { DestinationCard, PackageCard } from "../components/TravelCards.jsx";

const errorText = (error) => error.response?.data?.message || "Something went wrong. Please try again.";
const fallback = "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=88";

export function HomePage() {
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [stories, setStories] = useState([]);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  useEffect(() => { Promise.all([api.get("/destinations"), api.get("/packages"), api.get("/reviews"), api.get("/stories")]).then(([dest, pkg, reviewData, storyData]) => { setDestinations(dest.data.slice(0, 6)); setPackages(pkg.data.slice(0, 3)); setReviews(reviewData.data.slice(0, 3)); setStories(storyData.data.slice(0, 3)); }).catch(() => setError("We couldn’t load travel ideas. Please check that the TRAVELNAV API is running.")); }, []);
  const subscribe = async (event) => {
    event.preventDefault(); setNotice(""); setError("");
    try { const { data } = await api.post("/newsletter", { email }); setNotice(data.message); setEmail(""); }
    catch (issue) { setError(errorText(issue)); }
  };
  const savePackage = async (item) => {
    try { await api.post("/wishlist", { packageId: item.id }); setNotice(`${item.name} saved to your wishlist.`); }
    catch (issue) { setError(issue.response?.status === 401 ? "Sign in to save packages to your wishlist." : errorText(issue)); }
  };
  const save = async (item) => {
    try { await api.post("/wishlist", { destinationId: item.id }); setNotice(`${item.name} saved to your wishlist.`); }
    catch (issue) { setError(issue.response?.status === 401 ? "Sign in to save destinations to your wishlist." : errorText(issue)); }
  };
  return <>
    <section className="hero-section" style={{ backgroundImage: `linear-gradient(90deg,rgba(8,29,49,.78),rgba(8,29,49,.17)),url("${fallback}")` }}>
      <div className="container hero-content"><span className="hero-kicker"><span /> THE WORLD IS WAITING</span><h1>Explore the world<br />with <em>TRAVELNAV.</em></h1><p>Discover beautiful destinations, plan your perfect journey and create unforgettable memories.</p>
        <div className="hero-actions"><Link className="btn btn-orange btn-lg" to="/destinations">Explore destinations <i className="bi bi-arrow-up-right ms-2" /></Link><Link className="btn btn-ghost btn-lg" to="/packages"><i className="bi bi-play-circle me-2" />Plan your trip</Link></div>
        <div className="hero-proof"><div className="avatar-stack"><span>A</span><span>M</span><span>S</span><span>+</span></div><div><strong>Journeys made personal</strong><small>By curious travellers, for curious travellers</small></div><span className="proof-divider" /><span className="proof-rating"><i className="bi bi-star-fill" /> 4.9 <small>traveller rating</small></span></div>
      </div>
      <div className="hero-index">01 <span /> 04</div>
      <div className="hero-scroll"><i className="bi bi-arrow-down" /> SCROLL TO EXPLORE</div>
    </section>
    <section className="quick-search-wrap container"><form className="quick-search" onSubmit={(event) => { event.preventDefault(); navigate(`/destinations?search=${encodeURIComponent(event.currentTarget.destination.value)}`); }}>
      <label><span><i className="bi bi-geo-alt" /> WHERE TO?</span><input name="destination" placeholder="Search a destination" /></label>
      <span className="search-divider" />
      <label><span><i className="bi bi-calendar3" /> WHEN?</span><input type="month" aria-label="Travel month" /></label>
      <span className="search-divider" />
      <label><span><i className="bi bi-people" /> WHO?</span><select aria-label="Travelers"><option>2 travelers</option><option>1 traveler</option><option>3 travelers</option><option>4+ travelers</option></select></label>
      <button className="search-submit" type="submit"><i className="bi bi-search" /><span>Find a trip</span></button>
    </form></section>
    <section className="section-space container">
      <div className="section-heading"><div><span className="eyebrow">MADE FOR YOUR NEXT CHAPTER</span><h2>Places that stay<br /><em>with you.</em></h2></div><Link className="text-link" to="/destinations">Explore all destinations <i className="bi bi-arrow-up-right" /></Link></div>
      {error && <div className="alert alert-warning">{error}</div>}
      {destinations.length ? <div className="destination-grid">{destinations.map((item) => <DestinationCard item={item} onSave={save} key={item.id} />)}</div> : <LoadingCards />}
      <div className="split-callout"><div><span className="eyebrow">A LITTLE CLOSER TO HOME</span><h3>India, in all<br /><em>its wonder.</em></h3><p>From quiet hill stations to coastlines painted gold.</p><Link className="btn btn-light" to="/destinations?category=domestic">See India <i className="bi bi-arrow-up-right ms-2" /></Link></div><img src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1100&q=85" alt="The Taj Mahal at sunrise" loading="lazy" /></div>
    </section>
    <section className="section-space muted-section"><div className="container"><div className="section-heading"><div><span className="eyebrow">THOUGHTFULLY PUT TOGETHER</span><h2>Good trips start<br />with <em>good plans.</em></h2></div><Link className="text-link" to="/packages">Browse all packages <i className="bi bi-arrow-up-right" /></Link></div>
      {packages.length ? <div className="package-grid">{packages.map((item) => <PackageCard item={item} onSave={savePackage} key={item.id} />)}</div> : <div className="empty-inline">Travel packages are being prepared. Check back soon.</div>}
    </div></section>
    <section className="community-section" id="about"><div className="container"><div className="section-heading"><div><span className="eyebrow">THE GOOD KIND OF TRAVEL STORIES</span><h2>Good memories<br />travel <em>further.</em></h2></div><Link className="text-link" to="/stories">Meet the community <i className="bi bi-arrow-up-right" /></Link></div>
      {stories.length > 0 && <div className="home-stories">{stories.map((story) => <Link className="home-story" to="/stories" key={story.id}><img src={assetUrl(story.imageUrl) || fallback} alt="" /><span><small>{story.destination || "Somewhere lovely"}</small><strong>{story.caption}</strong><em>by {story.author}</em></span></Link>)}</div>}
      {reviews.length > 0 && <div className="home-reviews">{reviews.map((review) => <article key={review.id}><span className="rating"><i className="bi bi-star-fill" /> {review.rating}.0</span><p>“{review.body}”</p><strong>{review.author}</strong><small>{review.destination}</small></article>)}</div>}
      {!stories.length && !reviews.length && <div className="community-intro"><p>Thoughtful trips, unhurried moments and a community of people who believe the best stories begin somewhere new.</p><Link className="btn btn-outline-navy" to="/stories">Read the travel stories</Link></div>}
    </div></section>
    <section className="newsletter-section" id="contact"><div className="container newsletter-inner"><div><span className="eyebrow">A NOTE FROM SOMEWHERE</span><h2>Your next favourite place<br />is one email away.</h2><p>Thoughtful travel ideas, occasional offers, absolutely no noise.</p></div><form onSubmit={subscribe}><label className="visually-hidden" htmlFor="newsletter-email">Your email</label><div className="newsletter-input"><input id="newsletter-email" type="email" placeholder="Your email address" value={email} onChange={(event) => setEmail(event.target.value)} required /><button className="btn btn-orange" type="submit">Count me in <i className="bi bi-arrow-up-right ms-2" /></button></div>{notice && <small className="success-message">{notice}</small>}{error && <small className="error-message">{error}</small>}</form></div></section>
  </>;
}

function LoadingCards() { return <div className="destination-grid">{[1, 2, 3].map((item) => <div className="skeleton-card" key={item}><div /><span /><span /></div>)}</div>; }

export function DestinationsPage() {
  const params = new URLSearchParams(window.location.search);
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ search: params.get("search") || "", category: params.get("category") || "", maxPrice: "", sort: "rating" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    setLoading(true);
    api.get("/destinations", { params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) }).then(({ data }) => setItems(data)).catch((issue) => setError(errorText(issue))).finally(() => setLoading(false));
  }, [filters]);
  const update = (key, value) => setFilters((state) => ({ ...state, [key]: value }));
  const save = async (item) => {
    try { await api.post("/wishlist", { destinationId: item.id }); setNotice(`${item.name} saved to your wishlist.`); }
    catch (issue) { setNotice(issue.response?.status === 401 ? "Sign in to add a destination to your wishlist." : errorText(issue)); }
  };
  return <div className="container page-wrap"><div className="page-intro"><span className="eyebrow">FIND YOUR SOMEWHERE</span><h1>Everywhere has a<br /><em>story to tell.</em></h1><p>One place to start. A thousand ways to get there.</p></div>
    <div className="filter-bar"><label className="filter-search"><i className="bi bi-search" /><input value={filters.search} onChange={(event) => update("search", event.target.value)} placeholder="Search places, countries..." /></label>
      <select aria-label="Destination type" value={filters.category} onChange={(event) => update("category", event.target.value)}><option value="">All destinations</option><option value="domestic">India</option><option value="international">International</option></select>
      <select aria-label="Maximum price" value={filters.maxPrice} onChange={(event) => update("maxPrice", event.target.value)}><option value="">Any budget</option><option value="25000">Under ₹25,000</option><option value="75000">Under ₹75,000</option><option value="150000">Under ₹1,50,000</option></select>
      <select aria-label="Sort destinations" value={filters.sort} onChange={(event) => update("sort", event.target.value)}><option value="rating">Most loved</option><option value="price">Price: low to high</option></select>
    </div>
    {notice && <div className="alert alert-info py-2">{notice} <button className="btn-close float-end" aria-label="Dismiss" onClick={() => setNotice("")} /></div>}
    {error && <div className="alert alert-danger">{error}</div>}
    <p className="results-count">{loading ? "Finding your next favourite place..." : `${items.length} places to explore`}</p>
    {loading ? <LoadingCards /> : items.length ? <div className="destination-grid">{items.map((item) => <DestinationCard item={item} onSave={save} key={item.id} />)}</div> : <div className="empty-state"><i className="bi bi-map" /><h2>No places found</h2><p>Try a different search or clear some filters.</p></div>}
  </div>;
}

export function DestinationDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [myReview, setMyReview] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", body: "" });
  const [reviewNotice, setReviewNotice] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setReviewForm({ rating: 5, title: "", body: "" });
    api.get(`/destinations/${id}`).then(({ data }) => setItem(data)).catch((issue) => setError(errorText(issue)));
    api.get("/reviews").then(({ data }) => setReviews(data.filter((review) => String(review.destinationId) === String(id)))).catch(() => {});
    if (user?.role === "passenger") api.get("/reviews/mine").then(({ data }) => {
      const mine = data.find((review) => String(review.destinationId) === String(id));
      setMyReview(mine || null);
      if (mine) setReviewForm({ rating: mine.rating, title: mine.title || "", body: mine.body });
    }).catch(() => {});
  }, [id, user?.role]);
  const save = async () => {
    try { await api.post("/wishlist", { destinationId: Number(id) }); setSaved(true); }
    catch (issue) { setError(issue.response?.status === 401 ? "Sign in to save destinations to your wishlist." : errorText(issue)); }
  };
  const submitReview = async (event) => {
    event.preventDefault(); setError(""); setReviewNotice("");
    try { const { data } = await api.post("/reviews", { destinationId: Number(id), ...reviewForm, rating: Number(reviewForm.rating) }); setReviewNotice(data.message); const { data: mine } = await api.get("/reviews/mine"); setMyReview(mine.find((review) => String(review.destinationId) === String(id)) || null); }
    catch (issue) { setError(errorText(issue)); }
  };
  const removeReview = async () => {
    try { await api.delete(`/reviews/${myReview.id}`); setMyReview(null); setReviewForm({ rating: 5, title: "", body: "" }); setReviewNotice("Your review was removed."); }
    catch (issue) { setError(errorText(issue)); }
  };
  if (error && !item) return <div className="container page-wrap"><div className="alert alert-warning">{error}</div></div>;
  if (!item) return <div className="container page-wrap"><div className="loading-line" /></div>;
  return <div className="container page-wrap detail-page"><div className="detail-hero"><img src={assetUrl(item.imageUrl) || fallback} alt={item.name} /><div className="detail-hero-shade" /><div className="detail-hero-copy"><span className="eyebrow">{item.country.toUpperCase()} · {item.category.toUpperCase()}</span><h1>{item.name}<em>, {item.country}</em></h1><p><i className="bi bi-star-fill me-1" /> {item.rating} · {item.durationDays} days · Best season: {item.bestSeason}</p></div></div>
    {error && <div className="alert alert-danger mt-3">{error}</div>}
    <div className="detail-layout"><div><h2>A place to <em>remember.</em></h2><p className="detail-description">{item.description}</p><h3>Make time for</h3><div className="attraction-list">{(item.attractions || []).map((attraction) => <span key={attraction}><i className="bi bi-check2-circle" />{attraction}</span>)}</div>
      <h3 className="mt-5">Find your perfect stay</h3>{item.packages?.length ? <div className="compact-package-list">{item.packages.map((pkg) => <div key={pkg.id}><div><strong>{pkg.name}</strong><small>{pkg.days} days · {pkg.availableSeats} seats left</small></div><strong>₹{Number(pkg.pricePerPerson).toLocaleString("en-IN")} <Link to={`/packages/${pkg.id}`} aria-label={`Book ${pkg.name}`}><i className="bi bi-arrow-up-right" /></Link></strong></div>)}</div> : <p>Packages are being prepared for this destination.</p>}
      <section className="destination-reviews"><h3>Notes from other travellers</h3>{reviews.map((review) => <article key={review.id}><span className="rating"><i className="bi bi-star-fill" /> {review.rating}</span><strong>{review.title}</strong><p>{review.body}</p><small>{review.author}</small></article>)}{!reviews.length && <p className="text-muted small">No approved reviews yet. Your story could be the first.</p>}
        {user?.role === "passenger" ? <form onSubmit={submitReview}><span className="eyebrow">{myReview ? "UPDATE YOUR REVIEW" : "LEAVE A REVIEW"}</span><div className="form-two"><label>Your rating<select value={reviewForm.rating} onChange={(event) => setReviewForm({ ...reviewForm, rating: event.target.value })}>{[5,4,3,2,1].map((rating) => <option value={rating} key={rating}>{rating} stars</option>)}</select></label><label>Title<input maxLength="180" value={reviewForm.title} onChange={(event) => setReviewForm({ ...reviewForm, title: event.target.value })} /></label></div><label>Your experience<textarea rows="3" maxLength="2000" required value={reviewForm.body} onChange={(event) => setReviewForm({ ...reviewForm, body: event.target.value })} /></label><div className="d-flex gap-2"><button className="btn btn-teal btn-sm">Submit review</button>{myReview && <button className="btn btn-outline-navy btn-sm" type="button" onClick={removeReview}>Remove my review</button>}</div></form> : <Link className="btn btn-outline-navy btn-sm mt-2" to="/login">Sign in to leave a review</Link>}
        {reviewNotice && <div className="alert alert-success mt-3">{reviewNotice}</div>}
      </section>
    </div><aside className="booking-aside"><span className="eyebrow">YOUR JOURNEY STARTS AT</span><strong>₹{Number(item.startingPrice).toLocaleString("en-IN")}<small> / person</small></strong><p><i className="bi bi-sun" /> Best time: {item.bestSeason}</p><p><i className="bi bi-clock" /> Suggested stay: {item.durationDays} days</p>{item.packages?.[0] && <Link className="btn btn-teal w-100" to={`/packages/${item.packages[0].id}`}>Find a package <i className="bi bi-arrow-right ms-2" /></Link>}<button className="btn btn-outline-navy w-100 mt-2" onClick={save}><i className={`bi ${saved ? "bi-heart-fill" : "bi-heart"} me-2`} />{saved ? "Saved to wishlist" : "Save for later"}</button>{user?.role === "admin" && <small className="d-block mt-3">Viewing as administrator</small>}</aside></div>
  </div>;
}

export function PackagesPage() {
  const [items, setItems] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [destinationId, setDestinationId] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [comparison, setComparison] = useState([]);
  const { user } = useAuth();
  useEffect(() => { api.get("/destinations").then(({ data }) => setDestinations(data)).catch((issue) => setError(errorText(issue))); }, []);
  useEffect(() => { api.get("/packages", { params: { destinationId, maxPrice } }).then(({ data }) => setItems(data)).catch((issue) => setError(errorText(issue))); }, [destinationId, maxPrice]);
  const toggleComparison = (item) => {
    setComparison((selected) => {
      if (selected.some((entry) => entry.id === item.id)) return selected.filter((entry) => entry.id !== item.id);
      if (selected.length >= 3) { setNotice("Compare up to three packages at a time."); return selected; }
      setNotice("");
      return [...selected, item];
    });
  };
  const savePackage = async (item) => {
    try { await api.post("/wishlist", { packageId: item.id }); setNotice(`${item.name} saved to your wishlist.`); }
    catch (issue) { setNotice(issue.response?.status === 401 ? "Sign in to save packages to your wishlist." : errorText(issue)); }
  };
  return <div className="container page-wrap"><div className="page-intro"><span className="eyebrow">CURATED WITH CARE</span><h1>Let the little<br /><em>details delight.</em></h1><p>Beautifully planned getaways, with room for you to make them yours.</p></div>
    <div className="filter-bar"><select value={destinationId} onChange={(event) => setDestinationId(event.target.value)} aria-label="Filter by destination"><option value="">Everywhere</option>{destinations.map((item) => <option value={item.id} key={item.id}>{item.name}, {item.country}</option>)}</select><select value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} aria-label="Filter package price"><option value="">Any budget</option><option value="30000">Under ₹30,000</option><option value="80000">Under ₹80,000</option><option value="150000">Under ₹1,50,000</option></select></div>
    {notice && <div className="alert alert-info py-2">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}{items.length ? <div className="package-grid">{items.map((item) => <PackageCard item={item} key={item.id} onSave={savePackage} onCompare={toggleComparison} compared={comparison.some((selected) => selected.id === item.id)} />)}</div> : <div className="empty-state"><i className="bi bi-luggage" /><h2>No packages match just yet.</h2><p>Try broadening your search.</p></div>}
    {comparison.length > 0 && <section className="comparison-panel"><div className="surface-heading"><div><span className="eyebrow">SIDE BY SIDE</span><h2>Find the right fit</h2></div><button className="table-action" onClick={() => setComparison([])}>Clear comparison</button></div><div className="table-responsive"><table className="table align-middle"><thead><tr><th>WHAT'S INCLUDED</th>{comparison.map((item) => <th key={item.id}>{item.name}</th>)}</tr></thead><tbody>{[["Destination",(item) => `${item.destination}, ${item.country}`],["Price / person",(item) => `₹${Number(item.pricePerPerson).toLocaleString("en-IN")}`],["Duration",(item) => `${item.days} days · ${item.nights} nights`],["Hotel",(item) => item.hotelDetails || "Details on package page"],["Transport",(item) => item.transportationDetails || "Details on package page"],["Available seats",(item) => item.availableSeats]].map(([label,render]) => <tr key={label}><td>{label}</td>{comparison.map((item) => <td key={item.id}>{render(item)}</td>)}</tr>)}<tr><td>Explore</td>{comparison.map((item) => <td key={item.id}><Link to={`/packages/${item.id}`}>View package <i className="bi bi-arrow-up-right" /></Link></td>)}</tr></tbody></table></div></section>}
    {user?.role === "admin" && <p className="text-muted small mt-3">Administrator accounts cannot create passenger bookings.</p>}
  </div>;
}

export function PackageDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [form, setForm] = useState({ passengerName: user?.fullName || "", email: user?.email || "", phone: user?.phone || "", departureDate: "", returnDate: "", adults: 2, children: 0, specialRequirements: "" });
  const idempotencyKey = useRef(crypto.randomUUID());
  const [booking, setBooking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => { api.get(`/packages/${id}`).then(({ data }) => setItem(data)).catch((issue) => setError(errorText(issue))); }, [id]);
  useEffect(() => { if (user) setForm((state) => ({ ...state, passengerName: user.fullName || "", email: user.email || "", phone: user.phone || "" })); }, [user]);
  const count = Number(form.adults || 0) + Number(form.children || 0);
  const total = Number(item?.pricePerPerson || 0) * count;
  const change = (event) => setForm((state) => ({ ...state, [event.target.name]: event.target.value }));
  const createBooking = async (event) => {
    event.preventDefault(); setError(""); setMessage("");
    if (!user) { navigate("/login"); return; }
    setBusy(true);
    try {
      const { data } = await api.post("/bookings", { ...form, packageId: item.id, adults: Number(form.adults), children: Number(form.children), idempotencyKey: idempotencyKey.current }, { headers: { "Idempotency-Key": idempotencyKey.current } });
      setBooking(data);
    } catch (issue) { setError(errorText(issue)); }
    finally { setBusy(false); }
  };
  const pay = async (outcome) => {
    setBusy(true); setError(""); setMessage("");
    try {
      const { data } = await api.post("/payments", { bookingId: booking.id, method: "TRAVELNAV demo checkout", outcome });
      setMessage(data.message);
      if (outcome === "success") setTimeout(() => navigate("/passenger/tickets"), 900);
    } catch (issue) { setError(errorText(issue)); }
    finally { setBusy(false); }
  };
  if (!item && !error) return <div className="container page-wrap"><div className="loading-line" /></div>;
  if (!item) return <div className="container page-wrap"><div className="alert alert-warning">{error}</div></div>;
  return <div className="container page-wrap detail-page"><div className="detail-hero"><img src={assetUrl(item.imageUrl) || fallback} alt={item.name} /><div className="detail-hero-shade" /><div className="detail-hero-copy"><span className="eyebrow">{item.destination.toUpperCase()} · {item.days} DAYS / {item.nights} NIGHTS</span><h1>{item.name}</h1><p>{item.destination}, {item.country}</p></div></div>
    <div className="detail-layout"><div><span className="eyebrow">A THOUGHTFUL WAY TO TRAVEL</span><h2>The good stuff,<br /><em>already taken care of.</em></h2><p className="detail-description">{item.description}</p><div className="package-inclusions"><span><i className="bi bi-building" /><strong>Stay</strong>{item.hotelDetails}</span><span><i className="bi bi-bus-front" /><strong>Getting around</strong>{item.transportationDetails}</span><span><i className="bi bi-cup-hot" /><strong>Meals</strong>{item.foodDetails}</span><span><i className="bi bi-compass" /><strong>Experiences</strong>{item.sightseeing}</span></div><h3 className="mt-5">The little itinerary</h3><div className="itinerary">{(item.itinerary || []).map((day) => <div key={day.dayNumber}><span>DAY {day.dayNumber}</span><div><strong>{day.title}</strong><p>{day.details}</p></div></div>)}</div></div>
      <aside className="booking-aside booking-form-aside"><span className="eyebrow">MAKE IT YOURS</span><strong>₹{Number(item.pricePerPerson).toLocaleString("en-IN")}<small> / person</small></strong><p>{item.availableSeats} places available</p>
        {!booking ? <form onSubmit={createBooking} className="booking-form">
          {!user && <div className="alert alert-info small">Sign in before booking. <Link to="/login">Sign in</Link></div>}
          <label>Lead traveller<input name="passengerName" required value={form.passengerName} onChange={change} maxLength="150" /></label>
          <label>Email<input name="email" type="email" required value={form.email} onChange={change} /></label>
          <label>Mobile number<input name="phone" type="tel" required value={form.phone} onChange={change} /></label>
          <div className="form-two"><label>Departure<input name="departureDate" type="date" min={new Date().toISOString().slice(0, 10)} required value={form.departureDate} onChange={change} /></label><label>Return<input name="returnDate" type="date" min={form.departureDate || new Date().toISOString().slice(0, 10)} required value={form.returnDate} onChange={change} /></label></div>
          <div className="form-two"><label>Adults<select name="adults" value={form.adults} onChange={change}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1}>{index + 1}</option>)}</select></label><label>Children<select name="children" value={form.children} onChange={change}>{Array.from({ length: 11 }, (_, index) => <option key={index}>{index}</option>)}</select></label></div>
          <label>Special requests <small>(optional)</small><textarea name="specialRequirements" rows="2" value={form.specialRequirements} onChange={change} maxLength="1000" /></label>
          <div className="price-total"><span>{count} travellers × ₹{Number(item.pricePerPerson).toLocaleString("en-IN")}</span><strong>₹{total.toLocaleString("en-IN")}</strong></div>
          {error && <div className="form-error">{error}</div>}
          <button disabled={busy || count < 1} className="btn btn-teal w-100" type="submit">{busy ? "Creating your booking..." : "Continue to booking"} <i className="bi bi-arrow-right ms-2" /></button>
          <small className="form-footnote">No payment until you confirm your booking. Demo checkout only.</small>
        </form> : <div className="payment-panel"><div className="payment-success"><i className="bi bi-check-circle" /><strong>You're nearly there</strong><span>Booking {booking.bookingCode}</span><b>₹{Number(booking.totalAmount).toLocaleString("en-IN")}</b></div><p>This clearly labelled demo checkout does not charge a real card.</p>{error && <div className="form-error">{error}</div>}{message && <div className="alert alert-success">{message}</div>}<button className="btn btn-teal w-100 mb-2" disabled={busy} onClick={() => pay("success")}>Complete demo payment</button><button className="btn btn-outline-navy w-100" disabled={busy} onClick={() => pay("fail")}>Simulate failed payment</button></div>}
      </aside></div></div>;
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "", remember: true });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  if (user) return <div className="container page-wrap"><div className="alert alert-info">You’re signed in. <Link to={user.role === "admin" ? "/admin/dashboard" : "/passenger/dashboard"}>Continue to your dashboard</Link>.</div></div>;
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try { await login(form); }
    catch (issue) { setError(errorText(issue)); }
    finally { setBusy(false); }
  };
  const recover = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { const { data } = await api.post("/contact", { name: "Account support", email, subject: "Password reset request", message: `Please help me reset the password for the TRAVELNAV account associated with ${email}.` }); setNotice(data.message); }
    catch (issue) { setError(errorText(issue)); }
    finally { setBusy(false); }
  };
  return <div className="auth-page"><div className="auth-image" style={{ backgroundImage: `linear-gradient(180deg,rgba(8,30,50,.12),rgba(8,30,50,.78)),url("${fallback}")` }}><Link className="travel-brand auth-brand" to="/"><span className="brand-mark"><i className="bi bi-compass-fill" /></span>TRAVEL<span>NAV</span></Link><div><span className="eyebrow">THERE'S A WORLD OUT THERE</span><h2>Leave room<br />for the <em>unexpected.</em></h2><p>Find your next favourite place with a journey that feels like yours.</p></div><small>01 — 04 · Travel a little further</small></div>
    <div className="auth-form-panel"><div className="auth-form-box">
      <span className="eyebrow">{forgot ? "ACCOUNT SUPPORT" : "YOUR NEXT CHAPTER STARTS HERE"}</span><h1>{forgot ? "Forgot your password?" : "Welcome back."}</h1><p>{forgot ? "Leave your email and our travel team will help you regain access." : "Sign in to pick up right where your curiosity left off."}</p>
      {forgot ? <form onSubmit={recover}><label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>{error && <div className="form-error">{error}</div>}{notice && <div className="alert alert-success">{notice}</div>}<button className="btn btn-teal w-100 mt-3" disabled={busy}>{busy ? "Sending request..." : "Contact account support"}</button><button className="btn btn-link w-100 mt-2" type="button" onClick={() => { setForgot(false); setError(""); setNotice(""); }}>Back to sign in</button></form>
        : <form onSubmit={submit}><label>Username<input autoComplete="username" required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} placeholder="Your username" /></label><label>Password<div className="password-field"><input type={show ? "text" : "password"} autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Your password" /><button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}><i className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`} /></button></div></label>
          <div className="auth-options"><label className="remember-check"><input type="checkbox" checked={form.remember} onChange={(event) => setForm({ ...form, remember: event.target.checked })} /> Keep me signed in</label><button type="button" className="link-button" onClick={() => { setForgot(true); setError(""); }}>Forgot password?</button></div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn btn-teal w-100 mt-3" type="submit" disabled={busy}>{busy ? "Finding your way in..." : "Sign in"} <i className="bi bi-arrow-right ms-2" /></button>
          <p className="auth-register">New around here? <Link to="/register">Create an account</Link></p>
        </form>}
    </div><Link to="/" className="auth-back"><i className="bi bi-arrow-left" /> Back to TRAVELNAV</Link></div></div>;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", username: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setError(""); setBusy(true);
    try { await api.post("/auth/register", form); navigate("/login", { state: { registered: true } }); }
    catch (issue) { setError(errorText(issue)); }
    finally { setBusy(false); }
  };
  return <div className="container page-wrap auth-register-page"><div className="auth-form-box"><span className="eyebrow">YOUR JOURNEY, YOUR WAY</span><h1>Join the curious.</h1><p>A good story starts with a first step.</p><form onSubmit={submit}><label>Full name<input required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label><label>Username<input required minLength="3" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></label><label>Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>Mobile number <small>(optional)</small><input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>Password <small>(at least 8 characters)</small><input required type="password" minLength="8" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>{error && <div className="form-error">{error}</div>}<button className="btn btn-teal w-100 mt-3" disabled={busy}>{busy ? "Creating your account..." : "Create passenger account"}</button></form><p className="auth-register">Already with us? <Link to="/login">Sign in</Link></p></div></div>;
}

export function StoriesPage() {
  const { user } = useAuth();
  const [stories, setStories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState({ caption: "", destinationId: "" });
  const [image, setImage] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const load = () => api.get("/stories").then(({ data }) => setStories(data)).catch((issue) => setError(errorText(issue)));
  useEffect(() => { load(); api.get("/destinations").then(({ data }) => setDestinations(data)).catch(() => {}); }, []);
  const like = async (id) => {
    try { await api.post(`/stories/${id}/like`); load(); }
    catch (issue) { setError(issue.response?.status === 401 ? "Sign in to like a story." : errorText(issue)); }
  };
  const submit = async (event) => {
    event.preventDefault(); setError(""); setNotice("");
    if (!image) { setError("Choose a travel photograph to share."); return; }
    const data = new FormData(); data.append("image", image); data.append("caption", form.caption); if (form.destinationId) data.append("destinationId", form.destinationId);
    try { const result = await api.post("/stories", data, { headers: { "Content-Type": "multipart/form-data" } }); setNotice(result.data.message); setForm({ caption: "", destinationId: "" }); setImage(null); load(); }
    catch (issue) { setError(errorText(issue)); }
  };
  return <div className="container page-wrap stories-page"><div className="page-intro"><span className="eyebrow">POSTCARDS FROM OUR COMMUNITY</span><h1>Little windows<br />into <em>somewhere.</em></h1><p>Good places are even better when they’re shared.</p></div>
    {notice && <div className="alert alert-success">{notice}</div>}{error && <div className="alert alert-warning">{error}</div>}
    {user?.role === "passenger" && <form className="story-compose" onSubmit={submit}><div><strong>Share a little of your journey</strong><textarea value={form.caption} onChange={(event) => setForm({ ...form, caption: event.target.value })} required maxLength="1000" placeholder="A moment you wish you could bottle..." /></div><div className="story-compose-actions"><select value={form.destinationId} onChange={(event) => setForm({ ...form, destinationId: event.target.value })}><option value="">Add a destination tag</option>{destinations.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select><label className="file-pick"><i className="bi bi-image" />{image?.name || "Choose photo"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /></label><button className="btn btn-teal btn-sm">Send to the story wall</button></div></form>}
    <div className="stories-grid">{stories.map((story) => <StoryCard key={story.id} story={story} onLike={like} />)}</div>
    {!stories.length && <div className="empty-state"><i className="bi bi-camera" /><h2>The story wall is just getting started.</h2><p>Check back soon for postcards from our travellers.</p></div>}
  </div>;
}

function StoryCard({ story, onLike }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const toggleComments = async () => {
    const show = !open;
    setOpen(show);
    if (show) {
      try { const { data } = await api.get(`/stories/${story.id}/comments`); setComments(data); }
      catch (issue) { setError(errorText(issue)); }
    }
  };
  const submitComment = async (event) => {
    event.preventDefault();
    try { await api.post(`/stories/${story.id}/comments`, { comment: draft }); const { data } = await api.get(`/stories/${story.id}/comments`); setComments(data); setDraft(""); setError(""); }
    catch (issue) { setError(issue.response?.status === 401 ? "Sign in to leave a comment." : errorText(issue)); }
  };
  return <article className="story-card"><img src={assetUrl(story.imageUrl) || fallback} alt={story.caption} loading="lazy" /><div className="story-content"><div className="story-author"><span className="avatar">{story.author?.slice(0, 1)}</span><div><strong>{story.author}</strong><small>{story.destination || "Somewhere lovely"}</small></div></div><p>{story.caption}</p><div className="story-actions"><button onClick={() => onLike(story.id)}><i className="bi bi-heart" /> {story.likeCount || 0}</button><button onClick={toggleComments}><i className="bi bi-chat" /> {story.commentCount || 0}</button></div>
    {open && <div className="story-comments">{comments.map((comment) => <p key={comment.id}><strong>{comment.author}</strong> {comment.comment}</p>)}{!comments.length && <small className="text-muted">No comments yet — leave a kind one.</small>}{user?.role === "passenger" ? <form onSubmit={submitComment}><input aria-label="Write a comment" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength="1000" placeholder="Write a comment..." required /><button aria-label="Post comment"><i className="bi bi-arrow-up-right" /></button></form> : <small><Link to="/login">Sign in</Link> to leave a comment.</small>}{error && <small className="text-danger">{error}</small>}</div>}
  </div></article>;
}

export function TicketVerificationPage() {
  const { token } = useParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get(`/tickets/verify/${token}`).then(({ data }) => setResult(data)).catch((issue) => setError(errorText(issue))); }, [token]);
  return <div className="container page-wrap verify-page"><div className={`verify-card ${result?.valid ? "valid" : ""}`}><div className="verify-icon"><i className={`bi ${result?.valid ? "bi-patch-check-fill" : error ? "bi-x-circle" : "bi-hourglass-split"}`} /></div><span className="eyebrow">TRAVELNAV TICKET VERIFICATION</span><h1>{result?.valid ? "Ticket verified." : error ? "Ticket not valid." : "Verifying ticket..."}</h1><p>{result?.valid ? "This ticket is confirmed in the TRAVELNAV booking system." : error || "Please wait a moment."}</p>{result?.ticket && <div className="verify-details"><span><small>Ticket number</small><strong>{result.ticket.ticketNumber}</strong></span><span><small>Traveller</small><strong>{result.ticket.passengerName}</strong></span><span><small>Destination</small><strong>{result.ticket.destination}, {result.ticket.country}</strong></span><span><small>Travel dates</small><strong>{String(result.ticket.departureDate).slice(0, 10)} — {String(result.ticket.returnDate).slice(0, 10)}</strong></span></div>}<Link className="btn btn-teal mt-3" to="/">Back to TRAVELNAV</Link></div></div>;
}
