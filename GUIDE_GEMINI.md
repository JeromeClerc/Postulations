# Guide pas à pas — Configuration de l'agent IA Gemini & Déploiement en production

Ce guide explique comment configurer la clé API **Google Gemini**, tester l'application en local et la déployer en production de manière sécurisée.

---

## 1. Obtenir une clé API Google Gemini

L'agent IA utilise l'API officielle **Google Gemini** (`@google/genai`) avec l'outil **Google Search Grounding** activé, ce qui lui permet d'effectuer une recherche web en temps réel sur l'entreprise destinataire avant de personnaliser la lettre.

### Étape 1 : Accéder à Google AI Studio
1. Ouvrez votre navigateur et rendez-vous sur : https://aistudio.google.com/apikey
2. Connectez-vous avec votre compte Google.
3. Si c'est votre première visite, acceptez les conditions d'utilisation de Google AI Studio.

### Étape 2 : Créer la clé API
1. Cliquez sur le bouton **« Créer une clé API »** (*Create API key*).
2. Sélectionnez un projet Google Cloud existant ou cliquez sur **« Créer une clé API dans un nouveau projet »**.
3. Copiez la clé générée (elle commence généralement par `AIza...`).

> **Important (Sécurité) :** Ne partagez jamais cette clé publiquement et ne la publiez jamais dans un dépôt GitHub public. Elle est stockée uniquement côté serveur (dans `.env` en local ou dans les variables d'environnement de votre hébergeur en production).

### Étape 3 : Vérifier le modèle et les quotas
- Le modèle configuré par défaut est **`gemini-2.5-flash`**, rapide, économique et compatible avec la recherche Google en temps réel (*Google Search Grounding*).
- Google AI Studio propose un niveau gratuit (*Free Tier*) généreux pour un usage personnel de postulations. Si vous souhaitez des limites plus élevées ou si Google demande un compte de facturation pour l'outil de recherche web sur votre région, vous pouvez associer une carte bancaire dans Google Cloud Billing (le coût pour quelques dizaines de lettres par mois reste de l'ordre de quelques centimes).

---

## 2. Configurer et lancer l'application en local

### Prérequis
- **Node.js 20 ou supérieur** installé sur votre ordinateur (`node -v`).

### Étape 1 : Installer les dépendances
Dans le dossier du projet, exécutez :

```bash
npm install
```

### Étape 2 : Créer le fichier `.env`
1. Dupliquez le fichier `.env.example` à la racine du projet et renommez la copie en **`.env`**.
2. Ouvrez `.env` et remplacez `votre_cle_api_gemini_ici` par votre vraie clé API :

```env
GEMINI_API_KEY=AIzaSyVOTRE_VRAIE_CLE_API_ICI
GEMINI_MODEL=gemini-2.5-flash
PORT=3000
```

### Étape 3 : Construire et démarrer en mode production locale
```bash
npm run build
npm start
```

Ouvrez ensuite votre navigateur :
- **Page principale (téléchargements)** : http://localhost:3000/index.html
- **Générateur de lettre de motivation** : http://localhost:3000/lm_generator.html

*(Pour le développement avec rechargement automatique à chaud, vous pouvez utiliser `npm run dev` et ouvrir http://localhost:5173/lm_generator.html.)*

---

## 3. Déployer l'application en production

L'application est une application **Node.js + React** prête pour la production : un seul serveur Express sert à la fois `index.html` (inchangé), vos documents (`cv/`, `docs/`, `certifs/`, `lettres/`), l'interface React (`lm_generator.html`) et l'API sécurisée `/api/personalize`.

### Option recommandée : Déploiement sur Render.com (simple et rapide)

1. **Mettez le projet sur GitHub** (dépôt privé recommandé) :
   - Le fichier `.gitignore` exclut déjà `.env`, `node_modules/` et `dist/`. Vérifiez que `.env` n'est **jamais** envoyé sur GitHub.
2. **Créez un compte** sur https://render.com et connectez votre compte GitHub.
3. Cliquez sur **New +** → **Web Service** et sélectionnez votre dépôt.
4. Configurez les paramètres suivants :
   - **Runtime** : `Node`
   - **Build Command** : `npm install && npm run build`
   - **Start Command** : `npm start`
   - **Instance Type** : `Free` (ou `Starter` pour éviter la mise en veille après inactivité)
5. Dans la section **Environment Variables**, ajoutez :
   - `GEMINI_API_KEY` = `AIzaSy...` *(votre clé copiée à la section 1)*
   - `GEMINI_MODEL` = `gemini-2.5-flash`
6. Cliquez sur **Create Web Service**.
7. Une fois le déploiement terminé, Render vous fournit une URL HTTPS (ex. `https://laura-postulations.onrender.com`).

### Alternative : Railway / Fly.io / Hébergement Node.js (Infomaniak, VPS)
Les mêmes commandes s'appliquent sur n'importe quel hébergeur Node.js :
- **Build** : `npm install && npm run build`
- **Start** : `npm start`
- **Variables d'environnement** : `GEMINI_API_KEY`, `GEMINI_MODEL` (et `PORT` si imposé par l'hébergeur).

---

## 4. Comment utiliser et faire évoluer l'application

### Utilisation quotidienne
1. Depuis `index.html`, cliquez sur **« Générer lettre en PDF »**.
2. **Zone 1 (haut)** : Choisissez le **Type de lettre** (Apprentie employée de commerce, Assistante administrative ou Cheffe d'équipe en production). Le texte est chargé directement depuis le fichier `.docx` correspondant dans `lettres/`.
3. **Zone 2 (gauche)** :
   - Choisissez l'**Interlocuteur** (`Madame, Monsieur`, `Madame` ou `Monsieur`).
   - Renseignez éventuellement la **Personne de contact** (la formule d'appel et l'adresse s'adaptent automatiquement).
   - Saisissez l'**Adresse complète** de l'entreprise.
   - Collez l'annonce ou vos notes dans **Contexte**.
   - Cliquez sur **« Personnaliser avec l'IA »** : Gemini recherche l'entreprise sur le web, remplace les zones entre crochets `[...]` et adapte la lettre au poste.
   - Si la proposition ne vous convient pas, cliquez sur **« Réécrire »** pour générer une nouvelle variante.
4. **Zone 3 (droite)** :
   - Vérifiez l'**aperçu A4 en temps réel**.
   - Utilisez **« Éditer le texte »** si vous souhaitez ajuster manuellement un mot ou une phrase.
   - Cliquez sur **« Sauvegarder en PDF (A4) »** pour télécharger la lettre prête à envoyer.

### Mettre à jour les lettres types Word
Les fichiers modèles dans le dossier `lettres/` sont lus dynamiquement par le serveur :
- `lettres/LM_Apprentissage.docx`
- `lettres/LM_Assistante_administrative.docx`
- `lettres/LM_Cheffe_Equipe_Production.docx`
- `lettres/LM_Offre_spontanee.docx`
- `lettres/LM_Commerce_details.docx`

Si vous modifiez l'un de ces fichiers Word (par exemple votre numéro de téléphone, votre adresse ou un paragraphe), il suffit de remplacer le fichier `.docx` dans `lettres/` : le générateur prendra immédiatement en compte la nouvelle version.

---

## 5. Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Bandeau « Agent IA Gemini non configuré » | Variable `GEMINI_API_KEY` absente ou non chargée | Vérifiez le fichier `.env` en local ou les variables d'environnement sur votre hébergeur, puis redémarrez le serveur. |
| Erreur `429` (`RESOURCE_EXHAUSTED`) | Quota gratuit à `0` (fréquent en Suisse/Europe sur un nouveau projet) ou limite de Google Search Grounding atteinte | Ouvrez https://aistudio.google.com/rate-limit pour vérifier votre quota actif. **Solution recommandée :** activez la facturation (*Pay-as-you-go*) sur votre projet dans Google AI Studio (coût inférieur à CHF 0.01 par lettre, et débloque la recherche Google en temps réel). Sinon, testez `GEMINI_MODEL=gemini-2.5-flash-lite` dans `.env`. |
| Erreur `403` / `API_KEY_INVALID` | Clé API incorrecte ou révoquée | Générez une nouvelle clé sur https://aistudio.google.com/apikey et mettez à jour `GEMINI_API_KEY`. |
| Page blanche sur `lm_generator.html` en production | Le build React n'a pas été exécuté | Lancez `npm run build` avant `npm start`. |
