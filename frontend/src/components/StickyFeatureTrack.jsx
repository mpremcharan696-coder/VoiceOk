import { useEffect, useRef, useState } from 'react';

export default function StickyFeatureTrack({ children }) {
  const trackRef = useRef(null);
  const pinRef = useRef(null);
  const stripRef = useRef(null);
  const rafId = useRef(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    const pin = pinRef.current;
    const strip = stripRef.current;
    if (!track || !pin || !strip) return;

    const isWide = () => window.innerWidth > 900;

    /* recalculate sticky height and scrollable distance */
    function recalc() {
      if (isWide()) {
        /* Extra margin ensures the 5th (last) card scrolls completely and comfortably into view */
        const endMargin = Math.max(80, (window.innerWidth - 1000) / 2);
        const overflow = Math.max(0, strip.scrollWidth - window.innerWidth + endMargin);
        const pinH = pin.offsetHeight || window.innerHeight;
        track.style.height = Math.round(pinH + overflow) + 'px';
        updateScroll();
      } else {
        track.style.height = '';
        strip.style.transform = '';
        setProgress(0);
      }
    }

    function updateScroll() {
      if (!isWide()) return;
      const rect = track.getBoundingClientRect();
      const scrollable = track.offsetHeight - pin.offsetHeight;
      if (scrollable <= 0) return;

      /* progress 0 -> 1 while rect.top is between 0 and -scrollable */
      const p = Math.min(1, Math.max(0, -rect.top / scrollable));
      setProgress(p);

      const endMargin = Math.max(80, (window.innerWidth - 1000) / 2);
      const maxTx = Math.max(0, strip.scrollWidth - window.innerWidth + endMargin);
      const tx = -p * maxTx;
      strip.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
    }

    function onScroll() {
      if (!isWide()) return;
      cancelAnimationFrame(rafId.current);
      rafId.current = requestAnimationFrame(updateScroll);
    }

    recalc();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', recalc);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(recalc);
    }
    const t1 = setTimeout(recalc, 300);
    const t2 = setTimeout(recalc, 800);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', recalc);
      clearTimeout(t1);
      clearTimeout(t2);
      cancelAnimationFrame(rafId.current);
    };
  }, []);

  return (
    <section className="feature-track" id="features" ref={trackRef}>
      <div className="feature-pin" ref={pinRef}>
        <div className="feature-strip" ref={stripRef}>
          {/* intro card — first item in horizontal strip */}
          <div className="feature-intro">
            <span className="feature-label">Features</span>
            <h2>
              Everything You Need,
              <br />
              Just By Speaking
            </h2>
            <p>Scroll to explore what VoiceOK can do →</p>
          </div>

          {children}
        </div>

        {/* progress bar & counter */}
        <div className="feature-progress-wrap">
          <span className="feature-counter">
            0{Math.min(5, Math.floor(progress * 5) + 1)} / 05
          </span>
          <div className="feature-progress">
            <span
              className="feature-bar"
              style={{ width: `${Math.max(4, progress * 100).toFixed(1)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
