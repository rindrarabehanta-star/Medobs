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
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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
```[cite: 8]

---

### 2. `js/app.js` corrigé

```javascript
// js/app.js — MedObs (Psychiatrie, Neurologie & Suivi Clinique)
// Inclut : templates par compte + personnalisation par section + intégration Messenger (DM & Groupes)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  updatePassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import {
  initMessenger,
  bindMessengerUserSession,
  toggleMessengerBubble,
  toggleMessengerWindow,
  sendMessengerMessage,
  openGroupsModal,
  closeGroupsModal,
  getMessengerGroups
} from "./messenger.js";

// ============================================================================
// 1. CONFIGURATION FIREBASE & ÉTAT GLOBAL
// ============================================================================
const firebaseConfig = {
  apiKey: window.MEDOBS_FIREBASE_CONFIG?.apiKey || "VOTRE_API_KEY_FIREBASE",
  authDomain: window.MEDOBS_FIREBASE_CONFIG?.authDomain || "votre-projet.firebaseapp.com",
  projectId: window.MEDOBS_FIREBASE_CONFIG?.projectId || "votre-projet-id",
  storageBucket: window.MEDOBS_FIREBASE_CONFIG?.storageBucket || "votre-projet.appspot.com",
  messagingSenderId: window.MEDOBS_FIREBASE_CONFIG?.messagingSenderId || "000000000000",
  appId: window.MEDOBS_FIREBASE_CONFIG?.appId || "1:000000000000:web:000000000000"
};

let app = null;
let auth = null;
let db = null;
let firebaseReady = false;

try {
  const hasRealKey = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("VOTRE_");
  const hasRealProject = firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("votre-");
  if (hasRealKey && hasRealProject) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    firebaseReady = true;
  }
} catch (err) {
  console.warn("Firebase non initialisé (mode local actif) :", err);
  firebaseReady = false;
}

const STORAGE_KEYS = {
  patients: "medobs_patients_v2",
  rooms: "medobs_rooms_v2",
  groups: "medobs_groups_v2",
  theme: "medobs_theme_v2",
  apiKey: "medobs_api_key_v2",
  apiModel: "medobs_api_model_v2",
  localSession: "medobs_local_session_v2"
};

const state = {
  user: null,
  isOfflineMode: false,
  patients: [],
  currentPatientId: null,
  currentTab: "obs",
  roomFilter: "all",
  selectedRoomId: null,
  selectedBedId: null,
  rooms: [],
  groups: [],
  userTemplates: [],
  sectionsCustom: {},
  evolutionDaysOffset: 0,
  selectedEvoDateKey: null,
  unsubscribePatients: null,
  editingEvoIndex: null,
  managerPatientId: null
};

// ============================================================================
// 2. UTILITAIRES DOM, TOAST & THÈME
// ============================================================================
function $(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeJsArg(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\n/g, " ");
}

export function showToast(message) {
  const toast = $("toast");
  const textEl = $("toast-text");
  if (!toast || !textEl) return;
  textEl.textContent = message;
  toast.classList.remove("hidden");
  toast.classList.add("flex");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.add("hidden");
    toast.classList.remove("flex");
  }, 2600);
}

function getTodayDateKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function formatDateFr(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T12:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "2-digit",
    month: "short"
  });
}

function getCheckedValues(selector) {
  return Array.from(document.querySelectorAll(selector))
    .filter((el) => el.checked)
    .map((el) => el.value.trim())
    .filter(Boolean);
}

function normalizeEmailFromMatriculeOrEmail(raw) {
  const clean = (raw || "").trim();
  if (!clean) return "";
  if (clean.includes("@")) return clean.toLowerCase();
  return `${clean.toLowerCase().replace(/[^a-z0-9._-]/g, "")}@medobs.local`;
}

function getCurrentAccountKey() {
  return state.user?.uid || "local-user";
}

// ============================================================================
// 3. PERSISTANCE LOCALE & INITIALISATION DES SALLES
// ============================================================================
function loadLocalState() {
  try {
    state.patients = JSON.parse(localStorage.getItem(STORAGE_KEYS.patients) || "[]");
    state.rooms = JSON.parse(localStorage.getItem(STORAGE_KEYS.rooms) || "[]");
    state.groups = JSON.parse(localStorage.getItem(STORAGE_KEYS.groups) || "[]");
  } catch {
    state.patients = [];
    state.rooms = [];
    state.groups = [];
  }

  if (!Array.isArray(state.rooms) || state.rooms.length === 0) {
    state.rooms = [
      {
        id: "salle-a",
        name: "Salle A",
        beds: [
          { id: "lit-a-1", name: "Lit 1", validatedDate: null },
          { id: "lit-a-2", name: "Lit 2", validatedDate: null }
        ]
      }
    ];
    saveLocalState();
  }

  if (!state.selectedRoomId && state.rooms[0]) {
    state.selectedRoomId = state.rooms[0].id;
    state.selectedBedId = state.rooms[0].beds?.[0]?.id || null;
  }

  const savedKey = localStorage.getItem(STORAGE_KEYS.apiKey);
  const savedModel = localStorage.getItem(STORAGE_KEYS.apiModel);
  if (savedKey && $("openrouter-api-key")) $("openrouter-api-key").value = savedKey;
  if (savedModel && $("openrouter-model")) $("openrouter-model").value = savedModel;

  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
  applyThemeMode(savedTheme);
  loadUserTemplatesFromLocal();
  loadAllSectionsCustomizationLocal();
}

function saveLocalState() {
  localStorage.setItem(STORAGE_KEYS.patients, JSON.stringify(state.patients));
  localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(state.rooms));
  localStorage.setItem(STORAGE_KEYS.groups, JSON.stringify(state.groups));
}

export function toggleThemeMode() {
  const isDark = document.documentElement.classList.contains("dark");
  applyThemeMode(isDark ? "light" : "dark");
}

function applyThemeMode(mode) {
  const isDark = mode === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.body.classList.toggle("bg-slate-950", isDark);
  document.body.classList.toggle("text-slate-100", isDark);
  localStorage.setItem(STORAGE_KEYS.theme, mode);

  const icon = $("header-theme-icon");
  const label = $("header-theme-label");
  if (icon) icon.className = isDark ? "fa-solid fa-sun text-amber-300" : "fa-solid fa-moon text-sky-200";
  if (label) label.textContent = isDark ? "Clair" : "Sombre";
}

// ============================================================================
// 4. AUTHENTIFICATION & COMPTE
// ============================================================================
function showAuthError(msg) {
  const el = $("auth-error");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  $("auth-info")?.classList.add("hidden");
}

function showAuthInfo(msg) {
  const el = $("auth-info");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  $("auth-error")?.classList.add("hidden");
}

function clearAuthNotices() {
  $("auth-error")?.classList.add("hidden");
  $("auth-info")?.classList.add("hidden");
}

async function enterApp(userObj, offline = false) {
  clearAuthNotices();
  state.user = userObj;
  state.isOfflineMode = offline;
  $("auth-screen")?.classList.add("hidden");
  $("app-container")?.classList.remove("hidden");

  if ($("sync-status")) {
    $("sync-status").textContent = offline ? "Mode Local" : "Actif";
  }

  const label = $("header-account-label");
  if (label) {
    label.textContent = userObj?.displayName || userObj?.matricule || userObj?.email || "Compte";
  }

  if ($("evo-date-display")) {
    $("evo-date-display").textContent = new Date().toLocaleDateString("fr-FR");
  }
  if ($("rooms-today-label")) {
    $("rooms-today-label").textContent = `Tournée du ${new Date().toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    })}`;
  }

  refreshGroupSelects();
  loadUserTemplatesFromLocal();
  loadAllSectionsCustomizationLocal();
  renderAll();
  bindMessengerUserSession();

  if (firebaseReady && !offline && userObj?.uid) {
    subscribeToUserPatients(userObj.uid);
    await syncUserTemplatesFromCloud();
    await syncAllSectionsCustomizationFromCloud();
  }
}

export async function handleLogin() {
  clearAuthNotices();
  const mat = $("auth-matricule")?.value.trim() || "";
  const emailInput = $("auth-email")?.value.trim() || "";
  const password = $("auth-password")?.value || "";
  const loginEmail = emailInput || normalizeEmailFromMatriculeOrEmail(mat);

  if (!loginEmail || !password) {
    showAuthError("Veuillez renseigner un matricule/e-mail et un mot de passe.");
    return;
  }

  if (!firebaseReady || !auth) {
    localStorage.setItem(STORAGE_KEYS.localSession, JSON.stringify({ email: loginEmail, matricule: mat }));
    await enterApp({ uid: "local-user", email: loginEmail, matricule: mat, displayName: mat || loginEmail }, true);
    showToast("Connexion locale effectuée");
    return;
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, loginEmail, password);
    await enterApp({
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName || mat,
      matricule: mat
    }, false);
  } catch (err) {
    showAuthError(err.message || "Échec de connexion.");
  }
}

export async function handleSignUp() {
  clearAuthNotices();
  const mat = $("auth-matricule")?.value.trim() || "";
  const recoveryEmail = $("auth-email")?.value.trim() || "";
  const displayName = $("auth-display-name")?.value.trim() || mat;
  const password = $("auth-password")?.value || "";
  const accountEmail = normalizeEmailFromMatriculeOrEmail(mat || recoveryEmail);

  if (!accountEmail || password.length < 6) {
    showAuthError("Matricule/e-mail requis et mot de passe d'au moins 6 caractères.");
    return;
  }

  if (!firebaseReady || !auth) {
    localStorage.setItem(STORAGE_KEYS.localSession, JSON.stringify({ email: accountEmail, matricule: mat }));
    await enterApp({ uid: "local-user", email: accountEmail, matricule: mat, displayName }, true);
    showToast("Compte local créé");
    return;
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, accountEmail, password);
    if (displayName) {
      await updateProfile(cred.user, { displayName });
    }
    if (db) {
      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        email: accountEmail,
        matricule: mat.toUpperCase() || null,
        backupEmail: recoveryEmail.toLowerCase() || null,
        displayName: displayName || null,
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
    showAuthInfo("Compte créé avec succès.");
    await enterApp({ uid: cred.user.uid, email: cred.user.email, matricule: mat, displayName }, false);
  } catch (err) {
    showAuthError(err.message || "Erreur lors de la création du compte.");
  }
}

export async function handlePasswordReset() {
  clearAuthNotices();
  const recoveryEmail = $("auth-email")?.value.trim() || "";
  if (!recoveryEmail || !recoveryEmail.includes("@")) {
    showAuthError("Saisissez d'abord l'e-mail de secours / récupération.");
    return;
  }
  if (!firebaseReady || !auth) {
    showAuthInfo(`Demande de réinitialisation préparée pour ${recoveryEmail}.`);
    return;
  }
  try {
    await sendPasswordResetEmail(auth, recoveryEmail);
    showAuthInfo(`E-mail de réinitialisation envoyé à ${recoveryEmail}.`);
  } catch (err) {
    showAuthError(err.message || "Impossible d'envoyer l'e-mail.");
  }
}

export async function bypassAuth() {
  await enterApp({ uid: "local-user", email: "local@medobs.app", displayName: "Mode Local" }, true);
  showToast("Mode local / hors-ligne activé");
}

export async function handleLogout() {
  if (typeof state.unsubscribePatients === "function") state.unsubscribePatients();
  if (firebaseReady && auth && !state.isOfflineMode) {
    try { await signOut(auth); } catch {}
  }
  state.user = null;
  $("app-container")?.classList.add("hidden");
  $("auth-screen")?.classList.remove("hidden");
}

export function openAccountModal() {
  $("account-current-email").textContent = state.user?.email || "Mode local";
  $("account-current-matricule").textContent = `Matricule : ${state.user?.matricule || "—"}`;
  $("account-current-uid").textContent = state.user?.uid ? `UID : ${state.user.uid}` : "";
  $("account-display-name").value = state.user?.displayName || "";
  renderUserTemplatesUI();
  $("account-modal")?.classList.remove("hidden");
}

export function closeAccountModal() {
  $("account-modal")?.classList.add("hidden");
}

export async function handleUpdateDisplayName() {
  const name = $("account-display-name")?.value.trim() || "";
  if (!name) return;
  if (state.user) state.user.displayName = name;
  if ($("header-account-label")) $("header-account-label").textContent = name;
  if (firebaseReady && auth?.currentUser) {
    await updateProfile(auth.currentUser, { displayName: name });
    if (db) {
      await setDoc(doc(db, "users", auth.currentUser.uid), { displayName: name }, { merge: true });
    }
  }
  showToast("Nom clinique mis à jour");
}

export async function handleUpdateRecoveryEmail() {
  const rec = $("account-recovery-email")?.value.trim().toLowerCase() || "";
  if (!rec) return;
  if (firebaseReady && db && state.user?.uid) {
    await setDoc(doc(db, "users", state.user.uid), { backupEmail: rec }, { merge: true });
  }
  showToast("E-mail de secours enregistré");
}

export async function handleSendResetForCurrentUser() {
  const rec = $("account-recovery-email")?.value.trim() || state.user?.email || "";
  if (!rec || !firebaseReady || !auth) {
    showToast("Renseignez une adresse e-mail valide");
    return;
  }
  await sendPasswordResetEmail(auth, rec);
  showToast("E-mail de réinitialisation envoyé");
}

export async function handleChangePassword() {
  const newPass = $("account-new-password")?.value || "";
  if (newPass.length < 6) {
    showToast("Mot de passe trop court (6 caractères min.)");
    return;
  }
  if (firebaseReady && auth?.currentUser) {
    await updatePassword(auth.currentUser, newPass);
  }
  $("account-current-password").value = "";
  $("account-new-password").value = "";
  showToast("Mot de passe mis à jour");
}

// ============================================================================
// 5. TEMPLATES PERSONNALISÉS PAR COMPTE + REMISE À ZÉRO PAR COMPTE
// ============================================================================
function getLocalTemplatesKey(uid = getCurrentAccountKey()) {
  return `medobs_user_templates_${uid}`;
}

function loadUserTemplatesFromLocal() {
  const key = getLocalTemplatesKey();
  try {
    state.userTemplates = JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    state.userTemplates = [];
  }
  renderUserTemplatesUI();
}

function saveUserTemplatesToLocal() {
  localStorage.setItem(getLocalTemplatesKey(), JSON.stringify(state.userTemplates || []));
}

export async function syncUserTemplatesFromCloud() {
  const uid = getCurrentAccountKey();
  loadUserTemplatesFromLocal();
  if (!firebaseReady || !db || state.isOfflineMode || uid === "local-user") return;

  try {
    const q = query(collection(db, "user_templates"), where("ownerUid", "==", uid));
    const snap = await getDocs(q);
    if (!snap.empty) {
      state.userTemplates = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      saveUserTemplatesToLocal();
      renderUserTemplatesUI();
    }
  } catch (err) {
    console.warn("Chargement templates cloud impossible :", err);
  }
}

export async function saveUserTemplateFromUI() {
  const uid = getCurrentAccountKey();
  const editId = ($("tpl-edit-id")?.value || "").trim();
  const name = ($("tpl-name-input")?.value || "").trim();
  const category = $("tpl-category-input")?.value || "obs";
  const content = ($("tpl-content-input")?.value || "").trim();

  if (!name || !content) {
    showToast("Indiquez un nom et un contenu pour le modèle");
    return;
  }

  const tpl = {
    id: editId || `tpl-${uid}-${Date.now()}`,
    ownerUid: uid,
    name,
    category,
    content,
    updatedAt: new Date().toISOString()
  };

  state.userTemplates = state.userTemplates || [];
  const idx = state.userTemplates.findIndex((t) => t.id === tpl.id);
  if (idx >= 0) state.userTemplates[idx] = tpl;
  else state.userTemplates.unshift(tpl);

  saveUserTemplatesToLocal();
  renderUserTemplatesUI();
  resetTemplateEditor();

  if (firebaseReady && db && !state.isOfflineMode && uid !== "local-user") {
    try {
      await setDoc(doc(db, "user_templates", tpl.id), tpl, { merge: true });
    } catch (err) {
      console.warn("Erreur synchro template Firestore :", err);
    }
  }
  showToast(`Modèle "${name}" enregistré`);
}

export function editUserTemplate(templateId) {
  const tpl = (state.userTemplates || []).find((t) => t.id === templateId);
  if (!tpl) return;
  if ($("tpl-edit-id")) $("tpl-edit-id").value = tpl.id;
  if ($("tpl-name-input")) $("tpl-name-input").value = tpl.name || "";
  if ($("tpl-category-input")) $("tpl-category-input").value = tpl.category || "obs";
  if ($("tpl-content-input")) $("tpl-content-input").value = tpl.content || "";
}

export function resetTemplateEditor() {
  if ($("tpl-edit-id")) $("tpl-edit-id").value = "";
  if ($("tpl-name-input")) $("tpl-name-input").value = "";
  if ($("tpl-content-input")) $("tpl-content-input").value = "";
}

export function loadCurrentFormAsNewTemplate() {
  const currentObs = ($("field-obs-medicale")?.value || buildObservationFromFormOrPatient() || "").trim();
  if (!currentObs) {
    showToast("Aucune observation à copier");
    return;
  }
  resetTemplateEditor();
  if ($("tpl-content-input")) $("tpl-content-input").value = currentObs;
  showToast("Observation copiée dans l'éditeur");
}

export async function deleteUserTemplate(templateId) {
  const uid = getCurrentAccountKey();
  state.userTemplates = (state.userTemplates || []).filter((t) => t.id !== templateId);
  saveUserTemplatesToLocal();
  renderUserTemplatesUI();

  if (firebaseReady && db && !state.isOfflineMode && uid !== "local-user") {
    try { await deleteDoc(doc(db, "user_templates", templateId)); } catch {}
  }
  showToast("Modèle supprimé");
}

export async function resetAccountTemplates() {
  const uid = getCurrentAccountKey();
  const existing = state.userTemplates || [];

  if (firebaseReady && db && !state.isOfflineMode && uid !== "local-user") {
    for (const tpl of existing) {
      if (tpl?.id) {
        try { await deleteDoc(doc(db, "user_templates", tpl.id)); } catch {}
      }
    }
  }

  state.userTemplates = [];
  saveUserTemplatesToLocal();
  resetTemplateEditor();
  renderUserTemplatesUI();
  showToast("Modèles du compte réinitialisés");
}

function replacePatientPlaceholders(rawText) {
  const nom = ($("field-nom")?.value || "").trim();
  const prenom = ($("field-prenom")?.value || "").trim();
  const fullName = `${nom} ${prenom}`.trim() || "Patient";
  const age = ($("field-age")?.value || "").trim();
  const motif = ($("field-motif")?.value || "").trim();
  const salle = ($("field-salle")?.value || "").trim();
  const lit = ($("field-lit")?.value || "").trim();

  return String(rawText || "")
    .replace(/\{\{NOM_COMPLET\}\}/g, fullName)
    .replace(/\{\{NOM\}\}/g, nom)
    .replace(/\{\{PRENOM\}\}/g, prenom)
    .replace(/\{\{AGE\}\}/g, age)
    .replace(/\{\{MOTIF\}\}/g, motif)
    .replace(/\{\{SALLE\}\}/g, salle)
    .replace(/\{\{LIT\}\}/g, lit);
}

export function applySelectedUserTemplate(targetTextareaId = "field-obs-medicale") {
  const tplId = $("user-template-select")?.value;
  const tpl = (state.userTemplates || []).find((t) => t.id === tplId);
  const target = $(targetTextareaId);
  if (!tpl || !target) {
    showToast("Sélectionnez un modèle d'abord");
    return;
  }

  const processed = replacePatientPlaceholders(tpl.content);
  target.value = target.value.trim() ? `${target.value.trim()}\n\n${processed}` : processed;
  target.dispatchEvent(new Event("input", { bubbles: true }));
  showToast(`Modèle "${tpl.name}" inséré`);
}

function renderUserTemplatesUI() {
  const templates = state.userTemplates || [];
  if ($("user-templates-count")) {
    $("user-templates-count").textContent = `${templates.length} modèle(s)`;
  }

  const select = $("user-template-select");
  if (select) {
    select.innerHTML =
      `<option value="">-- Insérer un modèle de mon compte --</option>` +
      templates
        .map((t) => `<option value="${escapeHtml(t.id)}">[${escapeHtml(String(t.category || "obs").toUpperCase())}] ${escapeHtml(t.name)}</option>`)
        .join("");
  }

  const list = $("user-templates-list");
  if (!list) return;

  if (!templates.length) {
    list.innerHTML = `<div class="text-slate-400 text-[11px] py-2">Aucun modèle enregistré pour ce compte.</div>`;
    return;
  }

  list.innerHTML = templates
    .map(
      (t) => `
      <div class="p-2 rounded-lg bg-slate-50 border flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="font-bold text-slate-800 truncate">${escapeHtml(t.name)} <span class="text-[10px] font-semibold text-medical-700">(${escapeHtml(t.category || "obs")})</span></div>
          <div class="text-[11px] text-slate-500 truncate">${escapeHtml(t.content || "")}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" onclick="editUserTemplate('${escapeHtml(t.id)}')" class="px-2 py-1 bg-amber-100 text-amber-900 rounded font-bold text-[11px]">Modifier</button>
          <button type="button" onclick="deleteUserTemplate('${escapeHtml(t.id)}')" class="px-2 py-1 bg-rose-100 text-rose-800 rounded font-bold text-[11px]">Suppr.</button>
        </div>
      </div>
    `
    )
    .join("");
}

// ============================================================================
// 6. PERSONNALISATION GÉNÉRIQUE PAR SECTION
// ============================================================================
function getSectionsStorageKey(uid = getCurrentAccountKey()) {
  return `medobs_sections_custom_${uid}`;
}

export function loadAllSectionsCustomizationLocal() {
  const key = getSectionsStorageKey();
  try {
    const raw = localStorage.getItem(key);
    state.sectionsCustom = raw ? JSON.parse(raw) : {};
  } catch {
    state.sectionsCustom = {};
  }
}

export async function syncAllSectionsCustomizationFromCloud() {
  const uid = getCurrentAccountKey();
  loadAllSectionsCustomizationLocal();
  if (!firebaseReady || !db || state.isOfflineMode || uid === "local-user") return;

  try {
    const snap = await getDoc(doc(db, "user_sections_configs", uid));
    if (snap.exists() && snap.data()?.sections) {
      state.sectionsCustom = snap.data().sections;
      localStorage.setItem(getSectionsStorageKey(uid), JSON.stringify(state.sectionsCustom));
    }
  } catch (err) {
    console.warn("Chargement config sections cloud impossible :", err);
  }
}

export function collectAllSectionsExtraFieldsText() {
  const all = state.sectionsCustom || {};
  const lines = [];
  Object.entries(all).forEach(([sectionId, cfg]) => {
    (cfg.extraFields || []).forEach((f) => {
      if ((f.value || "").trim()) {
        lines.push(`[${sectionId.toUpperCase()}] ${f.label} : ${f.value.trim()}`);
      }
    });
  });
  return lines.join("\n");
}

// ============================================================================
// 7. SYNCHRONISATION FIRESTORE PATIENTS & PARTAGE GROUPES
// ============================================================================
function refreshGroupSelects() {
  const groupSelect = $("field-shared-group");
  if (!groupSelect) return;
  const groups = getMessengerGroups();
  const cur = groupSelect.value;
  groupSelect.innerHTML =
    `<option value="">Privé (moi uniquement)</option>` +
    groups.map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join("");
  if (cur) groupSelect.value = cur;
}

function subscribeToUserPatients(uid) {
  if (!db) return;
  if (typeof state.unsubscribePatients === "function") state.unsubscribePatients();

  const q = query(collection(db, "patients"), where("ownerUid", "==", uid));
  state.unsubscribePatients = onSnapshot(q, (snap) => {
    const cloudPatients = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (cloudPatients.length > 0) {
      state.patients = cloudPatients;
      saveLocalState();
      renderAll();
    }
  });
}

async function syncPatientToCloud(patient) {
  if (!firebaseReady || !db || state.isOfflineMode) return;
  try {
    const payload = {
      ...patient,
      ownerUid: state.user?.uid || "local-user",
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, "patients", String(patient.id)), payload, { merge: true });
  } catch (err) {
    console.warn("Erreur synchro Firestore :", err);
  }
}

// ============================================================================
// 8. NAVIGATION ENTRE VUES & ONGLETS
// ============================================================================
export function switchView(viewName) {
  $("view-rooms")?.classList.toggle("hidden", viewName !== "rooms");
  $("view-list")?.classList.toggle("hidden", viewName !== "list");
  $("view-form")?.classList.toggle("hidden", viewName !== "form");

  const isRooms = viewName === "rooms";
  const isList = viewName === "list";

  $("nav-btn-rooms")?.classList.toggle("text-medical-600", isRooms);
  $("nav-btn-rooms")?.classList.toggle("bg-sky-50", isRooms);
  $("nav-btn-rooms")?.classList.toggle("text-slate-500", !isRooms);

  $("nav-btn-list")?.classList.toggle("text-medical-600", isList);
  $("nav-btn-list")?.classList.toggle("bg-sky-50", isList);
  $("nav-btn-list")?.classList.toggle("text-slate-500", !isList);

  if (viewName === "rooms") renderRoomsView();
  if (viewName === "list") renderPatientsList();
}

export function switchFormTab(tabName) {
  state.currentTab = tabName;

  $("tab-content-obs")?.classList.toggle("hidden", tabName !== "obs");
  $("tab-content-evo")?.classList.toggle("hidden", tabName !== "evo");
  $("tab-content-presentation")?.classList.toggle("hidden", tabName !== "presentation");

  ["obs", "evo", "presentation"].forEach((t) => {
    const btn = $(`tab-btn-${t}`);
    if (!btn) return;
    const active = t === tabName;
    btn.classList.toggle("bg-white", active);
    btn.classList.toggle("text-medical-700", active);
    btn.classList.toggle("shadow", active);
  });

  if (tabName === "evo") renderEvolutionsList();
  if (tabName === "presentation") refreshPresentationTab();
}

// ============================================================================
// 9. GESTION DES SALLES & LITS
// ============================================================================
export function setRoomFilter(filter) {
  state.roomFilter = filter;
  ["all", "pending", "done"].forEach((f) => {
    const btn = $(`rflt-${f}`);
    if (!btn) return;
    btn.classList.toggle("ring-2", f === filter);
    btn.classList.toggle("ring-medical-600", f === filter);
  });
  renderRoomsView();
}

function refreshRoomSelects() {
  const select = $("bed-target-room-select");
  if (!select) return;
  select.innerHTML = state.rooms
    .map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`)
    .join("");
  if (state.selectedRoomId && state.rooms.some((r) => r.id === state.selectedRoomId)) {
    select.value = state.selectedRoomId;
  }
}

export function createRoomFromUI() {
  const input = $("new-room-name-input");
  const name = (input?.value || "").trim();
  if (!name) {
    showToast("Entrez un nom de salle");
    return;
  }
  const id = "room-" + Date.now();
  state.rooms.push({
    id,
    name,
    beds: [{ id: "bed-" + (Date.now() + 1), name: "Lit 1", validatedDate: null }]
  });
  state.selectedRoomId = id;
  state.selectedBedId = state.rooms[state.rooms.length - 1].beds[0].id;
  input.value = "";
  saveLocalState();
  renderRoomsView();
  showToast(`Salle "${name}" ajoutée`);
}

export function addBedToRoomFromUI() {
  const roomId = $("bed-target-room-select")?.value || state.selectedRoomId || state.rooms[0]?.id;
  const input = $("new-bed-name-input");
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room) {
    showToast("Sélectionnez d'abord une salle");
    return;
  }
  const bedName = (input?.value || "").trim() || `Lit ${room.beds.length + 1}`;
  const bed = { id: "bed-" + Date.now(), name: bedName, validatedDate: null };
  room.beds.push(bed);
  state.selectedRoomId = room.id;
  state.selectedBedId = bed.id;
  if (input) input.value = "";
  saveLocalState();
  renderRoomsView();
  showToast(`${bedName} ajouté dans ${room.name}`);
}

export function addQuickNumberedBeds() {
  const roomId = $("bed-target-room-select")?.value || state.selectedRoomId || state.rooms[0]?.id;
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room) return;

  for (let i = 1; i <= 5; i++) {
    const label = `Lit ${i}`;
    if (!room.beds.some((b) => b.name.toLowerCase() === label.toLowerCase())) {
      room.beds.push({ id: `bed-${Date.now()}-${i}`, name: label, validatedDate: null });
    }
  }
  state.selectedRoomId = room.id;
  if (room.beds[0]) state.selectedBedId = room.beds[0].id;
  saveLocalState();
  renderRoomsView();
  showToast(`Lits 1 à 5 prêts dans ${room.name}`);
}

export function selectRoomBed(roomId, bedId) {
  state.selectedRoomId = roomId;
  state.selectedBedId = bedId;
  renderRoomsView();
}

function getPatientForBed(roomName, bedName) {
  return state.patients.find(
    (p) =>
      (p.salle || "").trim().toLowerCase() === (roomName || "").trim().toLowerCase() &&
      (p.lit || "").trim().toLowerCase() === (bedName || "").trim().toLowerCase()
  ) || null;
}

export function renderRoomsView() {
  refreshRoomSelects();
  const container = $("rooms-list-container");
  if (!container) return;

  const search = ($("room-search-input")?.value || "").trim().toLowerCase();
  const todayKey = getTodayDateKey(0);

  let totalBeds = 0;
  let validatedBeds = 0;

  const html = state.rooms
    .map((room) => {
      const bedsHtml = (room.beds || [])
        .map((bed) => {
          totalBeds++;
          const patient = getPatientForBed(room.name, bed.name);
          const isValidated = bed.validatedDate === todayKey || (patient?.evolutions || []).some((e) => e.dateKey === todayKey);
          if (isValidated) validatedBeds++;

          if (state.roomFilter === "pending" && isValidated) return "";
          if (state.roomFilter === "done" && !isValidated) return "";

          const labelText = `${room.name} ${bed.name} ${patient ? `${patient.nom || ""} ${patient.prenom || ""} ${patient.motif || ""}` : "libre"}`.toLowerCase();
          if (search && !labelText.includes(search)) return "";

          const isSelected = state.selectedRoomId === room.id && state.selectedBedId === bed.id;

          return `
            <button type="button" onclick="selectRoomBed('${escapeJsArg(room.id)}', '${escapeJsArg(bed.id)}')"
              class="w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                isSelected
                  ? "bg-sky-50 border-medical-500 ring-2 ring-medical-500/30"
                  : "bg-slate-50 hover:bg-white border-slate-200"
              }">
              <div class="min-w-0">
                <div class="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  <i class="fa-solid fa-bed text-medical-600"></i>
                  <span>${escapeHtml(bed.name)}</span>
                </div>
                <div class="text-[11px] text-slate-600 truncate mt-0.5">
                  ${patient ? `${escapeHtml(patient.nom || "")} ${escapeHtml(patient.prenom || "")}`.trim() || "Patient sans nom" : "<span class='italic text-slate-400'>Lit libre — Rédaction</span>"}
                </div>
              </div>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                isValidated ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }">
                ${isValidated ? "Validé" : "À faire"}
              </span>
            </button>
          `;
        })
        .join("");

      return `
        <div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div class="font-bold text-xs text-slate-700 flex items-center justify-between">
            <span><i class="fa-solid fa-door-open text-medical-600 mr-1"></i>${escapeHtml(room.name)}</span>
            <span class="text-[11px] text-slate-400">${(room.beds || []).length} lit(s)</span>
          </div>
          <div class="space-y-1.5">${bedsHtml || `<div class="text-[11px] text-slate-400 py-1">Aucun lit correspondant.</div>`}</div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = html || `<div class="text-xs text-slate-400 text-center py-4">Aucune salle trouvée.</div>`;

  if ($("rooms-stats-badge")) {
    $("rooms-stats-badge").textContent = `${validatedBeds} / ${totalBeds} validés`;
  }
  if ($("rooms-progress-bar")) {
    const pct = totalBeds > 0 ? Math.round((validatedBeds / totalBeds) * 100) : 0;
    $("rooms-progress-bar").style.width = `${pct}%`;
  }

  renderSelectedBedDetail();
}

function renderSelectedBedDetail() {
  const room = state.rooms.find((r) => r.id === state.selectedRoomId) || state.rooms[0];
  const bed = room?.beds?.find((b) => b.id === state.selectedBedId) || room?.beds?.[0];

  const emptyEl = $("room-empty-state");
  const freePanel = $("room-free-bed-panel");
  const detailPanel = $("room-detail-panel");

  if (!room || !bed) {
    emptyEl?.classList.remove("hidden");
    freePanel?.classList.add("hidden");
    detailPanel?.classList.add("hidden");
    return;
  }

  emptyEl?.classList.add("hidden");
  const patient = getPatientForBed(room.name, bed.name);

  if (!patient) {
    freePanel?.classList.remove("hidden");
    detailPanel?.classList.add("hidden");
    if ($("free-bed-title")) $("free-bed-title").textContent = `${room.name} — ${bed.name}`;

    const existingSelect = $("free-bed-existing-patient");
    if (existingSelect) {
      existingSelect.innerHTML =
        `<option value="">-- Nouveau dossier patient sur ce lit --</option>` +
        state.patients
          .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(`${p.nom || ""} ${p.prenom || ""}`.trim() || "Patient")} (${escapeHtml(p.motif || "Sans motif")})</option>`)
          .join("");
    }
    return;
  }

  freePanel?.classList.add("hidden");
  detailPanel?.classList.remove("hidden");
  state.currentPatientId = patient.id;

  const fullName = `${patient.nom || ""} ${patient.prenom || ""}`.trim() || "Patient";
  if ($("room-ws-title")) $("room-ws-title").textContent = `${fullName} (${patient.age || "?"}, ${patient.sexe || "?"})`;
  if ($("room-ws-motif")) $("room-ws-motif").textContent = patient.motif || "Motif non précisé";
  if ($("room-ws-salle")) $("room-ws-salle").value = patient.salle || room.name;
  if ($("room-ws-lit")) $("room-ws-lit").value = patient.lit || bed.name;

  const todayKey = getTodayDateKey(0);
  const isDone = bed.validatedDate === todayKey || (patient.evolutions || []).some((e) => e.dateKey === todayKey);
  const statusBadge = $("room-ws-status");
  if (statusBadge) {
    statusBadge.textContent = isDone ? "Validé aujourd'hui" : "En attente";
    statusBadge.className = `text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
      isDone ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
    }`;
  }

  const retrogradeEl = $("room-retrograde-evos");
  if (retrogradeEl) {
    const evos = [...(patient.evolutions || [])].reverse();
    retrogradeEl.innerHTML = evos.length
      ? evos
          .map(
            (ev) => `
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
            <div class="flex items-center justify-between font-bold text-slate-800">
              <span>${escapeHtml(ev.jour || "Évolution")} — ${escapeHtml(ev.date || "")}</span>
              <span class="text-[10px] text-medical-700">${escapeHtml(ev.resume || "")}</span>
            </div>
            <div class="whitespace-pre-line text-slate-700 font-mono text-[11px]">${escapeHtml(ev.presentation || "")}</div>
            ${ev.cat ? `<div class="text-[11px] text-emerald-800 font-semibold">CAT : ${escapeHtml(ev.cat)}</div>` : ""}
          </div>
        `
          )
          .join("")
      : `<div class="text-xs text-slate-400 italic py-3">Aucune évolution enregistrée pour ce patient.</div>`;
  }

  if ($("room-full-obs-text")) {
    $("room-full-obs-text").textContent = patient.observationMedicale || buildObservationFromFormOrPatient(patient);
  }
}

export function prefillExistingPatientForBed() {
  const pid = $("free-bed-existing-patient")?.value;
  if (!pid) return;
  const p = state.patients.find((item) => item.id === pid);
  if (!p) return;
  if ($("free-bed-nom")) $("free-bed-nom").value = p.nom || "";
  if ($("free-bed-prenom")) $("free-bed-prenom").value = p.prenom || "";
  if ($("free-bed-age")) $("free-bed-age").value = p.age || "";
  if ($("free-bed-sexe")) $("free-bed-sexe").value = p.sexe || "M";
  if ($("free-bed-motif")) $("free-bed-motif").value = p.motif || "";
  if ($("free-bed-notes")) $("free-bed-notes").value = p.hdm || "";
  if ($("free-bed-cat")) $("free-bed-cat").value = p.traitement || "";
}

export async function saveBedDraftPatient(openFullAfter = false) {
  const room = state.rooms.find((r) => r.id === state.selectedRoomId) || state.rooms[0];
  const bed = room?.beds?.find((b) => b.id === state.selectedBedId) || room?.beds?.[0];
  const existingId = $("free-bed-existing-patient")?.value;

  const nom = ($("free-bed-nom")?.value || "").trim();
  const prenom = ($("free-bed-prenom")?.value || "").trim();
  const age = ($("free-bed-age")?.value || "").trim();
  const sexe = $("free-bed-sexe")?.value || "M";
  const motif = ($("free-bed-motif")?.value || "").trim();
  const hdm = ($("free-bed-notes")?.value || "").trim();
  const traitement = ($("free-bed-cat")?.value || "").trim();

  let patient = existingId ? state.patients.find((p) => p.id === existingId) : null;
  if (!patient) {
    patient = createEmptyPatient();
    state.patients.unshift(patient);
  }

  patient.nom = nom || patient.nom;
  patient.prenom = prenom || patient.prenom;
  patient.age = age || patient.age;
  patient.sexe = sexe;
  patient.motif = motif || patient.motif;
  patient.hdm = hdm || patient.hdm;
  patient.traitement = traitement || patient.traitement;
  patient.salle = room?.name || "";
  patient.lit = bed?.name || "";
  patient.observationMedicale = buildObservationFromFormOrPatient(patient);

  state.currentPatientId = patient.id;
  saveLocalState();
  await syncPatientToCloud(patient);
  renderAll();
  showToast("Dossier enregistré sur le lit");

  if (openFullAfter) {
    openPatientEditor(patient.id, "obs");
  }
}

export function openFullFormForSelectedBed() {
  const room = state.rooms.find((r) => r.id === state.selectedRoomId) || state.rooms[0];
  const bed = room?.beds?.find((b) => b.id === state.selectedBedId) || room?.beds?.[0];
  const patient = createEmptyPatient();
  patient.salle = room?.name || "";
  patient.lit = bed?.name || "";
  patient.nom = ($("free-bed-nom")?.value || "").trim();
  patient.prenom = ($("free-bed-prenom")?.value || "").trim();
  patient.age = ($("free-bed-age")?.value || "").trim();
  patient.sexe = $("free-bed-sexe")?.value || "M";
  patient.motif = ($("free-bed-motif")?.value || "").trim();
  patient.hdm = ($("free-bed-notes")?.value || "").trim();
  patient.traitement = ($("free-bed-cat")?.value || "").trim();
  state.patients.unshift(patient);
  state.currentPatientId = patient.id;
  saveLocalState();
  openPatientEditor(patient.id, "obs");
}

export function openFreeBedPresentation() {
  openFullFormForSelectedBed();
  switchFormTab("presentation");
}

export async function saveRoomBedFromPanel() {
  const patient = state.patients.find((p) => p.id === state.currentPatientId);
  if (!patient) return;
  patient.salle = ($("room-ws-salle")?.value || "").trim();
  patient.lit = ($("room-ws-lit")?.value || "").trim();
  saveLocalState();
  await syncPatientToCloud(patient);
  renderRoomsView();
  showToast("Salle / Lit mis à jour");
}

export function goToEvolutionEntryForSelectedBed() {
  if (!state.currentPatientId) return;
  openPatientEditor(state.currentPatientId, "evo");
}

export function jumpToEditorTemplate(tab = "obs") {
  if (!state.currentPatientId) return;
  openPatientEditor(state.currentPatientId, tab);
}

export function openRoomPresentation() {
  if (!state.currentPatientId) return;
  openPatientEditor(state.currentPatientId, "presentation");
}

export function copyRoomObservationAtoZ() {
  const txt = $("room-full-obs-text")?.textContent || "";
  navigator.clipboard?.writeText(txt);
  showToast("Observation (A → Z) copiée");
}

export function exportRoomObservationWord() {
  const patient = state.patients.find((p) => p.id === state.currentPatientId);
  if (patient) fillFormFromPatient(patient);
  exportToWordDocx();
}

// ============================================================================
// 10. LISTE PATIENTS, CRÉATION, ÉDITION & SUPPRESSION
// ============================================================================
function createEmptyPatient() {
  return {
    id: "pat-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    nom: "",
    prenom: "",
    age: "",
    sexe: "M",
    etatcivil: "",
    profession: "",
    nse: "",
    scolarite: "",
    religion: "",
    fratrie: "",
    origine: "",
    nationalite: "Malagasy",
    salle: "",
    lit: "",
    sharedGroupId: "",
    motif: "",
    hdm: "",
    biographie: "",
    paracliniqueDemande: "",
    paracliniqueAttendus: "",
    traitement: "",
    hypotheseDiag: "",
    hypothesePour: "",
    hypotheseContre: "",
    observationMedicale: "",
    evolutions: [],
    updatedAt: new Date().toISOString()
  };
}

export function startNewPatient() {
  const p = createEmptyPatient();
  state.patients.unshift(p);
  state.currentPatientId = p.id;
  saveLocalState();
  renderAll();
  openPatientEditor(p.id, "obs");
}

export function openPatientEditor(patientId, tab = "obs") {
  const p = state.patients.find((item) => item.id === patientId);
  if (!p) return;
  state.currentPatientId = p.id;
  refreshGroupSelects();
  fillFormFromPatient(p);
  switchView("form");
  switchFormTab(tab);
}

function fillFormFromPatient(p) {
  const setVal = (id, v) => {
    const el = $(id);
    if (el) el.value = v || "";
  };

  setVal("field-nom", p.nom);
  setVal("field-prenom", p.prenom);
  setVal("field-age", p.age);
  setVal("field-sexe", p.sexe || "M");
  setVal("field-etatcivil", p.etatcivil);
  setVal("field-profession", p.profession);
  setVal("field-nse", p.nse);
  setVal("field-scolarite", p.scolarite);
  setVal("field-religion", p.religion);
  setVal("field-fratrie", p.fratrie);
  setVal("field-origine", p.origine);
  setVal("field-nationalite", p.nationalite || "Malagasy");
  setVal("field-salle", p.salle);
  setVal("field-lit", p.lit);
  setVal("field-shared-group", p.sharedGroupId);
  setVal("field-motif", p.motif);
  setVal("field-hdm", p.hdm);
  setVal("field-biographie", p.biographie);
  setVal("field-paraclinique-demande", p.paracliniqueDemande);
  setVal("field-paraclinique-attendus", p.paracliniqueAttendus);
  setVal("field-traitement", p.traitement);
  setVal("field-hypothese-diag", p.hypotheseDiag);
  setVal("field-hypothese-pour", p.hypothesePour);
  setVal("field-hypothese-contre", p.hypotheseContre);
  setVal("field-obs-medicale", p.observationMedicale);

  const fullName = `${p.nom || ""} ${p.prenom || ""}`.trim() || "Nouveau Patient";
  if ($("display-patient-name")) $("display-patient-name").textContent = fullName;
  if ($("display-patient-info")) {
    $("display-patient-info").textContent = `${p.age || "Âge ?"} • ${p.sexe || "?"} • ${p.motif || "Observation clinique"}`;
  }
  if ($("evo-count")) $("evo-count").textContent = String((p.evolutions || []).length);

  toggleGynecoBlock();
}

function collectPatientFromForm(existingId) {
  const existing = state.patients.find((p) => p.id === existingId) || createEmptyPatient();
  const getVal = (id) => ($(id)?.value || "").trim();

  return {
    ...existing,
    id: existing.id,
    nom: getVal("field-nom"),
    prenom: getVal("field-prenom"),
    age: getVal("field-age"),
    sexe: getVal("field-sexe") || "M",
    etatcivil: getVal("field-etatcivil"),
    profession: getVal("field-profession"),
    nse: getVal("field-nse"),
    scolarite: getVal("field-scolarite"),
    religion: getVal("field-religion"),
    fratrie: getVal("field-fratrie"),
    origine: getVal("field-origine"),
    nationalite: getVal("field-nationalite") || "Malagasy",
    salle: getVal("field-salle"),
    lit: getVal("field-lit"),
    sharedGroupId: getVal("field-shared-group"),
    motif: getVal("field-motif"),
    hdm: getVal("field-hdm"),
    biographie: getVal("field-biographie"),
    paracliniqueDemande: getVal("field-paraclinique-demande"),
    paracliniqueAttendus: getVal("field-paraclinique-attendus"),
    traitement: getVal("field-traitement"),
    hypotheseDiag: getVal("field-hypothese-diag"),
    hypothesePour: getVal("field-hypothese-pour"),
    hypotheseContre: getVal("field-hypothese-contre"),
    observationMedicale: getVal("field-obs-medicale"),
    updatedAt: new Date().toISOString()
  };
}

export async function saveCurrentPatient(silent = false) {
  const updated = collectPatientFromForm(state.currentPatientId);
  if (!updated.observationMedicale) {
    updated.observationMedicale = buildObservationFromFormOrPatient(updated);
    if ($("field-obs-medicale")) $("field-obs-medicale").value = updated.observationMedicale;
  }

  const idx = state.patients.findIndex((p) => p.id === updated.id);
  if (idx >= 0) state.patients[idx] = updated;
  else state.patients.unshift(updated);

  state.currentPatientId = updated.id;
  saveLocalState();
  await syncPatientToCloud(updated);
  renderAll();

  if ($("form-save-status-badge")) {
    $("form-save-status-badge").textContent = "Enregistré";
    $("form-save-status-badge").className = "text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800";
  }
  if (!silent) showToast("Dossier patient enregistré");
}

export async function deletePatientById(patientId) {
  state.patients = state.patients.filter((p) => p.id !== patientId);
  if (state.currentPatientId === patientId) state.currentPatientId = null;
  if (state.managerPatientId === patientId) closeRecordsManager();
  saveLocalState();
  if (firebaseReady && db && !state.isOfflineMode) {
    try { await deleteDoc(doc(db, "patients", String(patientId))); } catch {}
  }
  renderAll();
  showToast("Dossier supprimé");
}

export function renderPatientsList() {
  const container = $("patients-container");
  if ($("patient-count")) $("patient-count").textContent = String(state.patients.length);
  if (!container) return;

  const q = ($("search-patient")?.value || "").trim().toLowerCase();
  const filtered = state.patients.filter((p) => {
    const blob = `${p.nom || ""} ${p.prenom || ""} ${p.motif || ""} ${p.age || ""} ${p.salle || ""} ${p.lit || ""}`.toLowerCase();
    return !q || blob.includes(q);
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">Aucun patient trouvé.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((p) => {
      const name = `${p.nom || ""} ${p.prenom || ""}`.trim() || "Patient sans nom";
      const loc = [p.salle, p.lit].filter(Boolean).join(" • ");
      return `
        <div class="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="font-bold text-sm text-slate-800">${escapeHtml(name)} <span class="text-xs font-normal text-slate-500">(${escapeHtml(p.age || "?")}, ${escapeHtml(p.sexe || "?")})</span></div>
            <div class="text-xs text-slate-600 truncate">${escapeHtml(p.motif || "Motif non renseigné")}</div>
            <div class="text-[11px] text-slate-400 mt-0.5">${loc ? escapeHtml(loc) + " • " : ""}${(p.evolutions || []).length} évolution(s)</div>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <button type="button" onclick="openPatientEditor('${escapeJsArg(p.id)}', 'obs')" class="px-3 py-1.5 bg-medical-600 hover:bg-medical-700 text-white rounded-xl text-xs font-bold touch-btn">
              Ouvrir
            </button>
            <button type="button" onclick="openRecordsManager('${escapeJsArg(p.id)}')" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold">
              Gérer
            </button>
            <button type="button" onclick="deletePatientById('${escapeJsArg(p.id)}')" class="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

// ============================================================================
// 11. GESTION DES ENREGISTREMENTS & MODIFICATIONS D'ÉVOLUTIONS
// ============================================================================
export function openRecordsManager(patientId) {
  const p = state.patients.find((item) => item.id === patientId);
  if (!p) return;
  state.managerPatientId = p.id;
  state.editingEvoIndex = null;
  $("mgr-evo-edit-box")?.classList.add("hidden");

  $("records-manager-panel")?.classList.remove("hidden");
  if ($("mgr-patient-title")) $("mgr-patient-title").textContent = `${p.nom || ""} ${p.prenom || ""}`.trim() || "Patient";
  if ($("mgr-patient-meta")) $("mgr-patient-meta").textContent = p.motif || "";

  const editObsBtn = $("mgr-edit-obs-btn");
  if (editObsBtn) editObsBtn.onclick = () => openPatientEditor(p.id, "obs");

  const syncBtn = $("mgr-sync-btn");
  if (syncBtn) syncBtn.onclick = async () => {
    await syncPatientToCloud(p);
    showToast("Synchronisation effectuée");
  };

  renderManagerEvolutions(p);
}

export function closeRecordsManager() {
  state.managerPatientId = null;
  state.editingEvoIndex = null;
  $("records-manager-panel")?.classList.add("hidden");
}

function renderManagerEvolutions(patient) {
  const list = $("mgr-evolutions-list");
  if (!list) return;
  const evos = patient.evolutions || [];
  if (!evos.length) {
    list.innerHTML = `<div class="text-xs text-slate-400">Aucune évolution enregistrée.</div>`;
    return;
  }
  list.innerHTML = evos
    .map(
      (ev, idx) => `
      <div class="p-2.5 rounded-xl bg-slate-50 border flex items-center justify-between gap-2 text-xs">
        <div class="min-w-0">
          <div class="font-bold text-slate-800">${escapeHtml(ev.jour || "Évolution")} (${escapeHtml(ev.date || "")})</div>
          <div class="text-slate-600 truncate">${escapeHtml(ev.resume || ev.presentation || "")}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="startEditEvolution(${idx})" class="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg font-bold">
            Modifier
          </button>
          <button type="button" onclick="deleteEvolutionAt(${idx})" class="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg font-bold">
            Supprimer
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

export function startEditEvolution(index) {
  const p = state.patients.find((item) => item.id === state.managerPatientId);
  const ev = p?.evolutions?.[index];
  if (!ev) return;
  state.editingEvoIndex = index;
  $("mgr-evo-edit-box")?.classList.remove("hidden");
  if ($("mgr-edit-evo-jour")) $("mgr-edit-evo-jour").value = ev.jour || "";
  if ($("mgr-edit-evo-resume")) $("mgr-edit-evo-resume").value = ev.resume || "";
  if ($("mgr-edit-evo-pres")) $("mgr-edit-evo-pres").value = ev.presentation || "";
  if ($("mgr-edit-evo-cat")) $("mgr-edit-evo-cat").value = ev.cat || "";
}

export function cancelEditEvolution() {
  state.editingEvoIndex = null;
  $("mgr-evo-edit-box")?.classList.add("hidden");
}

export async function saveEditedEvolution() {
  const p = state.patients.find((item) => item.id === state.managerPatientId);
  if (!p || state.editingEvoIndex === null || !p.evolutions?.[state.editingEvoIndex]) return;

  p.evolutions[state.editingEvoIndex] = {
    ...p.evolutions[state.editingEvoIndex],
    jour: ($("mgr-edit-evo-jour")?.value || "").trim(),
    resume: ($("mgr-edit-evo-resume")?.value || "").trim(),
    presentation: ($("mgr-edit-evo-pres")?.value || "").trim(),
    cat: ($("mgr-edit-evo-cat")?.value || "").trim()
  };

  saveLocalState();
  await syncPatientToCloud(p);
  renderManagerEvolutions(p);
  cancelEditEvolution();
  showToast("Évolution modifiée");
}

export async function deleteEvolutionAt(index) {
  const p = state.patients.find((item) => item.id === state.managerPatientId);
  if (!p || !Array.isArray(p.evolutions)) return;
  p.evolutions.splice(index, 1);
  saveLocalState();
  await syncPatientToCloud(p);
  renderManagerEvolutions(p);
  showToast("Évolution supprimée");
}

// ============================================================================
// 12. ANTÉCÉDENTS, BIOGRAPHIE, HDM & EXAMEN PSYCHIATRIQUE INITIAL (OM)
// ============================================================================
export function toggleGynecoBlock() {
  const sexe = $("field-sexe")?.value || "M";
  $("atcd-gyneco-block")?.classList.toggle("hidden", sexe !== "F");
}

export function toggleToxDetails() {
  const keys = ["alcool", "tabac", "cannabis", "medicaments"];
  keys.forEach((k) => {
    const chip = document.querySelector(`.atcd-tox-chip[data-tox-key="${k}"]`);
    const card = $(`tox-card-${k}`);
    if (card) card.classList.toggle("hidden", !chip?.checked);
  });
  if (keys.some((k) => document.querySelector(`.atcd-tox-chip[data-tox-key="${k}"]`)?.checked)) {
    if ($("atcd-tox-none")) $("atcd-tox-none").checked = false;
  }
}

export function checkToxNone(cb) {
  if (!cb?.checked) return;
  document.querySelectorAll(".atcd-tox-chip").forEach((c) => (c.checked = false));
  toggleToxDetails();
}

export function checkPsyNone(cb) {
  if (cb?.checked) document.querySelectorAll(".atcd-psy-chip").forEach((c) => (c.checked = false));
}

export function checkMedNone(cb) {
  if (cb?.checked) document.querySelectorAll(".atcd-med-chip").forEach((c) => (c.checked = false));
}

export function addGynecoTag(text) {
  const el = $("atcd-gyneco-free");
  if (!el) return;
  el.value = el.value.trim() ? `${el.value.trim()}. ${text}` : text;
}

export function fillBioSectionField(inputId, text) {
  const el = $(inputId);
  if (!el) return;
  el.value = el.value.trim() ? `${el.value.trim()} ; ${text}` : text;
  el.focus();
}

export function validateBioSectionToGlobal(label, inputId) {
  const src = $(inputId);
  const dst = $("field-biographie");
  if (!src || !dst) return;
  const val = src.value.trim();
  if (!val) {
    showToast("Renseignez d'abord la section");
    return;
  }
  const line = `• ${label} : ${val}`;
  dst.value = dst.value.trim() ? `${dst.value.trim()}\n${line}` : line;
  showToast(`"${label}" ajouté à la biographie`);
}

export function validateAllBioSectionsToGlobal() {
  const sections = [
    ["Grossesse et naissance", "bio-grossesse-naissance"],
    ["Développement psychomoteur", "bio-dev-psychomoteur"],
    ["Vie scolaire", "bio-vie-scolaire"],
    ["Personnalité & entourage", "bio-personnalite"]
  ];
  const dst = $("field-biographie");
  if (!dst) return;

  const lines = sections
    .map(([label, id]) => {
      const v = ($(id)?.value || "").trim();
      return v ? `• ${label} : ${v}` : "";
    })
    .filter(Boolean);

  if (!lines.length) {
    showToast("Aucune section biographique saisie");
    return;
  }
  dst.value = dst.value.trim() ? `${dst.value.trim()}\n${lines.join("\n")}` : lines.join("\n");
  showToast("Biographie globale mise à jour");
}

export function addTag(text) {
  const el = $("field-hdm");
  if (!el) return;
  el.value = el.value.trim() ? `${el.value.trim()}, ${text.toLowerCase()}` : text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.focus();
}

export function addOmTag(textareaId, text) {
  const el = $(textareaId);
  if (!el) return;
  const current = (el.value || "").trim();
  if (!current) {
    el.value = text;
  } else if (!current.includes(text)) {
    el.value = `${current}, ${text}`;
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.focus();
}

export function toggleAutoPsyOM(checkbox) {
  const checked = Boolean(checkbox?.checked);
  const defaults = {
    "om-pres-free": "Tenue adaptée, contact facile et coopérant, absence d'agitation psychomotrice.",
    "om-inst-free": "Sommeil conservé, alimentation normale, contrôle sphinctérien conservé.",
    "om-soc-free": "Absence d'idées suicidaires, d'hétéro-agressivité et de fugue.",
    "om-pens-free": "Orientation temporo-spatiale conservée, langage cohérent, cours de la pensée normal, absence d'hallucination, conscience des troubles à préciser.",
    "om-aff-free": "Humeur neutre, affects adaptés, pas d'anxiété manifeste."
  };

  Object.entries(defaults).forEach(([id, sample]) => {
    const field = $(id);
    if (!field) return;
    if (checked) {
      if (!field.value.trim()) field.value = sample;
    } else if (field.value.trim() === sample) {
      field.value = "";
    }
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function collectPsyOMSummary() {
  const parts = [];

  const presItems = [...getCheckedValues(".om-pres-chip"), ($("om-pres-free")?.value || "").trim()].filter(Boolean);
  if (presItems.length) parts.push(`Présentation / Contact / Psychomotricité : ${presItems.join(" ; ")}.`);

  const instItems = [...getCheckedValues(".om-inst-chip"), ($("om-inst-free")?.value || "").trim()].filter(Boolean);
  if (instItems.length) parts.push(`Conduites instinctuelles : ${instItems.join(" ; ")}.`);

  const socItems = [($("om-soc-free")?.value || "").trim()].filter(Boolean);
  if (socItems.length) parts.push(`Conduites sociales & dangerosité : ${socItems.join(" ; ")}.`);

  const pensItems = [...getCheckedValues(".om-pens-chip"), ($("om-pens-free")?.value || "").trim()].filter(Boolean);
  if (pensItems.length) parts.push(`Fonctions supérieures, pensée & perceptions : ${pensItems.join(" ; ")}.`);

  const affItems = [...getCheckedValues(".om-aff-chip"), ($("om-aff-free")?.value || "").trim()].filter(Boolean);
  if (affItems.length) parts.push(`Affects & humeur : ${affItems.join(" ; ")}.`);

  return parts.join("\n");
}

function collectPhysicalExamSummary() {
  const lines = [];

  const gen = [...getCheckedValues(".om-gen-chip"), ($("om-gen-free")?.value || "").trim()].filter(Boolean);
  if (gen.length) lines.push(`État général : ${gen.join(" ")}`);

  const constantes = ($("om-constantes")?.value || "").trim();
  if (constantes) lines.push(`Constantes : ${constantes}`);

  const cardio = [...getCheckedValues(".om-cardio-chip"), ($("om-cardio-free")?.value || "").trim()].filter(Boolean);
  if (cardio.length) lines.push(`Cardiovasculaire : ${cardio.join(" ")}`);

  const pulmo = [...getCheckedValues(".om-pulmo-chip"), ($("om-pulmo-free")?.value || "").trim()].filter(Boolean);
  if (pulmo.length) lines.push(`Pleuropulmonaire : ${pulmo.join(" ")}`);

  const abdo = [...getCheckedValues(".om-abdo-chip"), ($("om-abdo-free")?.value || "").trim()].filter(Boolean);
  if (abdo.length) lines.push(`Abdominal : ${abdo.join(" ")}`);

  const neuro = [...getCheckedValues(".om-neuro-chip"), ($("om-neuro-free")?.value || "").trim()].filter(Boolean);
  if (neuro.length) lines.push(`Neurologique : ${neuro.join(" ")}`);

  const gang = [...getCheckedValues(".om-gang-chip"), ($("om-gang-free")?.value || "").trim()].filter(Boolean);
  if (gang.length) lines.push(`Aires ganglionnaires : ${gang.join(" ")}`);

  return lines.join("\n");
}

export function suggestParacliniqueFromCourses() {
  const motif = ($("field-motif")?.value || "").toLowerCase();
  const hdm = ($("field-hdm")?.value || "").toLowerCase();
  const text = `${motif} ${hdm}`;

  let bilans = "NFS, plaquettes, VS/CRP, glycémie à jeun, ionogramme sanguin, urée/créatininémie, bilan hépatique (ASAT, ALAT, Gamma-GT), TSH/T3/T4, sérologie TPHA-VDRL, bandelette/ECBU.";
  let attendus = "Éliminer une pathologie organique, métabolique, infectieuse ou toxique pouvant mimer ou décompenser un trouble psychiatrique.";

  if (text.includes("alcool") || text.includes("éthyl") || text.includes("sevrage")) {
    bilans = "NFS (VGM), bilan hépatique (ASAT, ALAT, Gamma-GT, TP), ionogramme sanguin, magnésémie, phosphorémie, glycémie, vitamine B1 si disponible.";
    attendus = "Macrocytose ou élévation des Gamma-GT/ASAT en faveur d'une imprégnation éthylique chronique ; recherche de troubles hydro-électrolytiques ou hypoglycémie.";
  } else if (text.includes("crise") || text.includes("convuls") || text.includes("confusion") || text.includes("agitation")) {
    bilans = "Glycémie capillaire et veineuse, ionogramme sanguin (natrémie, calcémie), NFS, bilan rénal et hépatique, recherche de toxiques urinaires, EEG et TDM cérébral sans injection.";
    attendus = "Bilan normal en faveur d'un trouble psychiatrique aigu primaire, ou anomalie métabolique/lésionnelle/comitiale orientant vers une étiologie organique.";
  }

  if ($("field-paraclinique-demande")) $("field-paraclinique-demande").value = bilans;
  if ($("field-paraclinique-attendus")) $("field-paraclinique-attendus").value = attendus;
  showToast("Bilans paracliniques proposés");
}

export function generateDiagnosticHypothesesSection() {
  const motif = ($("field-motif")?.value || "trouble psychiatrique à préciser").trim();
  const hdm = ($("field-hdm")?.value || "").trim();
  const psySummary = collectPsyOMSummary();

  if ($("field-hypothese-diag") && !$("field-hypothese-diag").value.trim()) {
    $("field-hypothese-diag").value = `Hypothèse principale à discuter selon l'évolution et les explorations : trouble en lien avec "${motif}" (diagnostics différentiels : cause organique/toxique ou autre trouble psychiatrique).`;
  }

  if ($("field-hypothese-pour") && !$("field-hypothese-pour").value.trim()) {
    $("field-hypothese-pour").value = `En faveur de cette hypothèse, le tableau clinique associe le motif d'admission (${motif})${hdm ? `, une histoire de la maladie marquée par : ${hdm}` : ""}${psySummary ? `, ainsi que les éléments sémiologiques recueillis à l'examen initial (${psySummary.replace(/\n/g, " / ")})` : ""}.`;
  }

  if ($("field-hypothese-contre") && !$("field-hypothese-contre").value.trim()) {
    $("field-hypothese-contre").value = `À l'inverse, il convient de rester prudent tant que les explorations paracliniques complémentaires, l'anamnèse complète et l'évolution longitudinale ne sont pas consolidées. Une étiologie toxique, iatrogène, métabolique, infectieuse ou neurologique, de même qu'un diagnostic différentiel psychiatrique, ne peuvent être formellement écartés uniquement sur l'évaluation initiale.`;
  }

  showToast("Hypothèses diagnostiques générées");
}

function buildObservationFromFormOrPatient(fallbackPatient = null) {
  const nom = ($("field-nom")?.value || fallbackPatient?.nom || "").trim();
  const prenom = ($("field-prenom")?.value || fallbackPatient?.prenom || "").trim();
  const age = ($("field-age")?.value || fallbackPatient?.age || "").trim();
  const sexe = ($("field-sexe")?.value || fallbackPatient?.sexe || "").trim();
  const motif = ($("field-motif")?.value || fallbackPatient?.motif || "").trim();
  const bio = ($("field-biographie")?.value || fallbackPatient?.biographie || "").trim();
  const hdm = ($("field-hdm")?.value || fallbackPatient?.hdm || "").trim();
  const paraDem = ($("field-paraclinique-demande")?.value || fallbackPatient?.paracliniqueDemande || "").trim();
  const paraAtt = ($("field-paraclinique-attendus")?.value || fallbackPatient?.paracliniqueAttendus || "").trim();
  const phy = collectPhysicalExamSummary();
  const psy = collectPsyOMSummary();
  const trt = ($("field-traitement")?.value || fallbackPatient?.traitement || "").trim();
  const hypDiag = ($("field-hypothese-diag")?.value || fallbackPatient?.hypotheseDiag || "").trim();
  const hypPour = ($("field-hypothese-pour")?.value || fallbackPatient?.hypothesePour || "").trim();
  const hypContre = ($("field-hypothese-contre")?.value || fallbackPatient?.hypotheseContre || "").trim();
  const customExtraText = collectAllSectionsExtraFieldsText();

  const identiteLine = [
    `${nom} ${prenom}`.trim(),
    age,
    sexe ? `Sexe : ${sexe}` : "",
    $("field-etatcivil")?.value ? `État civil : ${$("field-etatcivil").value.trim()}` : "",
    $("field-profession")?.value ? `Profession : ${$("field-profession").value.trim()}` : "",
    $("field-origine")?.value ? `Originaire de : ${$("field-origine").value.trim()}` : ""
  ]
    .filter(Boolean)
    .join(" | ");

  return [
    "OBSERVATION MÉDICALE PSYCHIATRIQUE",
    "================================",
    identiteLine ? `IDENTITÉ : ${identiteLine}` : "",
    motif ? `\nMOTIF D'HOSPITALISATION :\n${motif}` : "",
    bio ? `\nBIOGRAPHIE :\n${bio}` : "",
    hdm ? `\nHISTOIRE DE LA MALADIE :\n${hdm}` : "",
    phy ? `\nEXAMEN PHYSIQUE :\n${phy}` : "",
    psy ? `\nEXAMEN PSYCHIATRIQUE INITIAL :\n${psy}` : "",
    paraDem || paraAtt ? `\nBILAN PARACLINIQUE :\n${[paraDem, paraAtt].filter(Boolean).join("\nRésultats attendus : ")}` : "",
    hypDiag || hypPour || hypContre
      ? `\nDISCUSSION DIAGNOSTIQUE :\n${[hypDiag, hypPour ? `Arguments pour : ${hypPour}` : "", hypContre ? `Arguments contre : ${hypContre}` : ""]
          .filter(Boolean)
          .join("\n")}`
      : "",
    customExtraText ? `\nCOMPLÉMENTS PERSONNALISÉS :\n${customExtraText}` : "",
    trt ? `\nTRAITEMENT / CONDUITE À TENIR :\n${trt}` : ""
  ]
    .filter(Boolean)
    .join("\n");
}

export function generateObservationText() {
  const text = buildObservationFromFormOrPatient();
  if ($("field-obs-medicale")) $("field-obs-medicale").value = text;
  showToast("Observation médicale générée");
}

export async function generateObservationWithAI() {
  const apiKey = ($("openrouter-api-key")?.value || "").trim();
  if (apiKey) localStorage.setItem(STORAGE_KEYS.apiKey, apiKey);

  const rawObs = buildObservationFromFormOrPatient();
  if (!apiKey) {
    if ($("field-obs-medicale")) $("field-obs-medicale").value = rawObs;
    showToast("Clé API absente : rédaction locale appliquée");
    return;
  }

  try {
    const modelSelection = ($("openrouter-model")?.value || "google|gemini-3.5-flash-lite").split("|");
    const provider = modelSelection[0];
    const model = modelSelection[1] || "gemini-3.5-flash-lite";
    const prompt = `Rédige cette observation psychiatrique de manière claire, structurée et professionnelle en français, sans inventer de données absentes :\n\n${rawObs}`;

    let resultText = "";
    if (provider === "google") {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        }
      );
      const data = await res.json();
      resultText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      const endpoint =
        provider === "groq"
          ? "https://api.groq.com/openai/v1/chat/completions"
          : provider === "mistral"
          ? "https://api.mistral.ai/v1/chat/completions"
          : "https://openrouter.ai/api/v1/chat/completions";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }]
        })
      });
      const data = await res.json();
      resultText = data?.choices?.[0]?.message?.content || "";
    }

    if (resultText && $("field-obs-medicale")) {
      $("field-obs-medicale").value = resultText.trim();
      showToast("Observation générée par l'IA");
    } else {
      if ($("field-obs-medicale")) $("field-obs-medicale").value = rawObs;
      showToast("Réponse IA vide : rédaction locale appliquée");
    }
  } catch {
    if ($("field-obs-medicale")) $("field-obs-medicale").value = rawObs;
    showToast("Erreur réseau IA : rédaction locale appliquée");
  }
}

export function copyObservationForAI() {
  const txt = ($("field-obs-medicale")?.value || "").trim() || buildObservationFromFormOrPatient();
  navigator.clipboard?.writeText(txt);
  showToast("Observation copiée pour l'IA");
}

export async function exportToWordDocx() {
  const text = ($("field-obs-medicale")?.value || "").trim() || buildObservationFromFormOrPatient();
  const nom = ($("field-nom")?.value || "Patient").trim() || "Patient";
  const prenom = ($("field-prenom")?.value || "").trim();
  const filename = `Observation_${nom}${prenom ? "_" + prenom : ""}.docx`;

  if (window.docx) {
    const { Document, Packer, Paragraph, TextRun } = window.docx;
    const paragraphs = text.split("\n").map(
      (line) =>
        new Paragraph({
          children: [new TextRun({ text: line, font: "Calibri", size: 22 })]
        })
    );
    const docWord = new Document({ sections: [{ children: paragraphs }] });
    const blob = await Packer.toBlob(docWord);
    window.saveAs?.(blob, filename);
    showToast("Export Word (.docx) généré");
  } else {
    const blob = new Blob([text], { type: "application/msword;charset=utf-8" });
    window.saveAs?.(blob, filename.replace(/\.docx$/, ".doc"));
    showToast("Document exporté");
  }
}

// ============================================================================
// 13. ÉVOLUTIONS JOURNALIÈRES & ONGLET PRÉSENTATION
// ============================================================================
export function toggleAutoPsyEvo(cb) {
  if (!cb?.checked) return;
  document.querySelectorAll(".evo-pres-chip, .evo-inst-chip, .evo-pens-chip, .evo-aff-chip").forEach((c) => {
    c.checked = true;
  });
}

export function toggleAutoPhyEvo(cb) {
  if (!cb?.checked) return;
  document.querySelectorAll(".evo-phy-chip").forEach((c) => {
    c.checked = true;
  });
}

export function generateEvolutionText() {
  const jour = ($("evo-jour-tag")?.value || "").trim() || "Évolution du jour";
  const resume = ($("evo-resume-text")?.value || "").trim();
  const psy = [
    ...getCheckedValues(".evo-pres-chip"),
    $("evo-pres-free")?.value.trim(),
    ...getCheckedValues(".evo-inst-chip"),
    $("evo-inst-free")?.value.trim(),
    ...getCheckedValues(".evo-pens-chip"),
    $("evo-pens-free")?.value.trim(),
    ...getCheckedValues(".evo-aff-chip"),
    $("evo-aff-free")?.value.trim()
  ]
    .filter(Boolean)
    .join(" ; ");
  const phy = [...getCheckedValues(".evo-phy-chip"), $("evo-phy-free")?.value.trim()].filter(Boolean).join(" ; ");
  const cat = ($("evo-cat-text")?.value || "").trim();

  const text = [
    `${jour} (${new Date().toLocaleDateString("fr-FR")}) :`,
    resume ? `Résumé : ${resume}` : "",
    psy ? `Examen psychiatrique : ${psy}.` : "",
    phy ? `Examen physique : ${phy}.` : "",
    cat ? `Conduite à tenir : ${cat}` : ""
  ]
    .filter(Boolean)
    .join("\n");

  if ($("evo-presentation-text")) $("evo-presentation-text").value = text;
  return text;
}

export async function generateEvolutionWithAI() {
  generateEvolutionText();
  showToast("Synthèse d'évolution actualisée");
}

export async function addEvolutionEntry() {
  const patient = state.patients.find((p) => p.id === state.currentPatientId);
  if (!patient) {
    showToast("Enregistrez d'abord le dossier patient");
    return;
  }

  const presentation = ($("evo-presentation-text")?.value || "").trim() || generateEvolutionText();
  const entry = {
    id: "evo-" + Date.now(),
    dateKey: getTodayDateKey(0),
    date: new Date().toLocaleDateString("fr-FR"),
    jour: ($("evo-jour-tag")?.value || "").trim() || `J${(patient.evolutions || []).length + 1}`,
    resume: ($("evo-resume-text")?.value || "").trim(),
    presentation,
    cat: ($("evo-cat-text")?.value || "").trim()
  };

  patient.evolutions = patient.evolutions || [];
  patient.evolutions.push(entry);

  state.rooms.forEach((r) => {
    (r.beds || []).forEach((b) => {
      if (
        (r.name || "").trim().toLowerCase() === (patient.salle || "").trim().toLowerCase() &&
        (b.name || "").trim().toLowerCase() === (patient.lit || "").trim().toLowerCase()
      ) {
        b.validatedDate = entry.dateKey;
      }
    });
  });

  if ($("evo-count")) $("evo-count").textContent = String(patient.evolutions.length);
  saveLocalState();
  await syncPatientToCloud(patient);
  renderEvolutionsList();
  renderRoomsView();
  showToast("Évolution journalière enregistrée");
}

export function copyEvolutionForAI() {
  const txt = ($("evo-presentation-text")?.value || "").trim() || generateEvolutionText();
  navigator.clipboard?.writeText(txt);
  showToast("Évolution copiée pour l'IA");
}

function renderEvolutionsList() {
  const container = $("evo-history-list");
  const patient = state.patients.find((p) => p.id === state.currentPatientId);
  if (!container || !patient) return;

  const evos = [...(patient.evolutions || [])].reverse();
  container.innerHTML = evos.length
    ? evos
        .map(
          (ev) => `
        <div class="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm text-xs space-y-1">
          <div class="flex items-center justify-between font-bold text-slate-800">
            <span>${escapeHtml(ev.jour || "Évolution")} — ${escapeHtml(ev.date || "")}</span>
            <span class="text-medical-700">${escapeHtml(ev.resume || "")}</span>
          </div>
          <div class="whitespace-pre-line font-mono text-[11px] text-slate-700">${escapeHtml(ev.presentation || "")}</div>
          ${ev.cat ? `<div class="text-emerald-800 font-semibold">CAT : ${escapeHtml(ev.cat)}</div>` : ""}
        </div>
      `
        )
        .join("")
    : `<div class="text-center text-xs text-slate-400 py-4">Aucune évolution enregistrée pour ce patient.</div>`;
}

export function extendEvolutionHistory(days = 7) {
  state.evolutionDaysOffset += days;
  refreshPresentationTab();
}

export function jumpToTodayEvolution() {
  state.evolutionDaysOffset = 0;
  state.selectedEvoDateKey = getTodayDateKey(0);
  refreshPresentationTab();
}

export function selectPresentationEvoDate(dateKey) {
  state.selectedEvoDateKey = dateKey;
  refreshPresentationTab();
}

export function refreshPresentationTab() {
  const patient = state.patients.find((p) => p.id === state.currentPatientId);
  if (!patient) return;

  const fullName = `${patient.nom || ""} ${patient.prenom || ""}`.trim() || "Patient";
  if ($("pres-patient-title")) $("pres-patient-title").textContent = `${fullName} (${patient.age || "?"}, ${patient.sexe || "?"})`;
  if ($("pres-patient-meta")) $("pres-patient-meta").textContent = `${patient.motif || "Observation"} • ${[patient.salle, patient.lit].filter(Boolean).join(" ")}`;

  const obsText = ($("field-obs-medicale")?.value || "").trim() || patient.observationMedicale || buildObservationFromFormOrPatient(patient);
  if ($("pres-obs-output")) $("pres-obs-output").textContent = obsText;

  const evos = patient.evolutions || [];
  const totalDays = 7 + state.evolutionDaysOffset;
  const dateKeys = [];
  for (let i = totalDays - 1; i >= 0; i--) {
    dateKeys.push(getTodayDateKey(-i));
  }

  if (!state.selectedEvoDateKey) state.selectedEvoDateKey = getTodayDateKey(0);

  const datesBar = $("evo-dates-bar");
  if (datesBar) {
    datesBar.innerHTML = dateKeys
      .map((dk) => {
        const hasEvo = evos.some((e) => e.dateKey === dk);
        const active = dk === state.selectedEvoDateKey;
        return `
          <button type="button" onclick="selectPresentationEvoDate('${dk}')"
            class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 border ${
              active
                ? "bg-sky-600 text-white border-sky-600"
                : hasEvo
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-slate-50 text-slate-500 border-slate-200"
            }">
            ${escapeHtml(formatDateFr(dk))}
          </button>
        `;
      })
      .join("");
  }

  const matchingEvos = evos.filter((e) => e.dateKey === state.selectedEvoDateKey);
  const evoText = matchingEvos.length
    ? matchingEvos.map((e) => e.presentation).join("\n\n")
    : evos.length
    ? evos[evos.length - 1].presentation
    : "Aucune évolution enregistrée pour cette date.";

  if ($("pres-evo-output")) $("pres-evo-output").textContent = evoText;
}

export function copyElementText(elementId) {
  const txt = $(elementId)?.textContent || "";
  navigator.clipboard?.writeText(txt);
  showToast("Texte copié");
}

export function copyPresentationFull() {
  const obs = $("pres-obs-output")?.textContent || "";
  const evo = $("pres-evo-output")?.textContent || "";
  navigator.clipboard?.writeText(`${obs}\n\n--- ÉVOLUTION ---\n${evo}`);
  showToast("Présentation complète copiée");
}

// ============================================================================
// 14. INITIALISATION GLOBALE & EXPOSITION SUR WINDOW
// ============================================================================
function renderAll() {
  renderRoomsView();
  renderPatientsList();
}

const windowExports = {
  handleLogin,
  handleSignUp,
  handlePasswordReset,
  bypassAuth,
  handleLogout,
  openAccountModal,
  closeAccountModal,
  handleUpdateDisplayName,
  handleUpdateRecoveryEmail,
  handleSendResetForCurrentUser,
  handleChangePassword,
  saveUserTemplateFromUI,
  editUserTemplate,
  deleteUserTemplate,
  resetAccountTemplates,
  loadCurrentFormAsNewTemplate,
  applySelectedUserTemplate,
  openGroupsModal,
  closeGroupsModal,
  toggleThemeMode,
  switchView,
  switchFormTab,
  setRoomFilter,
  createRoomFromUI,
  addBedToRoomFromUI,
  addQuickNumberedBeds,
  selectRoomBed,
  prefillExistingPatientForBed,
  saveBedDraftPatient,
  openFullFormForSelectedBed,
  openFreeBedPresentation,
  saveRoomBedFromPanel,
  goToEvolutionEntryForSelectedBed,
  jumpToEditorTemplate,
  openRoomPresentation,
  copyRoomObservationAtoZ,
  exportRoomObservationWord,
  startNewPatient,
  openPatientEditor,
  saveCurrentPatient,
  deletePatientById,
  renderPatientsList,
  openRecordsManager,
  closeRecordsManager,
  startEditEvolution,
  cancelEditEvolution,
  saveEditedEvolution,
  deleteEvolutionAt,
  toggleGynecoBlock,
  toggleToxDetails,
  checkToxNone,
  checkPsyNone,
  checkMedNone,
  addGynecoTag,
  fillBioSectionField,
  validateBioSectionToGlobal,
  validateAllBioSectionsToGlobal,
  addTag,
  addOmTag,
  toggleAutoPsyOM,
  suggestParacliniqueFromCourses,
  generateDiagnosticHypothesesSection,
  generateObservationText,
  generateObservationWithAI,
  copyObservationForAI,
  exportToWordDocx,
  toggleAutoPsyEvo,
  toggleAutoPhyEvo,
  generateEvolutionText,
  generateEvolutionWithAI,
  addEvolutionEntry,
  copyEvolutionForAI,
  extendEvolutionHistory,
  jumpToTodayEvolution,
  selectPresentationEvoDate,
  refreshPresentationTab,
  copyElementText,
  copyPresentationFull,
  toggleMessengerBubble,
  toggleMessengerWindow,
  sendMessengerMessage
};

Object.assign(window, windowExports);

function bootstrapMedObs() {
  loadLocalState();

  initMessenger({
    db,
    getUser: () => state.user,
    isOffline: () => state.isOfflineMode,
    showToast
  });

  $("openrouter-model")?.addEventListener("change", (e) => {
    localStorage.setItem(STORAGE_KEYS.apiModel, e.target.value);
  });

  if (firebaseReady && auth) {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        let mat = "";
        if (db) {
          try {
            const snap = await getDoc(doc(db, "users", user.uid));
            if (snap.exists()) mat = snap.data().matricule || "";
          } catch {}
        }
        await enterApp({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || mat,
          matricule: mat
        }, false);
      }
    });
  } else {
    const localSess = localStorage.getItem(STORAGE_KEYS.localSession);
    if (localSess) {
      try {
        const parsed = JSON.parse(localSess);
        enterApp({
          uid: "local-user",
          email: parsed.email || "local@medobs.app",
          matricule: parsed.matricule || "",
          displayName: parsed.matricule || "Mode Local"
        }, true);
      } catch {}
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrapMedObs);
} else {
  bootstrapMedObs();
}
```[cite: 9]

Remplacez `js/messenger.js` et `js/app.js` par ces deux versions, puis poussez sur votre dépôt / Vercel. Si vous utilisez Firebase en ligne et que `window.MEDOBS_FIREBASE_CONFIG` n'est pas encore injecté dans `index.html`, la connexion basculera proprement en mode local sans bloquer l'interface.
