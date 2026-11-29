// Local (keyless) amount parser. In Smart mode the LLM decides the amount; this is the offline fallback.
// Design rule: when unsure, return null so the app asks again. Never guess an amount.
const UNITS = {
  ek: 1, ik: 1, one: 1, do: 2, two: 2, teen: 3, tin: 3, three: 3,
  chaar: 4, char: 4, four: 4, paanch: 5, panch: 5, pach: 5, five: 5,
  chhe: 6, chhah: 6, chah: 6, che: 6, six: 6, saat: 7, sat: 7, seven: 7,
  aath: 8, aat: 8, eight: 8, nau: 9, nine: 9, das: 10, dus: 10, ten: 10,
  gyarah: 11, eleven: 11, barah: 12, twelve: 12, terah: 13, thirteen: 13,
  chaudah: 14, fourteen: 14, pandrah: 15, fifteen: 15, solah: 16, sixteen: 16,
  satrah: 17, seventeen: 17, atharah: 18, eighteen: 18, unnis: 19, nineteen: 19,
  bees: 20, twenty: 20, tees: 30, thirty: 30, chalis: 40, forty: 40,
  pachaas: 50, pachas: 50, fifty: 50, saath: 60, sixty: 60,
  sattar: 70, seventy: 70, assi: 80, eighty: 80, nabbe: 90, ninety: 90,
};
const MULTIPLIERS = { sau: 100, hundred: 100, hazaar: 1000, hazar: 1000, thousand: 1000, lakh: 100000 };
const JOINERS = new Set(['aur', 'and']);
// "bhej do", "de do", "kar do": here "do" means "give/do", not the number 2.
const DO_IS_VERB_AFTER = new Set(['de', 'bhej', 'kar', 'karo', 'bhejo', 'dedo']);
const DIGIT_MULTIPLIERS = { hazaar: 1000, hazar: 1000, thousand: 1000, k: 1000, sau: 100, hundred: 100, lakh: 100000 };

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function evalSegment(words) {
  let total = 0;
  let current = 0;
  for (const w of words) {
    if (has(UNITS, w)) {
      current += UNITS[w];
    } else if (w === 'sau' || w === 'hundred') {
      current = (current || 1) * 100;
    } else if (w === 'lakh') {
      total += (current || 1) * 100000;
      current = 0;
    } else {
      total += (current || 1) * 1000; // hazaar / hazar / thousand
      current = 0;
    }
  }
  return total + current;
}

export function toDigits(text) {
  if (!text) return null;
  const lower = text.toLowerCase();

  if (/\bdhai\s+haza?ar\b/.test(lower)) return 2500;
  if (/\bdedh\s+haza?ar\b/.test(lower)) return 1500;
  if (/\bdhai\s+sau\b/.test(lower)) return 250;
  if (/\bdedh\s+sau\b/.test(lower)) return 150;

  // Digits, optionally followed by a multiplier word: "500", "2 hazaar", "5 sau", "2k".
  const hits = [...lower.matchAll(/\b(\d{1,7}(?:\.\d+)?)\s*(haza?ar|thousand|sau|hundred|lakh|k)?\b/g)];
  if (hits.length > 1) return null; // two numbers in one sentence: do not guess
  if (hits.length === 1) {
    const base = parseFloat(hits[0][1]);
    const mult = hits[0][2] ? DIGIT_MULTIPLIERS[hits[0][2]] || 1 : 1;
    const value = Math.round(base * mult);
    return value > 0 ? value : null;
  }

  // Spoken number words. Only adjacent number words belong together ("paanch sau pachas").
  const words = lower.match(/[a-z]+/g) || [];
  const segments = [];
  let open = null;
  words.forEach((w, i) => {
    let isNumber = has(UNITS, w) || has(MULTIPLIERS, w);
    if (w === 'do' && DO_IS_VERB_AFTER.has(words[i - 1])) isNumber = false;
    if (isNumber) {
      if (!open) {
        open = [];
        segments.push(open);
      }
      open.push(w);
    } else if (!JOINERS.has(w)) {
      open = null;
    }
  });
  if (segments.length !== 1) return null; // none, or several separate numbers: ask again
  const value = evalSegment(segments[0]);
  return value > 0 ? value : null;
}
