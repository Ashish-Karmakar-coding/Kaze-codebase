#!/usr/bin/env node
/**
 * index.js
 * Kaze CLI entry point.
 * Registers all commands with Commander and routes them to their handlers.
 */

import { Command } from 'commander';
import chalk from 'chalk';

import { initCommand } from './commands/init.js';
import { setPasswordCommand } from './commands/setPassword.js';
import { hostCommand } from './commands/host.js';
import { getCommand } from './commands/get.js';

const program = new Command();

// ── Global metadata ──────────────────────────────────────────────────────────
program
  .name('kaze')
  .description(
    chalk.cyan('⚡ Kaze') +
    chalk.dim(' — Share any folder instantly over the internet via Cloudflare Tunnels.')
  )
  .version('1.0.0', '-v, --version')
  .addHelpText(
    'after',
    `
${chalk.dim('Examples:')}
  ${chalk.cyan('kaze init')}                              ${chalk.dim('Set up Kaze in the current folder')}
  ${chalk.cyan('kaze set-password')} ${chalk.yellow('mySecret')}              ${chalk.dim('Set the download password')}
  ${chalk.cyan('kaze host')}                              ${chalk.dim('Host the current folder')}
  ${chalk.cyan('kaze host')} ${chalk.yellow('./my-project')}                  ${chalk.dim('Host a specific folder')}
  ${chalk.cyan('kaze get')} ${chalk.yellow('https://xyz.trycloudflare.com mySecret')}  ${chalk.dim('Download files')}
`
  );

// ── kaze init ────────────────────────────────────────────────────────────────
program
  .command('init')
  .description('Initialize Kaze in the current directory (creates .kaze/config.json)')
  .action(initCommand);

// ── kaze set-password ────────────────────────────────────────────────────────
program
  .command('set-password <password>')
  .description('Hash and store a download password in .kaze/config.json')
  .action(setPasswordCommand);

// ── kaze host ────────────────────────────────────────────────────────────────
program
  .command('host [directory]')
  .description('Host the current (or specified) directory over a Cloudflare Tunnel')
  .option('--verbose', 'Show debug output including cloudflared logs', false)
  .action((directory, options) => hostCommand(directory, options));

// ── kaze get ─────────────────────────────────────────────────────────────────
program
  .command('get <url> <password>')
  .description('Download and extract files from a Kaze hosted link')
  .option('-o, --output <directory>', 'Extract into this directory instead of cwd')
  .option('--verbose', 'Show debug output', false)
  .action((url, password, options) => getCommand(url, password, options));

// ── Parse ─────────────────────────────────────────────────────────────────────
program.parseAsync(process.argv).catch((err) => {
  console.error(chalk.red(`\n  ✖ Unexpected error: ${err.message}\n`));
  process.exit(1);
});
