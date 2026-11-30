if (typeof importScripts === 'function') {
    importScripts('profiles/loader.js');
}

// ============================================
// 1. CONSTRUCTION DU PROMPT
// ============================================

function buildPromptMultichoice(prompt, questionData) {
    const { questionText, subtype, options } = questionData;

    prompt += `Réponds à cette question de QCM de manière précise.\n\n`;
    prompt += `QUESTION:\n${questionText}\n\n`;
    prompt += `OPTIONS:\n`;

    options.forEach(opt => {
        prompt += `${opt.letter} ${opt.text}\n`;
    });

    if (subtype === 'multiple') {
        prompt += `\n⚠️ ATTENTION: Plusieurs réponses peuvent être correctes.\n`;
    }

    prompt += `\nINSTRUCTIONS:\n`;
    prompt += `1. Identifie la/les bonne(s) réponse(s)\n`;
    prompt += `2. Justifie ton choix de manière pédagogique\n`;
    prompt += `3. Sois concis mais précis\n\n`;

    prompt += `FORMAT DE RÉPONSE (IMPORTANT - RESPECTE CE FORMAT):\n`;
    prompt += `REPONSE: [lettre(s) de la/des réponse(s), ex: "a." ou "a. et c."]\n`;
    prompt += `JUSTIFICATION: [Explication en 2-3 phrases maximum]\n`;

    return prompt;
}

function buildPromptMatch(prompt, questionData) {
    const { questionText, items, choices } = questionData;

    prompt += `Réponds à cette question d'association/correspondance de manière précise.\n\n`;
    prompt += `QUESTION:\n${questionText}\n\n`;
    prompt += `ÉLÉMENTS À ASSOCIER:\n`;

    items.forEach((item, index) => {
        prompt += `${index + 1}. ${item.text}\n`;
    });

    prompt += `\nCATÉGORIES DISPONIBLES:\n`;

    choices.forEach(choice => {
        prompt += `- ${choice.text}\n`;
    });

    prompt += `\nINSTRUCTIONS:\n`;
    prompt += `1. Associe chaque élément à la catégorie appropriée\n`;
    prompt += `2. Justifie tes choix de manière pédagogique\n`;
    prompt += `3. Sois concis mais précis\n\n`;

    prompt += `FORMAT DE RÉPONSE (IMPORTANT - RESPECTE CE FORMAT):\n`;
    prompt += `REPONSE:\n`;
    items.forEach((item, index) => {
        prompt += `${index + 1}. ${item.text} → [nom de la catégorie]\n`;
    });
    prompt += `\nJUSTIFICATION: [Explication brève de tes choix]\n`;

    return prompt;
}

function buildPromptTrueFalse(prompt, questionData) {
    const { questionText } = questionData;

    prompt += `Réponds à cette question Vrai/Faux de manière précise.\n\n`;
    prompt += `QUESTION:\n${questionText}\n\n`;
    prompt += `OPTIONS:\n`;
    prompt += `- Vrai\n`;
    prompt += `- Faux\n`;

    prompt += `\nINSTRUCTIONS:\n`;
    prompt += `1. Détermine si l'affirmation est vraie ou fausse\n`;
    prompt += `2. Justifie ta réponse de manière pédagogique\n`;
    prompt += `3. Sois concis mais précis\n`;
    prompt += `4. Explique pourquoi c'est vrai ou pourquoi c'est faux\n\n`;

    prompt += `FORMAT DE RÉPONSE (IMPORTANT - RESPECTE CE FORMAT):\n`;
    prompt += `REPONSE: [Vrai ou Faux]\n`;
    prompt += `JUSTIFICATION: [Explication en 2-3 phrases maximum]\n`;

    return prompt;
}

function buildPrompt(questionData, profile) {
    const persona = profile?.prompts?.persona ||
        'Tu es un tuteur académique rigoureux et pédagogue. Tu réponds toujours de manière concise, précise et exacte.';
    let prompt = `${persona}\n`;
    if (questionData.type === 'multichoice') {
        return buildPromptMultichoice(prompt, questionData);
    } else if (questionData.type === 'match') {
        return buildPromptMatch(prompt, questionData);
    } else if (questionData.type === 'truefalse') {
        return buildPromptTrueFalse(prompt, questionData);
    }

    throw new Error('Type de question non supporté: ' + questionData.type);
}

// ============================================
// 2. APPEL API GEMINI AVEC PROFIL & FILE SEARCH
// ============================================

const DEFAULT_MODEL = 'gemini-4-neon';
const SUPPORTED_THINKING_LEVELS = new Set(['low', 'medium', 'high']);

async function callGeminiAPI(prompt, apiKey, profile) {
    // Récupérer le modèle, la configuration RAG et le niveau de réflexion
    const storage = await chrome.storage.local.get(['model', 'fileStoreId', 'fileStoreStatus', 'thinkingLevel']);
    const model = storage.model || DEFAULT_MODEL;
    const rawThinkingLevel = storage.thinkingLevel || 'medium';
    const thinkingLevel = SUPPORTED_THINKING_LEVELS.has(rawThinkingLevel) ? rawThinkingLevel : 'low';

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    console.log('[Background] Profil:', profile?.id || 'default', '| Modèle:', model, '| Niveau de réflexion:', thinkingLevel);

    // Construire le body de la requête
    const body = {
        contents: [{
            parts: [{ text: prompt }]
        }],
        generationConfig: {
            // Gemini 3.x / 4.x : temperature / topP / topK ne sont plus recommandés
            // (ils contredisent l'optimisation du raisonnement).
            maxOutputTokens: 5000,
            thinkingConfig: {
                thinkingLevel: thinkingLevel
            }
        }
    };

    // Contexte inline du profil (texte / fichiers MD ou TXT)
    const inlineContext = profile ? await ProfileLoader.loadProfileInlineContext(profile) : '';

    // Collecter les File Search Stores actifs (profil + cours uploadés manuellement)
    const activeStoreIds = [];
    if (profile && profile.context.ragFiles.length > 0) {
        const profileStore = await ensureProfileRagStore(profile, apiKey);
        if (profileStore?.fileStoreId) {
            activeStoreIds.push(profileStore.fileStoreId);
        }
    }
    if (storage.fileStoreStatus === 'active' && storage.fileStoreId && !activeStoreIds.includes(storage.fileStoreId)) {
        activeStoreIds.push(storage.fileStoreId);
    }

    const baseInstruction = activeStoreIds.length > 0
        ? (profile?.prompts?.ragSystemInstruction || '')
        : (profile?.prompts?.persona || '');

    const systemParts = [];
    if (baseInstruction.trim()) {
        systemParts.push(baseInstruction.trim());
    }
    if (inlineContext.trim()) {
        systemParts.push(`CONTEXTE PRÉ-CHARGÉ DU PROFIL (${profile.name}) :\n${inlineContext.trim()}`);
    }

    if (systemParts.length > 0) {
        body.systemInstruction = {
            parts: [{ text: systemParts.join('\n\n') }]
        };
    }

    if (activeStoreIds.length > 0) {
        console.log('[Background] RAG activé avec File Search Store(s):', activeStoreIds);
        // Référence : https://ai.google.dev/gemini-api/docs/file-search
        body.tools = [{
            file_search: {
                file_search_store_names: activeStoreIds
            }
        }];
    } else {
        console.log('[Background] RAG non activé, utilisation du profil + connaissance générale');
    }

    // Log de la requête complète pour debug
    console.log('[Background] Requête API Gemini:', JSON.stringify(body, null, 2));

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error('Gemini API Error:', errorText);
        throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    return data;
}

// ============================================
// 2B. INDEXATION DES COURS (RAG)
// ============================================

async function handleIndexCourses(message) {
    const { apiKey, filesData } = message;

    console.log(`[Background] Indexation de ${filesData.length} fichier(s)...`);

    try {
        // 1. Créer le File Search Store
        // Référence : https://ai.google.dev/gemini-api/docs/file-search#rest
        console.log('[Background] Création du File Search Store...');
        const storeResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/fileSearchStores?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    displayName: 'Cours_Moodle_Assistant'
                })
            }
        );

        if (!storeResponse.ok) {
            const errorText = await storeResponse.text();
            console.error('[Background] Erreur création store:', errorText);
            throw new Error(`Erreur création store (${storeResponse.status}): ${errorText.substring(0, 200)}`);
        }

        const store = await storeResponse.json();
        const fileStoreId = store.name;
        console.log('[Background] ✓ Store créé:', fileStoreId);

        // 2. Uploader et indexer chaque fichier
        const uploadedFiles = [];

        for (let i = 0; i < filesData.length; i++) {
            const fileData = filesData[i];
            console.log(`[Background] Upload de ${fileData.name} (${i + 1}/${filesData.length})...`);

            try {
                // Upload du fichier
                const uploadedFile = await uploadAndIndexFile(apiKey, fileData, fileStoreId);
                uploadedFiles.push({
                    name: fileData.name,
                    uri: uploadedFile.name,
                    state: 'ACTIVE',
                    mimeType: fileData.mimeType
                });

                console.log(`[Background] ✅ ${fileData.name} indexé`);
            } catch (error) {
                console.error(`[Background] ❌ Erreur avec ${fileData.name}:`, error);
                // Continuer avec les autres fichiers
            }
        }

        if (uploadedFiles.length === 0) {
            throw new Error('Aucun fichier n\'a pu être indexé');
        }

        // 3. Sauvegarder la configuration
        await chrome.storage.local.set({
            fileStoreId: fileStoreId,
            fileStoreStatus: 'active',
            fileStoreFiles: uploadedFiles,
            lastIndexDate: new Date().toISOString()
        });

        console.log(`[Background] ✅ Indexation terminée : ${uploadedFiles.length} fichier(s)`);

        return {
            fileStoreId: fileStoreId,
            filesCount: uploadedFiles.length
        };

    } catch (error) {
        console.error('[Background] Erreur d\'indexation:', error);
        throw error;
    }
}

async function uploadAndIndexFile(apiKey, fileData, fileStoreId) {
    console.log(`[Background] Upload de ${fileData.name} (${fileData.size} bytes) vers ${fileStoreId}...`);

    // 1. Décoder le base64 reçu depuis le front
    const byteCharacters = atob(fileData.data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);

    return uploadBytesToFileSearchStore(
        apiKey,
        byteArray,
        fileData.name,
        fileData.mimeType || 'application/pdf',
        fileStoreId
    );
}

async function uploadBytesToFileSearchStore(apiKey, byteArray, fileName, mimeType, fileStoreId) {
    // 2. Construire l’URL d’upload (media)
    const uploadUrl =
        `https://generativelanguage.googleapis.com/upload/v1beta/` +
        `${fileStoreId}:uploadToFileSearchStore?key=${apiKey}`;

    console.log('[Background] URL API uploadToFileSearchStore:', uploadUrl);

    // 3. Envoyer directement les bytes en body
    const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
            'Content-Type': mimeType || 'application/pdf'
        },
        body: byteArray
    });

    const text = await res.text();
    console.log('[Background] Réponse API uploadToFileSearchStore:', res, 'body:', text);

    if (!res.ok) {
        throw new Error(`Erreur uploadToFileSearchStore (${res.status}): ${text}`);
    }

    // 4. On reçoit une Operation (long-running)
    const operation = JSON.parse(text);
    console.log('[Background] Operation démarrée:', operation.name);

    // OPTIONNEL : poll jusqu’à ce que l’indexation soit terminée
    let attempts = 0;
    const maxAttempts = 60; // par ex. 2 minutes si tu mets 2s entre chaque

    while (!operation.done && attempts < maxAttempts) {
        await new Promise(r => setTimeout(r, 2000));
        const statusRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/${operation.name}?key=${apiKey}`
        );
        const statusText = await statusRes.text();
        if (!statusRes.ok) {
            throw new Error(`Erreur polling operation (${statusRes.status}): ${statusText}`);
        }
        const status = JSON.parse(statusText);
        attempts++;
        console.log(`[Background] Operation status (tentative ${attempts}):`, status.done);
        if (status.done) {
            console.log('[Background] ✅ Indexation terminée pour', fileName);
            return status; // contient la réponse finale
        }
    }

    console.warn('[Background] ⚠️ Operation pas terminée dans le temps imparti');
    return operation; // au pire tu renvoies l’operation pour info
}

// ============================================
// 2C. PRÉ-CHARGEMENT RAG DES PROFILS
// ============================================

async function ensureProfileRagStore(profile, apiKey, forceReindex = false) {
    const ragFiles = profile?.context?.ragFiles || [];
    if (ragFiles.length === 0) {
        return { fileStoreId: null, filesCount: 0, alreadyIndexed: true };
    }

    const signature = ProfileLoader.getProfileRagFilesSignature(profile);
    const storage = await chrome.storage.local.get(['profileFileStores']);
    const profileFileStores = storage.profileFileStores || {};
    const cached = profileFileStores[profile.id];

    if (!forceReindex && cached && cached.status === 'active' && cached.fileStoreId && cached.filesSignature === signature) {
        console.log(`[Background] Store déjà indexé pour le profil ${profile.id}:`, cached.fileStoreId);
        return {
            fileStoreId: cached.fileStoreId,
            filesCount: cached.files?.length || ragFiles.length,
            alreadyIndexed: true
        };
    }

    console.log(`[Background] Création du File Search Store pour le profil ${profile.id}...`);
    const storeResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/fileSearchStores?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                displayName: `Profile_${profile.id}`
            })
        }
    );

    if (!storeResponse.ok) {
        const errorText = await storeResponse.text();
        throw new Error(`Erreur création store profil (${storeResponse.status}): ${errorText.substring(0, 200)}`);
    }

    const store = await storeResponse.json();
    const fileStoreId = store.name;
    const uploadedFiles = [];

    for (const fileSpec of ragFiles) {
        const assetPath = ProfileLoader.resolveProfileAssetPath(profile.id, fileSpec.path);
        const fileRes = await fetch(chrome.runtime.getURL(assetPath));
        if (!fileRes.ok) {
            throw new Error(`Fichier de profil introuvable: ${assetPath} (${fileRes.status})`);
        }
        const byteArray = new Uint8Array(await fileRes.arrayBuffer());
        const fileName = fileSpec.name || fileSpec.path;
        const mimeType = fileSpec.mimeType || 'application/pdf';

        const uploaded = await uploadBytesToFileSearchStore(apiKey, byteArray, fileName, mimeType, fileStoreId);
        uploadedFiles.push({
            name: fileName,
            uri: uploaded.name,
            state: 'ACTIVE',
            mimeType
        });
    }

    profileFileStores[profile.id] = {
        fileStoreId,
        status: 'active',
        files: uploadedFiles,
        filesSignature: signature,
        lastIndexDate: new Date().toISOString()
    };

    await chrome.storage.local.set({ profileFileStores });
    console.log(`[Background] ✅ Contexte RAG pré-chargé pour le profil ${profile.id}: ${uploadedFiles.length} fichier(s)`);

    return {
        fileStoreId,
        filesCount: uploadedFiles.length,
        alreadyIndexed: false
    };
}

async function handlePreloadProfile(message) {
    const storage = await chrome.storage.local.get(['apiKey']);
    const apiKey = message.apiKey || storage.apiKey;
    if (!apiKey) {
        throw new Error('Clé API non configurée. Enregistrez d\'abord votre clé API.');
    }

    const profile = message.profileId
        ? await ProfileLoader.loadProfile(message.profileId)
        : await ProfileLoader.getActiveProfile();

    return ensureProfileRagStore(profile, apiKey, Boolean(message.forceReindex));
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// 3. PARSING DE LA RÉPONSE
// ============================================

// Parser spécifique pour les questions match
// Extrait les associations item → catégorie depuis la réponse
function parseMatchResponse(text) {
    const pairs = [];

    // Chercher les lignes au format "1. Item → Catégorie" ou "1. Item -> Catégorie"
    const lines = text.split('\n');

    for (const line of lines) {
        // Format attendu: "1. Item texte → Catégorie" ou "- Item → Catégorie"
        const match = line.match(/^\s*(?:\d+\.|-)?\s*(.+?)\s*(?:→|->|=>)\s*(.+?)\s*$/i);
        if (match) {
            const itemText = match[1].trim();
            const categoryText = match[2].trim();

            // Ignorer les lignes de template ou vides
            if (itemText && categoryText &&
                !itemText.includes('[') && !categoryText.includes('[') &&
                itemText.toLowerCase() !== 'item' && categoryText.toLowerCase() !== 'catégorie') {
                pairs.push({
                    item: itemText,
                    category: categoryText
                });
            }
        }
    }

    console.log('[Background] Match pairs extraits:', pairs);
    return pairs;
}

function parseGeminiResponse(data, questionType) {
    try {
        const parts = data.candidates[0].content.parts || [];
        const textParts = parts.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text);
        const text = textParts.length > 0 ? textParts.join('\n') : parts[0].text;

        // Extraire la réponse
        const reponseMatch = text.match(/REPONSE:\s*(.+?)(?=\n|$)/i);
        const justificationMatch = text.match(/JUSTIFICATION:\s*(.+?)$/is);

        // Extraire les citations (grounding metadata) pour le RAG
        let sources = [];
        const groundingMetadata = data.candidates[0].groundingMetadata;

        if (groundingMetadata) {
            console.log('[Background] Grounding metadata:', JSON.stringify(groundingMetadata, null, 2));

            // Extraire les chunks de recherche (fichiers sources)
            if (groundingMetadata.groundingChunks) {
                sources = groundingMetadata.groundingChunks.map(chunk => {
                    if (chunk.retrievedContext) {
                        return {
                            uri: chunk.retrievedContext.uri || '',
                            title: chunk.retrievedContext.title || 'Document',
                            text: chunk.retrievedContext.text || ''
                        };
                    }
                    return null;
                }).filter(Boolean);
            }

            // Ou via groundingSupports (autre format possible)
            if (groundingMetadata.groundingSupports && sources.length === 0) {
                groundingMetadata.groundingSupports.forEach(support => {
                    if (support.groundingChunkIndices) {
                        support.groundingChunkIndices.forEach(index => {
                            const chunk = groundingMetadata.groundingChunks?.[index];
                            if (chunk?.retrievedContext) {
                                sources.push({
                                    uri: chunk.retrievedContext.uri || '',
                                    title: chunk.retrievedContext.title || 'Document',
                                    text: chunk.retrievedContext.text || ''
                                });
                            }
                        });
                    }
                });
            }
        }

        // Dédupliquer les sources par URI
        const uniqueSources = sources.filter((source, index, self) =>
            index === self.findIndex(s => s.uri === source.uri)
        );

        console.log('[Background] Sources extraites:', uniqueSources);

        // Pour les questions match, extraire les pairs
        let matchPairs = [];
        if (questionType === 'match') {
            matchPairs = parseMatchResponse(text);
        }

        return {
            answer: reponseMatch ? reponseMatch[1].trim() : text.substring(0, 100),
            reasoning: justificationMatch ? justificationMatch[1].trim() : 'Pas de justification fournie.',
            rawText: text,
            sources: uniqueSources,
            matchPairs: matchPairs
        };
    } catch (error) {
        console.error('Parse error:', error);
        return {
            answer: 'Erreur de parsing',
            reasoning: 'Impossible d\'extraire la réponse',
            rawText: JSON.stringify(data),
            sources: [],
            matchPairs: []
        };
    }
}

// ============================================
// 4. GESTIONNAIRE DE MESSAGES
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'analyze') {
        handleAnalyze(message.data)
            .then(result => sendResponse({ success: true, data: result }))
            .catch(error => sendResponse({ success: false, error: error.message }));

        return true; // Indique une réponse asynchrone
    }

    if (message.action === 'indexCourses') {
        handleIndexCourses(message)
            .then(result => sendResponse({ success: true, data: result }))
            .catch(error => sendResponse({ success: false, error: error.message }));

        return true; // Indique une réponse asynchrone
    }

    if (message.action === 'preloadProfile') {
        handlePreloadProfile(message)
            .then(result => sendResponse({ success: true, data: result }))
            .catch(error => sendResponse({ success: false, error: error.message }));

        return true; // Indique une réponse asynchrone
    }
});

// ============================================
// 5. GESTIONNAIRE DE RACCOURCIS CLAVIER
// ============================================

chrome.commands.onCommand.addListener((command) => {
    if (command === 'analyze-question') {
        // Envoyer un message à l'onglet actif pour déclencher l'analyse
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'trigger-analyze' });
            }
        });
    }
});

async function handleAnalyze(questionData) {
    console.log('[Background] Analyzing question:', questionData);

    // 1. Récupérer la clé API et le profil actif
    const storage = await chrome.storage.local.get(['apiKey']);

    if (!storage.apiKey) {
        throw new Error('Clé API non configurée. Ouvrez le popup pour la configurer.');
    }

    const profile = await ProfileLoader.getActiveProfile();
    console.log('[Background] Profil actif:', profile.id, `(${profile.name})`);

    // 2. Construire le prompt
    const prompt = buildPrompt(questionData, profile);
    console.log('[Background] Prompt:', prompt);

    // 3. Appeler Gemini
    const apiResponse = await callGeminiAPI(prompt, storage.apiKey, profile);
    console.log('[Background] API Response:', apiResponse);

    // 4. Parser la réponse (passer le type de question pour un parsing spécifique)
    const parsedResponse = parseGeminiResponse(apiResponse, questionData.type);
    console.log('[Background] Parsed Response:', parsedResponse);

    return parsedResponse;
}

