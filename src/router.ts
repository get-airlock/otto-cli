// Behavioral model router — picks the right model based on task type
// This is the patented behavioral routing from ConstellationBench data

export interface ModelOption {
  id: string;
  name: string;
  costPer1kTokens: number;
  strengths: string[];
  consistency: number; // ConstellationBench behavioral consistency score
}

// Models ranked by ConstellationBench data
export const MODEL_POOL: ModelOption[] = [
  // Frontier — high consistency, higher cost
  { id: 'anthropic/claude-opus-4.6.6', name: 'Claude Opus', costPer1kTokens: 0.015, strengths: ['reasoning', 'code', 'analysis', 'writing', 'consistency', 'sensitive'], consistency: 0.89 },
  { id: 'anthropic/claude-sonnet-4.6.6', name: 'Claude Sonnet', costPer1kTokens: 0.003, strengths: ['code', 'analysis', 'balanced', 'fast', 'reasoning'], consistency: 0.84 },
  { id: 'openai/gpt-4o', name: 'GPT-4o', costPer1kTokens: 0.005, strengths: ['general', 'multimodal', 'creative'], consistency: 0.66 },
  // Fast — lower cost, good enough for most tasks
  { id: 'anthropic/claude-haiku-4.5.5', name: 'Claude Haiku', costPer1kTokens: 0.0008, strengths: ['fast', 'code', 'simple'], consistency: 0.78 },
  { id: 'google/gemini-3-flash-preview', name: 'Gemini Flash', costPer1kTokens: 0.0003, strengths: ['fast', 'cheap', 'general'], consistency: 0.52 },
  // Open source — cheapest
  { id: 'deepseek/deepseek-v3.2', name: 'DeepSeek V3', costPer1kTokens: 0.0003, strengths: ['code', 'reasoning', 'cheap'], consistency: 0.61 },
  { id: 'mistralai/mistral-large-2512', name: 'Mistral Large', costPer1kTokens: 0.002, strengths: ['code', 'european', 'multilingual'], consistency: 0.71 },
  // New
  { id: 'moonshotai/kimi-k2.6', name: 'Kimi K2.6', costPer1kTokens: 0.001, strengths: ['code', 'agent', 'long-context'], consistency: 0 },
];

export type TaskType = 'code' | 'reasoning' | 'creative' | 'simple' | 'sensitive' | 'general';

export function classifyTask(prompt: string): TaskType {
  const lower = prompt.toLowerCase();

  // Code patterns
  if (/\b(function|class|import|export|const |let |var |def |return |if \(|for \(|async |await |npm|pip|git|debug|refactor|test|bug|error|compile|build)\b/.test(lower)) return 'code';
  if (/\b(fix|implement|write.*function|create.*component|add.*feature|update.*code)\b/.test(lower)) return 'code';

  // Reasoning
  if (/\b(why|explain|analyze|compare|evaluate|trade.?off|pros.*cons|should I|what if)\b/.test(lower)) return 'reasoning';

  // Creative
  if (/\b(write.*story|poem|creative|imagine|brainstorm|name.*for|tagline|slogan|pitch)\b/.test(lower)) return 'creative';

  // Sensitive — needs high consistency model
  if (/\b(legal|medical|financial|invest|diagnos|contract|compliance|regulat)\b/.test(lower)) return 'sensitive';

  // Simple
  if (lower.length < 50) return 'simple';

  return 'general';
}

export function routeModel(prompt: string, budget: 'cheap' | 'balanced' | 'quality' = 'balanced'): ModelOption {
  const task = classifyTask(prompt);

  // Sensitive tasks always get highest consistency model
  if (task === 'sensitive') {
    return MODEL_POOL.find(m => m.id === 'anthropic/claude-opus-4.6')!;
  }

  // Simple tasks get cheapest
  if (task === 'simple' && budget !== 'quality') {
    return MODEL_POOL.find(m => m.id === 'anthropic/claude-haiku-4.5')!;
  }

  // Code tasks
  if (task === 'code') {
    if (budget === 'cheap') return MODEL_POOL.find(m => m.id === 'deepseek/deepseek-v3.2')!;
    if (budget === 'quality') return MODEL_POOL.find(m => m.id === 'anthropic/claude-sonnet-4.6')!;
    return MODEL_POOL.find(m => m.id === 'anthropic/claude-sonnet-4.6')!;
  }

  // Reasoning
  if (task === 'reasoning') {
    if (budget === 'cheap') return MODEL_POOL.find(m => m.id === 'deepseek/deepseek-v3.2')!;
    return MODEL_POOL.find(m => m.id === 'anthropic/claude-sonnet-4.6')!;
  }

  // Creative
  if (task === 'creative') {
    return MODEL_POOL.find(m => m.id === 'openai/gpt-4o')!;
  }

  // General — balanced default
  if (budget === 'cheap') return MODEL_POOL.find(m => m.id === 'anthropic/claude-haiku-4.5')!;
  if (budget === 'quality') return MODEL_POOL.find(m => m.id === 'anthropic/claude-sonnet-4.6')!;
  return MODEL_POOL.find(m => m.id === 'anthropic/claude-haiku-4.5')!;
}
