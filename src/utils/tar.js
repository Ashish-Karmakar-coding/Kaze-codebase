/**
 * tar.js
 * Streaming directory pack/extract via tar-fs.
 *
 * Files are NEVER buffered in memory — the pack stream is piped directly
 * into the HTTP response, and the extract stream is piped from the HTTP
 * response body. This keeps RAM usage flat regardless of folder size.
 */

import tar from 'tar-fs';
import path from 'path';

/**
 * Creates a tar pack stream for the given directory.
 * The stream can be piped directly into an HTTP response.
 *
 * @param {string} dir          Absolute path to the directory to pack.
 * @param {string[]} ignoreList Names/patterns to exclude (e.g. ['.git', 'node_modules']).
 * @returns {import('stream').Readable} A readable tar stream.
 */
export function packDirectory(dir, ignoreList = []) {
  const ignore = new Set(ignoreList);

  return tar.pack(dir, {
    /**
     * tar-fs calls this for every entry before including it.
     * Return false to skip an entry.
     * @param {string} name  The relative path of the entry inside the archive.
     */
    ignore(name) {
      const base = path.basename(name);
      return ignore.has(base);
    },
    // Dereference symlinks so the receiver gets real files
    dereference: false,
  });
}

/**
 * Extracts a tar stream into the given destination directory.
 * Returns a promise that resolves when extraction is complete.
 *
 * @param {import('stream').Readable} readableStream  The incoming tar stream (e.g. HTTP response body).
 * @param {string} dest                                Destination directory.
 * @returns {Promise<void>}
 */
export function extractStream(readableStream, dest) {
  return new Promise((resolve, reject) => {
    const extract = tar.extract(dest);

    extract.on('finish', resolve);
    extract.on('error', reject);
    readableStream.on('error', reject);

    readableStream.pipe(extract);
  });
}
