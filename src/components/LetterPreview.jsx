import React from 'react';
import {
  buildRecipientLines,
  buildSalutation,
  formatClosingParagraph,
  formatSwissFrenchDate,
} from '../utils/letterFormat.js';

export default function LetterPreview({
  template,
  interlocuteur,
  personneContact,
  adresseComplete,
  subject,
  bodyParagraphs,
  isEditing,
  isGenerating,
  onSubjectChange,
  onParagraphChange,
}) {
  if (!template) {
    return (
      <div className="a4-sheet a4-loading">
        <p>Chargement du modèle Word...</p>
      </div>
    );
  }

  const recipient = buildRecipientLines(
    adresseComplete,
    personneContact,
    template.recipientPlaceholderLines
  );
  const salutation = buildSalutation(interlocuteur, personneContact);
  const closing = formatClosingParagraph(template.closingParagraph, interlocuteur);
  const dateString = `${template.city || 'Concise'}, le ${formatSwissFrenchDate()}`;

  return (
    <div className={`a4-sheet ${isGenerating ? 'a4-generating' : ''}`}>
      {isGenerating && (
        <div className="a4-overlay">
          <div className="spinner-lg" />
          <p className="overlay-title">L'agent Gemini analyse votre annonce...</p>
          <p className="overlay-subtitle">
            Recherche sur l'entreprise et personnalisation de la lettre en cours
          </p>
        </div>
      )}

      {/* Sender (top-left) */}
      <div className="a4-sender">
        {template.senderLines.map((line, idx) => (
          <div
            key={idx}
            className={line.includes('@') ? 'a4-sender-email' : 'a4-sender-line'}
          >
            {line}
          </div>
        ))}
      </div>

      {/* Recipient (right column) */}
      <div className={`a4-recipient ${recipient.isPlaceholder ? 'a4-placeholder' : ''}`}>
        {recipient.lines.map((line, idx) => (
          <div key={idx}>{line}</div>
        ))}
      </div>

      {/* Date (right column) */}
      <div className="a4-date">{dateString}</div>

      {/* Subject + lavender line */}
      <div className="a4-subject-wrap">
        {isEditing ? (
          <input
            type="text"
            className="a4-edit-subject"
            value={subject}
            onChange={(e) => onSubjectChange(e.target.value)}
            aria-label="Objet de la lettre"
          />
        ) : (
          <div className="a4-subject">{subject}</div>
        )}
        <div className="a4-divider" />
      </div>

      {/* Salutation */}
      <div className="a4-salutation">{salutation}</div>

      {/* Body paragraphs */}
      <div className="a4-body">
        {bodyParagraphs.map((para, idx) =>
          isEditing ? (
            <textarea
              key={idx}
              className="a4-edit-paragraph"
              value={para}
              rows={Math.max(3, Math.ceil(para.length / 88))}
              onChange={(e) => onParagraphChange(idx, e.target.value)}
              aria-label={`Paragraphe ${idx + 1}`}
            />
          ) : (
            <p key={idx} className="a4-paragraph">
              {para}
            </p>
          )
        )}
      </div>

      {/* Closing */}
      <p className="a4-closing">{closing}</p>

      {/* Signature (bottom-right) */}
      <div className="a4-signature">{template.signature}</div>
    </div>
  );
}
