/**
 * Computes a cryptographic SHA-256 hex digest from an ArrayBuffer or Uint8Array
 * using the standard Web Crypto API.
 *
 * @param {ArrayBuffer|Uint8Array} data
 * @returns {Promise<string>} 64-character lowercase hex string
 */
export async function computeSHA256(data) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is not available in this environment.');
  }
  const buffer = data instanceof Uint8Array ? data : new Uint8Array(data);
  const hashBuffer = await subtle.digest('SHA-256', buffer);
  const hashArray = new Uint8Array(hashBuffer);
  let hex = '';
  for (let i = 0; i < hashArray.length; i++) {
    hex += hashArray[i].toString(16).padStart(2, '0');
  }
  return hex;
}
