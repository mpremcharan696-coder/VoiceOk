export default function CaptionBar({ text, name = 'VoiceOK' }) {
  if (!text) return null;
  return (
    <div className="caption-bar" role="status" aria-live="polite">
      <span className="caption-tag">{name}:</span> {text}
    </div>
  );
}
