import { ExternalLink, Tag, Star, ShoppingBag } from 'lucide-react';

export default function ShoppingCard({ data }) {
  if (!data) return null;

  const { title, image, best_price, best_platform, rating, platforms, speech_summary } = data;

  return (
    <div className="deal-card shopping-deal-card" style={{
      marginTop: 12,
      background: 'var(--surface-overlay)',
      border: '1.5px solid var(--border-subtle)',
      borderRadius: 'var(--radius-lg)',
      padding: '16px',
      boxShadow: 'var(--shadow-md)',
      maxWidth: 480,
    }}>
      {/* Header Badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
          <ShoppingBag size={15} color="var(--accent-primary)" />
          <span>PRODUCT PRICE SEARCH</span>
        </div>
        {rating && (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.78rem',
            fontWeight: 600,
            background: 'var(--accent-subtle)',
            color: 'var(--accent-foreground)',
            padding: '2px 8px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--accent-border)',
          }}>
            <Star size={12} fill="var(--accent-primary)" stroke="var(--accent-primary)" />
            {rating}
          </span>
        )}
      </div>

      {/* Main product overview */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 16 }}>
        {image && (
          <img
            src={image}
            alt={title}
            style={{
              width: 84,
              height: 84,
              objectFit: 'contain',
              background: '#fff',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: 4,
              flexShrink: 0,
            }}
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format&fit=crop&q=80';
            }}
          />
        )}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontWeight: 600, fontSize: '0.98rem', color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: 4 }}>
            {title}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--confirm)' }}>
              {best_price}
            </span>
            {best_platform && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                on {best_platform}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Platform Price Comparison Rows */}
      {platforms && platforms.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {platforms.map((p, idx) => {
            const isLowest = Boolean(p.badge && p.badge.toLowerCase().includes('lowest'));
            return (
              <div
                key={p.name || idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: isLowest ? 'var(--confirm-bg)' : 'var(--bg-surface)',
                  border: `1px solid ${isLowest ? 'var(--confirm-border)' : 'var(--border-subtle)'}`,
                  transition: 'transform 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                    {p.name}
                  </span>
                  {p.badge && (
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      padding: '2px 6px',
                      borderRadius: 'var(--radius-full)',
                      background: isLowest ? 'var(--confirm)' : 'var(--border-subtle)',
                      color: isLowest ? '#fff' : 'var(--text-muted)',
                    }}>
                      {p.badge}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.95rem', color: isLowest ? 'var(--confirm-text)' : 'var(--text-primary)' }}>
                    {p.price}
                  </span>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.78rem',
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: isLowest ? 'var(--accent-primary)' : 'var(--surface-overlay)',
                      color: isLowest ? 'var(--accent-foreground)' : 'var(--text-primary)',
                      border: isLowest ? 'none' : '1px solid var(--border-strong)',
                      textDecoration: 'none',
                    }}
                  >
                    <span>View</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Disclaimer note */}
      <div style={{
        marginTop: 12,
        paddingTop: 10,
        borderTop: '1px solid var(--border-subtle)',
        fontSize: '0.74rem',
        color: 'var(--text-muted)',
        textAlign: 'center',
      }}>
        {data.note || 'Prices from search results, may differ on the site'}
      </div>
    </div>
  );
}
