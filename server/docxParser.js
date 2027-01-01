import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

export const TEMPLATES = [
  {
    id: 'apprentissage',
    label: "Apprentie employée de commerce",
    file: 'LM_Apprentissage.docx',
  },
  {
    id: 'assistante_admin',
    label: "Assistante administrative",
    file: 'LM_Assistante_administrative.docx',
  },
  {
    id: 'cheffe_equipe_prod',
    label: "Cheffe d'équipe en production",
    file: 'LM_Cheffe_Equipe_Production.docx',
  },
  {
    id: 'offre_spontanee',
    label: "Offre spontanée",
    file: 'LM_Offre_spontanee.docx',
  },
  {
    id: 'commerce_details',
    label: "Commerce de détail",
    file: 'LM_Commerce_details.docx',
  },
];

function decodeXmlEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\u00a0/g, ' ')
    .replace(/\u2011/g, '-');
}

function extractParagraphsFromXml(xml) {
  const paragraphs = [];
  const pRegex = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
  let pMatch;

  while ((pMatch = pRegex.exec(xml)) !== null) {
    const pContent = pMatch[1];
    const tRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
    let tMatch;
    let line = '';

    while ((tMatch = tRegex.exec(pContent)) !== null) {
      line += tMatch[1];
    }

    paragraphs.push(decodeXmlEntities(line).trim());
  }

  return paragraphs;
}

export async function parseDocxTemplate(templateId) {
  const meta = TEMPLATES.find((t) => t.id === templateId);
  if (!meta) {
    const err = new Error(`Modèle inconnu : ${templateId}`);
    err.status = 404;
    throw err;
  }

  const filePath = path.join(PROJECT_ROOT, 'lettres', meta.file);
  const buffer = await fs.readFile(filePath);
  const zip = await JSZip.loadAsync(buffer);
  const docXmlFile = zip.file('word/document.xml');

  if (!docXmlFile) {
    throw new Error(`Le fichier ${meta.file} ne contient pas de document Word valide.`);
  }

  const xml = await docXmlFile.async('string');
  const rawParagraphs = extractParagraphsFromXml(xml);
  const nonEmpty = rawParagraphs.filter((line) => line.length > 0);

  // 1. Sender block: from start until email line (contains '@')
  const emailIdx = nonEmpty.findIndex((line) => line.includes('@'));
  const senderLines = emailIdx >= 0 ? nonEmpty.slice(0, emailIdx + 1) : nonEmpty.slice(0, 5);

  // 2. Date line: e.g. "Concise, le ?? ???? 2027"
  const dateIdx = nonEmpty.findIndex((line, i) => i > emailIdx && /^[^,]+,\s*le\s+/i.test(line));
  let city = 'Concise';
  if (dateIdx >= 0) {
    const cityMatch = nonEmpty[dateIdx].match(/^([^,]+),\s*le\s+/i);
    if (cityMatch) {
      city = cityMatch[1].trim();
    }
  }

  // 3. Recipient placeholder lines (between sender and date)
  const recipientPlaceholderLines =
    emailIdx >= 0 && dateIdx > emailIdx + 1
      ? nonEmpty.slice(emailIdx + 1, dateIdx)
      : ['Entreprise', 'Nom ou Ressources humaines', 'Adresse No', '0000 Ville'];

  // 4. Subject: first non-empty line after date line
  const subjectIdx = dateIdx >= 0 ? dateIdx + 1 : 6;
  const subject = nonEmpty[subjectIdx] || '';

  // 5. Greeting: first non-empty line after subject
  const greetingIdx = subjectIdx + 1;
  const greeting = nonEmpty[greetingIdx] || 'Madame, Monsieur,';

  // 6. Signature: last non-empty line
  const signatureIdx = nonEmpty.length - 1;
  const signature = nonEmpty[signatureIdx] || senderLines[0] || 'Laura Guillen-Marra';

  // 7. Body paragraphs and closing salutation
  const middleParagraphs = nonEmpty.slice(greetingIdx + 1, signatureIdx);
  let closingParagraph =
    "Dans cette attente, je vous prie d’agréer, %INTERLOCUTEUR%, mes salutations les meilleures.";
  let bodyParagraphs = middleParagraphs;

  if (middleParagraphs.length > 0) {
    const lastMiddle = middleParagraphs[middleParagraphs.length - 1];
    if (/salutations|agréer/i.test(lastMiddle)) {
      closingParagraph = lastMiddle
        .replace(/\{\{FORMULE_APPEL\}\}/gi, '%INTERLOCUTEUR%')
        .replace(/Madame,\s*Monsieur/gi, '%INTERLOCUTEUR%');
      bodyParagraphs = middleParagraphs.slice(0, -1);
    }
  }

  return {
    id: meta.id,
    label: meta.label,
    file: meta.file,
    senderLines,
    city,
    recipientPlaceholderLines,
    subject,
    greeting,
    bodyParagraphs,
    closingParagraph,
    signature,
  };
}
