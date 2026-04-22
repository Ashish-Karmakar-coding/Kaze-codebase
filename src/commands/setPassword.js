/**
 * setPassword.js
 * `kaze set-password <password>`
 * Hashes and stores the given password in .kaze/config.json.
 */

import chalk from 'chalk';
import ora from 'ora';
import { readConfig, writeConfig } from '../utils/config.js';
import { hashPassword } from '../utils/crypto.js';

/**
 * @param {string} password  The plaintext password provided by the user.
 */
export async function setPasswordCommand(password) {
  if (!password || password.trim().length === 0) {
    console.error(chalk.red('  ✖ Password cannot be empty.'));
    process.exit(1);
  }

  const spinner = ora({
    text: chalk.dim('Hashing password…'),
    color: 'cyan',
  }).start();

  try {
    const config = readConfig();
    const hash = await hashPassword(password);
    config.passwordHash = hash;
    writeConfig(config);

    spinner.succeed(chalk.green('Password set successfully!'));
    console.log(chalk.dim('  Hash stored in .kaze/config.json'));
    console.log(chalk.dim('  Run `kaze host` to start sharing.'));
    console.log('');
  } catch (err) {
    spinner.fail(chalk.red(`Failed to set password: ${err.message}`));
    process.exit(1);
  }
}
