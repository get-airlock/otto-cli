import { type OttoConfig } from './config.js';
import { type TaskType } from './router.js';
export declare class OttoAgent {
    private config;
    private history;
    constructor(config: OttoConfig);
    private buildSystemPrompt;
    chat(userMessage: string, onToken?: (token: string) => void): Promise<{
        response: string;
        model: string;
        cost: number;
        taskType: TaskType;
    }>;
    clearHistory(): void;
}
