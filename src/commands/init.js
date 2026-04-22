/**
 * init.js
 * `kaze init`
 * Creates a .kaze/config.json in the current working directory.
 */

import chalk from 'chalk';
import ora from 'ora';
import { configExists, writeConfig, defaultConfig } from '../utils/config.js';

export async function initCommand() {
  const spinner = ora({
    text: chalk.dim('Initializing Kaze in this directory…'),
    color: 'cyan',
  }).start();

  if (configExists()) {
    spinner.fail(chalk.yellow('A .kaze config already exists in this directory.'));
    console.log(chalk.dim('  Run `kaze set-password <password>` to update your password.'));
    process.exit(1);
  }

  try {
    writeConfig(defaultConfig());
    spinner.succeed(chalk.green('Kaze initialized successfully!'));
    console.log('');
    console.log(chalk.dim('  ') + chalk.bold('.kaze/config.json') + chalk.dim(' created.'));
    console.log(chalk.dim('  Next step → ') + chalk.cyan('kaze set-password <your-password>'));
    console.log('');
  } catch (err) {
    spinner.fail(chalk.red(`Failed to initialize: ${err.message}`));
    process.exit(1);
  }
}
