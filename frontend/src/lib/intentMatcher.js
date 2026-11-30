import Fuse from 'fuse.js';
import { MOCK_CONTACTS } from './mockContacts.js';
import { toDigits } from './numberWords.js';
import { cleanSwiggyQuery } from './groceryCleaner.js';

const fuse = new Fuse(MOCK_CONTACTS, {
  keys: ['name'],
  threshold: 0.4,
  includeScore: true,
});

export function findContacts(text) {
  const lower = text.toLowerCase();
  const exact = MOCK_CONTACTS.filter((c) => new RegExp(`\\b${c.name.toLowerCase()}\\b`).test(lower));
  if (exact.length > 0) return exact;

  const words = lower.match(/[a-z]{3,15}/g) || [];
  const matches = [];
  const seen = new Set();
  for (const w of words) {
    if (['rupaye', 'rupees', 'bhejo', 'bhejna', 'message', 'whatsapp', 'karo', 'paanch', 'hazaar'].includes(w)) continue;
    for (const res of fuse.search(w)) {
      if (!seen.has(res.item.id)) {
        seen.add(res.item.id);
        matches.push(res.item);
      }
    }
  }
  return matches.slice(0, 2);
}

export function matchIntent(text, uiLang = 'en') {
  const lower = (text || '').trim().toLowerCase();
  if (!lower) return { intent: 'unknown', contact: null, contacts: [], amount: null, query: null, confidence: 0 };

  if (/^(haan|ha|yes|ok|theek hai|karo|bhejo)$/.test(lower)) {
    return { intent: 'confirm', contact: null, contacts: [], amount: null, query: null, confidence: 0.95 };
  }
  if (/\b(nahi|ruko|cancel|band karo|mat karo)\b/.test(lower)) {
    return { intent: 'cancel', contact: null, contacts: [], amount: null, query: null, confidence: 0.9 };
  }
  if (lower.includes('youtube') || /\b(bhajan|bhajans|gaane|gana|gaana|jana|song|songs|music|video|sunao|suna|play|lagao)\b/.test(lower)) {
    const query = lower.replace(/\b(youtube|music|pe|par|lagao|sunao|suna|chalao|dikhao|mujhe|ka|chahiye|play)\b/g, '').trim() || lower;
    return { intent: 'youtube', contact: null, contacts: [], amount: null, query, confidence: 0.85 };
  }
  if (lower.includes('whatsapp') || /\b(message|sandesh)\b/.test(lower)) {
    const contacts = findContacts(text);
    return { intent: 'whatsapp', contact: contacts[0]?.name || null, contacts, amount: null, query: text.trim(), confidence: 0.85 };
  }
  if (/\b(tum kon|kaun ho|madad|madat|kya kar sak|help|who are you|evaru|yaar)\b/.test(lower)) {
    const helpReplies = {
      en: 'I am voiceOK. I can help you with UPI payments, Swiggy grocery, shopping deal comparison, movie tickets, WhatsApp messages, YouTube Music, and web search hands-free.',
      hi: 'मैं voiceOK हूँ। मैं आपकी यूपीआई पेमेंट, स्विगी ग्रोसरी, शॉपिंग प्राइस कम्पेयर, मूवी टिकट्स, व्हाट्सएप मैसेज, यूट्यूब म्यूजिक और सर्च में मदद कर सकता हूँ।',
      hinglish: 'Main voiceOK hoon. Main aapki UPI payment, Swiggy grocery, shopping price compare, movie tickets, WhatsApp message, YouTube Music aur search mein madad kar sakta hoon.',
      te: 'నేను voiceOK. నేను మీకు యూపీఐ చెల్లింపులు, స్విగ్గీ కిరాణా, షాపింగ్ డీల్స్ పోలిక, సినిమా టిక్కెట్లు, వాట్సాప్ సందేశాలు మరియు యూట్యూబ్ మ్యూజిక్‌లో సహాయం చేయగలను.',
      tenglish: 'Nenu voiceOK. Nenu meeku UPI payments, Swiggy grocery, shopping price compare, movie tickets, WhatsApp messages mariyu YouTube Music lo help cheyagalanu.',
      ta: 'நான் voiceOK. UPI பணம் செலுத்துதல், ஸ்விகி மளிகை, ஷாப்பிங் விலை ஒப்பீடு, திரைப்பட டிக்கெட்டுகள், வாட்ஸ்அப் மற்றும் யூடியூப் மியூசிக்கில் நான் உங்களுக்கு உதவ முடியும்.',
      tanglish: 'Naan voiceOK. Ungalukku UPI payments, Swiggy grocery, shopping price compare, movie tickets, WhatsApp and YouTube Music-la help panna mudiyum.',
      kn: 'ನಾನು voiceOK. ನಾನು ನಿಮಗೆ ಯುಪಿಐ ಪಾವತಿಗಳು, ಸ್ವಿಗ್ಗಿ ದಿನಸಿ, ಶಾಪಿಂಗ್ ಡೀಲ್‌ಗಳು, ಸಿನಿಮಾ ಟಿಕೆಟ್‌ಗಳು, ವಾಟ್ಸಾಪ್ ಮತ್ತು ಯೂಟ್ಯೂಬ್ ಮ್ಯೂಸಿಕ್‌ನಲ್ಲಿ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.',
      kanglish: 'Naanu voiceOK. Nimage UPI payments, Swiggy grocery, shopping price compare, movie tickets, WhatsApp and YouTube Music nalli help maadtheeni.',
      mr: 'मी voiceOK आहे. मी तुम्हाला यूपीआई पेमेंट, स्विगी किराणा, शॉपिंग प्राईस कम्पेअर, चित्रपट तिकीट, व्हॉट्सअॅप आणि यूट्यूब म्युझिकमध्ये मदत करू शकतो.',
    };
    const replyText = helpReplies[uiLang] || helpReplies.en;
    return {
      intent: 'chat',
      contact: null,
      contacts: [],
      amount: null,
      query: null,
      reply: replyText,
      confidence: 0.9,
    };
  }
  if (/\b(buy|kharidna|price|compare|laptop|phone|shoes|deals)\b/.test(lower)) {
    return { intent: 'shopping', contact: null, contacts: [], amount: null, query: text.trim(), confidence: 0.85 };
  }
  const isGroceryOrFood = /\b(swiggy|instamart|grocery|groceries|doodh|milk|bread|eggs|sabzi|fruits|biryani|birani|chicken|chiken|pizza|burger|curry|momos|noodles|khana|food)\b/i.test(lower);
  if (isGroceryOrFood && !/\b(movie|ticket|tickets|theatre|cinema|bhejo|transfer|upi|rupaye|rupees)\b/i.test(lower)) {
    const cleanQ = cleanSwiggyQuery(text);
    return { intent: 'grocery', contact: null, contacts: [], amount: null, query: cleanQ, confidence: 0.88 };
  }
  if (/\b(movie|ticket|tickets|cinema|showtimes|theatre|theater|bookmyshow)\b/.test(lower)) {
    return { intent: 'movie', contact: null, contacts: [], amount: null, query: text.trim(), confidence: 0.85 };
  }
  if (lower.includes('google') || lower.includes('?') || /\b(search|mausam|weather|khabar|news|hospital|kya|kaise|kab|kahan|kaun|kitna|dam|water|level|what|how|when|where|who)\b/.test(lower)) {
    const query = lower.replace(/\b(google|pe|par|search|karo|dekho|batao)\b/g, '').trim() || lower;
    return { intent: 'search', contact: null, contacts: [], amount: null, query, confidence: 0.82 };
  }

  const amount = toDigits(text);
  const contacts = findContacts(text);
  const koMatch = lower.match(/\b([a-z]{3,15})\s+ko\b/);
  const fallbackContact = koMatch && !['mujhe', 'humko', 'aapko', 'unhe', 'kisi'].includes(koMatch[1])
    ? koMatch[1].charAt(0).toUpperCase() + koMatch[1].slice(1)
    : null;
  // A bare number is not a payment: ask for a payment word, or a known contact together with an amount.
  const hasPayWord = /\b(rupaye|rupees|rs|paise|bhejo|bhejna|bhejiye|bhej|bej|de do|dedo|send|pay|upi)\b/.test(lower);
  if (hasPayWord || (amount !== null && contacts.length > 0)) {
    const contactName = contacts[0]?.name || fallbackContact;
    const confidence = contactName && amount ? 0.88 : 0.7;
    return { intent: 'upi', contact: contactName, contacts, amount, query: null, confidence };
  }

  return { intent: 'unknown', contact: null, contacts: [], amount: null, query: null, confidence: 0.3 };
}
