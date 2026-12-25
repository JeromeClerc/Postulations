# Page de génération de lettre de motivation
Nous allons modifier l'interface, l'architecture logiciel et surtout le fonctionnement du générateur de lettre de motivation.
La page de téléchargement des différents documents, ne change pas. 
La page de génération de lettre de motivation sera complètement repensée. Les fichiers Word, présent dans le projet sont les lettres types pour chaque domaine visé. Lorsqu'on sélectionne un modèle avec le `<select>` "Type de lettre" On récupère le contenu. On adapte les points variables (formules de politesses, etc...). On modifie l'adresse avec l'adresse de l'entreprise.
Le champ "Contexte" permet de personnalisé une partie de l'adresse en fonction du destinataire. Le contenu de ce champ "Contexte" est transmis à un agent IA qui l'analyse avec le reste de la lettre et une recherche sur l'entreprise et propose une personnalisation de la lettre. Un bouton "Re écrire" pour relancer l'agent si le résultat ne nous convient pas.
Si il est nécessaire de changer d'architecture logiciel. Par exemple passer à une app ReactJS, fais la transformation en gardant l'interface.

## Pages

*index.html* : Ne pas modifier.

*lm_generatir.html* : Utiliser le même design que *index.html*. écran divisé en trois zones.
- Zone 1 : largeur 100%, contient le bouton retour et le `<select>` type de lettre.
- Zone 2 : largeur 30% à gauche. Contient les autres champs.
- Zone 3 : largeur 70% à droite. Contient un aperçu temps réel de la lettre de motivation et le bouton de sauvegarde au format PDF.

## Champs conservés / modifiés

*Type de lettre* : Conservé. Ajouter une option pour la lettre de Cheffe d'équipe en production.

*Interlocuteur* : Conservé.

*Destinataire / entreprise* : Supprimé.

*Complément d'adresse / personne de contact* : Conservé. Modifié en Personne de contact uniquement.

*Rue et No* : Supprimé.

*NPA* : Supprimé.

*Ville* : Supprimé.

*Adresse complète* : A créer. Un textarea pour saisir l'adresse librement.

*Contexte* : A créer. Un textarea pour saisir ou coller l'annonce. 

## Livraison

Une application prête à être déployée en production. Une marche à suivre détaillée et pas à pas pour la configuration de l'agent IA, Gemini

