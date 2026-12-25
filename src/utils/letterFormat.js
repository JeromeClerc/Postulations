const FRENCH_MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

export const INTERLOCUTEUR_OPTIONS = [
  { value: 'mme_m', label: 'Madame, Monsieur' },
  { value: 'mme', label: 'Madame' },
  { value: 'm', label: 'Monsieur' },
];

export function formatSwissFrenchDate(date = new Date()) {
  const day = date.getDate();
  const month = FRENCH_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function cleanContactName(rawContact) {
  if (!rawContact) return '';
  return rawContact
    .trim()
    .replace(/^(madame|mme\.?|monsieur|m\.?|mr\.?)\s+/i, '')
    .trim();
}

export function buildSalutation(interlocuteur, personneContact) {
  const cleanedName = cleanContactName(personneContact);

  if (interlocuteur === 'mme') {
    return cleanedName ? `Madame ${cleanedName},` : 'Madame,';
  }
  if (interlocuteur === 'm') {
    return cleanedName ? `Monsieur ${cleanedName},` : 'Monsieur,';
  }
  return 'Madame, Monsieur,';
}

export function getClosingInterlocuteur(interlocuteur) {
  if (interlocuteur === 'mme') return 'Madame';
  if (interlocuteur === 'm') return 'Monsieur';
  return 'Madame, Monsieur';
}

export function formatClosingParagraph(closingTemplate, interlocuteur) {
  const formula = getClosingInterlocuteur(interlocuteur);
  const base =
    closingTemplate ||
    "Dans cette attente, je vous prie d’agréer, %INTERLOCUTEUR%, mes salutations les meilleures.";

  if (base.includes('%INTERLOCUTEUR%')) {
    return base.replaceAll('%INTERLOCUTEUR%', formula);
  }
  return base.replace(/Madame,\s*Monsieur/gi, formula);
}

export function buildRecipientLines(adresseComplete, personneContact, placeholderLines = []) {
  const rawLines = (adresseComplete || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const contact = (personneContact || '').trim();

  if (rawLines.length === 0 && !contact) {
    return {
      isPlaceholder: true,
      lines:
        placeholderLines.length > 0
          ? placeholderLines
          : ['Entreprise', 'Nom ou Ressources humaines', 'Adresse No', '0000 Ville'],
    };
  }

  const lines = [...rawLines];
  if (contact) {
    const alreadyPresent = lines.some((l) =>
      l.toLowerCase().includes(contact.toLowerCase())
    );
    if (!alreadyPresent) {
      if (lines.length >= 1) {
        // Insert contact person right under the company name
        lines.splice(1, 0, contact);
      } else {
        lines.push(contact);
      }
    }
  }

  return {
    isPlaceholder: false,
    lines,
  };
}

export function buildPdfFilename(adresseComplete, templateLabel) {
  const firstLine = (adresseComplete || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0);

  const rawSlug = firstLine || templateLabel || 'Candidature';
  const safeSlug = rawSlug
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 45);

  return `Lettre_de_Motivation_${safeSlug || 'Laura_Guillen'}.pdf`;
}
