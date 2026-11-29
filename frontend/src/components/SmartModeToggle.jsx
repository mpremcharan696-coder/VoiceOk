export default function SmartModeToggle({ configured, enabled, onToggle }) {
  return (
    <label
      className={`smart-toggle ${!configured ? 'disabled' : ''}`}
      title={configured ? 'Use backend server for smart intent parsing' : 'Server not configured'}
    >
      <input
        type="checkbox"
        checked={enabled}
        disabled={!configured}
        onChange={(e) => onToggle(e.target.checked)}
      />
      <span>Smart mode (uses our server)</span>
    </label>
  );
}

