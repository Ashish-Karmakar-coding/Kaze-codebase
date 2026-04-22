/**
 * config.js
 * Manages the .kaze/config.json file in the current working directory.
 */

import fs from 'fs';
import path from 'path';

const KAZE_DIR = '.kaze';
const CONFIG_FILE = 'config.json';

/** @returns {string} Absolute path to the .kaze directory */
function kazeDirPath() {
  return path.join(process.cwd(), KAZE_DIR);
}

/** @returns {string} Absolute path to config.json */
function configPath() {
  return path.join(kazeDirPath(), CONFIG_FILE);
}

/**
 * Returns true if the .kaze/config.json exists in cwd.
 * @returns {boolean}
 */
export function configExists() {
  return fs.existsSync(configPath());
}

/**
 * Reads and parses the .kaze/config.json file.
 * @returns {{ passwordHash: string | null, ignore: string[] }}
 * @throws if the config file does not exist
 */
export function readConfig() {
  if (!configExists()) {
    throw new Error(
      'No .kaze config found in this directory.\nRun `kaze init` first.'
    );
  }
  const raw = fs.readFileSync(configPath(), 'utf-8');
  return JSON.parse(raw);
}

/**
 * Writes a config object to .kaze/config.json.
 * @param {{ passwordHash: string | null, ignore: string[] }} config
 */
export function writeConfig(config) {
  fs.mkdirSync(kazeDirPath(), { recursive: true });
  fs.writeFileSync(configPath(), JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * Returns the default config shape.
 * @returns {{ passwordHash: null, ignore: string[] }}
 */
export function defaultConfig() {
  return {
    passwordHash: null,
    ignore: ['.git', 'node_modules', '.kaze'],
  };
}
