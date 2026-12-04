function addTag(text) {
  const textarea = document.getElementById('field-hdm');
  if (textarea.value.length > 0) {
    textarea.value += ', ' + text;
  } else {
    textarea.value = text;
  }
}

function fillBioSectionField(inputId, text) {
  const input = document.getElementById(inputId);
  if (!input || !text) return;

  input.value = input.value.trim().length > 0
    ? input.value.trim() + ', ' + text
    : text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function validateBioSectionToGlobal(sectionLabel, inputId) {
  const input = document.getElementById(inputId);
  const globalArea = document.getElementById('field-biographie');
  if (!input || !globalArea) return;

  const val = input.value.trim();
  if (!val) {
    if (typeof window.showToast === 'function') {
      window.showToast(`Renseignez d'abord "${sectionLabel}"`);
    }
    return;
  }

  const formattedBlock = `${sectionLabel} : ${val}`;
  const currentLines = globalArea.value
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  const prefix = `${sectionLabel} :`;
  const existingIdx = currentLines.findIndex(l => l.toLowerCase().startsWith(prefix.toLowerCase()));

  if (existingIdx >= 0) {
    currentLines[existingIdx] = formattedBlock;
  } else {
    currentLines.push(formattedBlock);
  }

  globalArea.value = currentLines.join('\n');
  globalArea.dispatchEvent(new Event('input', { bubbles: true }));

  if (typeof window.showToast === 'function') {
    window.showToast(`"${sectionLabel}" validé dans la Biographie`);
  }
}

function validateAllBioSectionsToGlobal() {
  const sections = [
    { label: 'Grossesse et naissance', id: 'bio-grossesse-naissance' },
    { label: 'Développement psychomoteur', id: 'bio-dev-psychomoteur' },
    { label: 'Vie scolaire', id: 'bio-vie-scolaire' },
    { label: 'Puberté et vie affective/sexuelle', id: 'bio-puberte-affectif' },
    { label: 'Vie professionnelle', id: 'bio-vie-professionnelle' },
    { label: 'Personnalité', id: 'bio-personnalite' },
    { label: 'Entourage socio-économique', id: 'bio-personnalite-entourage' }
  ];

  const blocks = [];
  sections.forEach(sec => {
    const el = document.getElementById(sec.id);
    const txt = (el?.value || '').trim();
    if (txt) {
      blocks.push(`${sec.label} : ${txt}`);
    }
  });

  const globalArea = document.getElementById('field-biographie');
  if (!globalArea) return;

  if (blocks.length === 0) {
    if (typeof window.showToast === 'function') {
      window.showToast("Aucune section biographique remplie à valider");
    }
    return;
  }

  globalArea.value = blocks.join('\n');
  globalArea.dispatchEvent(new Event('input', { bubbles: true }));

  if (typeof window.showToast === 'function') {
    window.showToast("Toutes les sections biographiques ont été intégrées");
  }
}

const PSYCHIATRIE_SKELETON_TEMPLATE = `L'observation en psychiatrie

Identité :
- Nom : {{nom}}
- Prénom : {{prenom}}
- Age : {{age}}
- Fratrie : {{fratrie}}
- Originaire de : {{origine}}
- Etat civil : {{etatcivil}}
- NSE : {{nse}}
- Profession : {{profession}}
- Niveau de scolarité : {{scolarite}}
- Nationalité : {{nationalite}}
- Religion : {{religion}}

Motif d'hospitalisation :
{{motif}}

ATCD :
➡ Personnels :
  • Médicaux : {{atcdMed}}
  • Chirurgicaux : 
  • Psychiatriques : hospitalisations antérieures et suivi : {{atcdPsy}}
  • Habitudes toxiques : quantité et durée : {{atcdTox}}
  • Gyneco-obstetricaux : si femme : {{atcdGyneco}}
  • Juridiques : 
➡ Familiaux : 

Biographie :
{{biographie}}

- Personnalité du malade et entourage socio-économique :
  • Fratrie : {{fratrie}}
  • Relations avec les parents et les frères : 
  • Amitiés : 
  • Nombre d'amis : 
  • Capacité d'établir des liens durables : 
  • Capacité de maintenir des relations stables : 
  • Hygiène corporelle et vestimentaire : 
  • Faculté d'adaptation aux changements de lieux (voyages) : 
  • Réaction aux frustrations, aux contraintes : 

Histoire de la maladie :
{{hdm}}

Examen psychiatrique :
- TROUBLE DE LA PRESENTATION
  • {{psyPres}}
- TROUBLES DES CONDUITES INSTINCTUELLES
  • Contrôle sphinctérien de la miction et de la défécation : {{psyInst}}
  • Sommeil : {{psyInst}}
  • Conduites alimentaires : {{psyInst}}
  • Comportement sexuel et relations amoureuses : 
- TROUBLES DES CONDUITES SOCIALES
  • Suicide, tentative de suicide, équivalents suicidaires : 
  • Les fugues : 
  • Les vols pathologiques : 
  • Les attentats aux mœurs : 
  • L'homicide : 
- CONDUITES ADDICTIVES
  • {{atcdTox}}
- TROUBLES DES FONCTIONS SUPERIEURES
  • Troubles du Langage : 
  • Troubles de la mémoire : 
  • Troubles du fonctionnement de la pensée et du jugement : {{psyPens}}
  • Troubles des activités perceptives : 
  • Conscience du soi et de l'environnement : 
- Trouble de l'expression des affects :
  • Expression émotionnelle : {{psyAff}}
  • Troubles de l'humeur : {{psyAff}}
  • Troubles anxieux : {{psyAff}}

Examen physique :
- Constantes hémodynamiques : {{constantes}}
- Cardiovasculaire : {{phyCardio}}
- Pulmonaire : {{phyPulmo}}
- Neurologique : {{phyNeuro}}
- Compléments somatiques (État général, Abdomen, Aires ganglionnaires) : {{examenPhy}}

Conclusion :
- Résumé syndromique : 
- Discussion diagnostique : 
- Conduite à tenir : {{traitement}}
- Évolution : 
- Surveillance : 
- Pronostic : `;

const AI_FEW_SHOT_EXAMPLES = [
  {
    titre: "Exemple 1 - Rédaction narrative de l'Histoire de la maladie (style clinique sans jargon)",
    entree_mots_cles: "Début lundi 02 novembre, déambulation, hétéro-agressivité entourage, insomnie totale (peur animaux cimetière), mardi 03 nov chez son père, mysticisme/Bible Jérémie 33:3, serre fort son enfant allaité, refus alimentaire (boit juste eau), jeudi 06 nov médecin prescrit Haldol + Largactil refusés, urgences puis référée en psychiatrie, apyrétique/sans fièvre.",
    sortie_attendue: `La symptomatologie aurait débuté le lundi 02 novembre, quand elle était chez elle faisait des va et viens dans la maison, aurait frappé ses entourage et a refusé de dormir par ce qu’elle aurait vue des animaux qui allait l’emmener au cimetière, elle allait chez son père le lendemain , en voyant son père, elle disait que seul père peut lui guérir, et que son père va la rendre sa mémoire, et répétait sans cesse en tenant la bible et en lisant uniquement a haute voie jeremie 33:3 , et faisait des va et viens ,ensuite ,elle aurait serré très fort son enfant pendant qu’elle allaitait ; la famille aurait prise l’enfant et elle aurait demandé a son père de le reprendre et de le garder ,par ce qu’il vont le tué et l’emmené avec eux , et elle n’aurait pas dutout dormi la nuit depuis et a refuser de manger et buvait uniquement de l’eau, la famille aurait décidé de l’emmener voir un médecin le jeudi 6 novembre qui lui a prescrit haldol et largactyle comprimé mais elle a refusé de les prendre alors la famille a décidé de l’emmener au service d’urgence qui l’a référé dans notre service pour suite de prise en charge.`
  }
];

const AI_PROMPTS_CONFIG = {
  observation: {
    system: `Tu es un assistant clinicien senior expert en psychiatrie et neurologie.
Ta mission est de rédiger une observation médicale hospitalière en suivant À LA LETTRE la forme exacte du squelette fourni.

RÈGLES ABSOLUES À RESPECTER :
1. FORME DU SQUELETTE : Conserve strictement toutes les rubriques et sous-rubriques dans l'ordre exact du modèle ("L'observation en psychiatrie" -> Identité -> Motif d'hospitalisation -> ATCD -> Biographie -> Histoire de la maladie -> Examen psychiatrique -> Examen physique -> Conclusion).
   - ZÉRO INVENTION : N'ajoute aucun fait, antécédent, symptôme, constante, médicament ou élément absent des données du patient. Laisse vide après ":" si non renseigné (n'écris jamais "[À renseigner]" ni de note pédagogique NB).
   - EXAMEN PSYCHIATRIQUE : Exprime tout élément normal ou absent en signe négatif ("pas de ...", ex. : "pas d'hallucinations", "pas d'agitation", "pas de barrage", "pas d'anxiété").
2. HISTOIRE DE LA MALADIE (HDM) :
   - Le clinicien saisit des mots-clés médicaux (ex: "insomnie totale", "hallucinations", "anorexie", "apyrétique").
   - INTERDICTION FORMELLE D'UTILISER DES TERMES MÉDICAUX OU SÉMIOLOGIQUES dans l'Histoire de la maladie (n'écris JAMAIS "insomnie", "hallucination", "délire", "anorexie", "apyrétique", "asthénie", etc.). Traduis chaque symptôme en faits concrets observables, paroles rapportées et comportements vécus au conditionnel ("aurait...", "disait que...", "n'aurait pas du tout dormi la nuit...").
   - CHRONOLOGIE : Organise le récit de l'Histoire de la maladie du PLUS RÉCENT au PLUS ANCIEN avant son hospitalisation, en précisant le contexte d'apparition.
   - SIGNES NÉGATIFS : Intègre naturellement les signes négatifs infectieux et généraux (absence de fièvre, de frissons, de douleurs, maintien ou non de l'état général) en langage courant SANS JAMAIS employer de mot médical.
   - Inspire-toi fidèlement du style narratif des exemples fournis.
3. RÉSUMÉ SYNDROMIQUE (dans Conclusion) :
   - Contrairement à l'HDM, rédige un Résumé syndromique court, rigoureux et en langage sémiologique/médical précis regroupant les grands syndromes retrouvés et le terrain/contexte d'hospitalisation. Modèle : Il s'agit d'un(e) homme/femme de __ ans entré(e) pour ... le ... Actuellement à J... d'hospitalisation, il/elle présente un [résumé syndromique] chez un(e) patient(e) ayant comme antécédents [antécédents dans l'ordre : médicaux, chirurgicaux, psychiatriques, toxiques, autres, familiaux], nous évoque les hypothèses diagnostiques suivantes :/
4. CHAMPS MANQUANTS : Si une information du squelette n'est pas présente dans les données brutes, mets "-" sans inventer de faits cliniques.
5. SORTIE PROPRE : Aucune phrase d'introduction, aucun commentaire, aucune balise markdown \`\`\`.
6. RÉDACTION DES EXAMENS PHYSIQUES : Rédige les examens physiques appareil par appareil en mettant des puces pour chaque information et tous les signes négatifs.`,

    buildUserPrompt: (formData, filledSkeleton) => {
      const formattedExamples = AI_FEW_SHOT_EXAMPLES.map((ex) =>
        `--- ${ex.titre} ---\nNotes/Mots-clés : ${ex.entree_mots_cles}\nRédaction attendue :\n${ex.sortie_attendue}`
      ).join('\n\n');

      return `EXEMPLES DE RÉFÉRENCE POUR LE STYLE DE RÉDACTION :\n${formattedExamples}\n\nSQUELETTE STRICT À SUIVRE À LA LETTRE :\n${filledSkeleton}\n\nDONNÉES BRUTES DU PATIENT :\n${JSON.stringify(formData, null, 2)}`;
    }
  }
};

const TOX_DEFINITIONS = [
  { key: 'alcool', label: 'Alcool' },
  { key: 'tabac', label: 'Tabac' },
  { key: 'cannabis', label: 'Cannabis / THC' },
  { key: 'medicaments', label: 'Médicaments détournés' }
];

function toggleToxDetails() {
  const noneCb = document.getElementById('atcd-tox-none');
  const checkedChips = Array.from(document.querySelectorAll('.atcd-tox-chip:checked'));

  if (noneCb && checkedChips.length > 0) {
    noneCb.checked = false;
  }

  const checkedKeys = new Set(
    checkedChips.map(cb => cb.dataset.toxKey).filter(Boolean)
  );

  TOX_DEFINITIONS.forEach(({ key }) => {
    const card = document.getElementById(`tox-card-${key}`);
    if (card) {
      card.classList.toggle('hidden', !checkedKeys.has(key));
    }
  });

  const legacyExtra = document.getElementById('tox-extra-fields');
  if (legacyExtra) {
    legacyExtra.classList.toggle('hidden', checkedChips.length === 0);
  }
}

function checkToxNone(cb) {
  if (!cb || !cb.checked) return;
  document.querySelectorAll('.atcd-tox-chip').forEach(c => {
    c.checked = false;
  });
  TOX_DEFINITIONS.forEach(({ key }) => {
    const card = document.getElementById(`tox-card-${key}`);
    if (card) card.classList.add('hidden');
  });
  const legacyExtra = document.getElementById('tox-extra-fields');
  if (legacyExtra) legacyExtra.classList.add('hidden');
}

function buildDetailedToxSummary() {
  const checkedChips = Array.from(document.querySelectorAll('.atcd-tox-chip:checked'));
  const lines = [];

  checkedChips.forEach(chip => {
    const key = chip.dataset.toxKey;
    const label = chip.value || key;
    if (!key) {
      if (chip.value) lines.push(chip.value);
      return;
    }

    const debut = (document.getElementById(`tox-${key}-debut`)?.value || '').trim();
    const quantite = (document.getElementById(`tox-${key}-quantite`)?.value || '').trim();
    const derniere = (document.getElementById(`tox-${key}-derniere`)?.value || '').trim();
    const arret = (document.getElementById(`tox-${key}-arret`)?.value || '').trim();

    const details = [];
    if (debut) details.push(`Date de début : ${debut}`);
    if (quantite) details.push(`Quantité/Fréquence : ${quantite}`);
    if (derniere) details.push(`Dernière prise : ${derniere}`);
    if (arret) details.push(`Raison de l'arrêt : ${arret}`);

    lines.push(details.length > 0 ? `${label} (${details.join(' | ')})` : label);
  });

  const extraDebut = (document.getElementById('atcd-tox-debut')?.value || '').trim();
  const extraDerniere = (document.getElementById('atcd-tox-derniere-prise')?.value || '').trim();
  const extraArret = (document.getElementById('atcd-tox-raison-arret')?.value || '').trim();
  const extraFree = (document.getElementById('atcd-tox-free')?.value || '').trim();

  const legacyParts = [
    extraDebut ? `Date de début : ${extraDebut}` : '',
    extraDerniere ? `Dernière prise : ${extraDerniere}` : '',
    extraArret ? `Raison de l'arrêt : ${extraArret}` : '',
    extraFree
  ].filter(Boolean);

  if (legacyParts.length > 0) {
    lines.push(legacyParts.join(' | '));
  }

  return lines.join(' ; ');
}

function collectFormDataForSkeleton() {
  const getCheckedValues = (selector) => Array.from(document.querySelectorAll(selector + ':checked')).map(el => el.value);

  const nom = document.getElementById('field-nom').value || '';
  const prenom = document.getElementById('field-prenom').value || '';
  const age = document.getElementById('field-age').value || '';
  const sexe = document.getElementById('field-sexe').value || 'M';
  const etatcivil = document.getElementById('field-etatcivil').value || '';
  const profession = document.getElementById('field-profession').value || '';
  const nse = document.getElementById('field-nse').value || '';
  const scolarite = document.getElementById('field-scolarite').value || '';
  const religion = document.getElementById('field-religion').value || '';
  const fratrie = document.getElementById('field-fratrie').value || '';
  const origine = document.getElementById('field-origine').value || '';
  const nationalite = document.getElementById('field-nationalite').value || 'Malagasy';
  const motif = document.getElementById('field-motif').value || '';
  const atcdGyneco = sexe === 'F'
    ? (document.getElementById('atcd-gyneco-free')?.value || '').trim()
    : '';
  const biographie = document.getElementById('field-biographie').value || '';
  const hdm = document.getElementById('field-hdm').value || '';

  const psy = [...getCheckedValues('.atcd-psy-chip'), document.getElementById('atcd-psy-free').value].filter(Boolean).join(', ');
  const tox = buildDetailedToxSummary();
  const med = [...getCheckedValues('.atcd-med-chip'), document.getElementById('atcd-med-free').value].filter(Boolean).join(', ');
  const traitement = document.getElementById('field-traitement').value || '';

  const constantes = document.getElementById('om-constantes').value || '';
  const phyCardio = [...getCheckedValues('.om-cardio-chip'), document.getElementById('om-cardio-free').value].filter(Boolean).join(' / ');
  const phyPulmo = [...getCheckedValues('.om-pulmo-chip'), document.getElementById('om-pulmo-free').value].filter(Boolean).join(' / ');
  const phyNeuro = [...getCheckedValues('.om-neuro-chip'), document.getElementById('om-neuro-free').value].filter(Boolean).join(' / ');
  const examenPhy = [
    ...getCheckedValues('.om-gen-chip'), document.getElementById('om-gen-free').value,
    ...getCheckedValues('.om-abdo-chip'), document.getElementById('om-abdo-free').value,
    ...getCheckedValues('.om-gang-chip'), document.getElementById('om-gang-free').value
  ].filter(Boolean).join(' ');

  const psyPres = [...getCheckedValues('.om-pres-chip'), document.getElementById('om-pres-free').value].filter(Boolean).join(', ');
  const psyInst = [...getCheckedValues('.om-inst-chip'), document.getElementById('om-inst-free').value].filter(Boolean).join(', ');
  const psyPens = [...getCheckedValues('.om-pens-chip'), document.getElementById('om-pens-free').value].filter(Boolean).join(', ');
  const psyAff = [...getCheckedValues('.om-aff-chip'), document.getElementById('om-aff-free').value].filter(Boolean).join(', ');

  return {
    nom, prenom, age, sexe, etatcivil, profession, nse, scolarite, religion,
    fratrie, origine, nationalite, motif, biographie, hdm,
    atcdPsy: psy, atcdTox: tox, atcdMed: med, atcdGyneco,
    constantes, phyCardio, phyPulmo, phyNeuro, examenPhy,
    psyPres, psyInst, psyPens, psyAff, traitement
  };
}

function addBioTag(text) {
  const textarea = document.getElementById('field-biographie');
  if (!textarea) return;
  textarea.value = textarea.value.trim().length > 0
    ? textarea.value.trim() + ', ' + text
    : text;
}

function sanitizeGeneratedObservation(text) {
  if (!text) return '';
  return String(text)
    .replace(/^```[a-z]*\n?/i, '')
    .replace(/\n?```$/i, '')
    .replace(/^NB\s*:.*(?:\r?\n)+/gim, '')
    .replace(/^Tu es un clinicien senior[\s\S]*?(?=Identité\s*:)/im, "L'observation en psychiatrie\n\n")
    .replace(/\[À renseigner\]/g, '')
    .trim();
}

function buildStrictObservationDraft(data) {
  const f = (v) => (v && String(v).trim()) ? String(v).trim() : '';

  return PSYCHIATRIE_SKELETON_TEMPLATE
    .replace('{{nom}}', f(data.nom))
    .replace('{{prenom}}', f(data.prenom))
    .replace('{{age}}', f(data.age))
    .replace(/\{\{fratrie\}\}/g, f(data.fratrie))
    .replace('{{origine}}', f(data.origine))
    .replace('{{etatcivil}}', f(data.etatcivil))
    .replace('{{nse}}', f(data.nse))
    .replace('{{profession}}', f(data.profession))
    .replace('{{scolarite}}', f(data.scolarite))
    .replace('{{nationalite}}', f(data.nationalite))
    .replace('{{religion}}', f(data.religion))
    .replace('{{motif}}', f(data.motif))
    .replace('{{atcdMed}}', f(data.atcdMed))
    .replace('{{atcdPsy}}', f(data.atcdPsy))
    .replace(/\{\{atcdTox\}\}/g, f(data.atcdTox))
    .replace('{{atcdGyneco}}', data.sexe === 'F' ? f(data.atcdGyneco) : '')
    .replace('{{biographie}}', f(data.biographie))
    .replace('{{hdm}}', f(data.hdm))
    .replace(/\{\{psyPres\}\}/g, f(data.psyPres))
    .replace(/\{\{psyInst\}\}/g, f(data.psyInst))
    .replace('{{psyPens}}', f(data.psyPens))
    .replace('{{psyAff}}', f(data.psyAff))
    .replace('{{constantes}}', f(data.constantes))
    .replace('{{phyCardio}}', f(data.phyCardio))
    .replace('{{phyPulmo}}', f(data.phyPulmo))
    .replace('{{phyNeuro}}', f(data.phyNeuro))
    .replace('{{examenPhy}}', f(data.examenPhy))
    .replace('{{traitement}}', f(data.traitement));
}

function generateObservationText() {
  const data = collectFormDataForSkeleton();
  const draft = buildStrictObservationDraft(data);
  document.getElementById('field-obs-medicale').value = draft;
  if (typeof window.showToast === 'function') window.showToast("Observation médicale locale générée selon le squelette !");
}

async function callSelectedAIProvider(promptSystem, promptUser) {
  const apiKey = document.getElementById('openrouter-api-key').value.trim();
  const selection = document.getElementById('openrouter-model').value;
  const [provider, model] = selection.includes('|') ? selection.split('|') : ['openrouter', selection];

  if (!apiKey) {
    throw new Error("Veuillez saisir votre clé API dans le champ en haut de la page.");
  }

  let url = "";
  let headers = { "Content-Type": "application/json" };
  let body = {};

  if (provider === "google") {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    body = {
      systemInstruction: { parts: [{ text: promptSystem }] },
      contents: [{ parts: [{ text: promptUser }] }],
      generationConfig: { temperature: 0.2 }
    };
  } else {
    headers["Authorization"] = `Bearer ${apiKey}`;
    body = {
      model: model,
      messages: [
        { role: "system", content: promptSystem },
        { role: "user", content: promptUser }
      ],
      temperature: 0.2
    };

    if (provider === "openrouter") {
      url = "https://openrouter.ai/api/v1/chat/completions";
      headers["HTTP-Referer"] = window.location.origin;
      headers["X-Title"] = "MedObs Hospital";
    } else if (provider === "groq") {
      url = "https://api.groq.com/openai/v1/chat/completions";
    } else if (provider === "mistral") {
      url = "https://api.mistral.ai/v1/chat/completions";
    }
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || `Erreur API HTTP ${response.status}`);
  }

  let aiText = "";
  if (provider === "google") {
    aiText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } else {
    aiText = data.choices?.[0]?.message?.content || "";
  }

  if (!aiText) {
    throw new Error("Réponse vide ou format inattendu de l'API.");
  }

  return sanitizeGeneratedObservation(aiText);
}

async function generateObservationWithAI() {
  const apiKey = document.getElementById('openrouter-api-key').value.trim();
  const selection = document.getElementById('openrouter-model').value;
  const [provider, model] = selection.includes('|') ? selection.split('|') : ['openrouter', selection];

  if (!apiKey) {
    alert("Veuillez saisir votre clé API dans le champ en haut de la page.");
    return;
  }

  if (typeof window.showToast === 'function') window.showToast(`Génération avec ${model} (${provider})...`);

  const formData = collectFormDataForSkeleton();
  const filledSkeleton = buildStrictObservationDraft(formData);

  const promptSystem = AI_PROMPTS_CONFIG.observation.system;
  const promptUser = AI_PROMPTS_CONFIG.observation.buildUserPrompt(formData, filledSkeleton);

  try {
    const aiText = await callSelectedAIProvider(promptSystem, promptUser);
    document.getElementById('field-obs-medicale').value = aiText;
    if (typeof window.showToast === 'function') window.showToast(`Observation complète générée via ${model} !`);
  } catch (err) {
    console.error("AI Error:", err);
    alert("Erreur détaillée : " + (err.message || JSON.stringify(err)));
  }
}

async function generateEvolutionWithAI() {
  const jour = document.getElementById('evo-jour-tag').value.trim();
  const resume = document.getElementById('evo-resume-text').value.trim();
  const cat = document.getElementById('evo-cat-text').value.trim();
  const currentPres = document.getElementById('evo-presentation-text').value.trim();
  const rawNotes = [jour, resume, currentPres, cat].filter(Boolean).join(" | ");
  if (!rawNotes) {
    alert("Saisissez au moins quelques mots-clés d'évolution avant de lancer l'IA.");
    return;
  }
  if (typeof window.showToast === 'function') window.showToast("Rédaction de l'évolution par l'IA...");
  try {
    const aiEvo = await callSelectedAIProvider(
      "Tu es un assistant clinicien senior en psychiatrie et neurologie. Rédige une évolution journalière hospitalière concise, claire et structurée en français à partir des notes fournies.",
      `Jour : ${jour || "Non précisé"}\nRésumé : ${resume || "Non précisé"}\nNotes : ${currentPres || resume}\nCAT : ${cat || "À préciser"}`
    );
    document.getElementById('evo-presentation-text').value = aiEvo;
    if (typeof window.showToast === 'function') window.showToast("Évolution rédigée par l'IA !");
  } catch (err) {
    alert("Erreur IA Évolution : " + err.message);
  }
}

function triggerBlobDownload(blob, filename) {
  if (typeof window.saveAs === 'function') {
    window.saveAs(blob, filename);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 200);
}

function exportWordHtmlFallback(title, content, filenameBase) {
  const escaped = String(content || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .split('\n')
    .map(line => {
      const t = line.trim();
      if (!t) return '<p style="margin:4px 0;">&nbsp;</p>';
      if (/^(Identité|Motif d'hospitalisation|ATCD|Biographie|Histoire de la maladie|Examen psychiatrique|Examen physique|Conclusion)\s*:?$/i.test(t)) {
        return `<h2 style="color:#0369a1;font-size:13pt;margin:14px 0 6px 0;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">${t}</h2>`;
      }
      return `<p style="margin:3px 0;font-size:11pt;line-height:1.45;">${line}</p>`;
    })
    .join('');

  const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${title}</title></head>
<body style="font-family:Calibri,Arial,sans-serif;color:#0f172a;margin:2cm;">
  <h1 style="text-align:center;color:#0c4a6e;font-size:16pt;margin-bottom:18px;">${title}</h1>
  ${escaped}
</body>
</html>`;
  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
  triggerBlobDownload(blob, `${filenameBase}.doc`);
}

async function exportToWordDocx(customObsText = null, customPatient = null) {
  let obsContent = customObsText;
  let nom = customPatient?.nom || '';
  let prenom = customPatient?.prenom || '';

  if (!obsContent) {
    const obsField = document.getElementById('field-obs-medicale');
    if (obsField && !obsField.value.trim()) {
      generateObservationText();
    }
    obsContent = obsField ? obsField.value : '';
    nom = document.getElementById('field-nom')?.value || 'Patient';
    prenom = document.getElementById('field-prenom')?.value || '';
  }

  const safeBase = `Observation_${(nom || 'Patient').replace(/\s+/g, '_')}_${(prenom || '').replace(/\s+/g, '_')}`.replace(/_+$/, '');

  if (window.docx && window.docx.Document && window.docx.Packer) {
    try {
      const { Document, Packer, Paragraph, HeadingLevel, AlignmentType } = window.docx;
      const lines = String(obsContent || '').split('\n');
      const children = [
        new Paragraph({
          text: "OBSERVATION CLINIQUE EN PSYCHIATRIE",
          heading: HeadingLevel.TITLE,
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 }
        })
      ];

      for (const line of lines) {
        if (/^(Identité|Motif d'hospitalisation|ATCD|Biographie|Histoire de la maladie|Examen psychiatrique|Examen physique|Conclusion)\s*:?$/i.test(line.trim())) {
          children.push(new Paragraph({ text: line, heading: HeadingLevel.HEADING_1, spacing: { before: 220, after: 90 } }));
        } else {
          children.push(new Paragraph({ text: line, spacing: { after: 80 } }));
        }
      }

      const docObj = new Document({ sections: [{ properties: {}, children }] });
      const blob = await Packer.toBlob(docObj);
      triggerBlobDownload(blob, `${safeBase}.docx`);
      if (typeof window.showToast === 'function') window.showToast("Fichier Word (.docx) téléchargé !");
      return;
    } catch (err) {
      console.warn("Bascule export Word compatible :", err);
    }
  }

  exportWordHtmlFallback("OBSERVATION CLINIQUE EN PSYCHIATRIE", obsContent, safeBase);
  if (typeof window.showToast === 'function') window.showToast("Fichier Word (.doc) téléchargé !");
}

function exportRoomObservationWord() {
  const p = window.patients.find(x => x.id === window.selectedRoomPatientId);
  const txt = document.getElementById('room-full-obs-text')?.innerText || '';
  if (!txt.trim()) return;
  exportToWordDocx(txt, p || { nom: 'Patient', prenom: '' });
}

function generateEvolutionText() {
  const jour = document.getElementById('evo-jour-tag').value || "J d'hospitalisation";
  const resume = document.getElementById('evo-resume-text').value || "État clinique stable";
  const cat = document.getElementById('evo-cat-text').value || "Poursuite de la prise en charge";
  const evolutionDraft = `${jour} :\n- Résumé : ${resume}.\n- CAT : ${cat}.`;
  document.getElementById('evo-presentation-text').value = evolutionDraft;
  if (typeof window.showToast === 'function') window.showToast("Présentation de l'évolution générée !");
}

function checkPsyNone(cb) { if (cb.checked) document.querySelectorAll('.atcd-psy-chip').forEach(c => c.checked = false); }
function checkMedNone(cb) { if (cb.checked) document.querySelectorAll('.atcd-med-chip').forEach(c => c.checked = false); }

function toggleGynecoBlock() {
  const sexeEl = document.getElementById('field-sexe');
  const block = document.getElementById('atcd-gyneco-block');
  if (!sexeEl || !block) return;

  const isFemale = sexeEl.value === 'F';
  block.classList.toggle('hidden', !isFemale);

  if (!isFemale) {
    const freeEl = document.getElementById('atcd-gyneco-free');
    if (freeEl) freeEl.value = '';
  }
}

function addGynecoTag(text) {
  const textarea = document.getElementById('atcd-gyneco-free');
  if (!textarea) return;
  textarea.value = textarea.value.trim().length > 0
    ? textarea.value.trim() + ', ' + text
    : text;
}

function toggleAutoPsyOM(cb) { document.querySelectorAll('.om-pres-chip, .om-inst-chip, .om-pens-chip, .om-aff-chip').forEach(c => c.checked = cb.checked); }
function toggleAutoPsyEvo(cb) { document.querySelectorAll('.evo-pres-chip, .evo-inst-chip, .evo-pens-chip, .evo-aff-chip').forEach(c => c.checked = cb.checked); }
function toggleAutoPhyEvo(cb) { document.querySelectorAll('.evo-phy-chip').forEach(c => c.checked = cb.checked); }

export {
  PSYCHIATRIE_SKELETON_TEMPLATE, AI_FEW_SHOT_EXAMPLES, AI_PROMPTS_CONFIG,
  addTag, fillBioSectionField, validateBioSectionToGlobal, validateAllBioSectionsToGlobal,
  collectFormDataForSkeleton, addBioTag, sanitizeGeneratedObservation,
  buildStrictObservationDraft, generateObservationText, callSelectedAIProvider,
  generateObservationWithAI, generateEvolutionWithAI, triggerBlobDownload,
  exportWordHtmlFallback, exportToWordDocx, exportRoomObservationWord,
  generateEvolutionText, toggleToxDetails, checkToxNone, checkPsyNone,
  checkMedNone, toggleGynecoBlock, addGynecoTag, toggleAutoPsyOM,
  toggleAutoPsyEvo, toggleAutoPhyEvo
};
