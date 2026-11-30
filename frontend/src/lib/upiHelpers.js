/**
 * UPI Helper Configuration for Indian Payment Apps
 * Supports Google Pay (GPay), PhonePe, Paytm, and generic BHIM / UPI
 */

export const UPI_APP_CONFIGS = [
  {
    id: 'gpay',
    name: 'Google Pay',
    brandName: 'GPay',
    themeColor: '#1a73e8',
    bgColor: '#ffffff',
    borderColor: '#4285f4',
    textColor: '#1f1f1f',
    badgeBg: '#e8f0fe',
    badgeText: '#174ea6',
    defaultSuffix: '@okaxis',
    suffixes: ['@okaxis', '@okhdfcbank', '@okicici', '@oksbi'],
    packageName: 'com.google.android.apps.nbu.paisa.user',
    customScheme: 'tez',
    subtitle: 'Axis / HDFC / ICICI / SBI',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    brandName: 'PhonePe',
    themeColor: '#5f259f',
    bgColor: '#5f259f',
    borderColor: '#5f259f',
    textColor: '#ffffff',
    badgeBg: '#f3e8ff',
    badgeText: '#6b21a8',
    defaultSuffix: '@ybl',
    suffixes: ['@ybl', '@ibl', '@axl'],
    packageName: 'com.phonepe.app',
    customScheme: 'phonepe',
    subtitle: 'YES Bank / ICICI / Axis',
  },
  {
    id: 'paytm',
    name: 'Paytm',
    brandName: 'Paytm',
    themeColor: '#002970',
    accentColor: '#00baf2',
    bgColor: '#002970',
    borderColor: '#00baf2',
    textColor: '#ffffff',
    badgeBg: '#e0f2fe',
    badgeText: '#0369a1',
    defaultSuffix: '@paytm',
    suffixes: ['@paytm', '@ptaxis', '@ptyes'],
    packageName: 'net.one97.paytm',
    customScheme: 'paytmmp',
    subtitle: 'Paytm Payments Bank',
  },
  {
    id: 'bhim',
    name: 'BHIM / Any UPI',
    brandName: 'UPI',
    themeColor: '#00843d',
    bgColor: '#00843d',
    borderColor: '#00843d',
    textColor: '#ffffff',
    badgeBg: '#ecfdf5',
    badgeText: '#065f46',
    defaultSuffix: '@upi',
    suffixes: ['@upi'],
    packageName: 'in.org.npci.upiapp',
    customScheme: 'upi',
    subtitle: 'Standard NPCI UPI / BHIM',
  },
];

export const ALL_UPI_SUFFIXES = [
  { app: 'gpay', suffix: '@okaxis', label: 'GPay (Axis)' },
  { app: 'gpay', suffix: '@okhdfcbank', label: 'GPay (HDFC)' },
  { app: 'gpay', suffix: '@okicici', label: 'GPay (ICICI)' },
  { app: 'gpay', suffix: '@oksbi', label: 'GPay (SBI)' },
  { app: 'phonepe', suffix: '@ybl', label: 'PhonePe (YBL)' },
  { app: 'phonepe', suffix: '@ibl', label: 'PhonePe (IBL)' },
  { app: 'phonepe', suffix: '@axl', label: 'PhonePe (AXL)' },
  { app: 'paytm', suffix: '@paytm', label: 'Paytm' },
  { app: 'generic', suffix: '@upi', label: 'BHIM / Standard' },
];

/**
 * Extracts base handle (phone 10 digits, or username before @)
 */
export function extractBaseHandle(contact) {
  if (!contact) return 'user';
  if (contact.phone) {
    const digits = String(contact.phone).replace(/\D/g, '');
    if (digits.length >= 10) return digits.slice(-10);
  }
  if (contact.upi) {
    const [handle] = contact.upi.split('@');
    if (handle) return handle.trim();
  }
  if (contact.name) {
    return contact.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  return 'user';
}

/**
 * Builds the specific VPA string given handle and suffix
 */
export function buildVpa(handle, suffix) {
  const cleanHandle = (handle || '').trim();
  const cleanSuffix = (suffix || '@upi').startsWith('@') ? suffix : `@${suffix}`;
  return `${cleanHandle}${cleanSuffix}`;
}

/**
 * Builds universal and app-targeted deep link URLs
 */
export function generateUpiUris({ vpa, name, amount, appConfig }) {
  const encPa = encodeURIComponent(vpa);
  const encPn = encodeURIComponent(name || 'Payee');
  const encAm = encodeURIComponent(String(amount));
  const query = `pa=${encPa}&pn=${encPn}&am=${encAm}&cu=INR`;

  const universal = `upi://pay?${query}`;
  const custom = appConfig?.customScheme ? `${appConfig.customScheme}://upi/pay?${query}` : universal;
  const androidIntent = appConfig?.packageName
    ? `intent://upi/pay?${query}#Intent;scheme=upi;package=${appConfig.packageName};end`
    : universal;

  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  return {
    universal,
    custom,
    androidIntent,
    primaryUri: isAndroid ? androidIntent : custom,
  };
}
