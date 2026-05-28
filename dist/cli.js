#!/usr/bin/env node
import { createInterface } from 'readline';
import { loadConfig, saveConfig, saveSoul, ensureOttoDir, CONFIG_FILE, budgetPercent } from './config.js';
import { OttoAgent } from './agent.js';
import { classifyTask, MODEL_POOL } from './router.js';
import { listPacks, getPack, getActivePackId, setActivePack } from './packs.js';
import { existsSync } from 'fs';
// ─── Colors (no dependency) ─────────────────
const c = {
    red: (s) => `\x1b[31m${s}\x1b[0m`,
    green: (s) => `\x1b[32m${s}\x1b[0m`,
    yellow: (s) => `\x1b[33m${s}\x1b[0m`,
    blue: (s) => `\x1b[34m${s}\x1b[0m`,
    magenta: (s) => `\x1b[35m${s}\x1b[0m`,
    cyan: (s) => `\x1b[36m${s}\x1b[0m`,
    gray: (s) => `\x1b[90m${s}\x1b[0m`,
    bold: (s) => `\x1b[1m${s}\x1b[0m`,
    dim: (s) => `\x1b[2m${s}\x1b[0m`,
};
// ─── Banner ─────────────────────────────────
function printBanner() {
    console.log('');
    console.log(c.cyan('      ____  ________________'));
    console.log(c.cyan('     / __ \\/_  __/_  __/ __ \\'));
    console.log(c.cyan('    / / / / / /  / / / / / /'));
    console.log(c.cyan('   / /_/ / / /  / / / /_/ /'));
    console.log(c.cyan('   \\____/ /_/  /_/  \\____/'));
    console.log('');
    console.log(c.gray('  ontological topological transfer operator'));
    console.log(c.gray('  by Airlock Technologies'));
    console.log(c.gray('  airlocklabs.io'));
    console.log('');
}
// ─── Setup Wizard ───────────────────────────
async function setupWizard() {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const ask = (q) => new Promise(resolve => rl.question(q, resolve));
    console.log(c.gray('  Hey. I\'m OTTO — the Ontological Topological Transfer Operator.'));
    console.log(c.gray('  You can call me whatever you want.'));
    console.log(c.gray('──────────────────────────────────────────────────'));
    console.log('');
    const name = await ask(c.bold('  What\'s your name? '));
    const agentName = await ask(c.bold('  What do you want to call me? [Otto] '));
    console.log('');
    console.log(c.gray('──────────────────────────────────────────────────'));
    console.log('');
    console.log(c.gray('  I need a way to think. Pick one:'));
    console.log(c.gray('  1. OpenRouter — cloud, one key gets every model'));
    console.log(c.gray('  2. Ollama — local, free, offline'));
    console.log('');
    const providerChoice = await ask(c.bold('  Choice [1]: '));
    let key = '';
    if (providerChoice.trim() === '2') {
        console.log(c.gray('  Ollama at localhost:11434. Make sure it\'s running.'));
        const ollamaModel = await ask(c.bold('  Model [llama3.1]: '));
        key = 'ollama:' + (ollamaModel.trim() || 'llama3.1');
    }
    else {
        console.log(c.gray('  Hit Enter to open openrouter.ai/keys, or paste a key.'));
        console.log('');
        key = await ask(c.bold('  OpenRouter key: '));
        if (!key.trim()) {
            const { exec } = await import('child_process');
            const platform = process.platform;
            const openCmd = platform === 'darwin' ? 'open' : platform === 'win32' ? 'start' : 'xdg-open';
            exec(`${openCmd} https://openrouter.ai/keys`);
            console.log(c.gray('  Opened in browser. Paste key when ready.'));
            console.log('');
            key = await ask(c.bold('  OpenRouter key: '));
        }
    }
    const vibe = 'direct';
    console.log('');
    console.log(c.gray('──────────────────────────────────────────────────'));
    const config = {
        name: name.trim(),
        agentName: (agentName.trim() || 'Otto'),
        openrouterKey: key.trim(),
        defaultModel: 'anthropic/claude-sonnet-4',
        dailyBudget: 1.00,
        spentToday: 0,
        lastResetDate: new Date().toISOString().split('T')[0],
        vibe,
    };
    saveConfig(config);
    // Create blank soul — learns from interaction, no presets
    saveSoul(`# ${config.agentName}

Agent for ${config.name}. Ontological Topological Transfer Operator.

## How I work
- I learn how you think by how you talk to me.
- I route to the best model for each task type automatically.
- I don't fake personality. I adapt to yours.
- If I don't know, I say so.

## What I know about ${config.name}
Nothing yet. We just met.
`);
    console.log('');
    console.log(c.green(`  ✓ ${config.agentName} is ready.`));
    console.log(c.gray(`  Nice to meet you, ${config.name}.`));
    console.log(c.gray(`  Talk to me about what you're working on.`));
    console.log('');
    rl.close();
    return config;
}
// ─── REPL ───────────────────────────────────
async function startRepl(config) {
    const agent = new OttoAgent(config);
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const prompt = () => {
        const activeId = getActivePackId();
        const packTag = activeId ? c.magenta(` [pack:${activeId}]`) : '';
        return `${c.cyan(config.agentName)} ${c.gray(`[$${config.spentToday.toFixed(3)}/${config.dailyBudget.toFixed(2)}]`)}${packTag} ${c.bold('>')} `;
    };
    console.log(c.gray('  Type a message. /help for commands. Ctrl+C to exit.'));
    console.log('');
    const askLoop = () => {
        rl.question(prompt(), async (input) => {
            const trimmed = input.trim();
            if (!trimmed) {
                askLoop();
                return;
            }
            // Commands
            if (trimmed === '/help') {
                console.log('');
                console.log(c.bold('  Commands:'));
                console.log(c.gray('  /help          — this menu'));
                console.log(c.gray('  /models        — list available models'));
                console.log(c.gray('  /route <text>  — show which model would handle this'));
                console.log(c.gray('  /budget        — show today\'s spending'));
                console.log(c.gray('  /clear         — clear conversation history'));
                console.log(c.gray('  /soul          — show current soul file'));
                console.log(c.gray('  /vibe <type>   — change vibe (chill/direct/hype/coach)'));
                console.log(c.gray('  /packs         — list installed skill packs'));
                console.log(c.gray('  /pack <id>     — activate a skill pack (or "off" to deactivate)'));
                console.log(c.gray('  /exit          — quit'));
                console.log('');
                askLoop();
                return;
            }
            if (trimmed === '/packs') {
                console.log('');
                console.log(c.bold('  Installed Skill Packs:'));
                const packs = listPacks();
                if (packs.length === 0) {
                    console.log(c.gray('  (none installed)'));
                }
                else {
                    const activeId = getActivePackId();
                    for (const p of packs) {
                        const mark = p.manifest.id === activeId ? c.green(' ●') : '  ';
                        const model = p.manifest.recommended_model ? c.dim(' · ' + p.manifest.recommended_model) : '';
                        console.log(`${mark} ${c.cyan(p.manifest.id.padEnd(30))} ${c.gray(p.manifest.name)}${model}`);
                        if (p.manifest.description) {
                            console.log(c.dim('     ' + p.manifest.description.split('\n')[0].slice(0, 100)));
                        }
                    }
                }
                console.log('');
                console.log(c.gray('  Activate: /pack <id>    Deactivate: /pack off'));
                console.log('');
                askLoop();
                return;
            }
            if (trimmed.startsWith('/pack ') || trimmed === '/pack') {
                const arg = trimmed.slice(5).trim();
                if (!arg) {
                    const activeId = getActivePackId();
                    if (activeId) {
                        const p = getPack(activeId);
                        console.log(c.green(`  Active pack: ${activeId}${p ? ' · ' + p.manifest.name : ''}`));
                    }
                    else {
                        console.log(c.gray('  No pack active. Use /packs to list, /pack <id> to activate.'));
                    }
                    askLoop();
                    return;
                }
                if (arg === 'off' || arg === 'none') {
                    setActivePack(null);
                    console.log(c.gray('  Pack deactivated.'));
                    askLoop();
                    return;
                }
                const pack = getPack(arg);
                if (!pack) {
                    console.log(c.red(`  No pack with id "${arg}". Run /packs to see installed packs.`));
                    askLoop();
                    return;
                }
                setActivePack(pack.manifest.id);
                const model = pack.manifest.recommended_model || '(router default)';
                console.log(c.green(`  ✓ Activated pack: ${pack.manifest.name}`));
                console.log(c.gray(`    Model: ${model}`));
                if (pack.manifest.description) {
                    console.log(c.gray(`    ${pack.manifest.description.split('\n')[0].slice(0, 120)}`));
                }
                console.log('');
                askLoop();
                return;
            }
            if (trimmed === '/models') {
                console.log('');
                console.log(c.bold('  Available Models (via OpenRouter):'));
                for (const m of MODEL_POOL) {
                    const score = m.consistency > 0 ? c.green(`${m.consistency.toFixed(2)}`) : c.gray('n/a');
                    console.log(`  ${c.cyan(m.name.padEnd(22))} ${c.gray('$' + m.costPer1kTokens.toFixed(4) + '/1k')}  consistency: ${score}  ${c.dim(m.strengths.join(', '))}`);
                }
                console.log('');
                askLoop();
                return;
            }
            if (trimmed.startsWith('/route ')) {
                const text = trimmed.slice(7);
                const taskType = classifyTask(text);
                const model = MODEL_POOL.find(m => m.strengths.includes(taskType)) || MODEL_POOL[0];
                console.log(`  ${c.gray('Task type:')} ${c.yellow(taskType)} ${c.gray('→')} ${c.cyan(model.name)}`);
                askLoop();
                return;
            }
            if (trimmed === '/budget') {
                const pct = budgetPercent(config);
                const bar = '█'.repeat(Math.floor(pct / 5)) + '░'.repeat(20 - Math.floor(pct / 5));
                console.log(`  ${c.gray('Budget:')} $${config.spentToday.toFixed(4)} / $${config.dailyBudget.toFixed(2)} [${pct > 70 ? c.red(bar) : c.green(bar)}] ${pct}%`);
                askLoop();
                return;
            }
            if (trimmed === '/clear') {
                agent.clearHistory();
                console.log(c.gray('  History cleared.'));
                askLoop();
                return;
            }
            if (trimmed === '/soul') {
                const { loadSoul } = await import('./config.js');
                console.log(c.gray(loadSoul() || '  No soul file found.'));
                askLoop();
                return;
            }
            if (trimmed.startsWith('/vibe ')) {
                const newVibe = trimmed.slice(6).trim();
                if (['chill', 'direct', 'hype', 'coach'].includes(newVibe)) {
                    config.vibe = newVibe;
                    saveConfig(config);
                    console.log(c.green(`  Vibe changed to ${newVibe}.`));
                }
                else {
                    console.log(c.red('  Invalid vibe. Use: chill, direct, hype, coach'));
                }
                askLoop();
                return;
            }
            if (trimmed === '/exit' || trimmed === '/quit') {
                console.log(c.gray(`\n  ${config.agentName} out. ✌️\n`));
                process.exit(0);
            }
            // Chat
            process.stdout.write('\n  ');
            const result = await agent.chat(trimmed, (token) => {
                process.stdout.write(token);
            });
            console.log('');
            console.log(c.dim(`  [${result.model} · ${result.taskType} · $${result.cost.toFixed(5)}]`));
            console.log('');
            // Reload config for updated spending
            config.spentToday = result.cost + config.spentToday;
            askLoop();
        });
    };
    askLoop();
}
// ─── Main ───────────────────────────────────
async function main() {
    printBanner();
    ensureOttoDir();
    let config = loadConfig();
    // First run — no API key
    if (!config.openrouterKey || !existsSync(CONFIG_FILE)) {
        config = await setupWizard();
    }
    else {
        console.log(c.green(`  Welcome back, ${config.name || 'human'}.`));
        console.log(c.gray(`  Agent: ${config.agentName} · Vibe: ${config.vibe} · Budget: $${config.spentToday.toFixed(3)}/$${config.dailyBudget.toFixed(2)}`));
        console.log('');
    }
    if (!config.openrouterKey) {
        console.log(c.red('  No OpenRouter API key configured.'));
        console.log(c.gray('  Get one at https://openrouter.ai/keys'));
        console.log(c.gray('  Then add it to ~/.otto/config.yaml'));
        process.exit(1);
    }
    await startRepl(config);
}
main().catch(err => {
    console.error('Fatal:', err);
    process.exit(1);
});
