// Clearly labelled demo answers, shown only when no live search is available.
const DEMO = [
  { words: ['dam', 'paani', 'pani', 'water', 'reservoir'], text: 'Bhakra Dam ka paani ka star 1,642 feet (78% bhara) hai. Demo data — asli nahi.' },
  { words: ['khabar', 'news', 'samachar'], text: 'Aaj ki badi khabar: Tier 2 shehron mein digital saksharta camp badh rahe hain. Demo data — asli nahi.' },
  { words: ['mausam', 'weather', 'barish'], text: 'Jaipur mein aasman saaf hai, 26°C. Demo data — asli nahi.' },
];

export function demoAnswer(text) {
  const lower = (text || '').toLowerCase();
  for (const item of DEMO) {
    if (item.words.some((w) => new RegExp(`\\b${w}\\b`).test(lower))) return item.text;
  }
  return null;
}
