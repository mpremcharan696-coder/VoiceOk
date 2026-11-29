/**
 * Wake Word Detection & Activation Utilities
 * Handles continuous passive background listening and wakes up on {personalizedName}.
 */

export function detectWakeWord(text, wakeWord = 'voiceok') {
  if (!text) return { detected: false, command: '' };

  const target = (wakeWord || 'voiceok').trim().toLowerCase();
  const lower = text.toLowerCase().trim();

  // Escape special regex characters in custom wake word
  const escapedTarget = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Match common phonetic variations for popular names
  let targetPattern = escapedTarget;
  if (target === 'voiceok' || target === 'voice ok') {
    targetPattern = '(?:voice\\s*ok|voiceok|voyce\\s*ok|wise\\s*ok|boys\\s*ok|dost|dhost)';
  } else if (target === 'dost') {
    targetPattern = '(?:dost|dhost|dosth|dhosh|dostji|dostu)';
  } else if (target === 'jarvis') {
    targetPattern = '(?:jarvis|zarvis|jarvisji)';
  } else if (target === 'chitti') {
    targetPattern = '(?:chitti|chiti|chitti robot)';
  } else if (target === 'mitra') {
    targetPattern = '(?:mitra|mithra|mitraji)';
  }

  // Pattern: (hey|hi|hello|arre|are|sun|suno|namaste|ok)? <wakeWord> [,:-] <command>
  const prefixRegex = new RegExp(
    `^(?:hey|hi|hello|arre|are|sun|suno|namaste|ok)?\\s*${targetPattern}(?:[\\s,:\\-]+(.*))?$`,
    'i'
  );

  const prefixMatch = text.match(prefixRegex);
  if (prefixMatch) {
    const command = (prefixMatch[1] || '').trim();
    return { detected: true, command };
  }

  // Also match wake word appearing anywhere in the sentence
  const anywhereRegex = new RegExp(`\\b${targetPattern}\\b`, 'i');
  if (anywhereRegex.test(lower)) {
    // Remove the wake word and any preceding salutation from the command text
    const cleanCommand = text
      .replace(new RegExp(`\\b(?:hey|hi|hello|arre|are|sun|suno|namaste|ok)?\\s*${targetPattern}[,:\\s]*`, 'gi'), ' ')
      .trim();
    return { detected: true, command: cleanCommand };
  }

  return { detected: false, command: '' };
}

export function getWakeAcknowledgment(wakeWord = 'voiceOK', uiLang = 'hinglish') {
  const name = wakeWord.charAt(0).toUpperCase() + wakeWord.slice(1);
  switch (uiLang) {
    case 'te':
      return `అవును, నేను ${name}. చెప్పండి, నేను వింటున్నాను!`;
    case 'tenglish':
      return `Avunu, nenu ${name}. Cheppandi, nenu vintunnanu!`;
    case 'ta':
      return `ஆம், நான் ${name}. சொல்லுங்கள், கேட்கிறேன்!`;
    case 'tanglish':
      return `Aam, naan ${name}. Sollunga, ketkiren!`;
    case 'kn':
      return `ಹೌದು, ನಾನು ${name}. ಹೇಳಿ, ನಾನು ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ!`;
    case 'kanglish':
      return `Haudu, naanu ${name}. Heli, kelisikolluttiddene!`;
    case 'hi':
      return `हाँ, मैं ${name} हूँ। बोलिए, मैं सुन रहा हूँ!`;
    case 'en':
      return `Yes, I am ${name}! I'm listening, how can I help?`;
    case 'hinglish':
    default:
      return `Haan, main ${name} hoon! Boliye, main sun raha hoon.`;
  }
}
