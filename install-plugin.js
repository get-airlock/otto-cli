#!/usr/bin/env node

// Otto Plugin Installer for Claude Code
// Copies Otto skills, commands, and references into ~/.claude/

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLAUDE_DIR = join(homedir(), '.claude');
const SKILLS_DIR = join(CLAUDE_DIR, 'skills');
const COMMANDS_DIR = join(CLAUDE_DIR, 'commands');

console.log('');
console.log('\x1b[36m  Installing Agent OTTO for Claude Code...\x1b[0m');
console.log('');

// Ensure directories exist
[SKILLS_DIR, COMMANDS_DIR].forEach(dir => {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
});

// Source: the plugin directory bundled with this package
const PLUGIN_DIR = join(__dirname, 'plugin');

if (!existsSync(PLUGIN_DIR)) {
  console.log('\x1b[31m  Error: Plugin directory not found at ' + PLUGIN_DIR + '\x1b[0m');
  console.log('\x1b[90m  This package may not have been built correctly.\x1b[0m');
  process.exit(1);
}

// Copy skills
const skillsSrc = join(PLUGIN_DIR, 'skills');
if (existsSync(skillsSrc)) {
  cpSync(skillsSrc, SKILLS_DIR, { recursive: true, force: true });
  console.log('\x1b[32m  ✓\x1b[0m Skills installed');
}

// Copy commands
const commandsSrc = join(PLUGIN_DIR, 'commands');
if (existsSync(commandsSrc)) {
  cpSync(commandsSrc, COMMANDS_DIR, { recursive: true, force: true });
  console.log('\x1b[32m  ✓\x1b[0m Commands installed');
}

// Copy connectors doc
const connectorsSrc = join(PLUGIN_DIR, 'CONNECTORS.md');
if (existsSync(connectorsSrc)) {
  cpSync(connectorsSrc, join(CLAUDE_DIR, 'CONNECTORS.md'));
}

console.log('');
console.log('\x1b[32m  Agent OTTO installed successfully.\x1b[0m');
console.log('');
console.log('\x1b[90m  What you get:\x1b[0m');
console.log('\x1b[90m  • 17 PI behavioral personas\x1b[0m');
console.log('\x1b[90m  • 81 community skills\x1b[0m');
console.log('\x1b[90m  • 4 workflow chambers (Discovery → Build → Verify → Ship)\x1b[0m');
console.log('\x1b[90m  • /otto command to activate\x1b[0m');
console.log('');
console.log('\x1b[36m  Usage:\x1b[0m');
console.log('\x1b[90m  In any Claude Code session, type:\x1b[0m');
console.log('\x1b[1m  /otto build a REST API for user authentication\x1b[0m');
console.log('');
console.log('\x1b[90m  Otto will route the right persona, chamber, and skills.\x1b[0m');
console.log('\x1b[90m  airlocklabs.io\x1b[0m');
console.log('');
