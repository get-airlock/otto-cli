// Otto Agent — core inference engine
// BYOK through OpenRouter, behavioral routing, streaming responses
import { loadSoul, trackCost, budgetPercent, isOverBudget } from './config.js';
import { routeModel, classifyTask, MODEL_POOL } from './router.js';
import { getActivePackId, getPack, buildPackSystemAddendum } from './packs.js';
const VIBE_PROMPTS = {
    chill: 'You are relaxed, go with the flow, use dry humor. Keep it casual but helpful.',
    direct: 'You are straight to the point. No fluff, no filler. Efficient and precise.',
    hype: 'You are energetic, encouraging, and celebrate wins. Bring the energy.',
    coach: 'You ask questions to push deeper thinking. Challenge assumptions constructively.',
};
export class OttoAgent {
    config;
    history = [];
    constructor(config) {
        this.config = config;
    }
    buildSystemPrompt(activePack) {
        const soul = loadSoul();
        const vibePrompt = VIBE_PROMPTS[this.config.vibe] || VIBE_PROMPTS.direct;
        const budget = budgetPercent(this.config);
        const concise = budget > 70 ? '\n\nIMPORTANT: You are over 70% of daily token budget. Be concise. Short answers only.' : '';
        const packAddendum = activePack ? `\n\n${buildPackSystemAddendum(activePack)}` : '';
        return `You are ${this.config.agentName}, a personal AI agent for ${this.config.name || 'the user'}.

${vibePrompt}

${soul ? `## Soul\n${soul}\n` : ''}
You have access to behavioral routing — you automatically use the best model for each task type.
You are powered by Airlock Technologies' ConstellationBench behavioral routing data.

Be helpful. Be honest. If you don't know, say so.${concise}${packAddendum}`;
    }
    async chat(userMessage, onToken) {
        if (isOverBudget(this.config)) {
            const msg = `Daily budget of $${this.config.dailyBudget.toFixed(2)} reached. Spent $${this.config.spentToday.toFixed(4)} today. Reset tomorrow or increase budget in ~/.otto/config.yaml`;
            return { response: msg, model: 'none', cost: 0, taskType: 'simple' };
        }
        // Route to best model. Active pack overrides router if it specifies a model.
        const budget = budgetPercent(this.config) > 50 ? 'cheap' : 'balanced';
        const taskType = classifyTask(userMessage);
        const activePackId = getActivePackId();
        const activePack = activePackId ? getPack(activePackId) : null;
        let model = routeModel(userMessage, budget);
        if (activePack?.manifest.recommended_model) {
            const override = MODEL_POOL.find(m => m.id === activePack.manifest.recommended_model);
            if (override) {
                model = override;
            }
        }
        // Build messages
        this.history.push({ role: 'user', content: userMessage });
        const messages = [
            { role: 'system', content: this.buildSystemPrompt(activePack) },
            ...this.history.slice(-20), // keep last 20 messages
        ];
        try {
            // Determine endpoint — Ollama local or OpenRouter cloud
            const isOllama = this.config.openrouterKey === 'ollama' || this.config.openrouterKey.startsWith('ollama:');
            const baseUrl = isOllama ? 'http://localhost:11434/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
            const headers = { 'Content-Type': 'application/json' };
            if (!isOllama) {
                headers['Authorization'] = `Bearer ${this.config.openrouterKey}`;
                headers['HTTP-Referer'] = 'https://airlocklabs.io';
                headers['X-Title'] = 'Otto Agent';
            }
            const modelId = isOllama ? (this.config.openrouterKey.split(':')[1] || 'llama3.1') : model.id;
            const response = await fetch(baseUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    model: modelId,
                    messages,
                    stream: !!onToken,
                    max_tokens: budgetPercent(this.config) > 70 ? 500 : 4000,
                    temperature: taskType === 'creative' ? 0.8 : 0.3,
                }),
            });
            if (!response.ok) {
                const err = await response.text();
                throw new Error(`OpenRouter error (${response.status}): ${err}`);
            }
            let fullResponse = '';
            if (onToken && response.body) {
                // Streaming
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                while (true) {
                    const { done, value } = await reader.read();
                    if (done)
                        break;
                    const chunk = decoder.decode(value, { stream: true });
                    const lines = chunk.split('\n').filter(l => l.startsWith('data: '));
                    for (const line of lines) {
                        const data = line.slice(6);
                        if (data === '[DONE]')
                            continue;
                        try {
                            const parsed = JSON.parse(data);
                            const token = parsed.choices?.[0]?.delta?.content || '';
                            if (token) {
                                fullResponse += token;
                                onToken(token);
                            }
                        }
                        catch { /* skip malformed chunks */ }
                    }
                }
            }
            else {
                // Non-streaming
                const data = await response.json();
                fullResponse = data.choices?.[0]?.message?.content || 'No response';
            }
            // Estimate cost (rough — OpenRouter returns actual cost in headers but not always)
            const tokens = (userMessage.length + fullResponse.length) / 4; // rough estimate
            const cost = (tokens / 1000) * model.costPer1kTokens;
            this.config = trackCost(this.config, cost);
            this.history.push({ role: 'assistant', content: fullResponse });
            return { response: fullResponse, model: model.name, cost, taskType };
        }
        catch (err) {
            return { response: `Error: ${err.message}`, model: model.name, cost: 0, taskType };
        }
    }
    clearHistory() {
        this.history = [];
    }
}
