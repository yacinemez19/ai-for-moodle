#!/usr/bin/env node
/**
 * Vérifie que, pour chaque profil déclaré dans profiles/registry.json :
 *   1. Tous les fichiers référencés (inlineFiles / ragFiles) existent et sont non vides.
 *   2. Le contexte assemblé par ProfileLoader contient intégralement le début et la fin de chaque fichier.
 *   3. Le nombre exact de tokens en entrée (via l'API Gemini countTokens + requête minimale optionnelle)
 *      rentre dans l'inputTokenLimit de chaque modèle configuré dans l'extension.
 *
 * Usage:
 *   GEMINI_API_KEY=<clé> node test/verify_profiles_context.mjs
 *   GEMINI_API_KEY=<clé> node test/verify_profiles_context.mjs --live   # ajoute un appel generateContent minimal
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const API_KEY = process.env.GEMINI_API_KEY;
const LIVE_PROBE = process.argv.includes('--live');
const MODELS = [
    'gemini-4-neon',
    'gemini-4-carbon',
    'gemini-4-argon',
    'gemini-4-hydrogen',
    'gemini-3.8-flash',
    'gemini-flash-latest'
];
const MAX_QUESTION_MARGIN_TOKENS = 8192; // marge réservée pour la question + instructions

if (!API_KEY) {
    console.error('❌ Variable d\'environnement GEMINI_API_KEY manquante.');
    console.error('   Exemple : GEMINI_API_KEY=... node test/verify_profiles_context.mjs');
    process.exit(1);
}

function createProfileLoader() {
    const warnings = [];
    const sandbox = {
        console: {
            log: () => {},
            warn: (...args) => warnings.push(args.join(' ')),
            error: console.error
        },
        fetch: async (url) => {
            if (typeof url === 'string' && url.startsWith('ext://')) {
                const rel = url.slice('ext://'.length);
                const abs = path.join(ROOT, rel);
                if (!fs.existsSync(abs)) {
                    return { ok: false, status: 404, text: async () => 'Not found' };
                }
                const buf = fs.readFileSync(abs);
                return {
                    ok: true,
                    status: 200,
                    json: async () => JSON.parse(buf.toString('utf8')),
                    text: async () => buf.toString('utf8')
                };
            }
            throw new Error(`Unexpected fetch URL in ProfileLoader: ${url}`);
        },
        chrome: {
            runtime: { getURL: (rel) => 'ext://' + rel },
            storage: { local: { get: async () => ({}) } }
        }
    };
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'profiles/loader.js'), 'utf8'), sandbox);
    return { ProfileLoader: sandbox.ProfileLoader, warnings };
}

async function fetchModelInfo(model) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}`, {
        headers: { 'x-goog-api-key': API_KEY }
    });
    if (!res.ok) {
        throw new Error(`GET models/${model} failed (${res.status}): ${await res.text()}`);
    }
    return res.json();
}

async function countTokensForRequest(model, systemText) {
    const body = {
        generateContentRequest: {
            model: `models/${model}`,
            systemInstruction: {
                parts: [{ text: systemText }]
            },
            contents: [{
                parts: [{ text: 'ok' }]
            }]
        }
    };
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:countTokens`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': API_KEY
            },
            body: JSON.stringify(body)
        }
    );
    if (!res.ok) {
        throw new Error(`countTokens(${model}) failed (${res.status}): ${await res.text()}`);
    }
    const data = await res.json();
    return data.totalTokens;
}

async function minimalGenerateProbe(model, systemText) {
    const body = {
        systemInstruction: {
            parts: [{ text: systemText }]
        },
        contents: [{
            parts: [{ text: 'Reply with OK only.' }]
        }],
        generationConfig: {
            maxOutputTokens: 64,
            thinkingConfig: { thinkingLevel: 'low' }
        }
    };
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': API_KEY
            },
            body: JSON.stringify(body)
        }
    );
    if (!res.ok) {
        throw new Error(`generateContent(${model}) failed (${res.status}): ${await res.text()}`);
    }
    const data = await res.json();
    return {
        promptTokenCount: data.usageMetadata?.promptTokenCount ?? null,
        candidatesTokenCount: data.usageMetadata?.candidatesTokenCount ?? null,
        thoughtsTokenCount: data.usageMetadata?.thoughtsTokenCount ?? null,
        totalTokenCount: data.usageMetadata?.totalTokenCount ?? null
    };
}

async function main() {
    const { ProfileLoader, warnings } = createProfileLoader();
    const profiles = await ProfileLoader.loadAllProfiles();

    if (profiles.length === 0) {
        throw new Error('Aucun profil chargé depuis profiles/registry.json');
    }

    // Récupérer l'inputTokenLimit réel pour chaque modèle exposé dans la popup
    const modelLimits = {};
    for (const model of MODELS) {
        const info = await fetchModelInfo(model);
        modelLimits[model] = info.inputTokenLimit;
    }
    const minInputLimit = Math.min(...Object.values(modelLimits));
    console.log(`Modèles vérifiés (${MODELS.length}) — inputTokenLimit min: ${minInputLimit.toLocaleString('fr-FR')} tokens\n`);

    let failures = 0;

    for (const profile of profiles) {
        console.log(`=== Profil: ${profile.id} (${profile.name}) ===`);

        // 1. Vérifier l'existence et le contenu non vide de chaque fichier référencé
        let totalBytes = 0;
        const fileSnippets = [];

        for (const relPath of profile.context.inlineFiles) {
            const resolved = ProfileLoader.resolveProfileAssetPath(profile.id, relPath);
            const abs = path.join(ROOT, resolved);
            if (!fs.existsSync(abs)) {
                console.error(`  ❌ Fichier inline manquant: ${resolved}`);
                failures++;
                continue;
            }
            const raw = fs.readFileSync(abs, 'utf8');
            const trimmed = raw.trim();
            if (!trimmed) {
                console.error(`  ❌ Fichier inline vide: ${resolved}`);
                failures++;
                continue;
            }
            totalBytes += Buffer.byteLength(raw, 'utf8');
            fileSnippets.push({
                relPath,
                head: trimmed.slice(0, 80),
                tail: trimmed.slice(-80)
            });
        }

        for (const ragSpec of profile.context.ragFiles) {
            const resolved = ProfileLoader.resolveProfileAssetPath(profile.id, ragSpec.path);
            const abs = path.join(ROOT, resolved);
            if (!fs.existsSync(abs) || fs.statSync(abs).size === 0) {
                console.error(`  ❌ Fichier RAG manquant ou vide: ${resolved}`);
                failures++;
            }
        }

        // 2. Assembler exactement le même systemInstruction que background.js
        const inlineContext = await ProfileLoader.loadProfileInlineContext(profile);
        for (const snippet of fileSnippets) {
            if (!inlineContext.includes(snippet.head) || !inlineContext.includes(snippet.tail)) {
                console.error(`  ❌ Contenu tronqué ou absent dans inlineContext pour: ${snippet.relPath}`);
                failures++;
            }
        }

        const systemParts = [];
        if (profile.prompts.persona.trim()) {
            systemParts.push(profile.prompts.persona.trim());
        }
        if (inlineContext.trim()) {
            systemParts.push(`CONTEXTE PRÉ-CHARGÉ DU PROFIL (${profile.name}) :\n${inlineContext.trim()}`);
        }
        const systemText = systemParts.join('\n\n');

        // 3. Compter les tokens réels sur le modèle par défaut (gemini-4-neon) et vérifier contre tous les modèles
        const defaultModel = MODELS[0];
        const totalTokens = await countTokensForRequest(defaultModel, systemText);
        const pct = ((totalTokens / minInputLimit) * 100).toFixed(2);
        const fits = (totalTokens + MAX_QUESTION_MARGIN_TOKENS) <= minInputLimit;

        console.log(`  Fichiers inline : ${profile.context.inlineFiles.length} (${(totalBytes / 1024).toFixed(1)} Ko)`);
        console.log(`  Tokens exacts   : ${totalTokens.toLocaleString('fr-FR')} / ${minInputLimit.toLocaleString('fr-FR')} (${pct}%)`);

        if (!fits) {
            console.error(`  ❌ DÉPASSEMENT DE CONTEXTE (+${MAX_QUESTION_MARGIN_TOKENS} marge question)`);
            failures++;
        } else {
            console.log(`  ✅ Rentre dans le contexte de tous les modèles (${(minInputLimit - totalTokens).toLocaleString('fr-FR')} tokens disponibles)`);
        }

        // 4. Option --live : appel generateContent minimal pour comparer promptTokenCount vs countTokens
        if (LIVE_PROBE) {
            const probe = await minimalGenerateProbe(defaultModel, systemText);
            console.log(`  🔍 Probe live   : promptTokenCount=${probe.promptTokenCount}, output=${probe.candidatesTokenCount}, thoughts=${probe.thoughtsTokenCount}`);
            if (!probe.promptTokenCount || probe.promptTokenCount < Math.floor(totalTokens * 0.95)) {
                console.error(`  ❌ Écart anormal entre countTokens (${totalTokens}) et promptTokenCount (${probe.promptTokenCount})`);
                failures++;
            }
        }

        console.log('');
    }

    if (warnings.length > 0) {
        console.error('❌ Warnings ProfileLoader:', warnings);
        failures += warnings.length;
    }

    if (failures > 0) {
        console.error(`❌ Échec : ${failures} erreur(s) détectée(s).`);
        process.exit(1);
    }

    console.log('✅ Tous les profils rentrent intégralement dans la fenêtre de contexte.');
}

main().catch((err) => {
    console.error('❌ Erreur fatale:', err);
    process.exit(1);
});
