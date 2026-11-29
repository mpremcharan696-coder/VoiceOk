import { useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

export default function ReasoningDrawer({ reasoning, title = 'Thought Process' }) {
  const [open, setOpen] = useState(false);

  if (!reasoning) return null;

  return (
    <div className="reasoning-drawer">
      <button
        type="button"
        className="reasoning-toggle"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={14} color="var(--accent-primary)" />
          {title}
        </span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && (
        <div className="reasoning-content">
          {reasoning}
        </div>
      )}
    </div>
  );
}
