/**
 * Encode a UTF-8 string to Base64url (RFC 4648 §5, no padding).
 * @param {string} str - Raw content string
 * @returns {string} Base64url-encoded string (URL-safe, no +/=/)
 * @throws {TypeError} if str is not a string
 */
export function toBase64url(str) {
  if (typeof str !== 'string') throw new TypeError('str must be a string');
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach(b => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Decode a Base64url string back to a UTF-8 string.
 * @param {string} b64url - Base64url-encoded string
 * @returns {string} Decoded UTF-8 string
 * @throws {Error} if b64url is not valid Base64url
 */
export function fromBase64url(b64url) {
  if (typeof b64url !== 'string') throw new TypeError('b64url must be a string');
  const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
