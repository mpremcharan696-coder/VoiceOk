import { useState } from 'react';

export default function TextModeInput({ onSubmit }) {
  const [value, setValue] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setValue('');
  };

  return (
    <form className="text-mode-form" onSubmit={handleSubmit}>
      <input
        type="text"
        className="text-mode-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Yahan likhein: Ramesh ko 500 rupaye bhejo"
        aria-label="Type your request"
      />
      <button type="submit" className="btn-primary">
        Bhejo
      </button>
    </form>
  );
}

