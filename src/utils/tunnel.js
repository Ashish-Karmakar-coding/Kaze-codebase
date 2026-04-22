/**
 * tunnel.js
 * Spawns `cloudflared tunnel --url http://localhost:<port>` as a child process,
 * parses its stderr output to extract the public trycloudflare.com URL,
 * and returns { url, process } once the tunnel is live.
 *
 * Cloudflare Tunnel prints the URL to stderr, not stdout.
 */

import { spawn } from 'child_process';

const TUNNEL_TIMEOUT_MS = 45_000; // 45 seconds
// Regex that matches a trycloudflare.com HTTPS URL anywhere in a log line
const URL_REGEX = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;

/**
 * Starts a Cloudflare Quick Tunnel pointing at the given local port.
 *
 * @param {number} port         Local port the Express server is listening on.
 * @param {boolean} verbose     If true, forward cloudflared stderr to console.
 * @returns {Promise<{ url: string, process: import('child_process').ChildProcess }>}
 */
export function startTunnel(port, verbose = false) {
  return new Promise((resolve, reject) => {
    let cloudflared;

    // --- Check if cloudflared is available before spawning ---
    try {
      cloudflared = spawn('cloudflared', ['tunnel', '--url', `http://localhost:${port}`], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch {
      reject(
        new Error(
          'Could not find `cloudflared` on your PATH.\n' +
          'Install it from: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/'
        )
      );
      return;
    }

    let resolved = false;

    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        cloudflared.kill();
        reject(new Error('Timed out waiting for Cloudflare Tunnel URL (45s). Is cloudflared installed?'));
      }
    }, TUNNEL_TIMEOUT_MS);

    // Cloudflare Tunnel URL appears in stderr
    cloudflared.stderr.setEncoding('utf-8');
    cloudflared.stderr.on('data', (chunk) => {
      if (verbose) process.stderr.write(chunk);

      if (resolved) return;

      const match = chunk.match(URL_REGEX);
      if (match) {
        resolved = true;
        clearTimeout(timeout);
        resolve({ url: match[0], process: cloudflared });
      }
    });

    // Also scan stdout just in case future versions change behaviour
    cloudflared.stdout.setEncoding('utf-8');
    cloudflared.stdout.on('data', (chunk) => {
      if (verbose) process.stdout.write(chunk);

      if (resolved) return;

      const match = chunk.match(URL_REGEX);
      if (match) {
        resolved = true;
        clearTimeout(timeout);
        resolve({ url: match[0], process: cloudflared });
      }
    });

    cloudflared.on('error', (err) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);

        if (err.code === 'ENOENT') {
          reject(
            new Error(
              'Could not find `cloudflared` on your PATH.\n' +
              'Install it from: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/'
            )
          );
        } else {
          reject(new Error(`cloudflared process error: ${err.message}`));
        }
      }
    });

    cloudflared.on('exit', (code) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        reject(new Error(`cloudflared exited unexpectedly with code ${code}.`));
      }
    });
  });
}
