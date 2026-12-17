// Allow secure web links and paths on this site. Never accept active URL schemes.
export function safeContentLink(raw, base = location.href) {
  const input = String(raw ?? '').trim();
  if (!input || /[\u0000-\u0020\u007f\\]/u.test(input) || input.startsWith('//')) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(input) && !/^https:\/\/[^/]/i.test(input)) return '';
  try {
    const url = new URL(input, base);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
