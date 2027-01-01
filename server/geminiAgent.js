import { GoogleGenAI } from '@google/genai';

function getApiKey() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'votre_cle_api_gemini_ici') {
    return null;
  }
  return key;
}

export function isGeminiConfigured() {
  return Boolean(getApiKey());
}

export function getGeminiModel() {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
}

function extractJsonPayload(rawText) {
  if (!rawText) {
    throw new Error("Réponse vide reçue de l'agent IA.");
  }

  // Try fenced ```json ... ``` block first
  const fencedMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : rawText.trim();

  try {
    return JSON.parse(candidate);
  } catch {
    // Try extracting the outermost JSON object
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Impossible d'analyser la réponse structurée de Gemini.");
  }
}

function extractGroundingSources(response) {
  const chunks =
    response?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const seen = new Set();
  const sources = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        title: title || uri,
        uri,
      });
    }
  }

  return sources.slice(0, 6);
}

export async function personalizeLetter({
  template,
  interlocuteurLabel,
  personneContact,
  adresseComplete,
  contexte,
  isRewrite = false,
  previousLetter = null,
}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    const err = new Error(
      "La clé API Gemini (GEMINI_API_KEY) n'est pas configurée sur le serveur. Consultez le fichier GUIDE_GEMINI.md pour la configurer."
    );
    err.status = 503;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = getGeminiModel();

  const isCommerceDetails = template.id === 'commerce_details';

  const lengthAndToneRules = isCommerceDetails
    ? `- Rédige en français suisse (ton professionnel, direct, sans emphase). Interdiction d’utiliser des clichés ("parcours non linéaire", "dynamique et solaire", "orientée solutions", "passionnée par le travail bien fait").
- CONSIGNE SPÉCIFIQUE COMMERCE DE DÉTAIL : Adopte un ton concret, énergique et terre-à-terre adapté à la grande distribution suisse (Lidl, Denner, Aldi, Coop, Migros). Ne mets pas en avant la formation RH ni des compétences bureautiques avancées (Bexio, Trello, IA), qui peuvent donner l’impression d’un profil surqualifié ou peu durable en rayon. Insiste plutôt sur le rythme de travail, la fiabilité, la logistique/mise en rayon, l’hygiène, la flexibilité horaire et le contact client. Longueur totale des 2 paragraphes générés : 90 à 130 mots maximum (1 page A4 garantie).
- Remplace {{OBJET_CANDIDATURE}} par un objet clair et direct, remplace les blocs {{PARAGRAPHE_VOUS_IA}} / {{PARAGRAPHE_VOUS_ENSEIGNE_IA}} par 1 paragraphe d'accroche ciblé sur l'enseigne et le poste, et remplace {{PARAGRAPHE_ATOUS_ET_POSTURE_IA}} par 1 paragraphe court centré sur la posture terrain, tout en conservant fidèlement les paragraphes fixes du modèle (stage chez Ateapic, expérience Ecomanif SA, 4 langues, disponibilité).`
    : `- Rédige en français suisse (ton professionnel, direct, sans emphase). Interdiction d’utiliser des clichés ("parcours non linéaire", "dynamique et solaire", "orientée solutions", "passionnée par le travail bien fait").
- Garde exactement 4 paragraphes bien équilibrés dans "bodyParagraphs". Longueur totale des 3 paragraphes générés : 160 à 220 mots maximum afin que la lettre tienne impérativement sur une seule page A4.`;

  const systemInstruction = `Tu es un expert en recrutement et rédaction de lettres de motivation en Suisse romande.
Tu aides Laura Guillen-Marra à personnaliser sa lettre de motivation type à partir :
1. Du modèle Word sélectionné (qui contient ses vraies expériences, formations et atouts).
2. De l'adresse complète de l'entreprise et de la personne de contact.
3. Du champ "Contexte" (annonce d'emploi, notes, précisions sur le poste ou l'entreprise).
4. D'une recherche web en temps réel (Google Search) sur l'entreprise destinataire pour comprendre son secteur, ses activités, ses valeurs, sa taille ou son ancrage local.

RÈGLES STRICTES :
- Tu dois IMPÉRATIVEMENT utiliser la recherche Google si un nom d'entreprise apparaît dans l'adresse ou le contexte, afin d'intégrer des éléments concrets et authentiques sur l'entreprise.
- Tu dois remplacer TOUS les crochets et variables de modèle, aussi bien entre crochets [...] (ex: [Une phrase...], [– Réf. éventuelle], [reprendre 1 ou 2 mots-clés...], [opératrice de production / cheffe d'équipe], [ou : ...]) qu'entre doubles accolades {{...}} (ex: {{OBJET_CANDIDATURE}}, {{INTITULE_POSTE_OU_DOMAINE}}, {{PARAGRAPHE_VOUS_IA}}, {{PARAGRAPHE_VOUS_ENSEIGNE_IA}}, {{PARAGRAPHE_MOI_METIER_IA}}, {{PARAGRAPHE_ATOUS_ET_POSTURE_IA}}, {{PARAGRAPHE_DISPO_ET_ACTION_IA}}). Il ne doit rester AUCUN crochet "[" ou "]" ni aucune accolade "{{" ou "}}" dans le résultat final.
- Si le modèle contient des blocs {{PARAGRAPHE_VOUS_IA}}, {{PARAGRAPHE_MOI_METIER_IA}} et {{PARAGRAPHE_DISPO_ET_ACTION_IA}} (candidature spontanée), rédige chacun de ces paragraphes de façon fluide et personnalisée (accroche sur l'entreprise, lien entre le profil de Laura et le domaine visé, disponibilité et proposition d'entretien) tout en conservant fidèlement le paragraphe fixe sur ses 4 langues, son expérience chez Ecomanif SA, Office 365 et sa formation RH à l'IFP de Gland.
- Ne mens jamais et n'invente JAMAIS de diplômes, d'expériences ou de compétences que Laura n'a pas dans sa lettre type.
${lengthAndToneRules}
- N'inclus PAS la formule d'appel ("Madame, Monsieur,") ni la formule de politesse finale ("Dans cette attente, je vous prie d'agréer...") ni la signature dans "bodyParagraphs" : elles sont gérées automatiquement.
- Si l'utilisateur n'a pas rempli l'adresse complète (ou seulement le nom de l'entreprise) et que tu trouves l'adresse postale suisse exacte via l'annonce ou Google Search, propose-la dans "suggestedAddress" (format suisse sur 3-4 lignes). Sinon mets null.
- Si une personne de contact est mentionnée dans l'annonce alors que le champ "Personne de contact" est vide, propose son nom dans "suggestedContact". Sinon mets null.
- Réponds UNIQUEMENT avec un objet JSON valide entouré de \`\`\`json ... \`\`\`, sans texte avant ni après.`;

  const rewriteBlock =
    isRewrite && previousLetter
      ? `
DEMANDE DE RÉÉCRITURE :
L'utilisateur souhaite une NOUVELLE proposition différente de la version précédente. Propose un nouvel angle d'accroche, une formulation renouvelée et des liens différents avec l'entreprise et le poste, tout en restant fidèle au profil de Laura.

Version précédente à renouveler :
Objet : ${previousLetter.subject || ''}
Corps :
${(previousLetter.bodyParagraphs || []).join('\n\n')}
`
      : '';

  const userPrompt = `Voici les éléments pour personnaliser la lettre de motivation :

TYPE DE LETTRE : ${template.label}

OBJET DU MODÈLE :
${template.subject}

CORPS DU MODÈLE WORD :
${template.bodyParagraphs.join('\n\n')}

INTERLOCUTEUR : ${interlocuteurLabel}
PERSONNE DE CONTACT : ${personneContact || '(non renseignée)'}

ADRESSE COMPLÈTE DE L'ENTREPRISE :
${adresseComplete || '(non renseignée)'}

CONTEXTE / ANNONCE D'EMPLOI :
${contexte || '(aucun contexte supplémentaire saisi)'}
${rewriteBlock}

Format JSON attendu :
\`\`\`json
{
  "subject": "Objet final personnalisé (sans crochets)",
  "bodyParagraphs": [
    "Paragraphe 1 : accroche personnalisée liée au poste et à l'entreprise",
    "Paragraphe 2 : parcours/formation/compétences de Laura adaptés au poste",
    "Paragraphe 3 : expérience terrain, langues et savoir-être pertinents",
    "Paragraphe 4 : disponibilité et invitation à un entretien"
  ],
  "companySummary": "2 à 3 phrases résumant ce que tu as trouvé sur l'entreprise et comment la lettre a été adaptée.",
  "suggestedAddress": null,
  "suggestedContact": null
}
\`\`\``;

  const isQuotaError = (err) => {
    const msg = String(err?.message || err || '');
    return err?.status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
  };

  let response;
  let usedWebSearch = true;

  try {
    response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        temperature: isRewrite ? 0.85 : 0.6,
      },
    });
  } catch (err) {
    if (!isQuotaError(err)) {
      throw err;
    }

    // Fallback: retry once without Google Search Grounding (often restricted on Free Tier)
    usedWebSearch = false;
    try {
      response = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: isRewrite ? 0.85 : 0.6,
        },
      });
    } catch (fallbackErr) {
      if (isQuotaError(fallbackErr)) {
        const quotaErr = new Error(
          `Quota API Gemini dépassé (erreur 429) pour le modèle « ${model} ». Vérifiez vos limites sur https://aistudio.google.com/rate-limit : activez la facturation Pay-As-You-Go dans Google AI Studio ou essayez GEMINI_MODEL=gemini-3.5-flash-lite dans .env.`
        );
        quotaErr.status = 429;
        throw quotaErr;
      }
      throw fallbackErr;
    }
  }

  const rawText = response.text;
  const parsed = extractJsonPayload(rawText);

  if (!parsed.subject || !Array.isArray(parsed.bodyParagraphs) || parsed.bodyParagraphs.length === 0) {
    throw new Error("La réponse de Gemini est incomplète. Veuillez réessayer.");
  }

  const sources = usedWebSearch ? extractGroundingSources(response) : [];
  let companySummary = parsed.companySummary ? String(parsed.companySummary).trim() : '';
  if (!usedWebSearch) {
    companySummary = `${companySummary ? companySummary + ' ' : ''}(Note : la recherche web Google Search était limitée par le quota API ; la personnalisation s'est basée sur votre contexte.)`;
  }

  return {
    subject: String(parsed.subject).trim(),
    bodyParagraphs: parsed.bodyParagraphs
      .map((p) => String(p).trim())
      .filter((p) => p.length > 0),
    companySummary,
    suggestedAddress:
      parsed.suggestedAddress && typeof parsed.suggestedAddress === 'string'
        ? parsed.suggestedAddress.trim()
        : null,
    suggestedContact:
      parsed.suggestedContact && typeof parsed.suggestedContact === 'string'
        ? parsed.suggestedContact.trim()
        : null,
    sources,
    model,
  };
}
