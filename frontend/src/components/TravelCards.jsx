import { Link } from "react-router-dom";
import { assetUrl } from "../services/api.js";

export function DestinationCard({ item, onSave }) {
  return <article className="destination-card">
    <Link to={`/destinations/${item.id}`} className="card-image-link">
      <img src={assetUrl(item.imageUrl) || item.image || "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85"} alt={`${item.name}, ${item.country}`} loading="lazy" onError={(event) => { event.currentTarget.src = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85"; }} />
      <span className="image-pill">{item.category === "domestic" ? "INDIA" : "INTERNATIONAL"}</span>
    </Link>
    <div className="destination-card-body"><div className="d-flex justify-content-between align-items-start"><div><h3><Link to={`/destinations/${item.id}`}>{item.name}</Link></h3><p><i className="bi bi-geo-alt me-1" />{item.state ? `${item.state}, ` : ""}{item.country}</p></div><span className="rating"><i className="bi bi-star-fill" /> {Number(item.rating || 4.8).toFixed(1)}</span></div>
      <div className="card-bottom"><span>From <strong>₹{Number(item.startingPrice || 0).toLocaleString("en-IN")}</strong> <small>/ person</small></span><button className="icon-button" aria-label={`Save ${item.name}`} onClick={() => onSave?.(item)}><i className="bi bi-heart" /></button></div>
    </div>
  </article>;
}

export function PackageCard({ item, onSave, onCompare, compared = false }) {
  return <article className="package-card">
    <Link to={`/packages/${item.id}`}><img src={assetUrl(item.imageUrl) || "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85"} alt={item.name} loading="lazy" onError={(event) => { event.currentTarget.src = "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85"; }} /></Link>
    <div className="package-card-content"><div className="eyebrow"><i className="bi bi-geo-alt" /> {item.destination}, {item.country}</div><h3><Link to={`/packages/${item.id}`}>{item.name}</Link></h3><p>{item.description}</p>
      <div className="package-meta"><span><i className="bi bi-calendar3" /> {item.days} days, {item.nights} nights</span><span><i className="bi bi-people" /> {item.availableSeats} seats left</span></div>
      <div className="card-bottom"><span>From <strong>₹{Number(item.pricePerPerson).toLocaleString("en-IN")}</strong> <small>/ person</small></span><div className="d-flex gap-2"><button className="icon-button" aria-label="Save package to wishlist" onClick={() => onSave?.(item)}><i className="bi bi-heart" /></button>{onCompare && <button className={`icon-button ${compared ? "compare-active" : ""}`} aria-label={compared ? "Remove from comparison" : "Compare package"} onClick={() => onCompare(item)}><i className="bi bi-columns-gap" /></button>}<Link className="round-arrow" to={`/packages/${item.id}`} aria-label="View package"><i className="bi bi-arrow-up-right" /></Link></div></div>
    </div>
  </article>;
}
