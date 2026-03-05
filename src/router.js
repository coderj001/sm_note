import { toBase64url, fromBase64url } from './encoding.js';

/**
 * Parse the current URL fragment into note content.
 * @param {string} fragment - value of window.location.hash.slice(1)
 * @returns {string|null} Decoded content, or null if fragment is absent/invalid
 */
export function parseFragment(fragment) {
  if (!fragment) return null;
  try {
    return fromBase64url(fragment);
  } catch {
    return null;
  }
}

/**
 * Build the full shareable URL for given note content.
 * @param {string} content - Raw note content
 * @returns {string} Full URL: origin + '/#' + base64url(content)
 */
export function buildFragmentUrl(content) {
  return window.location.origin + '/#' + toBase64url(content);
}
