import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { TEMPLATES, parseDocxTemplate } from './docxParser.js';
import { isGeminiConfigured, getGeminiModel, personalizeLetter } from './geminiAgent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

// --- API Routes ---

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    model: getGeminiModel(),
  });
});

app.get('/api/templates', (_req, res) => {
  res.json({ templates: TEMPLATES });
});

app.get('/api/templates/:id', async (req, res) => {
  try {
    const template = await parseDocxTemplate(req.params.id);
    res.json(template);
  } catch (err) {
    console.error('[API /api/templates/:id]', err);
    res.status(err.status || 500).json({
      error: err.message || 'Erreur lors de la lecture du modèle Word.',
    });
  }
});

app.post('/api/personalize', async (req, res) => {
  try {
    const {
      templateId,
      interlocuteurLabel = 'Madame, Monsieur',
      personneContact = '',
      adresseComplete = '',
      contexte = '',
      isRewrite = false,
      previousLetter = null,
    } = req.body || {};

    if (!templateId) {
      return res.status(400).json({ error: 'Le type de lettre est requis.' });
    }

    if (!contexte.trim() && !adresseComplete.trim()) {
      return res.status(400).json({
        error:
          "Veuillez renseigner au moins le champ « Contexte » ou « Adresse complète » pour personnaliser la lettre.",
      });
    }

    const template = await parseDocxTemplate(templateId);
    const result = await personalizeLetter({
      template,
      interlocuteurLabel,
      personneContact,
      adresseComplete,
      contexte,
      isRewrite,
      previousLetter,
    });

    res.json(result);
  } catch (err) {
    console.error('[API /api/personalize]', err);
    res.status(err.status || 500).json({
      error: err.message || "Erreur lors de la personnalisation par l'agent IA.",
    });
  }
});

// --- Static Files (safe explicit allowlist) ---

// Built React generator assets
if (fs.existsSync(path.join(DIST_DIR, 'assets'))) {
  app.use('/assets', express.static(path.join(DIST_DIR, 'assets')));
}

// Public document folders referenced by index.html
for (const folder of ['cv', 'docs', 'certifs', 'lettres']) {
  const fullPath = path.join(PROJECT_ROOT, folder);
  if (fs.existsSync(fullPath)) {
    app.use(`/${folder}`, express.static(fullPath));
  }
}

// Unchanged index.html and style.css
app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(PROJECT_ROOT, 'index.html'));
});

app.get('/style.css', (_req, res) => {
  res.sendFile(path.join(PROJECT_ROOT, 'style.css'));
});

// React letter generator page
app.get('/lm_generator.html', (_req, res) => {
  const builtGenerator = path.join(DIST_DIR, 'lm_generator.html');
  if (fs.existsSync(builtGenerator)) {
    return res.sendFile(builtGenerator);
  }
  return res.status(503).send(
    "L'application n'est pas encore compilée. Exécutez « npm run build » puis relancez le serveur."
  );
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
  console.log(`  - Page principale : http://localhost:${PORT}/index.html`);
  console.log(`  - Générateur LM   : http://localhost:${PORT}/lm_generator.html`);
  console.log(
    `  - Agent Gemini    : ${isGeminiConfigured() ? `Configuré (${getGeminiModel()})` : 'Non configuré (voir GUIDE_GEMINI.md)'}`
  );
});
