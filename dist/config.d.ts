export declare const OTTO_DIR: string;
export declare const CONFIG_FILE: string;
export declare const SOUL_FILE: string;
export declare const HISTORY_FILE: string;
export interface OttoConfig {
    name: string;
    agentName: string;
    openrouterKey: string;
    defaultModel: string;
    dailyBudget: number;
    spentToday: number;
    lastResetDate: string;
    vibe: 'chill' | 'direct' | 'hype' | 'coach';
}
export declare function ensureOttoDir(): void;
export declare function loadConfig(): OttoConfig;
export declare function saveConfig(config: OttoConfig): void;
export declare function loadSoul(): string;
export declare function saveSoul(content: string): void;
export declare function trackCost(config: OttoConfig, cost: number): OttoConfig;
export declare function isOverBudget(config: OttoConfig): boolean;
export declare function budgetPercent(config: OttoConfig): number;
