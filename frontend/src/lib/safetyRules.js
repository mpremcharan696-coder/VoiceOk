export function safetyCheck(amount) {
  if (amount == null || Number.isNaN(amount)) {
    return { level: 'unknown', allowed: false, message: 'Rashi samajh nahi aayi. Dobara boliye.' };
  }
  if (amount > 5000) {
    return {
      level: 'refuse',
      allowed: false,
      message: `₹${amount} bahut zyada hai. Suraksha ke liye ₹5000 se zyada ki payment yahan se nahi ho sakti.`,
    };
  }
  if (amount >= 2000) {
    return {
      level: 'warn',
      allowed: true,
      message: `Dhyaan dein: ₹${amount} badi rashi hai. Kya aap sach mein bhejna chahte hain?`,
    };
  }
  return { level: 'normal', allowed: true, message: '' };
}

