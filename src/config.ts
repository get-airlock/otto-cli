import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

export const OTTO_DIR = join(homedir(), '.otto');
export const CONFIG_FILE = join(OTTO_DIR, 'config.yaml');
export const SOUL_FILE = join(OTTO_DIR, 'soul.md');
export const HISTORY_FILE = join(OTTO_DIR, 'history.json');

export interface OttoConfig {
  name: string;
  agentName: string;
  openrouterKey: string;
  defaultModel: string;
  dailyBudget: number; // in dollars
  spentToday: number;
  lastResetDate: string;
  vibe: 'chill' | 'direct' | 'hype' | 'coach';
}

const DEFAULT_CONFIG: OttoConfig = {
  name: '',
  agentName: 'Otto',
  openrouterKey: '',
  defaultModel: 'anthropic/claude-sonnet-4.6',
  dailyBudget: 1.00,
  spentToday: 0,
  lastResetDate: new Date().toISOString().split('T')[0]!,
  vibe: 'direct',
};

export function ensureOttoDir(): void {
  if (!existsSync(OTTO_DIR)) mkdirSync(OTTO_DIR, { recursive: true });
}

export function loadConfig(): OttoConfig {
  ensureOttoDir();
  if (!existsSync(CONFIG_FILE)) return { ...DEFAULT_CONFIG };
  try {
    const raw = readFileSync(CONFIG_FILE, 'utf-8');
    const lines = raw.split('\n');
    const config: any = { ...DEFAULT_CONFIG };
    for (const line of lines) {
      const [key, ...rest] = line.split(':');
      if (key && rest.length > 0) {
        const val = rest.join(':').trim();
        if (key.trim() in config) {
          const k = key.trim();
          if (typeof config[k] === 'number') config[k] = parseFloat(val);
          else config[k] = val;
        }
      }
    }
    return config as OttoConfig;
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: OttoConfig): void {
  ensureOttoDir();
  const lines = Object.entries(config).map(([k, v]) => `${k}: ${v}`).join('\n');
  writeFileSync(CONFIG_FILE, lines, 'utf-8');
}

export function loadSoul(): string {
  if (!existsSync(SOUL_FILE)) return '';
  return readFileSync(SOUL_FILE, 'utf-8');
}

export function saveSoul(content: string): void {
  ensureOttoDir();
  writeFileSync(SOUL_FILE, content, 'utf-8');
}

// Track spending — reset daily
export function trackCost(config: OttoConfig, cost: number): OttoConfig {
  const today = new Date().toISOString().split('T')[0]!;
  if (config.lastResetDate !== today) {
    config.spentToday = 0;
    config.lastResetDate = today;
  }
  config.spentToday += cost;
  saveConfig(config);
  return config;
}

export function isOverBudget(config: OttoConfig): boolean {
  const today = new Date().toISOString().split('T')[0]!;
  if (config.lastResetDate !== today) return false;
  return config.spentToday >= config.dailyBudget;
}

export function budgetPercent(config: OttoConfig): number {
  return Math.min(100, Math.round((config.spentToday / config.dailyBudget) * 100));
}
