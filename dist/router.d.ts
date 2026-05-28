export interface ModelOption {
    id: string;
    name: string;
    costPer1kTokens: number;
    strengths: string[];
    consistency: number;
}
export declare const MODEL_POOL: ModelOption[];
export type TaskType = 'code' | 'reasoning' | 'creative' | 'simple' | 'sensitive' | 'general';
export declare function classifyTask(prompt: string): TaskType;
export declare function routeModel(prompt: string, budget?: 'cheap' | 'balanced' | 'quality'): ModelOption;
