import { ExternalLink, Zap, ShoppingCart } from 'lucide-react';
import { cleanSwiggyQuery, getSwiggySearchUrl, isSwiggyRestaurantFood, resolveSwiggyOrderUrl } from '../../lib/groceryCleaner';

export default function GroceryCard({ data }) {
  if (!data) return null;

  const {
    provider = 'Swiggy Instamart',
    eta = '',
    delivery_fee = '',
    items = [],
    total = '',
    order_url = '',
    is_demo = false,
  } = data;

  const isDemoOrSearch = is_demo || data.source?.includes('Open Swiggy') || !total;
  const primaryClean = items[0] ? cleanSwiggyQuery(items[0].search_query || items[0].name) : '';
  const isFood = isSwiggyRestaurantFood(primaryClean);
  const resolvedProvider = provider && provider !== 'Swiggy Instamart' ? provider : (isFood ? 'Swiggy Food' : 'Swiggy Instamart');
  const resolvedOrderUrl = resolveSwiggyOrderUrl(order_url, primaryClean);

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
          <span>{resolvedProvider.toUpperCase()}</span>
          {isDemoOrSearch && (
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#b45309', background: '#fef3c7', border: '1px solid #fde68a', padding: '1px 6px', borderRadius: 4 }}>
              Demo
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {eta && (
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
          )}
          {delivery_fee && (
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
          )}
        </div>
      </div>

      {/* Itemized List with Separate Direct Link for Each Product */}
      {items && items.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 14 }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#ea580c', display: 'flex', alignItems: 'center', gap: 5 }}>
            <span>🔗 Separate Direct Order Links for Each Item:</span>
          </div>
          {items.map((item, idx) => {
            const cleanQuery = cleanSwiggyQuery(item.search_query || item.name);
            const itemUrl = resolveSwiggyOrderUrl(item.url, cleanQuery);
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.85rem',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.name}
                  </span>
                  {item.qty && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', background: 'var(--border-subtle)', padding: '1px 6px', borderRadius: 4, whiteSpace: 'nowrap' }}>
                      {item.qty}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                    {item.price}
                  </span>
                  <a
                    href={itemUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '4px 9px',
                      borderRadius: 6,
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: '#fff7ed',
                      color: '#ea580c',
                      border: '1px solid #fed7aa',
                      textDecoration: 'none',
                      transition: 'all 0.15s ease',
                      boxShadow: '0 1px 2px rgba(234, 88, 12, 0.1)',
                    }}
                    title={`Open ${item.name} on Swiggy Instamart`}
                  >
                    <span>Open</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            );
          })}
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
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {total ? 'Estimated Total' : resolvedProvider}
          </span>
          <div style={{ fontSize: total ? '1.15rem' : '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {total || 'Open Swiggy to see prices'}
          </div>
        </div>

        {resolvedOrderUrl && (
          <a
            href={resolvedOrderUrl}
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
            <span>{isFood ? 'Open Swiggy Food' : 'Open Swiggy'}</span>
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}
