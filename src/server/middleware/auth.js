/**
 * auth.js
 * Express middleware that authenticates requests using the stored bcrypt hash.
 *
 * Accepts the password via:
 *   1. Authorization header:  `Authorization: Bearer <password>`
 *   2. Query parameter:       `?pw=<password>`
 *
 * If neither is present, or verification fails, responds with 401.
 */

import { verifyPassword } from '../../utils/crypto.js';
import { readConfig } from '../../utils/config.js';

/**
 * Returns an Express middleware function that guards routes with bcrypt verification.
 * @returns {import('express').RequestHandler}
 */
export function authMiddleware() {
  return async (req, res, next) => {
    let candidate;

    // 1. Try Authorization header: "Bearer <password>"
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      candidate = authHeader.slice(7).trim();
    }

    // 2. Fall back to query param: ?pw=<password>
    if (!candidate && req.query.pw) {
      candidate = String(req.query.pw);
    }

    if (!candidate) {
      res.status(401).json({
        error: 'Unauthorized',
        hint: 'Provide the password via the Authorization: Bearer header or ?pw= query param.',
      });
      return;
    }

    try {
      const config = readConfig();

      if (!config.passwordHash) {
        res.status(500).json({ error: 'Host has not set a password. Run `kaze set-password` first.' });
        return;
      }

      const valid = await verifyPassword(candidate, config.passwordHash);

      if (!valid) {
        res.status(401).json({ error: 'Incorrect password.' });
        return;
      }

      next();
    } catch (err) {
      res.status(500).json({ error: `Server error during authentication: ${err.message}` });
    }
  };
}
