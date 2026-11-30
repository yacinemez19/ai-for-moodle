// ============================================
// VISUALISEUR DE PROFIL (PROMPTS & FICHIERS)
// ============================================

let allProfiles = [];
let currentProfile = null;
let loadedInlineFiles = [];
let currentRawText = null;

function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getRequestedProfileId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

async function init() {
    allProfiles = await ProfileLoader.loadAllProfiles();

    const select = document.getElementById('profile-select');
    select.innerHTML = '';
    allProfiles.forEach(profile => {
        const opt = document.createElement('option');
        opt.value = profile.id;
        opt.textContent = profile.name;
        select.appendChild(opt);
    });

    select.addEventListener('change', () => {
        const nextId = select.value;
        const url = new URL(window.location.href);
        url.searchParams.set('id', nextId);
        window.history.replaceState({}, '', url);
        selectProfile(nextId);
    });

    document.getElementById('search-input').addEventListener('input', handleSearch);
    document.getElementById('copy-btn').addEventListener('click', handleCopy);

    const storage = await chrome.storage.local.get(['activeProfileId']);
    const initialId = getRequestedProfileId() || storage.activeProfileId || ProfileLoader.DEFAULT_PROFILE_ID;
    const validId = allProfiles.some(p => p.id === initialId) ? initialId : allProfiles[0]?.id;

    if (validId) {
        select.value = validId;
        await selectProfile(validId);
    }
}

async function selectProfile(profileId) {
    currentProfile = allProfiles.find(p => p.id === profileId) || allProfiles[0];
    if (!currentProfile) return;

    document.title = `${currentProfile.name} — Visualiseur de profil`;
    loadedInlineFiles = [];

    let totalBytes = 0;
    let totalChars = 0;

    for (const relPath of currentProfile.context.inlineFiles || []) {
        const resolvedPath = ProfileLoader.resolveProfileAssetPath(currentProfile.id, relPath);
        const fileName = relPath.split('/').pop();
        try {
            const res = await fetch(chrome.runtime.getURL(resolvedPath));
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            const content = await res.text();
            const bytes = new TextEncoder().encode(content).length;
            const lines = content.split('\n').length;
            totalBytes += bytes;
            totalChars += content.length;

            loadedInlineFiles.push({
                relPath,
                resolvedPath,
                fileName,
                content,
                bytes,
                lines,
                error: null
            });
        } catch (error) {
            loadedInlineFiles.push({
                relPath,
                resolvedPath,
                fileName,
                content: '',
                bytes: 0,
                lines: 0,
                error: error.message
            });
        }
    }

    renderStats(totalBytes, totalChars);
    renderSidebar();
    showOverview();
}

function renderStats(totalBytes, totalChars) {
    const statsEl = document.getElementById('profile-stats');
    const inlineCount = loadedInlineFiles.length;
    const ragCount = (currentProfile.context.ragFiles || []).length;
    const approxTokens = Math.round(totalChars / 3);

    statsEl.innerHTML = `
        <span class="stat-pill">📄 ${inlineCount} inline</span>
        ${ragCount > 0 ? `<span class="stat-pill">📦 ${ragCount} RAG</span>` : ''}
        <span class="stat-pill">💾 ${formatBytes(totalBytes)}</span>
        <span class="stat-pill">🔢 ~${approxTokens.toLocaleString('fr-FR')} tokens</span>
    `;
}

function setActiveSidebarItem(element) {
    document.querySelectorAll('.file-item.active').forEach(el => el.classList.remove('active'));
    if (element) element.classList.add('active');
}

function renderSidebar() {
    // 1. Configuration & Prompts
    const configList = document.getElementById('config-list');
    configList.innerHTML = '';

    const overviewItem = document.createElement('li');
    overviewItem.className = 'file-item active';
    overviewItem.innerHTML = `
        <span class="file-item-name">⚙️ Prompts & Configuration</span>
        <span class="file-item-meta">profiles/${currentProfile.id}/profile.json</span>
    `;
    overviewItem.addEventListener('click', () => {
        setActiveSidebarItem(overviewItem);
        showOverview();
    });
    configList.appendChild(overviewItem);

    // 2. Fichiers inline
    const inlineList = document.getElementById('inline-files-list');
    const inlineCountEl = document.getElementById('inline-count');
    inlineList.innerHTML = '';
    inlineCountEl.textContent = String(loadedInlineFiles.length);

    if (loadedInlineFiles.length === 0) {
        inlineList.innerHTML = '<li class="empty-state" style="padding: 6px 8px; font-size: 12px;">Aucun fichier inline</li>';
    } else {
        loadedInlineFiles.forEach(file => {
            const li = document.createElement('li');
            li.className = 'file-item';
            const sharedBadge = file.relPath.startsWith('profiles/_shared/') ? ' · partagé' : '';
            const meta = file.error
                ? `❌ ${file.error}`
                : `${formatBytes(file.bytes)} · ${file.lines} lignes${sharedBadge}`;

            li.innerHTML = `
                <span class="file-item-name">📄 ${escapeHtml(file.fileName)}</span>
                <span class="file-item-meta">${escapeHtml(meta)}</span>
            `;
            li.addEventListener('click', () => {
                setActiveSidebarItem(li);
                showInlineFile(file);
            });
            inlineList.appendChild(li);
        });
    }

    // 3. Fichiers RAG
    const ragFiles = currentProfile.context.ragFiles || [];
    const ragGroup = document.getElementById('rag-files-group');
    const ragList = document.getElementById('rag-files-list');
    const ragCountEl = document.getElementById('rag-count');

    if (ragFiles.length > 0) {
        ragGroup.style.display = 'block';
        ragCountEl.textContent = String(ragFiles.length);
        ragList.innerHTML = '';
        ragFiles.forEach(ragFile => {
            const li = document.createElement('li');
            li.className = 'file-item';
            li.innerHTML = `
                <span class="file-item-name">📦 ${escapeHtml(ragFile.name || ragFile.path)}</span>
                <span class="file-item-meta">${escapeHtml(ragFile.mimeType || 'application/pdf')}</span>
            `;
            li.addEventListener('click', () => {
                setActiveSidebarItem(li);
                showRagFile(ragFile);
            });
            ragList.appendChild(li);
        });
    } else {
        ragGroup.style.display = 'none';
    }
}

function showOverview() {
    currentRawText = null;
    document.getElementById('viewer-title').textContent = currentProfile.name;
    document.getElementById('viewer-meta').textContent = `profiles/${currentProfile.id}/profile.json`;
    document.getElementById('search-input').style.display = 'none';
    document.getElementById('search-count').textContent = '';
    document.getElementById('copy-btn').style.display = 'none';

    const inlineTextBlock = currentProfile.context.inlineText?.trim()
        ? `
            <div class="card">
                <h3>📝 Contexte inline (inlineText)</h3>
                <pre class="code-block">${escapeHtml(currentProfile.context.inlineText.trim())}</pre>
            </div>
        `
        : '';

    const body = document.getElementById('viewer-body');
    body.innerHTML = `
        <div class="card">
            <h3>ℹ️ Description</h3>
            <p style="font-size: 14px; line-height: 1.5; color: #374151;">${escapeHtml(currentProfile.description || 'Aucune description.')}</p>
        </div>

        <div class="card">
            <h3>🎭 Prompt Persona</h3>
            <pre class="code-block">${escapeHtml(currentProfile.prompts.persona)}</pre>
        </div>

        <div class="card">
            <h3>📚 Instruction système RAG</h3>
            <pre class="code-block">${escapeHtml(currentProfile.prompts.ragSystemInstruction)}</pre>
        </div>

        ${inlineTextBlock}

        <div class="card">
            <h3>🧾 JSON complet (profile.json)</h3>
            <pre class="code-block">${escapeHtml(JSON.stringify(currentProfile, null, 2))}</pre>
        </div>
    `;
}

function showInlineFile(file) {
    document.getElementById('viewer-title').textContent = file.fileName;
    document.getElementById('viewer-meta').textContent =
        `${file.resolvedPath} · ${formatBytes(file.bytes)} · ${file.lines} lignes · ${file.content.length.toLocaleString('fr-FR')} caractères`;

    const searchInput = document.getElementById('search-input');
    const searchCount = document.getElementById('search-count');
    const copyBtn = document.getElementById('copy-btn');
    const body = document.getElementById('viewer-body');

    if (file.error) {
        currentRawText = null;
        searchInput.style.display = 'none';
        searchCount.textContent = '';
        copyBtn.style.display = 'none';
        body.innerHTML = `<div class="error-box">Impossible de charger ${escapeHtml(file.resolvedPath)} : ${escapeHtml(file.error)}</div>`;
        return;
    }

    currentRawText = file.content;
    searchInput.style.display = 'inline-block';
    searchInput.value = '';
    searchCount.textContent = '';
    copyBtn.style.display = 'inline-block';

    body.innerHTML = `<pre id="file-pre" class="code-block">${escapeHtml(file.content)}</pre>`;
    body.scrollTop = 0;
}

function showRagFile(ragFile) {
    currentRawText = null;
    const resolvedPath = ProfileLoader.resolveProfileAssetPath(currentProfile.id, ragFile.path);
    const assetUrl = chrome.runtime.getURL(resolvedPath);

    document.getElementById('viewer-title').textContent = ragFile.name || ragFile.path;
    document.getElementById('viewer-meta').textContent = `${resolvedPath} · ${ragFile.mimeType || 'application/pdf'}`;
    document.getElementById('search-input').style.display = 'none';
    document.getElementById('search-count').textContent = '';
    document.getElementById('copy-btn').style.display = 'none';

    const body = document.getElementById('viewer-body');
    body.innerHTML = `
        <div class="card">
            <h3>📦 Document RAG pré-chargé</h3>
            <p style="font-size: 14px; line-height: 1.6; color: #374151; margin-bottom: 12px;">
                Ce fichier binaire est destiné à être indexé dans un Gemini File Search Store dédié au profil.
            </p>
            <a href="${assetUrl}" target="_blank" class="action-btn" style="text-decoration: none; display: inline-block;">
                ↗️ Ouvrir le fichier dans un nouvel onglet
            </a>
        </div>
    `;
}

function handleSearch() {
    if (currentRawText === null) return;
    const query = document.getElementById('search-input').value.trim();
    const countEl = document.getElementById('search-count');
    const pre = document.getElementById('file-pre');
    if (!pre) return;

    if (!query) {
        pre.innerHTML = escapeHtml(currentRawText);
        countEl.textContent = '';
        return;
    }

    const escapedText = escapeHtml(currentRawText);
    const regex = new RegExp(escapeRegex(escapeHtml(query)), 'gi');
    let matches = 0;
    pre.innerHTML = escapedText.replace(regex, (m) => {
        matches++;
        return `<mark>${m}</mark>`;
    });
    countEl.textContent = `${matches} résultat${matches > 1 ? 's' : ''}`;

    const firstMark = pre.querySelector('mark');
    if (firstMark) {
        firstMark.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

async function handleCopy() {
    if (currentRawText === null) return;
    const btn = document.getElementById('copy-btn');
    try {
        await navigator.clipboard.writeText(currentRawText);
        const prev = btn.textContent;
        btn.textContent = '✅ Copié';
        setTimeout(() => { btn.textContent = prev; }, 1500);
    } catch (error) {
        console.error('Erreur copie:', error);
    }
}

init();
