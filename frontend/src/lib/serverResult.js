// Decide whether a /understand response from the server can be trusted.
// If not, the app falls back to the local (keyless) matcher.
export function usableServerResult(data) {
  if (!data || typeof data !== 'object') return false;
  if (data.source === 'unavailable') return false; // server has no key or the model call failed
  if (!data.intent || data.intent === 'unknown') return false;
  if (typeof data.confidence === 'number' && data.confidence < 0.6) return false;
  if (data.intent === 'chat' && !data.reply) return false;
  return true;
}
