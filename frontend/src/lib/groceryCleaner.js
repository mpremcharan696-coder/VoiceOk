const GROCERY_FALLBACK_MAP = {
  doodh: 'milk',
  dudh: 'milk',
  anda: 'eggs',
  ande: 'eggs',
  roti: 'bread',
  dahi: 'curd',
  makkhan: 'butter',
  pyaaz: 'onion',
  pyaz: 'onion',
  tamatar: 'tomato',
  aloo: 'potato',
  aalu: 'potato',
  chini: 'sugar',
  namak: 'salt',
  tel: 'cooking oil',
  chai: 'tea',
  paneer: 'paneer',
  atta: 'atta',
  chawal: 'rice',
  palu: 'milk',
  guddu: 'egg',
  gudlu: 'eggs',
  kura: 'vegetables',
  kuralu: 'vegetables',
  paal: 'milk',
  muttai: 'eggs',
  haalu: 'milk',
  motte: 'eggs',
};

const FOOD_TYPO_MAP = {
  chiken: 'chicken',
  chikken: 'chicken',
  chickn: 'chicken',
  birani: 'biryani',
  biryany: 'biryani',
  biriyani: 'biryani',
  briyani: 'biryani',
  piza: 'pizza',
  burgur: 'burger',
  chilly: 'chilli',
};

const SWIGGY_STOP_WORDS = new Set([
  'i', 'want', 'to', 'order', 'buy', 'get', 'need', 'please', 'can', 'you', 'me', 'a', 'an', 'the',
  'some', 'for', 'from', 'and', 'with', 'deliver', 'delivery', 'search', 'find', 'bring', 'send', 'have', 'in',
  'swiggy', 'instamart', 'se', 'aur', 'mangwa', 'do', 'dijiye', 'lao', 'la', 'le', 'aao', 'chahiye',
  'karo', 'kar', 'bhej', 'bhejo', 'mujhe', 'humko', 'hume', 'lena', 'hai', 'karna', 'kripya', 'par', 'pe',
  'kavali', 'kavale', 'cheyyi', 'cheyandi', 'pampinchu', 'pettu', 'pettandi', 'naku', 'ippudu',
  'venum', 'vendum', 'pannu', 'pannunga', 'anupu', 'enakku',
  'beku', 'maadi', 'thanni', 'kodi', 'nanage',
]);

const RESTAURANT_FOOD_REGEX = /\b(biryani|birani|pizza|burger|chicken|chiken|momos|noodles|curry|roll|rolls|thali|dosa|idli|vada|sandwich|rice|fried rice|friedrice|meal|meals|paneer tikka|tikka|kebab|kabab|pasta|cake|ice cream|icecream|shawarma|paratha|naan|soup|chaat|paneer butter masala|butter chicken|dal makhani|chole bhature|pav bhaji)\b/i;

export function cleanSwiggyQuery(rawName) {
  if (!rawName) return 'groceries';
  let s = String(rawName).trim();
  s = s.replace(/\(.*?\)/g, '');
  s = s.replace(/\b\d+\s*(?:plates?|plate|portions?|serving|litre|l|ml|kg|g|gm|pcs|pieces?|pack|packs|tray)?\b/gi, '');
  s = s.replace(/\b(fresh|farm|pure|organic|best|packet|whole|natural|desi|cow)\b/gi, '');

  const words = s.toLowerCase().match(/[a-z\u0900-\u097F\u0C00-\u0C7F\u0B80-\u0BFF\u0C80-\u0CFF]+/g) || [];
  const cleaned = [];

  for (const w of words) {
    if (SWIGGY_STOP_WORDS.has(w)) continue;
    const mapped = FOOD_TYPO_MAP[w] || GROCERY_FALLBACK_MAP[w] || w;
    if (mapped.length > 1) {
      cleaned.push(mapped);
    }
  }

  const result = cleaned.join(' ').trim();
  return result || 'groceries';
}

export function isSwiggyRestaurantFood(cleanQuery) {
  return RESTAURANT_FOOD_REGEX.test(cleanQuery);
}

export function getSwiggySearchUrl(cleanQuery) {
  const query = cleanQuery || 'groceries';
  if (isSwiggyRestaurantFood(query)) {
    return `https://www.swiggy.com/search?query=${encodeURIComponent(query)}`;
  }
  return `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(query)}`;
}

export function resolveSwiggyOrderUrl(rawUrl, cleanQuery) {
  const query = cleanQuery || 'groceries';
  const isFood = isSwiggyRestaurantFood(query);
  if (isFood) {
    return `https://www.swiggy.com/search?query=${encodeURIComponent(query)}`;
  }
  if (rawUrl && rawUrl.includes('/instamart/')) {
    return rawUrl;
  }
  return `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(query)}`;
}
