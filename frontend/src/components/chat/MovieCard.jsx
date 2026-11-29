import { ExternalLink, Film, Clock, MapPin } from 'lucide-react';

export default function MovieCard({ data }) {
  if (!data) return null;

  const { movie_title, poster, language_format, theaters = [], booking_url = 'https://in.bookmyshow.com' } = data;

  return (
    <div className="deal-card movie-deal-card" style={{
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
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700, color: '#e50914' }}>
          <Film size={16} color="#e50914" />
          <span>CINEMA SHOWTIMES</span>
        </div>
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 600,
          background: 'var(--accent-subtle)',
          color: 'var(--accent-foreground)',
          padding: '2px 8px',
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--accent-border)',
        }}>
          BookMyShow
        </span>
      </div>

      {/* Movie Info with Poster */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 16 }}>
        {poster && (
          <img
            src={poster}
            alt={movie_title}
            style={{
              width: 76,
              height: 104,
              objectFit: 'cover',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              flexShrink: 0,
            }}
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=300&auto=format&fit=crop&q=80';
            }}
          />
        )}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: 6 }}>
            {movie_title}
          </div>
          {language_format && (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>
              {language_format}
            </div>
          )}
          <a
            href={booking_url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.78rem',
              fontWeight: 600,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              background: '#e50914',
              color: '#ffffff',
              textDecoration: 'none',
              width: 'fit-content',
            }}
          >
            <span>View Showtimes</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {/* Theaters & Showtimes */}
      {theaters && theaters.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {theaters.map((t, idx) => (
            <div
              key={idx}
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={13} color="var(--text-muted)" />
                  <span style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                    {t.name}
                  </span>
                </div>
                {t.price && (
                  <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--confirm-text)' }}>
                    {t.price}
                  </span>
                )}
              </div>

              {/* Times pills */}
              {t.times && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {t.times.map((tm, tIdx) => (
                    <span
                      key={tIdx}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: '0.76rem',
                        fontWeight: 500,
                        padding: '3px 8px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-overlay)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Clock size={11} color="var(--text-muted)" />
                      {tm}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          padding: '12px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          fontSize: '0.84rem',
          color: 'var(--text-muted)',
          textAlign: 'center',
        }}>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
            {data.showtimes_note || 'Showtimes: open BookMyShow'}
          </div>
          <div>Tap the link above to view verified schedules on BookMyShow.</div>
        </div>
      )}
    </div>
  );
}
