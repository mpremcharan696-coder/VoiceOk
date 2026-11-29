import { ExternalLink, Zap, ShoppingCart } from 'lucide-react';

export default function GroceryCard({ data }) {
  if (!data) return null;

  const { provider = 'Swiggy Instamart', eta = '10-15 mins', delivery_fee = 'FREE', items = [], total = '', order_url = '' } = data;

  return (
    <div className="deal-card grocery-deal-card" style={{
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
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700, color: '#fc8019' }}>
          <ShoppingCart size={16} color="#fc8019" />
          <span>{provider.toUpperCase()}</span>
          <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#686256', background: 'var(--border-subtle)', padding: '1px 5px', borderRadius: 4 }}>
            MCP
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.75rem',
            fontWeight: 600,
            background: '#fff4eb',
            color: '#fc8019',
            padding: '2px 8px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid #ffd4b8',
          }}>
            <Zap size={11} fill="#fc8019" />
            {eta}
          </span>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            color: 'var(--confirm)',
            background: 'var(--confirm-bg)',
            padding: '2px 6px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--confirm-border)',
          }}>
            {delivery_fee} Delivery
          </span>
        </div>
      </div>

      {/* Itemized List */}
      {items && items.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
          {items.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{item.name}</span>
                {item.qty && (
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', background: 'var(--border-subtle)', padding: '1px 6px', borderRadius: 4 }}>
                    {item.qty}
                  </span>
                )}
              </div>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.price}</span>
            </div>
          ))}
        </div>
      )}

      {/* Total & Checkout Button */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 10,
        borderTop: '1px solid var(--border-subtle)',
      }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Estimated Total</span>
          <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {total || 'Ready to order'}
          </div>
        </div>

        {order_url && (
          <a
            href={order_url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.84rem',
              fontWeight: 600,
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              background: '#fc8019',
              color: '#ffffff',
              textDecoration: 'none',
              boxShadow: '0 2px 6px rgba(252, 128, 25, 0.3)',
            }}
          >
            <span>Order on Instamart</span>
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}
