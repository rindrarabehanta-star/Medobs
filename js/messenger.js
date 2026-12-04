// js/messenger.js — Messagerie complète type Facebook Messenger (DM 1-to-1, Groupes, Partage patient, Temps réel + Local)

import {
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  arrayRemove
} from "[https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js](https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js)";

const LOCAL_CONV_KEY = "medobs_messenger_conversations_v1";
const LOCAL_MSGS_PREFIX = "medobs_messenger_msgs_v1_";
const LOCAL_READ_KEY = "medobs_messenger_reads_v1";

const msgState = {
  db: null,
  getUser: () => null,
  isOffline: () => true,
  toast: (m) => console.log(m),
  conversations: [],
  activeConvId: null,
  activeTab: "all", // 'all' | 'dm' | 'group'
  searchQuery: "",
  readMap: {},
  unsubConvs: null,
  unsubMsgs: null,
  uiBuilt: false
};

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normMat(v) {
  return String(v || "").trim().toUpperCase().replace(/\s+/g, "");
}

function getMe() {
  const u = msgState.getUser() || {};
  return {
    uid: u.uid || "local-user",
    name: u.displayName || u.matricule || u.email || "Clinicien",
    matricule: normMat(u.matricule || ""),
    email: (u.email || "").toLowerCase()
  };
}

function loadLocalData() {
  try {
    msgState.conversations = JSON.parse(localStorage.getItem(LOCAL_CONV_KEY) || "[]");
    msgState.readMap = JSON.parse(localStorage.getItem(LOCAL_READ_KEY) || "{}");
  } catch {
    msgState.conversations = [];
    msgState.readMap = {};
  }
}

function saveLocalConversations() {
  localStorage.setItem(LOCAL_CONV_KEY, JSON.stringify(msgState.conversations));
}

function saveReadMap() {
  localStorage.setItem(LOCAL_READ_KEY, JSON.stringify(msgState.readMap));
}

function getLocalMessages(convId) {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_MSGS_PREFIX + convId) || "[]");
  } catch {
    return [];
  }
}

function saveLocalMessages(convId, list) {
  localStorage.setItem(LOCAL_MSGS_PREFIX + convId, JSON.stringify(list));
}

// ============================================================================
// 1. INITIALISATION & SYNCHRONISATION DES CONVERSATIONS
// ============================================================================
export function initMessenger({ db, getUser, isOffline, showToast }) {
  msgState.db = db || null;
  msgState.getUser = getUser || (() => null);
  msgState.isOffline = isOffline || (() => !db);
  msgState.toast = showToast || ((m) => alert(m));

  loadLocalData();
  buildMessengerShellUI();
  bindMessengerUserSession();
}

export function bindMessengerUserSession() {
  if (typeof msgState.unsubConvs === "function") {
    msgState.unsubConvs();
    msgState.unsubConvs = null;
  }

  const me = getMe();
  const db = msgState.db;

  if (!db || msgState.isOffline() || me.uid === "local-user") {
    ensureDefaultLocalGeneral();
    renderConversationsList();
    updateUnreadBadge();
    return;
  }

  const q = query(
    collection(db, "conversations"),
    where("memberUids", "array-contains", me.uid)
  );

  msgState.unsubConvs = onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (b.lastMessageAtMs || 0) - (a.lastMessageAtMs || 0));
    msgState.conversations = list;
    saveLocalConversations();
    syncLegacyGroupSelects();
    renderConversationsList();
    updateUnreadBadge();
    if (msgState.activeConvId) renderActiveHeader();
  });
}

function ensureDefaultLocalGeneral() {
  if (!msgState.conversations.some((c) => c.id === "global")) {
    msgState.conversations.unshift({
      id: "global",
      type: "group",
      name: "Général — Garde & Service",
      memberUids: [getMe().uid],
      membersMeta: [getMe()],
      adminUids: [getMe().uid],
      lastMessageText: "Canal général du service",
      lastMessageAtMs: Date.now()
    });
    saveLocalConversations();
  }
  syncLegacyGroupSelects();
}

function syncLegacyGroupSelects() {
  const groups = msgState.conversations.filter((c) => c.type === "group");
  const fieldSel = document.getElementById("field-shared-group");
  if (fieldSel) {
    const cur = fieldSel.value;
    fieldSel.innerHTML =
      `<option value="">Privé (moi uniquement)</option>` +
      groups.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join("");
    if (cur) fieldSel.value = cur;
  }
}

export function getMessengerGroups() {
  return msgState.conversations.filter((c) => c.type === "group");
}

// ============================================================================
// 2. RECHERCHE UTILISATEUR & CRÉATION DM / GROUPE
// ============================================================================
async function findUserByIdentifier(rawIdentifier) {
  const raw = String(rawIdentifier || "").trim();
  if (!raw) return null;

  const db = msgState.db;
  const mat = normMat(raw);
  const email = raw.toLowerCase();

  if (!db || msgState.isOffline()) {
    return {
      uid: "local_" + mat.toLowerCase().replace(/[^a-z0-9]/g, ""),
      name: raw,
      matricule: mat,
      email: email.includes("@") ? email : `${mat.toLowerCase()}@medobs.local`
    };
  }

  let snap = await getDocs(query(collection(db, "users"), where("matricule", "==", mat)));
  if (!snap.empty) {
    const d = snap.docs[0].data();
    return {
      uid: d.uid || snap.docs[0].id,
      name: d.displayName || d.matricule || d.email,
      matricule: d.matricule || mat,
      email: d.email || d.backupEmail || ""
    };
  }

  if (email.includes("@")) {
    snap = await getDocs(query(collection(db, "users"), where("email", "==", email)));
    if (snap.empty) {
      snap = await getDocs(query(collection(db, "users"), where("backupEmail", "==", email)));
    }
    if (!snap.empty) {
      const d = snap.docs[0].data();
      return {
        uid: d.uid || snap.docs[0].id,
        name: d.displayName || d.matricule || d.email,
        matricule: d.matricule || "",
        email: d.email || email
      };
    }
  }

  return null;
}

export async function startDirectMessageFromUI() {
  const input = document.getElementById("msg-dm-identifier");
  const raw = (input?.value || "").trim();
  if (!raw) {
    msgState.toast("Entrez un matricule ou e-mail");
    return;
  }

  const me = getMe();
  const target = await findUserByIdentifier(raw);
  if (!target) {
    msgState.toast("Aucun utilisateur trouvé avec cet identifiant");
    return;
  }
  if (target.uid === me.uid) {
    msgState.toast("Vous ne pouvez pas créer un DM avec vous-même");
    return;
  }

  const pair = [me.uid, target.uid].sort();
  const convId = `dm_${pair[0]}_${pair[1]}`;

  const existing = msgState.conversations.find((c) => c.id === convId);
  if (existing) {
    closeNewConversationModal();
    openConversation(convId);
    return;
  }

  const convPayload = {
    id: convId,
    type: "dm",
    name: "",
    memberUids: pair,
    membersMeta: [me, target],
    adminUids: pair,
    lastMessageText: "Nouvelle discussion privée",
    lastMessageSender: me.name,
    lastMessageAtMs: Date.now(),
    createdAtMs: Date.now()
  };

  if (msgState.db && !msgState.isOffline() && me.uid !== "local-user") {
    await setDoc(doc(msgState.db, "conversations", convId), convPayload, { merge: true });
  } else {
    msgState.conversations.unshift(convPayload);
    saveLocalConversations();
    renderConversationsList();
  }

  if (input) input.value = "";
  closeNewConversationModal();
  openConversation(convId);
  msgState.toast(`Discussion ouverte avec ${target.name}`);
}

export async function createGroupConversationFromUI() {
  const nameEl = document.getElementById("msg-group-name");
  const membersEl = document.getElementById("msg-group-members");
  const name = (nameEl?.value || "").trim();
  const rawList = (membersEl?.value || "").trim();

  if (!name) {
    msgState.toast("Donnez un nom au groupe");
    return;
  }

  const me = getMe();
  const identifiers = rawList
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const membersMeta = [me];
  const memberUids = [me.uid];
  const notFound = [];

  for (const idStr of identifiers) {
    const found = await findUserByIdentifier(idStr);
    if (!found) {
      notFound.push(idStr);
    } else if (!memberUids.includes(found.uid)) {
      memberUids.push(found.uid);
      membersMeta.push(found);
    }
  }

  const convId = "grp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
  const convPayload = {
    id: convId,
    type: "group",
    name,
    memberUids,
    membersMeta,
    adminUids: [me.uid],
    lastMessageText: `${me.name} a créé le groupe`,
    lastMessageSender: me.name,
    lastMessageAtMs: Date.now(),
    createdAtMs: Date.now()
  };

  if (msgState.db && !msgState.isOffline() && me.uid !== "local-user") {
    await setDoc(doc(msgState.db, "conversations", convId), convPayload);
  } else {
    msgState.conversations.unshift(convPayload);
    saveLocalConversations();
    syncLegacyGroupSelects();
    renderConversationsList();
  }

  if (nameEl) nameEl.value = "";
  if (membersEl) membersEl.value = "";
  closeNewConversationModal();
  openConversation(convId);

  if (notFound.length) {
    msgState.toast(`Groupe créé (introuvables : ${notFound.join(", ")})`);
  } else {
    msgState.toast(`Groupe "${name}" créé (${memberUids.length} membres)`);
  }
}

export async function addMemberToActiveGroup() {
  const conv = getActiveConversation();
  if (!conv || conv.type !== "group") return;

  const raw = prompt("Matricule ou e-mail du membre à ajouter :");
  if (!raw || !raw.trim()) return;

  const found = await findUserByIdentifier(raw.trim());
  if (!found) {
    msgState.toast("Utilisateur introuvable");
    return;
  }
  if ((conv.memberUids || []).includes(found.uid)) {
    msgState.toast("Ce membre est déjà dans le groupe");
    return;
  }

  if (msgState.db && !msgState.isOffline() && getMe().uid !== "local-user") {
    await updateDoc(doc(msgState.db, "conversations", conv.id), {
      memberUids: arrayUnion(found.uid),
      membersMeta: arrayUnion(found)
    });
  } else {
    conv.memberUids.push(found.uid);
    conv.membersMeta = [...(conv.membersMeta || []), found];
    saveLocalConversations();
    renderActiveHeader();
  }
  msgState.toast(`${found.name} ajouté au groupe`);
}

export async function removeMemberFromActiveGroup(targetUid) {
  const conv = getActiveConversation();
  if (!conv || conv.type !== "group") return;
  const me = getMe();
  const isAdmin = (conv.adminUids || []).includes(me.uid);

  if (!isAdmin && targetUid !== me.uid) {
    msgState.toast("Seul un administrateur peut retirer un autre membre");
    return;
  }

  const updatedMeta = (conv.membersMeta || []).filter((m) => m.uid !== targetUid);
  const updatedUids = (conv.memberUids || []).filter((uid) => uid !== targetUid);

  if (msgState.db && !msgState.isOffline() && me.uid !== "local-user") {
    if (updatedUids.length === 0) {
      await deleteDoc(doc(msgState.db, "conversations", conv.id));
    } else {
      await updateDoc(doc(msgState.db, "conversations", conv.id), {
        memberUids: updatedUids,
        membersMeta: updatedMeta,
        adminUids: arrayRemove(targetUid)
      });
    }
  } else {
    conv.memberUids = updatedUids;
    conv.membersMeta = updatedMeta;
    saveLocalConversations();
  }

  if (targetUid === me.uid) {
    msgState.activeConvId = null;
    toggleGroupInfoDrawer(false);
    renderConversationsList();
    msgState.toast("Vous avez quitté le groupe");
  } else {
    renderActiveHeader();
    msgState.toast("Membre retiré");
  }
}

export async function renameActiveGroup() {
  const conv = getActiveConversation();
  if (!conv || conv.type !== "group") return;
  const nextName = prompt("Nouveau nom du groupe :", conv.name);
  if (!nextName || !nextName.trim()) return;

  if (msgState.db && !msgState.isOffline() && getMe().uid !== "local-user") {
    await updateDoc(doc(msgState.db, "conversations", conv.id), { name: nextName.trim() });
  } else {
    conv.name = nextName.trim();
    saveLocalConversations();
    renderConversationsList();
    renderActiveHeader();
  }
  msgState.toast("Groupe renommé");
}

// ============================================================================
// 3. OUVERTURE CONVERSATION, ENVOI MESSAGES & PARTAGE PATIENT
// ============================================================================
function getActiveConversation() {
  return msgState.conversations.find((c) => c.id === msgState.activeConvId) || null;
}

function getConversationDisplayTitle(conv) {
  if (!conv) return "Messagerie";
  if (conv.type === "group") return conv.name || "Groupe";
  const me = getMe();
  const other = (conv.membersMeta || []).find((m) => m.uid !== me.uid);
  return other ? `${other.name}${other.matricule ? ` (${other.matricule})` : ""}` : "Message privé";
}

export function openConversation(convId) {
  msgState.activeConvId = convId;
  msgState.readMap[convId] = Date.now();
  saveReadMap();
  updateUnreadBadge();
  renderConversationsList();
  renderActiveHeader();

  const listPane = document.getElementById("msg-pane-list");
  const chatPane = document.getElementById("msg-pane-chat");
  if (listPane && chatPane && window.innerWidth < 640) {
    listPane.classList.add("hidden");
    chatPane.classList.remove("hidden");
    chatPane.classList.add("flex");
  }

  subscribeToConversationMessages(convId);
}

export function backToConversationsList() {
  msgState.activeConvId = null;
  if (typeof msgState.unsubMsgs === "function") {
    msgState.unsubMsgs();
    msgState.unsubMsgs = null;
  }
  const listPane = document.getElementById("msg-pane-list");
  const chatPane = document.getElementById("msg-pane-chat");
  if (listPane && chatPane) {
    listPane.classList.remove("hidden");
    if (window.innerWidth < 640) {
      chatPane.classList.add("hidden");
      chatPane.classList.remove("flex");
    }
  }
  renderConversationsList();
}

function subscribeToConversationMessages(convId) {
  const box = document.getElementById("messenger-messages");
  if (!box) return;

  if (typeof msgState.unsubMsgs === "function") {
    msgState.unsubMsgs();
    msgState.unsubMsgs = null;
  }

  const db = msgState.db;
  const me = getMe();

  if (!db || msgState.isOffline() || me.uid === "local-user") {
    renderMessagesStream(getLocalMessages(convId));
    return;
  }

  const q = query(
    collection(db, "conversations", convId, "messages"),
    orderBy("createdAtMs", "asc"),
    limit(120)
  );

  msgState.unsubMsgs = onSnapshot(q, (snap) => {
    const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    msgState.readMap[convId] = Date.now();
    saveReadMap();
    updateUnreadBadge();
    renderMessagesStream(msgs);
  });
}

export async function sendMessengerMessage(customAttachment = null) {
  const conv = getActiveConversation();
  if (!conv) {
    msgState.toast("Sélectionnez d'abord une discussion");
    return;
  }

  const input = document.getElementById("messenger-input");
  const text = (input?.value || "").trim();
  if (!text && !customAttachment) return;

  const me = getMe();
  const nowMs = Date.now();
  const timeStr = new Date(nowMs).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  const msgObj = {
    senderUid: me.uid,
    senderName: me.name,
    senderMatricule: me.matricule,
    text,
    attachment: customAttachment || null,
    createdAtMs: nowMs,
    timeStr
  };

  const previewText = customAttachment
    ? `📋 Fiche patient : ${customAttachment.patientName}`
    : text;

  if (msgState.db && !msgState.isOffline() && me.uid !== "local-user") {
    await addDoc(collection(msgState.db, "conversations", conv.id, "messages"), {
      ...msgObj,
      createdAt: serverTimestamp()
    });
    await updateDoc(doc(msgState.db, "conversations", conv.id), {
      lastMessageText: previewText,
      lastMessageSender: me.name,
      lastMessageAtMs: nowMs
    });
  } else {
    const list = getLocalMessages(conv.id);
    list.push({ id: "m_" + nowMs, ...msgObj });
    saveLocalMessages(conv.id, list);
    conv.lastMessageText = previewText;
    conv.lastMessageSender = me.name;
    conv.lastMessageAtMs = nowMs;
    saveLocalConversations();
    renderConversationsList();
    renderMessagesStream(list);
  }

  msgState.readMap[conv.id] = nowMs + 10;
  saveReadMap();
  if (input) input.value = "";
}

export async function shareCurrentPatientInChat() {
  const conv = getActiveConversation();
  if (!conv) {
    msgState.toast("Ouvrez une conversation avant de partager un dossier");
    return;
  }
  const nom = (document.getElementById("field-nom")?.value || "").trim();
  const prenom = (document.getElementById("field-prenom")?.value || "").trim();
  const age = (document.getElementById("field-age")?.value || "").trim();
  const motif = (document.getElementById("field-motif")?.value || "").trim();
  const obs = (document.getElementById("field-obs-medicale")?.value || "").trim();

  if (!nom && !motif && !obs) {
    msgState.toast("Aucun dossier patient ouvert dans l'éditeur");
    return;
  }

  await sendMessengerMessage({
    type: "patient_card",
    patientName: `${nom} ${prenom}`.trim() || "Patient",
    age,
    motif: motif || "Observation clinique",
    excerpt: obs.slice(0, 600)
  });
}

// ============================================================================
// 4. RENDU INTERFACE TYPE FACEBOOK MESSENGER
// ============================================================================
function buildMessengerShellUI() {
  const win = document.getElementById("messenger-window");
  if (!win || msgState.uiBuilt) return;
  msgState.uiBuilt = true;

  win.className =
    "hidden fixed bottom-20 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[680px] h-[74vh] max-h-[600px] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col";

  win.innerHTML = `
    <!-- Top Bar Messenger -->
    <div class="bg-indigo-600 text-white px-3.5 py-2.5 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-2">
        <i class="fa-brands fa-facebook-messenger text-base"></i>
        <span class="font-bold text-xs sm:text-sm">MedObs Messenger</span>
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" id="msg-btn-new-dm" class="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-lg text-[11px] font-bold flex items-center gap-1">
          <i class="fa-solid fa-user-plus"></i><span>Privé</span>
        </button>
        <button type="button" id="msg-btn-new-group" class="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-lg text-[11px] font-bold flex items-center gap-1">
          <i class="fa-solid fa-users"></i><span>+ Groupe</span>
        </button>
        <button type="button" id="msg-btn-close" class="ml-1 p-1 text-indigo-100 hover:text-white">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>
    </div>

    <!-- Modal Création DM / Groupe -->
    <div id="msg-new-modal" class="hidden bg-indigo-50 border-b border-indigo-200 p-3 text-xs space-y-2 shrink-0">
      <div class="flex items-center justify-between">
        <span id="msg-new-modal-title" class="font-bold text-indigo-900">Nouvelle discussion</span>
        <button type="button" id="msg-new-modal-close" class="text-slate-500 hover:text-slate-800"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div id="msg-form-dm" class="flex gap-2">
        <input type="text" id="msg-dm-identifier" placeholder="Matricule (ex: MAT2026-002) ou e-mail..." class="flex-1 p-2 border rounded-xl bg-white outline-none focus:ring-2 focus:ring-indigo-500">
        <button type="button" id="msg-submit-dm" class="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shrink-0">Démarrer</button>
      </div>
      <div id="msg-form-group" class="hidden space-y-2">
        <input type="text" id="msg-group-name" placeholder="Nom du groupe (ex: Garde Psychiatrie Salle A)" class="w-full p-2 border rounded-xl bg-white outline-none">
        <input type="text" id="msg-group-members" placeholder="Matricules ou e-mails séparés par virgule..." class="w-full p-2 border rounded-xl bg-white outline-none">
        <button type="button" id="msg-submit-group" class="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold">Créer le groupe de discussion</button>
      </div>
    </div>

    <!-- Corps 2 colonnes -->
    <div class="flex-1 flex min-h-0 overflow-hidden">
      <!-- Colonne Gauche : Liste Discussions -->
      <div id="msg-pane-list" class="w-full sm:w-64 border-r border-slate-200 flex flex-col bg-slate-50/70 shrink-0">
        <div class="p-2 space-y-1.5 border-b border-slate-200 bg-white">
          <input type="text" id="msg-search-conv" placeholder="Rechercher discussion..." class="w-full px-2.5 py-1.5 bg-slate-100 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500">
          <div class="grid grid-cols-3 gap-1 text-[11px] font-bold">
            <button type="button" data-filter="all" class="msg-tab-btn py-1 rounded-lg bg-indigo-600 text-white">Tous</button>
            <button type="button" data-filter="dm" class="msg-tab-btn py-1 rounded-lg bg-slate-100 text-slate-600">Privés</button>
            <button type="button" data-filter="group" class="msg-tab-btn py-1 rounded-lg bg-slate-100 text-slate-600">Groupes</button>
          </div>
        </div>
        <div id="msg-conversations-list" class="flex-1 overflow-y-auto divide-y divide-slate-100"></div>
      </div>

      <!-- Colonne Droite : Fil de discussion -->
      <div id="msg-pane-chat" class="hidden sm:flex flex-1 flex-col min-w-0 bg-white">
        <div id="msg-chat-header" class="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-white shrink-0">
          <div class="flex items-center gap-2 min-w-0">
            <button type="button" id="msg-btn-back" class="sm:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg">
              <i class="fa-solid fa-arrow-left"></i>
            </button>
            <div class="min-w-0">
              <div id="msg-active-title" class="font-bold text-xs text-slate-800 truncate">Sélectionnez une discussion</div>
              <div id="msg-active-subtitle" class="text-[10px] text-slate-500 truncate">Messages privés et groupes cliniques</div>
            </div>
          </div>
          <div id="msg-group-actions" class="hidden flex items-center gap-1 shrink-0">
            <button type="button" id="msg-btn-add-member" class="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold" title="Ajouter un membre">
              <i class="fa-solid fa-user-plus"></i>
            </button>
            <button type="button" id="msg-btn-group-info" class="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold" title="Membres & paramètres">
              <i class="fa-solid fa-circle-info"></i>
            </button>
          </div>
        </div>

        <!-- Drawer Membres Groupe -->
        <div id="msg-group-drawer" class="hidden bg-slate-50 border-b border-slate-200 p-2.5 text-xs space-y-2 shrink-0 max-h-40 overflow-y-auto"></div>

        <!-- Messages -->
        <div id="messenger-messages" class="flex-1 p-3 overflow-y-auto space-y-2 bg-slate-50 text-xs">
          <div class="text-center text-slate-400 text-[11px] py-8">Choisissez un contact ou un groupe à gauche pour discuter.</div>
        </div>

        <!-- Saisie -->
        <div class="p-2 border-t border-slate-200 bg-white flex items-center gap-1.5 shrink-0">
          <button type="button" id="msg-btn-share-patient" class="p-2 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl text-xs font-bold shrink-0" title="Partager le dossier patient ouvert">
            <i class="fa-solid fa-file-medical"></i>
          </button>
          <textarea id="messenger-input" rows="1" placeholder="Écrire un message..." class="flex-1 p-2 border border-slate-200 rounded-xl text-xs resize-none outline-none focus:ring-2 focus:ring-indigo-500"></textarea>
          <button type="button" id="msg-btn-send" class="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shrink-0">
            <i class="fa-solid fa-paper-plane"></i>
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("msg-btn-close").onclick = () => toggleMessengerWindow();
  document.getElementById("msg-btn-new-dm").onclick = () => openNewConversationModal("dm");
  document.getElementById("msg-btn-new-group").onclick = () => openNewConversationModal("group");
  document.getElementById("msg-new-modal-close").onclick = () => closeNewConversationModal();
  document.getElementById("msg-submit-dm").onclick = () => startDirectMessageFromUI();
  document.getElementById("msg-submit-group").onclick = () => createGroupConversationFromUI();
  document.getElementById("msg-btn-back").onclick = () => backToConversationsList();
  document.getElementById("msg-btn-add-member").onclick = () => addMemberToActiveGroup();
  document.getElementById("msg-btn-group-info").onclick = () => toggleGroupInfoDrawer();
  document.getElementById("msg-btn-share-patient").onclick = () => shareCurrentPatientInChat();
  document.getElementById("msg-btn-send").onclick = () => sendMessengerMessage();

  document.getElementById("messenger-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessengerMessage();
    }
  });

  document.getElementById("msg-search-conv").addEventListener("input", (e) => {
    msgState.searchQuery = e.target.value.toLowerCase().trim();
    renderConversationsList();
  });

  win.querySelectorAll(".msg-tab-btn").forEach((btn) => {
    btn.onclick = () => {
      msgState.activeTab = btn.dataset.filter;
      win.querySelectorAll(".msg-tab-btn").forEach((b) => {
        const active = b.dataset.filter === msgState.activeTab;
        b.className = `msg-tab-btn py-1 rounded-lg ${active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"}`;
      });
      renderConversationsList();
    };
  });
}

function openNewConversationModal(mode) {
  const modal = document.getElementById("msg-new-modal");
  const title = document.getElementById("msg-new-modal-title");
  const formDm = document.getElementById("msg-form-dm");
  const formGroup = document.getElementById("msg-form-group");
  if (!modal) return;

  modal.classList.remove("hidden");
  if (mode === "group") {
    title.textContent = "Créer un groupe de discussion";
    formDm.classList.add("hidden");
    formGroup.classList.remove("hidden");
  } else {
    title.textContent = "Nouveau message privé (1-to-1)";
    formGroup.classList.add("hidden");
    formDm.classList.remove("hidden");
  }
}

function closeNewConversationModal() {
  document.getElementById("msg-new-modal")?.classList.add("hidden");
}

function toggleGroupInfoDrawer(forceState = null) {
  const drawer = document.getElementById("msg-group-drawer");
  const conv = getActiveConversation();
  if (!drawer || !conv || conv.type !== "group") return;

  const shouldOpen = forceState !== null ? forceState : drawer.classList.contains("hidden");
  drawer.classList.toggle("hidden", !shouldOpen);
  if (!shouldOpen) return;

  const me = getMe();
  const membersHtml = (conv.membersMeta || [])
    .map(
      (m) => `
      <div class="flex items-center justify-between bg-white px-2 py-1 rounded-lg border">
        <span class="truncate font-medium">${esc(m.name)} ${m.matricule ? `(${esc(m.matricule)})` : ""}</span>
        <button type="button" data-remove-uid="${esc(m.uid)}" class="msg-remove-member text-rose-600 font-bold text-[10px] hover:underline">
          ${m.uid === me.uid ? "Quitter" : "Retirer"}
        </button>
      </div>
    `
    )
    .join("");

  drawer.innerHTML = `
    <div class="flex items-center justify-between">
      <span class="font-bold text-slate-700">Membres (${(conv.membersMeta || []).length})</span>
      <button type="button" id="msg-drawer-rename" class="text-indigo-600 font-bold hover:underline">Renommer le groupe</button>
    </div>
    <div class="space-y-1">${membersHtml}</div>
  `;

  document.getElementById("msg-drawer-rename").onclick = () => renameActiveGroup();
  drawer.querySelectorAll(".msg-remove-member").forEach((btn) => {
    btn.onclick = () => removeMemberFromActiveGroup(btn.dataset.removeUid);
  });
}

function renderConversationsList() {
  const container = document.getElementById("msg-conversations-list");
  if (!container) return;

  const filtered = msgState.conversations.filter((c) => {
    if (msgState.activeTab !== "all" && c.type !== msgState.activeTab) return false;
    if (!msgState.searchQuery) return true;
    const title = getConversationDisplayTitle(c).toLowerCase();
    const last = (c.lastMessageText || "").toLowerCase();
    return title.includes(msgState.searchQuery) || last.includes(msgState.searchQuery);
  });

  if (!filtered.length) {
    container.innerHTML = `<div class="p-4 text-center text-[11px] text-slate-400">Aucune discussion trouvée.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((c) => {
      const title = getConversationDisplayTitle(c);
      const isActive = c.id === msgState.activeConvId;
      const isUnread = (c.lastMessageAtMs || 0) > (msgState.readMap[c.id] || 0);
      const iconClass = c.type === "group" ? "fa-users bg-teal-100 text-teal-700" : "fa-user bg-indigo-100 text-indigo-700";

      return `
        <button type="button" data-conv-id="${esc(c.id)}"
          class="msg-conv-item w-full text-left px-3 py-2.5 flex items-center gap-2.5 transition ${
            isActive ? "bg-indigo-50" : "hover:bg-white"
          }">
          <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconClass}">
            <i class="fa-solid ${c.type === "group" ? "fa-users" : "fa-user"} text-xs"></i>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs truncate ${isUnread ? "font-extrabold text-slate-900" : "font-semibold text-slate-800"}">${esc(title)}</span>
              ${isUnread ? `<span class="w-2 h-2 rounded-full bg-indigo-600 shrink-0"></span>` : ""}
            </div>
            <div class="text-[11px] truncate ${isUnread ? "font-bold text-slate-700" : "text-slate-500"}">
              ${esc(c.lastMessageText || "")}
            </div>
          </div>
        </button>
      `;
    })
    .join("");

  container.querySelectorAll(".msg-conv-item").forEach((btn) => {
    btn.onclick = () => openConversation(btn.dataset.convId);
  });
}

function renderActiveHeader() {
  const conv = getActiveConversation();
  const titleEl = document.getElementById("msg-active-title");
  const subEl = document.getElementById("msg-active-subtitle");
  const actionsEl = document.getElementById("msg-group-actions");
  if (!titleEl || !subEl) return;

  if (!conv) {
    titleEl.textContent = "Sélectionnez une discussion";
    subEl.textContent = "Messages privés et groupes cliniques";
    actionsEl?.classList.add("hidden");
    return;
  }

  titleEl.textContent = getConversationDisplayTitle(conv);
  if (conv.type === "group") {
    subEl.textContent = `${(conv.memberUids || []).length} membre(s)`;
    actionsEl?.classList.remove("hidden");
  } else {
    subEl.textContent = "Message privé direct";
    actionsEl?.classList.add("hidden");
    document.getElementById("msg-group-drawer")?.classList.add("hidden");
  }
}

function renderMessagesStream(msgs) {
  const box = document.getElementById("messenger-messages");
  if (!box) return;

  const me = getMe();
  if (!msgs.length) {
    box.innerHTML = `<div class="text-center text-slate-400 text-[11px] py-8">Aucun message. Envoyez le premier !</div>`;
    return;
  }

  box.innerHTML = msgs
    .map((m) => {
      const mine = m.senderUid === me.uid;
      const att = m.attachment;
      const attHtml = att
        ? `<div class="mt-1.5 p-2 rounded-xl border ${mine ? "bg-indigo-700/70 border-indigo-400 text-white" : "bg-sky-50 border-sky-200 text-slate-800"} text-[11px] space-y-1">
             <div class="font-bold"><i class="fa-solid fa-file-medical mr-1"></i>${esc(att.patientName)} ${att.age ? `(${esc(att.age)})` : ""}</div>
             <div class="opacity-90">${esc(att.motif || "")}</div>
             ${att.excerpt ? `<div class="whitespace-pre-line font-mono text-[10px] opacity-85 border-t pt-1 mt-1">${esc(att.excerpt)}</div>` : ""}
           </div>`
        : "";

      return `
        <div class="flex ${mine ? "justify-end" : "justify-start"}">
          <div class="max-w-[82%] px-3 py-2 rounded-2xl ${
            mine ? "bg-indigo-600 text-white rounded-br-sm" : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
          }">
            ${!mine ? `<div class="text-[10px] font-bold text-indigo-600 mb-0.5">${esc(m.senderName || "Collègue")}</div>` : ""}
            ${m.text ? `<div class="whitespace-pre-line break-words">${esc(m.text)}</div>` : ""}
            ${attHtml}
            <div class="text-[9px] opacity-70 mt-1 text-right">${esc(m.timeStr || "")}</div>
          </div>
        </div>
      `;
    })
    .join("");

  box.scrollTop = box.scrollHeight;
}

function updateUnreadBadge() {
  const unreadCount = msgState.conversations.filter(
    (c) => (c.lastMessageAtMs || 0) > (msgState.readMap[c.id] || 0)
  ).length;
  const label = unreadCount > 9 ? "9+" : String(unreadCount);

  ["messenger-badge", "header-messenger-badge"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = label;
    el.classList.toggle("hidden", unreadCount === 0);
  });
}

export function toggleMessengerWindow() {
  const win = document.getElementById("messenger-window");
  if (!win) return;
  win.classList.toggle("hidden");
  if (!win.classList.contains("hidden")) {
    renderConversationsList();
    if (!msgState.activeConvId && msgState.conversations[0] && window.innerWidth >= 640) {
      openConversation(msgState.conversations[0].id);
    }
  }
}

export function toggleMessengerBubble() {
  toggleMessengerWindow();
}

export function openGroupsModal() {
  const win = document.getElementById("messenger-window");
  if (win && win.classList.contains("hidden")) {
    toggleMessengerWindow();
  }
  openNewConversationModal("group");
}

export function closeGroupsModal() {
  closeNewConversationModal();
}
