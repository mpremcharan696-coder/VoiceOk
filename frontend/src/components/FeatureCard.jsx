export default function FeatureCard({ icon, accent, title, tagline, body, index }) {
  return (
    <div className="feature-card" style={{ '--fc-accent': accent }}>
      <span className="fc-number">0{index}</span>
      <span className="fc-icon">{icon}</span>
      <h3 className="fc-title">{title}</h3>
      <p className="fc-tagline">{tagline}</p>
      <p className="fc-body">{body}</p>
      <span className="fc-accent-bar" />
    </div>
  );
}
