# Profils modulaires

Chaque profil définit un **prompt** (persona + instructions RAG) et un **contexte pré-chargé** optionnel (texte inline, fichiers texte/Markdown, et/ou fichiers PDF/documents indexés automatiquement dans un Gemini File Search Store dédié au profil).

## Structure

```
profiles/
├── registry.json          # Liste des profils exposés dans la popup
├── loader.js              # Chargeur partagé (background.js + popup.js)
├── default/
│   └── profile.json       # Profil par défaut
└── <mon-profil>/
    ├── profile.json       # Configuration du profil
    └── context/           # Fichiers de contexte (PDF, MD, TXT)
```

## Ajouter un nouveau profil

1. Créez un dossier `profiles/<id>/` (ex. `profiles/pde-model-reductions/`).
2. Placez vos fichiers de contexte dans `profiles/<id>/context/` (ex. `Book-Reduction.pdf`, `notations.md`).
3. Créez `profiles/<id>/profile.json` :

```json
{
  "id": "pde-model-reductions",
  "name": "PDE Model Reductions",
  "description": "Réduction de modèles pour les EDP (POD, RB, etc.) avec Book-Reduction.pdf.",
  "prompts": {
    "persona": "Tu es un tuteur en analyse numérique et réduction de modèles pour les EDP (niveau M2).",
    "ragSystemInstruction": "Tu es un tuteur en réduction de modèles EDP. Base-toi prioritairement sur Book-Reduction.pdf et respecte ses notations."
  },
  "context": {
    "inlineText": "Précise toujours les espaces fonctionnels et les normes utilisées.",
    "inlineFiles": [],
    "ragFiles": [
      {
        "path": "context/Book-Reduction.pdf",
        "name": "Book-Reduction.pdf",
        "mimeType": "application/pdf"
      }
    ]
  }
}
```

4. Ajoutez `"<id>"` dans `profiles/registry.json`.
5. Rechargez l'extension dans `chrome://extensions/`.
