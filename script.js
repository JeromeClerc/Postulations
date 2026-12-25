// Votre texte de lettre prédéfini
const aptiTitre = `Demande d’apprentissage d’employée de commerce`;
const aptiTexteDeBase = `%INTERLOCUTEUR%,

Mon parcours professionnel n’est pas linéaire, et c’est aujourd’hui ma plus grande force. Après avoir acquis de l’expérience dans des environnements variés – production, ventes, gestion d’équipe – j’ai appris à m’adapter très rapidement, à rester persévérante et à trouver des solutions, même dans les situations inattendues. Ces expériences m’ont construit un solide sens des responsabilités ainsi qu’une maturité professionnelle que je souhaite mettre au service d’une formation d’employée de commerce.

Décider de reprendre un apprentissage à 33 ans n’a rien d’anodin. C’est pour moi une véritable chance, une opportunité que je veux saisir pleinement pour construire une carrière qui me ressemble. Motivée, volontaire et passionnée par tout ce qui touche à l’organisation, au relationnel et au travail bien fait, je souhaite aujourd’hui m’investir dans un domaine qui exige rigueur, polyvalence et esprit d’équipe.
Polyglotte, à l’aise avec les outils informatiques et très orientée solutions, j’apprends vite et je m’intègre facilement. On me décrit comme une personne dynamique, solaire, fiable et toujours prête à aider. J’aime comprendre, structurer, organiser et rendre les choses plus simples pour les autres. Autant de compétences que je souhaite développer et professionnaliser grâce à un apprentissage dès 2026.

Je suis actuellement en formation de généraliste RH, une démarche qui confirme mon intérêt pour l’administratif et la gestion. Dans l’immédiat, je recherche un apprentissage qui me permettrait de bâtir de solides connaissances du monde de l’administration, tout en démontrant ma motivation et mon potentiel.

Je serais très heureuse de pouvoir échanger avec vous afin de vous montrer toute ma détermination, ma curiosité et mon envie de m’investir durablement au sein de votre équipe.

En vous remerciant de l’attention portée à ma demande et dans l’intervalle d’un prochain contact, je vous prie d’agréer, %INTERLOCUTEUR%, mes salutations les meilleures.`;

const assistanteTitre = `Assistante administrative`;
const assistantTexteDeBase = `%INTERLOCUTEUR%,

Mon parcours professionnel n’est pas linéaire, et c’est aujourd’hui ma plus grande force. Après avoir acquis de l’expérience dans des environnements variés, j’ai appris à m’adapter très rapidement, à rester persévérante et à trouver des solutions, même dans les situations inattendues. Je souhaite aujourd’hui mettre mon sens de l’organisation, ma fiabilité et mes compétences relationnelles au service d’une fonction administrative.

Motivée, volontaire et passionnée par tout ce qui touche à l’organisation, au relationnel et au travail bien fait, je souhaite aujourd’hui m’investir dans un domaine qui exige rigueur, polyvalence et esprit d’équipe.
Polyglotte, à l’aise avec les outils informatiques et très orientée solutions, j’apprends vite et je m’intègre facilement. On me décrit comme une personne dynamique, solaire, fiable et toujours prête à aider. J’aime comprendre, structurer, organiser et rendre les choses plus simples pour les autres. Autant de compétences que je souhaite développer et professionnaliser au sein d’une équipe.

Actuellement en formation de généraliste RH, je consolide mes bases en gestion administrative, en communication professionnelle et en organisation interne. Cette démarche reflète mon engagement à me perfectionner et à évoluer durablement dans ce domaine. J’ai développé une grande capacité d’adaptation, une attention au détail et une manière de travailler rigoureuse qui correspondent parfaitement aux besoins d’un service administratif et je suis disponible et prête à relever ce nouveau défi professionnel.

Je serais très heureuse de pouvoir échanger avec vous afin de vous montrer toute ma détermination, ma curiosité et mon envie de m’investir durablement au sein de votre équipe.

En vous remerciant de l’attention portée à ma demande et dans l’intervalle d’un prochain contact, je vous prie d’agréer, %INTERLOCUTEUR%, mes salutations les meilleures.`;

async function genererPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'p',
    unit: 'mm',
    format: 'a4'
  });

  const type_lettre = document.getElementById('type_lettre').value;
  const interlocuteur_choisi = document.getElementById('interlocuteur').value;
  const adresse_dest = document.getElementById('adresse_dest').value;
  const adresse_complem = document.getElementById('adresse_complem').value;
  const adresse_rue_num = document.getElementById('adresse_rue_num').value;
  const adresse_npa = document.getElementById('adresse_npa').value;
  const adresse_ville = document.getElementById('adresse_ville').value;

  const interlocuteur = (interlocuteur_choisi === 'mme_m') ? 'Madame, Monsieur' : (interlocuteur_choisi === 'mme') ? 'Madame' : 'Monsieur';
  let text_lettre = (type_lettre === 'apti_emplpyee_comm') ? aptiTexteDeBase : assistantTexteDeBase;
  text_lettre = text_lettre.replaceAll("%INTERLOCUTEUR%", interlocuteur);

  let adresse = adresse_dest + "\n";
  adresse += (adresse_complem.length > 0) ? adresse_complem + "\n" : "";
  adresse += adresse_rue_num + "\n" + adresse_npa + " " + adresse_ville;

  const d = new Date();
  const dateDuJour = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  const lettreObjet = (type_lettre === 'apti_emplpyee_comm') ? aptiTitre : assistanteTitre;
  const fileName = "Lettre_de_Motivation_" + adresse_dest + "_" + adresse_ville + ".pdf";

  // --- Mise en page ---
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  // 1. Vos coordonnées (Header gauche)
  doc.text("Laura Guillen-Marra\nGrand'Rue 43\n1373 Chavornay\n+41 79 926 14 77\nhelloo.lmdesign@gmail.com", 20, 20);

  // 2. Adresse destinataire (Alignée à droite)
  doc.text(adresse, 120, 50);

  // 3. Date
  doc.text("Chavornay, le " + dateDuJour, 120, 75);

  // 4. Objet
  doc.setFont("helvetica", "bold");
  doc.text(lettreObjet, 20, 92);

  doc.setLineWidth(0.25); // Épaisseur de la ligne en mm
  doc.setDrawColor(200, 160, 255);
  doc.line(20, 98, 190, 98);

  // 4. Corps de la lettre
  // splitTextToSize permet de gérer les retours à la ligne automatiques selon la largeur (170mm ici)
  doc.setFont("helvetica", "normal");
  doc.setDrawColor(0, 0, 0);
  const texteFormate = doc.splitTextToSize(text_lettre, 170);
  doc.text(texteFormate, 20, 110);

  // 5. Signature (Alignée à droite)
  doc.text("Laura Guillen-Marra", 140, 270);

  // Sauvegarde
  doc.save(fileName);
}