/**
 * app.js
 * Express application factory.
 *
 * Routes:
 *   GET /ping      — Health check (no auth). Used by `kaze get` to verify connectivity.
 *   GET /download  — Auth-protected. Streams the hosted directory as a tar archive.
 */

import express from 'express';
import { authMiddleware } from './middleware/auth.js';
import { readConfig } from '../utils/config.js';
import { packDirectory } from '../utils/tar.js';

/**
 * Creates and returns a configured Express application.
 *
 * @param {string} dir     Absolute path to the directory being shared.
 * @param {boolean} verbose If true, log requests to stdout.
 * @returns {import('express').Application}
 */
export function createApp(dir, verbose = false) {
  const app = express();

  // Minimal request logger (only in verbose mode)
  if (verbose) {
    app.use((req, _res, next) => {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
      next();
    });
  }

  // -------------------------------------------------------------------
  // GET /ping — unauthenticated health check
  // -------------------------------------------------------------------
  app.get('/ping', (_req, res) => {
    res.json({ status: 'ok', name: 'kaze' });
  });

  // -------------------------------------------------------------------
  // GET /download — authenticated tar stream
  // -------------------------------------------------------------------
  app.get('/download', authMiddleware(), (req, res) => {
    const config = readConfig();

    res.setHeader('Content-Type', 'application/x-tar');
    res.setHeader('Transfer-Encoding', 'chunked');
    // Suggest a filename for curl/wget users
    res.setHeader('Content-Disposition', 'attachment; filename="kaze-transfer.tar"');

    const packStream = packDirectory(dir, config.ignore ?? []);

    // If the client disconnects mid-stream, destroy the pack stream to avoid leaks
    req.on('close', () => packStream.destroy());

    packStream.on('error', (err) => {
      if (verbose) console.error('[kaze] Pack error:', err.message);
      // Headers already sent; can't send a JSON error — just end the response
      res.end();
    });

    packStream.pipe(res);
  });

  return app;
}
