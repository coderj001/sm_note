/**
 * Compute the SHA-256 hex digest of a UTF-8 string.
 * @param {string} content - Raw note content
 * @returns {Promise<string>} 64-char lowercase hex string
 */
export async function sha256hex(content) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content));
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
