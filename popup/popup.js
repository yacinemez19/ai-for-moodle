// ============================================
// VARIABLES GLOBALES
// ============================================

// ============================================
// INITIALISATION
// ============================================

async function init() {
    await loadConfiguration();
    setupEventListeners();
}

// Charger la configuration existante
async function loadConfiguration() {
    const result = await chrome.storage.local.get([
        'apiKey',
        'model',
        'examMode',
        'thinkingLevel',
        'fileStoreId',
        'fileStoreStatus',
        'fileStoreFiles',
        'lastIndexDate'
    ]);

    // Charger la clé API
    if (result.apiKey) {
        document.getElementById('api-key').value = result.apiKey;
    }

    // Charger le modèle
    updateModelInterface(result.model || 'gemini-4-neon');

    // Charger le mode examen
    updateExamModeInterface(result.examMode || false);

    // Charger le niveau de réflexion (fallback minimal -> low pour les modèles récents)
    const thinkingLevel = result.thinkingLevel === 'minimal' ? 'low' : (result.thinkingLevel || 'medium');
    updateThinkingLevelInterface(thinkingLevel);

    // Mettre à jour l'interface RAG
    updateRAGInterface(result);
}

// ============================================
// MISE À JOUR DE L'INTERFACE
// ============================================

function updateRAGInterface(config) {
    const { fileStoreStatus, fileStoreFiles, lastIndexDate } = config;

    // Cacher toutes les sections
    document.getElementById('no-courses-section').style.display = 'none';
    document.getElementById('indexing-section').style.display = 'none';
    document.getElementById('courses-indexed-section').style.display = 'none';

    if (fileStoreStatus === 'active' && fileStoreFiles && fileStoreFiles.length > 0) {
        // Afficher les cours indexés
        showIndexedCourses(fileStoreFiles, lastIndexDate);
    } else if (fileStoreStatus === 'indexing') {
        // Afficher la progression
        document.getElementById('indexing-section').style.display = 'block';
    } else {
        // Aucun cours
        document.getElementById('no-courses-section').style.display = 'block';
    }
}

function showIndexedCourses(files, lastIndexDate) {
    const statusIcon = document.getElementById('status-icon');
    const statusText = document.getElementById('status-text');
    const section = document.getElementById('courses-indexed-section');
    const list = document.getElementById('indexed-files-list');
    const dateEl = document.getElementById('index-date');

    // Mettre à jour le statut
    statusIcon.textContent = '🟢';
    statusText.textContent = `${files.length} fichier(s) indexé(s)`;

    // Afficher la liste
    list.innerHTML = files.map(file =>
        `<li>✅ ${file.name}</li>`
    ).join('');

    // Afficher la date
    const date = new Date(lastIndexDate);
    dateEl.textContent = `Dernière indexation : ${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR')}`;

    section.style.display = 'block';
}

// ============================================
// GESTION DU MODE EXAMEN
// ============================================

function updateExamModeInterface(examMode) {
    const toggle = document.getElementById('exam-mode-toggle');
    const normalOption = document.getElementById('mode-normal-option');
    const examOption = document.getElementById('mode-exam-option');
    const modeInfo = document.getElementById('current-mode-info');
    const container = document.querySelector('.container');

    toggle.checked = examMode;

    if (examMode) {
        normalOption.classList.remove('active');
        examOption.classList.add('active');
        modeInfo.innerHTML = 'Mode actuel : <strong>Examen</strong> 📝';
        container.classList.add('exam-mode-active');
    } else {
        normalOption.classList.add('active');
        examOption.classList.remove('active');
        modeInfo.innerHTML = 'Mode actuel : <strong>Normal</strong> 💬';
        container.classList.remove('exam-mode-active');
    }
}

async function handleExamModeToggle() {
    const toggle = document.getElementById('exam-mode-toggle');
    const examMode = toggle.checked;

    try {
        await chrome.storage.local.set({ examMode });
        updateExamModeInterface(examMode);

        const modeText = examMode ? 'Examen' : 'Normal';
        showStatus(`✅ Mode ${modeText} activé !`, 'success');
    } catch (error) {
        showStatus(`❌ Erreur : ${error.message}`, 'error');
    }
}

// ============================================
// GESTION DU MODÈLE GEMINI
// ============================================

const modelDescriptions = {
    'gemini-4-neon': '✨ <strong>Gemini 4 Neon</strong> — modèle Gemini 4 équilibré (recommandé)',
    'gemini-4-carbon': '🧠 <strong>Gemini 4 Carbon</strong> — raisonnement approfondi',
    'gemini-4-argon': '⚖️ <strong>Gemini 4 Argon</strong> — bon compromis vitesse / précision',
    'gemini-4-hydrogen': '⚡ <strong>Gemini 4 Hydrogen</strong> — très rapide',
    'gemini-3.8-flash': '🚀 <strong>Gemini 3.8 Flash</strong> — rapide et fiable',
    'gemini-flash-latest': '🔄 <strong>Gemini Flash Latest</strong> — pointe toujours vers le dernier Flash'
};

function updateModelInterface(model) {
    const select = document.getElementById('model-select');
    const info = document.getElementById('model-info');

    const resolvedModel = modelDescriptions[model] ? model : 'gemini-4-neon';
    select.value = resolvedModel;
    info.innerHTML = modelDescriptions[resolvedModel];
}

async function handleModelChange() {
    const select = document.getElementById('model-select');
    const model = select.value;

    try {
        await chrome.storage.local.set({ model });
        updateModelInterface(model);
        showStatus(`✅ Modèle sélectionné : ${model}`, 'success');
    } catch (error) {
        showStatus(`❌ Erreur : ${error.message}`, 'error');
    }
}

// ============================================
// GESTION DU NIVEAU DE RÉFLEXION
// ============================================

const thinkingLevelDescriptions = {
    'low': '🚀 Rapide avec une réflexion légère',
    'medium': '⚖️ Équilibre entre vitesse et réflexion (recommandé)',
    'high': '🧠 Réflexion maximale pour les questions complexes'
};

function updateThinkingLevelInterface(thinkingLevel) {
    const select = document.getElementById('thinking-level-select');
    const info = document.getElementById('thinking-level-info');

    const resolvedLevel = thinkingLevelDescriptions[thinkingLevel] ? thinkingLevel : 'medium';
    select.value = resolvedLevel;
    info.innerHTML = thinkingLevelDescriptions[resolvedLevel];
}

async function handleThinkingLevelChange() {
    const select = document.getElementById('thinking-level-select');
    const thinkingLevel = select.value;

    try {
        await chrome.storage.local.set({ thinkingLevel });
        updateThinkingLevelInterface(thinkingLevel);
        showStatus(`✅ Niveau de réflexion : ${thinkingLevel}`, 'success');
    } catch (error) {
        showStatus(`❌ Erreur : ${error.message}`, 'error');
    }
}

// ============================================
// GESTION DES ÉVÉNEMENTS
// ============================================

function setupEventListeners() {
    // Bouton de sélection de fichiers - ouvre une page dédiée (fix crash Linux)
    document.getElementById('select-files-btn').addEventListener('click', () => {
        chrome.tabs.create({
            url: chrome.runtime.getURL('upload/upload.html')
        });
    });



    // Bouton de réindexation
    document.getElementById('reindex-btn').addEventListener('click', handleReindex);

    // Bouton de suppression
    document.getElementById('delete-courses-btn').addEventListener('click', handleDelete);

    // Bouton de sauvegarde
    document.getElementById('save-btn').addEventListener('click', handleSave);

    // Toggle du mode examen
    document.getElementById('exam-mode-toggle').addEventListener('change', handleExamModeToggle);

    // Sélecteur de modèle
    document.getElementById('model-select').addEventListener('change', handleModelChange);

    // Sélecteur de niveau de réflexion
    document.getElementById('thinking-level-select').addEventListener('change', handleThinkingLevelChange);
}



// ============================================
// RÉINDEXATION
// ============================================

async function handleReindex() {
    if (!confirm('Voulez-vous réindexer vos cours ? Les anciens cours seront supprimés.')) {
        return;
    }

    try {
        // Supprimer l'ancienne configuration
        await chrome.storage.local.remove([
            'fileStoreId',
            'fileStoreStatus',
            'fileStoreFiles',
            'lastIndexDate'
        ]);

        showStatus('✅ Configuration supprimée', 'success');

        // Ouvrir la page d'upload
        chrome.tabs.create({
            url: chrome.runtime.getURL('upload/upload.html')
        });

    } catch (error) {
        showStatus(`❌ Erreur : ${error.message}`, 'error');
    }
}

// ============================================
// SUPPRESSION
// ============================================

async function handleDelete() {
    if (!confirm('Voulez-vous vraiment supprimer tous les cours indexés ?')) {
        return;
    }

    try {
        await chrome.storage.local.remove([
            'fileStoreId',
            'fileStoreStatus',
            'fileStoreFiles',
            'lastIndexDate'
        ]);

        showStatus('✅ Cours supprimés', 'success');
        await loadConfiguration();

    } catch (error) {
        showStatus(`❌ Erreur : ${error.message}`, 'error');
    }
}

// ============================================
// SAUVEGARDE DE LA CLÉ API
// ============================================

async function handleSave() {
    const apiKey = document.getElementById('api-key').value.trim();

    if (!apiKey) {
        showStatus('❌ Veuillez entrer une clé API', 'error');
        return;
    }

    try {
        await chrome.storage.local.set({ apiKey });
        showStatus('✅ Configuration sauvegardée !', 'success');

        setTimeout(() => {
            window.close();
        }, 1500);

    } catch (error) {
        showStatus(`❌ Erreur : ${error.message}`, 'error');
    }
}

// ============================================
// UTILITAIRES
// ============================================

function showStatus(message, type) {
    const status = document.getElementById('status');
    status.textContent = message;
    status.className = 'status-message show ' + type;

    // Cacher après 5 secondes
    setTimeout(() => {
        status.className = 'status-message';
    }, 5000);
}

// ============================================
// PAGES DE TEST
// ============================================

document.getElementById('open-test-page-btn').addEventListener('click', () => {
    chrome.tabs.create({
        url: chrome.runtime.getURL('test/test.html')
    });
});

document.getElementById('open-benchmark-page-btn').addEventListener('click', () => {
    chrome.tabs.create({
        url: chrome.runtime.getURL('test/benchmark.html')
    });
});

// ============================================
// LANCEMENT
// ============================================

init();


