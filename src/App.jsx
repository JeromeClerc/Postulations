import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Pencil,
  Check,
  RefreshCw,
  RotateCcw,
  Sparkles,
  AlertCircle,
  Info,
} from 'lucide-react';
import LetterPreview from './components/LetterPreview.jsx';
import { INTERLOCUTEUR_OPTIONS } from './utils/letterFormat.js';
import { exportLetterToPdf } from './utils/pdfGenerator.js';

const FALLBACK_TEMPLATES = [
  { id: 'apprentissage', label: "Apprentie employée de commerce" },
  { id: 'assistante_admin', label: "Assistante administrative" },
  { id: 'cheffe_equipe_prod', label: "Cheffe d'équipe en production" },
  { id: 'offre_spontanee', label: "Offre spontanée" },
  { id: 'commerce_details', label: "Commerce de détail" },
];

export default function App() {
  const [templatesList, setTemplatesList] = useState(FALLBACK_TEMPLATES);
  const [selectedType, setSelectedType] = useState('apprentissage');
  const [templateData, setTemplateData] = useState(null);
  const [loadingTemplate, setLoadingTemplate] = useState(true);

  // Form fields (Zone 2)
  const [interlocuteur, setInterlocuteur] = useState('mme_m');
  const [personneContact, setPersonneContact] = useState('');
  const [adresseComplete, setAdresseComplete] = useState('');
  const [contexte, setContexte] = useState('');

  // Active letter content (initialized from .docx, updated by AI or manual edits)
  const [subject, setSubject] = useState('');
  const [bodyParagraphs, setBodyParagraphs] = useState([]);
  const [contentStatus, setContentStatus] = useState('template'); // 'template' | 'ai' | 'manual'
  const [isEditing, setIsEditing] = useState(false);

  // AI Agent state
  const [geminiStatus, setGeminiStatus] = useState({ checked: false, configured: true, model: '' });
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiMeta, setAiMeta] = useState(null); // { companySummary, sources, suggestedAddress, suggestedContact }
  const [hasAiResult, setHasAiResult] = useState(false);

  // Check API health & template list on mount
  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const [healthRes, listRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/templates'),
        ]);
        if (!active) return;

        if (healthRes.ok) {
          const health = await healthRes.json();
          setGeminiStatus({
            checked: true,
            configured: Boolean(health.geminiConfigured),
            model: health.model || '',
          });
        }

        if (listRes.ok) {
          const data = await listRes.json();
          if (Array.isArray(data.templates) && data.templates.length > 0) {
            setTemplatesList(data.templates);
          }
        }
      } catch {
        if (active) {
          setGeminiStatus({ checked: true, configured: false, model: '' });
        }
      }
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  // Load selected .docx template from server whenever selectedType changes
  useEffect(() => {
    let active = true;

    async function loadTemplate() {
      setLoadingTemplate(true);
      setAiError('');
      try {
        const res = await fetch(`/api/templates/${encodeURIComponent(selectedType)}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Impossible de charger le modèle Word.');
        }
        const data = await res.json();
        if (!active) return;

        setTemplateData(data);
        setSubject(data.subject || '');
        setBodyParagraphs(data.bodyParagraphs || []);
        setContentStatus('template');
        setHasAiResult(false);
        setAiMeta(null);
      } catch (err) {
        if (active) {
          setAiError(err.message);
        }
      } finally {
        if (active) {
          setLoadingTemplate(false);
        }
      }
    }

    loadTemplate();
    return () => {
      active = false;
    };
  }, [selectedType]);

  function handleResetToTemplate() {
    if (!templateData) return;
    setSubject(templateData.subject || '');
    setBodyParagraphs(templateData.bodyParagraphs || []);
    setContentStatus('template');
    setHasAiResult(false);
    setAiMeta(null);
    setAiError('');
  }

  function handleSubjectChange(newSubject) {
    setSubject(newSubject);
    setContentStatus('manual');
  }

  function handleParagraphChange(index, newText) {
    setBodyParagraphs((prev) => prev.map((p, i) => (i === index ? newText : p)));
    setContentStatus('manual');
  }

  async function runAiPersonalization(isRewrite = false) {
    setAiError('');

    if (!contexte.trim() && !adresseComplete.trim()) {
      setAiError(
        "Renseignez au moins le champ « Contexte » ou « Adresse complète » afin que l'agent IA puisse personnaliser la lettre."
      );
      return;
    }

    setIsGenerating(true);
    try {
      const interlocuteurOption = INTERLOCUTEUR_OPTIONS.find((o) => o.value === interlocuteur);
      const res = await fetch('/api/personalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: selectedType,
          interlocuteurLabel: interlocuteurOption?.label || 'Madame, Monsieur',
          personneContact,
          adresseComplete,
          contexte,
          isRewrite,
          previousLetter: isRewrite ? { subject, bodyParagraphs } : null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de la personnalisation par l'agent IA.");
      }

      setSubject(data.subject);
      setBodyParagraphs(data.bodyParagraphs);
      setContentStatus('ai');
      setHasAiResult(true);
      setAiMeta({
        companySummary: data.companySummary || '',
        sources: Array.isArray(data.sources) ? data.sources : [],
        suggestedAddress: data.suggestedAddress || null,
        suggestedContact: data.suggestedContact || null,
      });
    } catch (err) {
      setAiError(err.message || 'Une erreur est survenue.');
    } finally {
      setIsGenerating(false);
    }
  }

  function handleDownloadPdf() {
    exportLetterToPdf({
      template: templateData,
      interlocuteur,
      personneContact,
      adresseComplete,
      subject,
      bodyParagraphs,
    });
  }

  const badgeLabel =
    contentStatus === 'ai'
      ? 'Personnalisée par Gemini'
      : contentStatus === 'manual'
      ? 'Modifiée manuellement'
      : 'Modèle Word original';

  return (
    <div className="app-shell">
      <div className="bg-blob-1" />
      <div className="bg-blob-2" />

      {/* ZONE 1 : Largeur 100% — Bouton retour + Select Type de lettre */}
      <header className="zone-1 card">
        <div className="zone-1-left">
          <a href="index.html" className="btn-back">
            <ArrowLeft size={18} />
            <span>Retour aux documents</span>
          </a>
        </div>

        <div className="zone-1-center">
          <h1>Générateur de lettre de motivation</h1>
        </div>

        <div className="zone-1-right">
          <label htmlFor="type_lettre" className="inline-label">
            Type de lettre
          </label>
          <select
            id="type_lettre"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            disabled={isGenerating}
          >
            {templatesList.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Main split workspace: Zone 2 (30%) + Zone 3 (70%) */}
      <main className="workspace">
        {/* ZONE 2 : Largeur 30% à gauche — Formulaire & Agent IA */}
        <aside className="zone-2 card">
          <h2 className="section-title">Informations & Contexte</h2>

          <div className="form-group">
            <label htmlFor="interlocuteur">Interlocuteur</label>
            <select
              id="interlocuteur"
              value={interlocuteur}
              onChange={(e) => setInterlocuteur(e.target.value)}
            >
              {INTERLOCUTEUR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="personne_contact">Personne de contact</label>
            <input
              type="text"
              id="personne_contact"
              value={personneContact}
              onChange={(e) => setPersonneContact(e.target.value)}
              placeholder="Ex. Claire Martin (optionnel)"
            />
          </div>

          <div className="form-group">
            <label htmlFor="adresse_complete">Adresse complète</label>
            <textarea
              id="adresse_complete"
              rows={4}
              value={adresseComplete}
              onChange={(e) => setAdresseComplete(e.target.value)}
              placeholder={"Nom de l'entreprise\nRue et numéro\nNPA Ville"}
            />
          </div>

          <div className="form-group form-group-grow">
            <label htmlFor="contexte">Contexte</label>
            <textarea
              id="contexte"
              rows={7}
              value={contexte}
              onChange={(e) => setContexte(e.target.value)}
              placeholder="Collez ici l'annonce d'emploi, le nom de l'entreprise ou vos précisions pour personnaliser la lettre avec l'IA..."
            />
          </div>

          {/* Gemini configuration hint if key not set */}
          {geminiStatus.checked && !geminiStatus.configured && (
            <div className="alert alert-info">
              <Info size={16} className="alert-icon" />
              <div>
                <strong>Agent IA Gemini non configuré.</strong> Vous pouvez déjà éditer et
                télécharger vos lettres en PDF. Pour activer la personnalisation IA, suivez{' '}
                <code>GUIDE_GEMINI.md</code>.
              </div>
            </div>
          )}

          {/* Error banner */}
          {aiError && (
            <div className="alert alert-error">
              <AlertCircle size={16} className="alert-icon" />
              <div>{aiError}</div>
            </div>
          )}

          {/* AI Action Buttons */}
          <div className="ai-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => runAiPersonalization(false)}
              disabled={isGenerating || loadingTemplate}
            >
              <Sparkles size={17} />
              <span>{isGenerating ? 'Analyse en cours...' : "Personnaliser avec l'IA"}</span>
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => runAiPersonalization(true)}
              disabled={isGenerating || loadingTemplate || (!hasAiResult && !contexte.trim() && !adresseComplete.trim())}
              title="Relancer l'agent IA pour obtenir une nouvelle proposition"
            >
              <RefreshCw size={16} className={isGenerating ? 'spin' : ''} />
              <span>Réécrire</span>
            </button>
          </div>

          {contentStatus !== 'template' && (
            <button
              type="button"
              className="btn-ghost-reset"
              onClick={handleResetToTemplate}
              disabled={isGenerating}
            >
              <RotateCcw size={14} />
              <span>Revenir au modèle Word original</span>
            </button>
          )}

          {/* AI Research Summary & Suggestions */}
          {aiMeta && (
            <div className="ai-insights">
              {aiMeta.companySummary && (
                <div className="insight-block">
                  <h3>Analyse de l'agent Gemini</h3>
                  <p>{aiMeta.companySummary}</p>
                </div>
              )}

              {aiMeta.suggestedAddress && !adresseComplete.trim() && (
                <div className="suggestion-chip">
                  <span>Adresse trouvée pour l'entreprise :</span>
                  <pre>{aiMeta.suggestedAddress}</pre>
                  <button
                    type="button"
                    className="btn-apply-suggestion"
                    onClick={() => setAdresseComplete(aiMeta.suggestedAddress)}
                  >
                    Appliquer cette adresse
                  </button>
                </div>
              )}

              {aiMeta.suggestedContact && !personneContact.trim() && (
                <div className="suggestion-chip">
                  <span>Contact trouvé : <strong>{aiMeta.suggestedContact}</strong></span>
                  <button
                    type="button"
                    className="btn-apply-suggestion"
                    onClick={() => setPersonneContact(aiMeta.suggestedContact)}
                  >
                    Appliquer ce contact
                  </button>
                </div>
              )}

              {aiMeta.sources && aiMeta.sources.length > 0 && (
                <div className="insight-sources">
                  <span className="sources-label">Sources consultées :</span>
                  <div className="sources-list">
                    {aiMeta.sources.map((src, i) => (
                      <a
                        key={i}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="source-pill"
                      >
                        <span>{src.title}</span>
                        <ExternalLink size={12} />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>

        {/* ZONE 3 : Largeur 70% à droite — Aperçu temps réel + Sauvegarde PDF */}
        <section className="zone-3 card">
          <div className="preview-toolbar">
            <div className="preview-toolbar-left">
              <h2 className="section-title preview-title">Aperçu en temps réel</h2>
              <span className={`status-badge status-${contentStatus}`}>{badgeLabel}</span>
            </div>

            <div className="preview-toolbar-actions">
              <button
                type="button"
                className={`btn-toggle-edit ${isEditing ? 'active' : ''}`}
                onClick={() => setIsEditing((prev) => !prev)}
                disabled={isGenerating || loadingTemplate}
              >
                {isEditing ? <Check size={16} /> : <Pencil size={15} />}
                <span>{isEditing ? 'Terminer l’édition' : 'Éditer le texte'}</span>
              </button>

              <button
                type="button"
                className="btn-download"
                onClick={handleDownloadPdf}
                disabled={loadingTemplate || isGenerating}
              >
                <Download size={17} />
                <span>Sauvegarder en PDF (A4)</span>
              </button>
            </div>
          </div>

          <div className="preview-stage">
            <LetterPreview
              template={templateData}
              interlocuteur={interlocuteur}
              personneContact={personneContact}
              adresseComplete={adresseComplete}
              subject={subject}
              bodyParagraphs={bodyParagraphs}
              isEditing={isEditing}
              isGenerating={isGenerating}
              onSubjectChange={handleSubjectChange}
              onParagraphChange={handleParagraphChange}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
