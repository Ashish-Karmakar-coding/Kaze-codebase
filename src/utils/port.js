/**
 * port.js
 * Finds a random available local port using the get-port package.
 */

import getPort from 'get-port';

/**
 * Returns a free random local port number.
 * @returns {Promise<number>}
 */
export async function getFreePort() {
  return getPort();
}
