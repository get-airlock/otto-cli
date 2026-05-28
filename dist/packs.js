// Skill packs — field manuals that let cheap models punch above their weight.
// A pack is a directory with pack.yaml + field-manual.md (+ optional examples/eval).
// At runtime the manual is injected into the system prompt so the model acts
// like a domain expert without needing frontier reasoning.
import { readFileSync, readdirSync, existsSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { OTTO_DIR } from './config.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
export const USER_PACKS_DIR = join(OTTO_DIR, 'packs');
// Bundled packs ship next to the installed CLI (dist/ sibling of packs/)
export const BUNDLED_PACKS_DIR = join(__dirname, '..', 'packs');
const ACTIVE_PACK_FILE = join(OTTO_DIR, 'active-pack.txt');
// Minimal YAML reader — supports flat scalars, simple string arrays, and
// folded/literal block scalars (>-, >, |-, |). Keeps otto-cli dependency-free.
function parseSimpleYaml(raw) {
    const out = {};
    const lines = raw.split('\n');
    let currentListKey = null;
    let blockKey = null;
    let blockStyle = null;
    let blockIndent = null;
    let blockLines = [];
    const closeBlock = () => {
        if (!blockKey) {
            return;
        }
        const joined = blockStyle === 'literal'
            ? blockLines.join('\n')
            : blockLines.map(l => l.trim()).join(' ').replace(/\s+/g, ' ').trim();
        out[blockKey] = joined;
        blockKey = null;
        blockStyle = null;
        blockIndent = null;
        blockLines = [];
    };
    for (const rawLine of lines) {
        const line = rawLine.replace(/\r$/, '');
        // Inside a block scalar — collect until indentation drops.
        if (blockKey !== null) {
            if (line.trim() === '') {
                blockLines.push('');
                continue;
            }
            const indent = line.match(/^(\s*)/)[1].length;
            if (blockIndent === null) {
                blockIndent = indent;
            }
            if (indent >= blockIndent) {
                blockLines.push(line.slice(blockIndent));
                continue;
            }
            closeBlock();
            // fall through to parse this line normally
        }
        if (!line.trim() || line.trim().startsWith('#')) {
            continue;
        }
        if (currentListKey && /^\s+-\s+/.test(line)) {
            const val = line.replace(/^\s+-\s+/, '').trim().replace(/^["']|["']$/g, '');
            out[currentListKey].push(val);
            continue;
        }
        else if (currentListKey && !/^\s/.test(line)) {
            currentListKey = null;
        }
        const m = line.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
        if (!m) {
            continue;
        }
        const key = m[1];
        const val = m[2].trim();
        // Block scalar indicators
        if (val === '>-' || val === '>') {
            blockKey = key;
            blockStyle = 'folded';
            blockIndent = null;
            blockLines = [];
            continue;
        }
        if (val === '|-' || val === '|') {
            blockKey = key;
            blockStyle = 'literal';
            blockIndent = null;
            blockLines = [];
            continue;
        }
        if (val === '') {
            out[key] = [];
            currentListKey = key;
        }
        else {
            out[key] = val.replace(/^["']|["']$/g, '');
        }
    }
    closeBlock();
    return out;
}
function readPackDir(dir) {
    try {
        const manifestPath = join(dir, 'pack.yaml');
        const manualPath = join(dir, 'field-manual.md');
        if (!existsSync(manifestPath) || !existsSync(manualPath)) {
            return null;
        }
        const manifestRaw = readFileSync(manifestPath, 'utf-8');
        const parsed = parseSimpleYaml(manifestRaw);
        if (!parsed.id || !parsed.name) {
            return null;
        }
        const manifest = {
            id: String(parsed.id),
            name: String(parsed.name),
            description: String(parsed.description || ''),
            language: parsed.language ? String(parsed.language) : undefined,
            tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : undefined,
            recommended_model: parsed.recommended_model ? String(parsed.recommended_model) : undefined,
            version: parsed.version ? String(parsed.version) : undefined,
            author: parsed.author ? String(parsed.author) : undefined,
        };
        const fieldManual = readFileSync(manualPath, 'utf-8');
        const examplesPath = join(dir, 'examples.md');
        const examples = existsSync(examplesPath) ? readFileSync(examplesPath, 'utf-8') : undefined;
        return { manifest, fieldManual, examples, sourceDir: dir };
    }
    catch {
        return null;
    }
}
export function listPacks() {
    const dirs = [BUNDLED_PACKS_DIR, USER_PACKS_DIR];
    const found = new Map();
    for (const base of dirs) {
        if (!existsSync(base)) {
            continue;
        }
        let entries = [];
        try {
            entries = readdirSync(base);
        }
        catch {
            continue;
        }
        for (const entry of entries) {
            const full = join(base, entry);
            try {
                if (!statSync(full).isDirectory()) {
                    continue;
                }
            }
            catch {
                continue;
            }
            const pack = readPackDir(full);
            if (pack) {
                // User packs override bundled with same id
                found.set(pack.manifest.id, pack);
            }
        }
    }
    return Array.from(found.values()).sort((a, b) => a.manifest.id.localeCompare(b.manifest.id));
}
export function getPack(id) {
    return listPacks().find(p => p.manifest.id === id) || null;
}
export function getActivePackId() {
    try {
        if (!existsSync(ACTIVE_PACK_FILE)) {
            return null;
        }
        const raw = readFileSync(ACTIVE_PACK_FILE, 'utf-8').trim();
        return raw || null;
    }
    catch {
        return null;
    }
}
export function setActivePack(id) {
    const { writeFileSync, unlinkSync } = require('fs');
    if (id) {
        writeFileSync(ACTIVE_PACK_FILE, id, 'utf-8');
    }
    else if (existsSync(ACTIVE_PACK_FILE)) {
        try {
            unlinkSync(ACTIVE_PACK_FILE);
        }
        catch { /* noop */ }
    }
}
export function buildPackSystemAddendum(pack) {
    const parts = [];
    parts.push(`## Active Skill Pack: ${pack.manifest.name}`);
    if (pack.manifest.description) {
        parts.push(pack.manifest.description);
    }
    parts.push('');
    parts.push('You are operating under the following field manual. Follow it precisely — it contains domain knowledge that overrides your defaults for this task.');
    parts.push('');
    parts.push('---');
    parts.push(pack.fieldManual.trim());
    if (pack.examples) {
        parts.push('');
        parts.push('---');
        parts.push('## Reference Examples');
        parts.push(pack.examples.trim());
    }
    return parts.join('\n');
}
