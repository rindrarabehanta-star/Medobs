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
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normMat(v) {
  return String(v || "").trim().toUpperCase().replace(/\s+/g, "");
}

function getMe() {
  const u = msgState.getUser() || {};
  const uid = u.uid || "local-user";
  return {
    uid,
    name: u.displayName || u.matricule || u.email || (uid === "local-user" ? "Mode Local" : "Clinicien"),
    matricule: normMat(u.matricule || ""),
    email: String(u.email || "").trim().toLowerCase()
  };
}

function canUseCloud() {
  const me = getMe();
  return Boolean(msgState.db && !msgState.isOffline() && me.uid && me.uid !== "local-user");
}

function isMessengerOpen() {
  const win = document.getElementById("messenger-window");
  return Boolean(win && !win.classList.contains("hidden"));
}

function loadLocalData() {
  try {
    const parsedConvs = JSON.parse(localStorage.getItem(LOCAL_CONV_KEY) || "[]");
    const parsedReads = JSON.parse(localStorage.getItem(LOCAL_READ_KEY) || "{}");
    msgState.conversations = Array.isArray(parsedConvs) ? parsedConvs : [];
    msgState.readMap = parsedReads && typeof parsedReads === "object" ? parsedReads : {};
  } catch {
    msgState.conversations = [];
    msgState.readMap = {};
  }
}

function saveLocalConversations() {
  try {
    localStorage.setItem(LOCAL_CONV_KEY, JSON.stringify(msgState.conversations));
  } catch (err) {
    console.warn("Sauvegarde locale conversations impossible :", err);
  }
}

function saveReadMap() {
  try {
    localStorage.setItem(LOCAL_READ_KEY, JSON.stringify(msgState.readMap));
  } catch (err) {
    console.warn("Sauvegarde locale readMap impossible :", err);
  }
}

function getLocalMessages(convId) {
  try {
    const list = JSON.parse(localStorage.getItem(LOCAL_MSGS_PREFIX + convId) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveLocalMessages(convId, list) {
  try {
    localStorage.setItem(LOCAL_MSGS_PREFIX + convId, JSON.stringify(list));
  } catch (err) {
    console.warn("Sauvegarde locale messages impossible :", err);
  }
}

function detachSubscriptions() {
  if (typeof msgState.unsubConvs === "function") {
    msgState.unsubConvs();
    msgState.unsubConvs = null;
  }
  if (typeof msgState.unsubMsgs === "function") {
    msgState.unsubMsgs();
    msgState.unsubMsgs = null;
  }
}

// ============================================================================
// 1. INITIALISATION & SYNCHRONISATION DES CONVERSATIONS
// ============================================================================
export function initMessenger({ db, getUser, isOffline, showToast }) {
  msgState.db = db || null;
  msgState.getUser = getUser || (() => null);
  msgState.isOffline = isOffline || (() => !msgState.db);
  msgState.toast = showToast || ((m) => console.log(m));

  loadLocalData();
  buildMessengerShellUI();
  bindMessengerUserSession();
}

export function bindMessengerUserSession() {
  detachSubscriptions();

  const me = getMe();
  const user = msgState.getUser();

  if (!user) {
    msgState.activeConvId = null;
    renderConversationsList();
    renderActiveHeader();
    updateUnreadBadge();
    return;
  }

  if (!canUseCloud()) {
    ensureDefaultLocalGeneral();
    renderConversationsList();
    updateUnreadBadge();
    if (msgState.activeConvId) {
      renderActiveHeader();
      subscribeToConversationMessages(msgState.activeConvId);
    }
    return;
  }

  const q = query(
    collection(msgState.db, "conversations"),
    where("memberUids", "array-contains", me.uid)
  );

  msgState.unsubConvs = onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.lastMessageAtMs || 0) - (a.lastMessageAtMs || 0));
      msgState.conversations = list;
      saveLocalConversations();
      syncLegacyGroupSelects();
      renderConversationsList();
      updateUnreadBadge();

      if (msgState.activeConvId) {
        const stillExists = msgState.conversations.some((c) => c.id === msgState.activeConvId);
        if (stillExists) {
          renderActiveHeader();
        } else {
          backToConversationsList();
        }
      }
    },
    (err) => {
      console.warn("Erreur écoute conversations Firestore :", err);
      renderConversationsList();
      updateUnreadBadge();
    }
  );
}

function ensureDefaultLocalGeneral() {
  const me = getMe();
  const existing = msgState.conversations.find((c) => c.id === "global");
  if (!existing) {
    msgState.conversations.unshift({
      id: "global",
      type: "group",
      name: "Général — Garde & Service",
      memberUids: [me.uid],
      membersMeta: [me],
      adminUids: [me.uid],
      lastMessageText: "Canal général du service",
      lastMessageSender: me.name,
      lastMessageAtMs: Date.now()
    });
    saveLocalConversations();
  } else if (!Array.isArray(existing.memberUids)) {
    existing.memberUids = [me.uid];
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
      groups.map((g) => `<option value="${esc(g.id)}">${esc(g.name || "Groupe")}</option>`).join("");
    if (cur && groups.some((g) => g.id === cur)) {
      fieldSel.value = cur;
    }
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

  const mat = normMat(raw);
  const email = raw.toLowerCase();

  if (!canUseCloud()) {
    const slug = (mat || raw).toLowerCase().replace(/[^a-z0-9]/g, "") || "membre";
    return {
      uid: "local_" + slug,
      name: raw,
      matricule: mat,
      email: email.includes("@") ? email : `${slug}@medobs.local`
    };
  }

  try {
    if (mat) {
      const snapMat = await getDocs(query(collection(msgState.db, "users"), where("matricule", "==", mat)));
      if (!snapMat.empty) {
        const d = snapMat.docs[0].data();
        return {
          uid: d.uid || snapMat.docs[0].id,
          name: d.displayName || d.matricule || d.email || raw,
          matricule: normMat(d.matricule || mat),
          email: String(d.email || d.backupEmail || "").toLowerCase()
        };
      }
    }

    if (email.includes("@")) {
      let snapEmail = await getDocs(query(collection(msgState.db, "users"), where("email", "==", email)));
      if (snapEmail.empty) {
        snapEmail = await getDocs(query(collection(msgState.db, "users"), where("backupEmail", "==", email)));
      }
      if (!snapEmail.empty) {
        const d = snapEmail.docs[0].data();
        return {
          uid: d.uid || snapEmail.docs[0].id,
          name: d.displayName || d.matricule || d.email || raw,
          matricule: normMat(d.matricule || ""),
          email: String(d.email || email).toLowerCase()
        };
      }
    }
  } catch (err) {
    console.warn("Recherche utilisateur impossible :", err);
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
    if (input) input.value = "";
    closeNewConversationModal();
    openConversation(convId);
    return;
  }

  const nowMs = Date.now();
  const convPayload = {
    id: convId,
    type: "dm",
    name: "",
    memberUids: pair,
    membersMeta: [me, target],
    adminUids: pair,
    lastMessageText: "Nouvelle discussion privée",
    lastMessageSender: me.name,
    lastMessageAtMs: nowMs,
    createdAtMs: nowMs
  };

  if (canUseCloud()) {
    try {
      await setDoc(doc(msgState.db, "conversations", convId), convPayload, { merge: true });
    } catch (err) {
      console.warn("Création DM Firestore impossible :", err);
      msgState.toast("Erreur lors de la création de la discussion");
      return;
    }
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

  const nowMs = Date.now();
  const convId = "grp_" + nowMs + "_" + Math.random().toString(36).slice(2, 6);
  const convPayload = {
    id: convId,
    type: "group",
    name,
    memberUids,
    membersMeta,
    adminUids: [me.uid],
    lastMessageText: `${me.name} a créé le groupe`,
    lastMessageSender: me.name,
    lastMessageAtMs: nowMs,
    createdAtMs: nowMs
  };

  if (canUseCloud()) {
    try {
      await setDoc(doc(msgState.db, "conversations", convId), convPayload);
    } catch (err) {
      console.warn("Création groupe Firestore impossible :", err);
      msgState.toast("Erreur lors de la création du groupe");
      return;
    }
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

  if (canUseCloud()) {
    try {
      await updateDoc(doc(msgState.db, "conversations", conv.id), {
        memberUids: arrayUnion(found.uid),
        membersMeta: arrayUnion(found)
      });
    } catch (err) {
      console.warn("Ajout membre impossible :", err);
      msgState.toast("Impossible d'ajouter ce membre");
      return;
    }
  } else {
    conv.memberUids = [...(conv.memberUids || []), found.uid];
    conv.membersMeta = [...(conv.membersMeta || []), found];
    saveLocalConversations();
    renderActiveHeader();
    if (document.getElementById("msg-group-drawer") && !document.getElementById("msg-group-drawer").classList.contains("hidden")) {
      toggleGroupInfoDrawer(true);
    }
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

  const targetMeta = (conv.membersMeta || []).find((m) => m.uid === targetUid);
  const updatedMeta = (conv.membersMeta || []).filter((m) => m.uid !== targetUid);
  const updatedUids = (conv.memberUids || []).filter((uid) => uid !== targetUid);

  if (canUseCloud()) {
    try {
      if (updatedUids.length === 0) {
        await deleteDoc(doc(msgState.db, "conversations", conv.id));
      } else {
        const updatePayload = {
          memberUids: updatedUids,
          adminUids: arrayRemove(targetUid)
        };
        if (targetMeta) {
          updatePayload.membersMeta = arrayRemove(targetMeta);
        } else {
          updatePayload.membersMeta = updatedMeta;
        }
        await updateDoc(doc(msgState.db, "conversations", conv.id), updatePayload);
      }
    } catch (err) {
      console.warn("Retrait membre impossible :", err);
      msgState.toast("Impossible de retirer ce membre");
      return;
    }
  } else {
    conv.memberUids = updatedUids;
    conv.membersMeta = updatedMeta;
    saveLocalConversations();
  }

  if (targetUid === me.uid) {
    toggleGroupInfoDrawer(false);
    backToConversationsList();
    msgState.toast("Vous avez quitté le groupe");
  } else {
    renderActiveHeader();
    toggleGroupInfoDrawer(true);
    msgState.toast("Membre retiré");
  }
}

export async function renameActiveGroup() {
  const conv = getActiveConversation();
  if (!conv || conv.type !== "group") return;
  const nextName = prompt("Nouveau nom du groupe :", conv.name);
  if (!nextName || !nextName.trim()) return;

  const cleanName = nextName.trim();
  if (canUseCloud()) {
    try {
      await updateDoc(doc(msgState.db, "conversations", conv.id), { name: cleanName });
    } catch (err) {
      console.warn("Renommage groupe impossible :", err);
      msgState.toast("Erreur lors du renommage");
      return;
    }
  } else {
    conv.name = cleanName;
    saveLocalConversations();
    syncLegacyGroupSelects();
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

function markConversationRead(convId, atMs = Date.now()) {
  if (!convId) return;
  msgState.readMap[convId] = Math.max(msgState.readMap[convId] || 0, atMs);
  saveReadMap();
  updateUnreadBadge();
}

export function openConversation(convId) {
  if (!convId) return;
  msgState.activeConvId = convId;
  markConversationRead(convId, Date.now());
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
  renderActiveHeader();
  renderConversationsList();
}

function subscribeToConversationMessages(convId) {
  const box = document.getElementById("messenger-messages");
  if (!box) return;

  if (typeof msgState.unsubMsgs === "function") {
    msgState.unsubMsgs();
    msgState.unsubMsgs = null;
  }

  if (!canUseCloud()) {
    renderMessagesStream(getLocalMessages(convId));
    return;
  }

  const q = query(
    collection(msgState.db, "conversations", convId, "messages"),
    orderBy("createdAtMs", "asc"),
    limit(120)
  );

  msgState.unsubMsgs = onSnapshot(
    q,
    (snap) => {
      const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (msgState.activeConvId === convId && isMessengerOpen()) {
        markConversationRead(convId, Date.now());
      }
      renderMessagesStream(msgs);
    },
    (err) => {
      console.warn("Erreur écoute messages Firestore :", err);
      renderMessagesStream(getLocalMessages(convId));
    }
  );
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
    ? `Fiche patient : ${customAttachment.patientName}`
    : text;

  if (canUseCloud()) {
    try {
      await addDoc(collection(msgState.db, "conversations", conv.id, "messages"), {
        ...msgObj,
        createdAt: serverTimestamp()
      });
      await updateDoc(doc(msgState.db, "conversations", conv.id), {
        lastMessageText: previewText,
        lastMessageSender: me.name,
        lastMessageAtMs: nowMs
      });
    } catch (err) {
      console.warn("Envoi message Firestore impossible :", err);
      msgState.toast("Erreur lors de l'envoi du message");
      return;
    }
  } else {
    const list = getLocalMessages(conv.id);
    list.push({ id: "m_" + nowMs, ...msgObj });
    saveLocalMessages(conv.id, list);
    conv.lastMessageText = previewText;
    conv.lastMessageSender = me.name;
    conv.lastMessageAtMs = nowMs;
    msgState.conversations.sort((a, b) => (b.lastMessageAtMs || 0) - (a.lastMessageAtMs || 0));
    saveLocalConversations();
    renderConversationsList();
    renderMessagesStream(list);
  }

  markConversationRead(conv.id, nowMs + 10);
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

    <div class="flex-1 flex min-h-0 overflow-hidden">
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

        <div id="msg-group-drawer" class="hidden bg-slate-50 border-b border-slate-200 p-2.5 text-xs space-y-2 shrink-0 max-h-40 overflow-y-auto"></div>

        <div id="messenger-messages" class="flex-1 p-3 overflow-y-auto space-y-2 bg-slate-50 text-xs">
          <div class="text-center text-slate-400 text-[11px] py-8">Choisissez un contact ou un groupe à gauche pour discuter.</div>
        </div>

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
    document.getElementById("msg-group-drawer")?.classList.add("hidden");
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
    if (msgState.activeConvId) {
      markConversationRead(msgState.activeConvId, Date.now());
      renderConversationsList();
    } else if (msgState.conversations[0] && window.innerWidth >= 640) {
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
