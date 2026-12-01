// ============================================
// GESTIONNAIRE MODULAIRE DE PROFILS
// Partagé entre background.js (Service Worker) et popup.js
// ============================================

(function (global) {
    const DEFAULT_PROFILE_ID = 'default';
    const REGISTRY_PATH = 'profiles/registry.json';

    const FALLBACK_DEFAULT_PROFILE = {
        id: DEFAULT_PROFILE_ID,
        name: 'Par défaut',
        description: 'Tuteur académique généraliste, sans documents pré-chargés.',
        prompts: {
            persona: 'Tu es un tuteur académique rigoureux et pédagogue. Tu réponds toujours de manière concise, précise et exacte.',
            ragSystemInstruction:
                'Tu es un tuteur académique qui répond STRICTEMENT selon les cours fournis dans la base de connaissances.\n\n' +
                'RÈGLES IMPÉRATIVES :\n' +
                '1. Tu dois te baser UNIQUEMENT sur les documents indexés\n' +
                '2. Si l\'information n\'est pas dans ces documents, tu dis "Je ne trouve pas cette information dans les cours fournis"\n' +
                '3. Tu privilégies TOUJOURS le vocabulaire et les définitions exactes du cours\n' +
                '4. Si ta connaissance générale contredit le cours, tu suis le cours\n' +
                '5. Tu réponds de manière concise et pédagogique\n\n' +
                'FORMAT DE RÉPONSE :\n' +
                '- Réponds de manière structurée\n' +
                '- Utilise le format demandé (REPONSE: / JUSTIFICATION:)'
        },
        context: {
            inlineText: '',
            inlineFiles: [],
            ragFiles: []
        }
    };

    function getAssetUrl(relativePath) {
        return chrome.runtime.getURL(relativePath);
    }

    function resolveProfileAssetPath(profileId, assetPath) {
        if (assetPath.startsWith('profiles/')) {
            return assetPath;
        }
        return `profiles/${profileId}/${assetPath}`;
    }

    async function fetchJsonAsset(relativePath) {
        const res = await fetch(getAssetUrl(relativePath));
        if (!res.ok) {
            throw new Error(`Impossible de charger ${relativePath} (${res.status})`);
        }
        return res.json();
    }

    async function fetchTextAsset(relativePath) {
        const res = await fetch(getAssetUrl(relativePath));
        if (!res.ok) {
            throw new Error(`Impossible de charger ${relativePath} (${res.status})`);
        }
        return res.text();
    }

    function normalizeProfile(raw, idFallback) {
        const id = raw.id || idFallback || DEFAULT_PROFILE_ID;
        const prompts = raw.prompts || {};
        const context = raw.context || {};

        return {
            id,
            name: raw.name || id,
            description: raw.description || '',
            prompts: {
                persona: prompts.persona || FALLBACK_DEFAULT_PROFILE.prompts.persona,
                ragSystemInstruction: prompts.ragSystemInstruction || FALLBACK_DEFAULT_PROFILE.prompts.ragSystemInstruction
            },
            context: {
                inlineText: typeof context.inlineText === 'string' ? context.inlineText : '',
                inlineFiles: Array.isArray(context.inlineFiles) ? context.inlineFiles : [],
                ragFiles: Array.isArray(context.ragFiles) ? context.ragFiles : []
            }
        };
    }

    async function loadRegistry() {
        try {
            const registry = await fetchJsonAsset(REGISTRY_PATH);
            const ids = Array.isArray(registry.profiles) && registry.profiles.length > 0
                ? registry.profiles
                : [DEFAULT_PROFILE_ID];
            return {
                defaultProfile: registry.defaultProfile || ids[0] || DEFAULT_PROFILE_ID,
                profiles: ids
            };
        } catch (error) {
            console.warn('[ProfileLoader] Impossible de lire registry.json, fallback sur default:', error);
            return {
                defaultProfile: DEFAULT_PROFILE_ID,
                profiles: [DEFAULT_PROFILE_ID]
            };
        }
    }

    async function loadProfile(profileId) {
        const targetId = profileId || DEFAULT_PROFILE_ID;
        try {
            const raw = await fetchJsonAsset(`profiles/${targetId}/profile.json`);
            return normalizeProfile(raw, targetId);
        } catch (error) {
            console.warn(`[ProfileLoader] Profil "${targetId}" introuvable, fallback sur default:`, error);
            if (targetId !== DEFAULT_PROFILE_ID) {
                try {
                    const rawDefault = await fetchJsonAsset(`profiles/${DEFAULT_PROFILE_ID}/profile.json`);
                    return normalizeProfile(rawDefault, DEFAULT_PROFILE_ID);
                } catch (_) {
                    return FALLBACK_DEFAULT_PROFILE;
                }
            }
            return FALLBACK_DEFAULT_PROFILE;
        }
    }

    async function loadAllProfiles() {
        const registry = await loadRegistry();
        const profiles = [];
        for (const id of registry.profiles) {
            const profile = await loadProfile(id);
            if (!profiles.some(p => p.id === profile.id)) {
                profiles.push(profile);
            }
        }
        return profiles;
    }

    async function loadProfileInlineContext(profile) {
        const sections = [];

        if (profile.context.inlineText && profile.context.inlineText.trim()) {
            sections.push(profile.context.inlineText.trim());
        }

        for (const relPath of profile.context.inlineFiles) {
            const fullPath = resolveProfileAssetPath(profile.id, relPath);
            try {
                const content = await fetchTextAsset(fullPath);
                if (content && content.trim()) {
                    sections.push(`--- ${relPath} ---\n${content.trim()}`);
                }
            } catch (error) {
                console.warn(`[ProfileLoader] Impossible de lire le fichier inline ${fullPath}:`, error);
            }
        }

        return sections.join('\n\n');
    }

    function getProfileRagFilesSignature(profile) {
        return JSON.stringify(
            (profile.context.ragFiles || []).map(f => ({
                path: f.path,
                name: f.name || f.path,
                mimeType: f.mimeType || 'application/pdf'
            }))
        );
    }

    async function getActiveProfile() {
        const registry = await loadRegistry();
        const storage = await chrome.storage.local.get(['activeProfileId']);
        const profileId = storage.activeProfileId || registry.defaultProfile || DEFAULT_PROFILE_ID;
        return loadProfile(profileId);
    }

    global.ProfileLoader = {
        DEFAULT_PROFILE_ID,
        resolveProfileAssetPath,
        loadRegistry,
        loadProfile,
        loadAllProfiles,
        loadProfileInlineContext,
        getProfileRagFilesSignature,
        getActiveProfile
    };
})(globalThis);
