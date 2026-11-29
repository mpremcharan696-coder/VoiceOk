import { Sparkles, Brain, Loader2 } from 'lucide-react';

export default function ThinkingStatus({ message = 'Thinking...', isImage = false }) {
  return (
    <div className="thinking-status-bar" role="status" aria-live="polite">
      <div className="thinking-pulse-dot" />
      {isImage ? (
        <Sparkles size={16} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
      ) : (
        <Brain size={16} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
      )}
      <span className="thinking-shimmer-text">
        {message}
      </span>
    </div>
  );
}
