/**
 * host.js
 * `kaze host [directory]`
 *
 * 1. Validates .kaze config and password.
 * 2. Finds a free local port.
 * 3. Starts the Express server.
 * 4. Spawns a Cloudflare Quick Tunnel.
 * 5. Prints the clean sharing UI.
 * 6. Gracefully shuts down on Ctrl+C.
 */

import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { readConfig, configExists } from '../utils/config.js';
import { getFreePort } from '../utils/port.js';
import { startTunnel } from '../utils/tunnel.js';
import { createApp } from '../server/app.js';

/**
 * @param {string|undefined} directory  Optional target directory. Defaults to cwd.
 * @param {{ verbose: boolean }} options
 */
export async function hostCommand(directory, options = {}) {
  const { verbose = false } = options;
  const targetDir = directory
    ? path.resolve(process.cwd(), directory)
    : process.cwd();

  // ── Preflight checks ──────────────────────────────────────────────────────
  if (!configExists()) {
    console.error(chalk.red('\n  ✖ No .kaze config found.'));
    console.error(chalk.dim('    Run `kaze init` then `kaze set-password <password>` first.\n'));
    process.exit(1);
  }

  const config = readConfig();

  if (!config.passwordHash) {
    console.error(chalk.red('\n  ✖ No password is set.'));
    console.error(chalk.dim('    Run `kaze set-password <password>` first.\n'));
    process.exit(1);
  }

  console.log('');
  console.log(chalk.bold.cyan('  ⚡ Kaze'));
  console.log(chalk.dim(`  Sharing: ${chalk.white(targetDir)}`));
  console.log('');

  // ── Start local server ────────────────────────────────────────────────────
  const portSpinner = ora({ text: chalk.dim('Igniting engines…'), color: 'cyan' }).start();

  let port;
  let server;

  try {
    port = await getFreePort();
    const app = createApp(targetDir, verbose);

    await new Promise((resolve, reject) => {
      server = app.listen(port, '127.0.0.1', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    portSpinner.succeed(
      chalk.green('Server running on ') + chalk.bold.white(`localhost:${port}`)
    );
  } catch (err) {
    portSpinner.fail(chalk.red(`Failed to start server: ${err.message}`));
    process.exit(1);
  }

  // ── Spawn Cloudflare Tunnel ───────────────────────────────────────────────
  const tunnelSpinner = ora({ text: chalk.dim('Establishing tunnel…'), color: 'cyan' }).start();

  let tunnelProcess;
  let tunnelUrl;

  try {
    const result = await startTunnel(port, verbose);
    tunnelProcess = result.process;
    tunnelUrl = result.url;

    tunnelSpinner.succeed(chalk.green('Tunnel established'));
  } catch (err) {
    tunnelSpinner.fail(chalk.red(`Tunnel failed: ${err.message}`));
    server.close();
    process.exit(1);
  }

  // ── Print sharing info ────────────────────────────────────────────────────
  console.log('');
  console.log(
    `  🌐 ${chalk.bold('Hosted Link:')}  ${chalk.underline.cyan(tunnelUrl + '/download')}`
  );
  console.log(`  🔒 ${chalk.dim('Password protected.')}`);
  console.log('');
  console.log(chalk.dim('  Press ') + chalk.bold('Ctrl+C') + chalk.dim(' to stop sharing.'));
  console.log('');

  // ── Graceful shutdown ─────────────────────────────────────────────────────
  const shutdown = () => {
    console.log('');
    const shutdownSpinner = ora({ text: chalk.dim('Shutting down…'), color: 'yellow' }).start();

    if (tunnelProcess && !tunnelProcess.killed) {
      tunnelProcess.kill('SIGTERM');
    }

    server.close(() => {
      shutdownSpinner.succeed(chalk.yellow('Stopped. Goodbye!'));
      console.log('');
      process.exit(0);
    });

    // Force-exit if graceful close takes too long
    setTimeout(() => process.exit(0), 3000);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
