import { jsPDF } from 'jspdf';
import {
  buildPdfFilename,
  buildRecipientLines,
  buildSalutation,
  formatClosingParagraph,
  formatSwissFrenchDate,
} from './letterFormat.js';

export function exportLetterToPdf({
  template,
  interlocuteur,
  personneContact,
  adresseComplete,
  subject,
  bodyParagraphs,
}) {
  const doc = new jsPDF({
    orientation: 'p',
    unit: 'mm',
    format: 'a4',
  });

  const marginLeft = 20;
  const marginRight = 20;
  const pageWidth = 210;
  const pageHeight = 297;
  const contentWidth = pageWidth - marginLeft - marginRight; // 170mm
  const rightColX = 118;
  const rightColWidth = pageWidth - rightColX - marginRight; // 72mm

  // 1. Sender coordinates (top-left)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(35, 30, 42);

  const senderLines = template?.senderLines || [
    'Laura Guillen-Marra',
    'Rue de la Gare 2',
    '1426 Concise',
    '+41 79 926 14 77',
    'helloo.lmdesign@gmail.com',
  ];

  let senderY = 20;
  for (const line of senderLines) {
    if (line.includes('@')) {
      doc.setTextColor(40, 95, 165);
    } else {
      doc.setTextColor(35, 30, 42);
    }
    doc.text(line, marginLeft, senderY);
    senderY += 5.2;
  }

  // 2. Recipient address (right column)
  doc.setTextColor(35, 30, 42);
  const recipient = buildRecipientLines(
    adresseComplete,
    personneContact,
    template?.recipientPlaceholderLines
  );

  let recipientY = 47;
  for (const rawLine of recipient.lines) {
    const wrapped = doc.splitTextToSize(rawLine, rightColWidth);
    doc.text(wrapped, rightColX, recipientY);
    recipientY += wrapped.length * 5.2;
  }

  // 3. Place & Date (right column, safely below recipient)
  const dateY = Math.max(74, recipientY + 7);
  const city = template?.city || 'Concise';
  doc.text(`${city}, le ${formatSwissFrenchDate()}`, rightColX, dateY);

  // 4. Subject + purple accent divider
  let cursorY = Math.max(92, dateY + 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(35, 30, 42);

  const subjectLines = doc.splitTextToSize(subject || '', contentWidth);
  doc.text(subjectLines, marginLeft, cursorY);
  cursorY += subjectLines.length * 5.4;

  // Signature lavender/purple line matching the Word template
  doc.setDrawColor(146, 108, 158);
  doc.setLineWidth(0.35);
  doc.line(marginLeft, cursorY + 1.5, pageWidth - marginRight, cursorY + 1.5);
  cursorY += 11;

  // Helper to guard page overflow gracefully
  const ensureSpace = (neededHeight) => {
    if (cursorY + neededHeight > pageHeight - 20) {
      doc.addPage();
      cursorY = 22;
    }
  };

  // 5. Greeting
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(35, 30, 42);

  const salutation = buildSalutation(interlocuteur, personneContact);
  doc.text(salutation, marginLeft, cursorY);
  cursorY += 9;

  // 6. Body paragraphs
  const lineHeight = 5.2;
  const paragraphGap = 4.6;
  const cleanParagraphs = (bodyParagraphs || []).filter((p) => p && p.trim().length > 0);

  for (const para of cleanParagraphs) {
    const wrapped = doc.splitTextToSize(para.trim(), contentWidth);
    const blockHeight = wrapped.length * lineHeight;
    ensureSpace(blockHeight);
    doc.text(wrapped, marginLeft, cursorY);
    cursorY += blockHeight + paragraphGap;
  }

  // 7. Closing salutation
  const closingText = formatClosingParagraph(template?.closingParagraph, interlocuteur);
  const closingWrapped = doc.splitTextToSize(closingText, contentWidth);
  ensureSpace(closingWrapped.length * lineHeight + 18);
  doc.text(closingWrapped, marginLeft, cursorY);
  cursorY += closingWrapped.length * lineHeight + 14;

  // 8. Signature (aligned right)
  const signature = template?.signature || 'Laura Guillen-Marra';
  doc.text(signature, rightColX, Math.min(cursorY, pageHeight - 22));

  const fileName = buildPdfFilename(adresseComplete, template?.label);
  doc.save(fileName);
}
