/**
 * get.js
 * `kaze get <url> <password>`
 *
 * 1. Connects to the hosted Kaze URL.
 * 2. Authenticates with the provided password.
 * 3. Streams the tar response directly into the current directory.
 */

import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { extractStream } from '../utils/tar.js';

/**
 * @param {string} url        The full Kaze hosted URL (e.g. https://xyz.trycloudflare.com/download).
 * @param {string} password   The plaintext password.
 * @param {{ output: string, verbose: boolean }} options
 */
export async function getCommand(url, password, options = {}) {
  const { output, verbose = false } = options;
  const dest = output ? path.resolve(process.cwd(), output) : process.cwd();

  // Normalise URL — append /download if the user passed the base URL
  const downloadUrl = url.endsWith('/download') ? url : url.replace(/\/$/, '') + '/download';

  console.log('');
  console.log(chalk.bold.cyan('  ⚡ Kaze'));
  console.log('');

  // ── Connect ───────────────────────────────────────────────────────────────
  const connectSpinner = ora({ text: chalk.dim('Connecting to tunnel…'), color: 'cyan' }).start();

  let response;

  try {
    response = await fetch(downloadUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${password}`,
        'User-Agent': 'kaze-cli/1.0',
      },
    });
  } catch (err) {
    connectSpinner.fail(chalk.red(`Connection failed: ${err.message}`));
    console.error(chalk.dim('  Is the host still running and the URL correct?'));
    console.log('');
    process.exit(1);
  }

  // ── Authenticate ──────────────────────────────────────────────────────────
  if (response.status === 401) {
    connectSpinner.fail(chalk.red('Authentication failed — incorrect password.'));
    console.log('');
    process.exit(1);
  }

  if (!response.ok) {
    connectSpinner.fail(
      chalk.red(`Unexpected server response: ${response.status} ${response.statusText}`)
    );
    console.log('');
    process.exit(1);
  }

  connectSpinner.succeed(chalk.green('Authenticated successfully'));

  // ── Stream & extract ──────────────────────────────────────────────────────
  const extractSpinner = ora({
    text: chalk.dim('Receiving and unpacking files…'),
    color: 'cyan',
  }).start();

  try {
    // response.body is a Web Streams ReadableStream (Node 18+).
    // Convert it to a Node.js Readable for tar-fs compatibility.
    const { Readable } = await import('stream');
    const nodeReadable = Readable.fromWeb(response.body);

    await extractStream(nodeReadable, dest);

    extractSpinner.succeed(chalk.green('Transfer complete!'));
    console.log('');
    console.log(
      chalk.dim('  Files extracted to: ') + chalk.bold.white(dest)
    );
    console.log('');
  } catch (err) {
    extractSpinner.fail(chalk.red(`Failed to extract files: ${err.message}`));
    if (verbose) console.error(err);
    console.log('');
    process.exit(1);
  }
}
