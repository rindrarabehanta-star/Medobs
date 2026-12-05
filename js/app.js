// js/app.js — MedObs (Interface conservée, connecté à firebase-auth.js)
import {
  auth,
  db,
  getCurrentAuthorLabel,
  getActiveUserId,
  updateAccountHeaderUI,
  openAccountModal,
  closeAccountModal,
  bypassAuth,
  handleLogin,
  handleSignUp,
  handlePasswordReset,
  handleLogout
} from "./firebase-auth.js";

import {
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const STORAGE_KEYS = {
  patients: "medobs_patients_local",
  rooms: "medobs_rooms_catalog",
  groups: "medobs_groups_local",
  theme: "medobs_theme_v2",
  apiKey: "medobs_api_key_v2",
  apiModel: "medobs_api_model_v2"
};

const state = {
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
  unsubscribeMessages: null,
  editingEvoIndex: null,
  managerPatientId: null
};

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
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "short" });
}

function getCheckedValues(selector) {
  return Array.from(document.querySelectorAll(selector))
    .filter((el) => el.checked)
    .map((el) => el.value.trim())
    .filter(Boolean);
}

function getCurrentAccountKey() {
  return auth?.currentUser?.uid || "local_user";
}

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
      { id: "room_a", name: "Salle A", beds: ["Lit 1", "Lit 2", "Lit 3", "Lit 4"].map((n, i) => ({ id: `lit-a-${i + 1}`, name: n, validatedDate: null })) },
      { id: "room_b", name: "Salle B", beds: ["Lit 1", "Lit 2", "Lit 3", "Lit 4"].map((n, i) => ({ id: `lit-b-${i + 1}`, name: n, validatedDate: null })) }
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

  applyThemeMode(localStorage.getItem(STORAGE_KEYS.theme) || "light");
  loadUserTemplatesFromLocal();
  loadAllSectionsCustomizationLocal();
}

function saveLocalState() {
  localStorage.setItem(STORAGE_KEYS.patients, JSON.stringify(state.patients));
  localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(state.rooms));
  localStorage.setItem(STORAGE_KEYS.groups, JSON.stringify(state.groups));
  window.patients = state.patients;
  window.groups = state.groups;
}

export function toggleThemeMode() {
  applyThemeMode(document.documentElement.classList.contains("dark") ? "light" : "dark");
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

function getLocalTemplatesKey(uid = getCurrentAccountKey()) {
  return `medobs_user_templates_${uid}`;
}

function loadUserTemplatesFromLocal() {
  try {
    state.userTemplates = JSON.parse(localStorage.getItem(getLocalTemplatesKey()) || "[]");
  } catch {
    state.userTemplates = [];
  }
  renderUserTemplatesUI();
}

function saveUserTemplatesToLocal() {
  localStorage.setItem(getLocalTemplatesKey(), JSON.stringify(state.userTemplates || []));
}

export async function saveUserTemplateFromUI() {
  const uid = getCurrentAccountKey();
  const editId = ($("tpl-edit-id")?.value || "").trim();
  const name = ($("tpl-name-input")?.value || "").trim();
  const category = $("tpl-category-input")?.value || "obs";
  const content = ($("tpl-content-input")?.value || "").trim();
  if (!name || !content) return showToast("Indiquez un nom et un contenu");

  const tpl = { id: editId || `tpl-${uid}-${Date.now()}`, ownerUid: uid, name, category, content, updatedAt: new Date().toISOString() };
  const idx = state.userTemplates.findIndex((t) => t.id === tpl.id);
  if (idx >= 0) state.userTemplates[idx] = tpl;
  else state.userTemplates.unshift(tpl);

  saveUserTemplatesToLocal();
  renderUserTemplatesUI();
  resetTemplateEditor();
  if (db && auth?.currentUser) {
    try { await setDoc(doc(db, "user_templates", tpl.id), tpl, { merge: true }); } catch {}
  }
  showToast(`Modèle "${name}" enregistré`);
}

export function editUserTemplate(id) {
  const tpl = state.userTemplates.find((t) => t.id === id);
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
  if (!currentObs) return showToast("Aucune observation à copier");
  resetTemplateEditor();
  if ($("tpl-content-input")) $("tpl-content-input").value = currentObs;
  showToast("Observation copiée dans l'éditeur");
}

export async function deleteUserTemplate(id) {
  state.userTemplates = state.userTemplates.filter((t) => t.id !== id);
  saveUserTemplatesToLocal();
  renderUserTemplatesUI();
  if (db && auth?.currentUser) {
    try { await deleteDoc(doc(db, "user_templates", id)); } catch {}
  }
  showToast("Modèle supprimé");
}

export async function resetAccountTemplates() {
  if (db && auth?.currentUser) {
    for (const tpl of state.userTemplates) {
      if (tpl?.id) try { await deleteDoc(doc(db, "user_templates", tpl.id)); } catch {}
    }
  }
  state.userTemplates = [];
  saveUserTemplatesToLocal();
  resetTemplateEditor();
  renderUserTemplatesUI();
  showToast("Modèles réinitialisés");
}

export function applySelectedUserTemplate(targetId = "field-obs-medicale") {
  const tpl = state.userTemplates.find((t) => t.id === $("user-template-select")?.value);
  const target = $(targetId);
  if (!tpl || !target) return showToast("Sélectionnez un modèle");
  target.value = target.value.trim() ? `${target.value.trim()}\n\n${tpl.content}` : tpl.content;
  showToast(`Modèle "${tpl.name}" inséré`);
}

function renderUserTemplatesUI() {
  if ($("user-templates-count")) $("user-templates-count").textContent = `${state.userTemplates.length} modèle(s)`;
  const select = $("user-template-select");
  if (select) {
    select.innerHTML = `<option value="">-- Choisir un modèle enregistré --</option>` +
      state.userTemplates.map((t) => `<option value="${escapeHtml(t.id)}">[${escapeHtml((t.category || "obs").toUpperCase())}] ${escapeHtml(t.name)}</option>`).join("");
  }
  const list = $("user-templates-list");
  if (!list) return;
  list.innerHTML = state.userTemplates.length
    ? state.userTemplates.map((t) => `
        <div class="p-2 rounded-lg bg-slate-50 border flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="font-bold text-slate-800 truncate">${escapeHtml(t.name)}</div>
            <div class="text-[11px] text-slate-500 truncate">${escapeHtml(t.content || "")}</div>
          </div>
          <div class="flex gap-1 shrink-0">
            <button type="button" onclick="editUserTemplate('${escapeHtml(t.id)}')" class="px-2 py-1 bg-amber-100 text-amber-900 rounded font-bold text-[11px]">Modifier</button>
            <button type="button" onclick="deleteUserTemplate('${escapeHtml(t.id)}')" class="px-2 py-1 bg-rose-100 text-rose-800 rounded font-bold text-[11px]">Suppr.</button>
          </div>
        </div>
      `).join("")
    : `<div class="text-slate-400 text-[11px] py-2">Aucun modèle enregistré pour ce compte.</div>`;
}

function loadAllSectionsCustomizationLocal() {
  try {
    state.sectionsCustom = JSON.parse(localStorage.getItem(`medobs_sections_custom_${getCurrentAccountKey()}`) || "{}");
  } catch {
    state.sectionsCustom = {};
  }
}

async function syncPatientToCloud(patient) {
  if (!db) return;
  const uid = getActiveUserId();
  if (uid === "local_user") return;
  try {
    await setDoc(doc(db, "patients_medobs", String(patient.id)), {
      ...patient,
      ownerId: uid,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    console.warn("Erreur synchro Firestore :", err);
  }
}

export function switchView(viewName) {
  $("view-rooms")?.classList.toggle("hidden", viewName !== "rooms");
  $("view-list")?.classList.toggle("hidden", viewName !== "list");
  $("view-form")?.classList.toggle("hidden", viewName !== "form");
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
    const active = t === tabName;
    btn?.classList.toggle("bg-white", active);
    btn?.classList.toggle("text-medical-700", active);
    btn?.classList.toggle("shadow", active);
  });
  if (tabName === "evo") renderEvolutionsList();
  if (tabName === "presentation") refreshPresentationTab();
}

export function setRoomFilter(filter) {
  state.roomFilter = filter;
  ["all", "pending", "done"].forEach((f) => {
    $(`rflt-${f}`)?.classList.toggle("ring-2", f === filter);
  });
  renderRoomsView();
}

function refreshRoomSelects() {
  const select = $("bed-target-room-select");
  if (!select) return;
  select.innerHTML = state.rooms.map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`).join("");
  if (state.selectedRoomId) select.value = state.selectedRoomId;
}

export function createRoomFromUI() {
  const name = ($("new-room-name-input")?.value || "").trim();
  if (!name) return showToast("Entrez un nom de salle");
  const id = "room_" + Date.now();
  const bed = { id: "bed_" + (Date.now() + 1), name: "Lit 1", validatedDate: null };
  state.rooms.push({ id, name, beds: [bed] });
  state.selectedRoomId = id;
  state.selectedBedId = bed.id;
  $("new-room-name-input").value = "";
  saveLocalState();
  renderRoomsView();
  showToast(`Salle "${name}" ajoutée`);
}

export function addBedToRoomFromUI() {
  const room = state.rooms.find((r) => r.id === ($("bed-target-room-select")?.value || state.selectedRoomId));
  if (!room) return;
  const bedName = ($("new-bed-name-input")?.value || "").trim() || `Lit ${room.beds.length + 1}`;
  const bed = { id: "bed_" + Date.now(), name: bedName, validatedDate: null };
  room.beds.push(bed);
  state.selectedRoomId = room.id;
  state.selectedBedId = bed.id;
  if ($("new-bed-name-input")) $("new-bed-name-input").value = "";
  saveLocalState();
  renderRoomsView();
  showToast(`${bedName} ajouté dans ${room.name}`);
}

export function addQuickNumberedBeds() {
  const room = state.rooms.find((r) => r.id === ($("bed-target-room-select")?.value || state.selectedRoomId));
  if (!room) return;
  for (let i = 1; i <= 5; i++) {
    const label = `Lit ${i}`;
    if (!room.beds.some((b) => b.name.toLowerCase() === label.toLowerCase())) {
      room.beds.push({ id: `bed_${Date.now()}_${i}`, name: label, validatedDate: null });
    }
  }
  state.selectedRoomId = room.id;
  state.selectedBedId = room.beds[0]?.id || null;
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
    (p) => (p.salle || "").trim().toLowerCase() === (roomName || "").trim().toLowerCase() &&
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

  container.innerHTML = state.rooms.map((room) => {
    const bedsHtml = (room.beds || []).map((bed) => {
      totalBeds++;
      const patient = getPatientForBed(room.name, bed.name);
      const isValidated = bed.validatedDate === todayKey || (patient?.evolutions || []).some((e) => e.dateKey === todayKey);
      if (isValidated) validatedBeds++;
      if (state.roomFilter === "pending" && isValidated) return "";
      if (state.roomFilter === "done" && !isValidated) return "";
      const blob = `${room.name} ${bed.name} ${patient ? `${patient.nom || ""} ${patient.prenom || ""} ${patient.motif || ""}` : "libre"}`.toLowerCase();
      if (search && !blob.includes(search)) return "";
      const active = state.selectedRoomId === room.id && state.selectedBedId === bed.id;

      return `
        <button type="button" onclick="selectRoomBed('${escapeJsArg(room.id)}', '${escapeJsArg(bed.id)}')"
          class="w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
            active ? "bg-sky-50 border-medical-500 ring-2 ring-medical-500/30" : "bg-slate-50 hover:bg-white border-slate-200"
          }">
          <div class="min-w-0">
            <div class="font-bold text-xs text-slate-800"><i class="fa-solid fa-bed text-medical-600 mr-1"></i>${escapeHtml(bed.name)}</div>
            <div class="text-[11px] text-slate-600 truncate mt-0.5">
              ${patient ? `${escapeHtml(patient.nom || "")} ${escapeHtml(patient.prenom || "")}`.trim() || "Patient" : "<span class='italic text-slate-400'>Lit libre</span>"}
            </div>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${isValidated ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}">
            ${isValidated ? "Validé" : "À faire"}
          </span>
        </button>`;
    }).join("");

    return `
      <div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm space-y-2">
        <div class="font-bold text-xs text-slate-700 flex items-center justify-between">
          <span><i class="fa-solid fa-door-open text-medical-600 mr-1"></i>${escapeHtml(room.name)}</span>
          <span class="text-[11px] text-slate-400">${(room.beds || []).length} lit(s)</span>
        </div>
        <div class="space-y-1.5">${bedsHtml}</div>
      </div>`;
  }).join("");

  if ($("rooms-stats-badge")) $("rooms-stats-badge").textContent = `${validatedBeds} / ${totalBeds} validés`;
  if ($("rooms-progress-bar")) $("rooms-progress-bar").style.width = `${totalBeds ? Math.round((validatedBeds / totalBeds) * 100) : 0}%`;
  renderSelectedBedDetail();
}

function renderSelectedBedDetail() {
  const room = state.rooms.find((r) => r.id === state.selectedRoomId) || state.rooms[0];
  const bed = room?.beds?.find((b) => b.id === state.selectedBedId) || room?.beds?.[0];
  const patient = room && bed ? getPatientForBed(room.name, bed.name) : null;

  $("room-empty-state")?.classList.toggle("hidden", Boolean(room && bed));
  $("room-free-bed-panel")?.classList.toggle("hidden", !room || !bed || Boolean(patient));
  $("room-detail-panel")?.classList.toggle("hidden", !patient);

  if (!patient) {
    if (room && bed && $("free-bed-title")) $("free-bed-title").textContent = `${room.name} — ${bed.name}`;
    return;
  }

  state.currentPatientId = patient.id;
  if ($("room-ws-title")) $("room-ws-title").textContent = `${patient.nom || ""} ${patient.prenom || ""}`.trim() || "Patient";
  if ($("room-ws-motif")) $("room-ws-motif").textContent = patient.motif || "Motif non précisé";
  if ($("room-ws-salle")) $("room-ws-salle").value = patient.salle || room.name;
  if ($("room-ws-lit")) $("room-ws-lit").value = patient.lit || bed.name;
  if ($("room-full-obs-text")) $("room-full-obs-text").textContent = patient.observationMedicale || buildObservationFromFormOrPatient(patient);
}

function createEmptyPatient() {
  return {
    id: "pat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    nom: "", prenom: "", age: "", sexe: "M", etatcivil: "", profession: "", nse: "",
    scolarite: "", religion: "", fratrie: "", origine: "", nationalite: "Malagasy",
    salle: "", lit: "", sharedGroupId: "", motif: "", hdm: "", biographie: "",
    paracliniqueDemande: "", paracliniqueAttendus: "", traitement: "",
    hypotheseDiag: "", hypothesePour: "", hypotheseContre: "", observationMedicale: "",
    evolutions: [], updatedAt: new Date().toISOString()
  };
}

export function startNewPatient() {
  const p = createEmptyPatient();
  state.patients.unshift(p);
  state.currentPatientId = p.id;
  saveLocalState();
  openPatientEditor(p.id, "obs");
}

export function openPatientEditor(patientId, tab = "obs") {
  const p = state.patients.find((x) => x.id === patientId);
  if (!p) return;
  state.currentPatientId = p.id;
  const setVal = (id, v) => { if ($(id)) $(id).value = v || ""; };
  ["nom", "prenom", "age", "etatcivil", "profession", "nse", "scolarite", "religion", "fratrie", "origine", "salle", "lit", "motif", "hdm", "biographie", "paracliniqueDemande", "paracliniqueAttendus", "traitement", "hypotheseDiag", "hypothesePour", "hypotheseContre", "observationMedicale"]
    .forEach((k) => setVal(`field-${k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}`, p[k]));
  if ($("field-sexe")) $("field-sexe").value = p.sexe || "M";
  if ($("field-nationalite")) $("field-nationalite").value = p.nationalite || "Malagasy";
  if ($("display-patient-name")) $("display-patient-name").textContent = `${p.nom || ""} ${p.prenom || ""}`.trim() || "Nouveau Patient";
  if ($("evo-count")) $("evo-count").textContent = String((p.evolutions || []).length);
  switchView("form");
  switchFormTab(tab);
}

export async function saveCurrentPatient(silent = false) {
  const existing = state.patients.find((p) => p.id === state.currentPatientId) || createEmptyPatient();
  const v = (id) => ($(id)?.value || "").trim();
  const updated = {
    ...existing,
    nom: v("field-nom"), prenom: v("field-prenom"), age: v("field-age"), sexe: v("field-sexe") || "M",
    etatcivil: v("field-etatcivil"), profession: v("field-profession"), nse: v("field-nse"),
    scolarite: v("field-scolarite"), religion: v("field-religion"), fratrie: v("field-fratrie"),
    origine: v("field-origine"), nationalite: v("field-nationalite") || "Malagasy",
    salle: v("field-salle"), lit: v("field-lit"), sharedGroupId: v("field-shared-group"),
    motif: v("field-motif"), hdm: v("field-hdm"), biographie: v("field-biographie"),
    paracliniqueDemande: v("field-paraclinique-demande"), paracliniqueAttendus: v("field-paraclinique-attendus"),
    traitement: v("field-traitement"), hypotheseDiag: v("field-hypothese-diag"),
    hypothesePour: v("field-hypothese-pour"), hypotheseContre: v("field-hypothese-contre"),
    observationMedicale: v("field-obs-medicale") || buildObservationFromFormOrPatient(),
    updatedAt: new Date().toISOString()
  };
  if ($("field-obs-medicale")) $("field-obs-medicale").value = updated.observationMedicale;
  const idx = state.patients.findIndex((p) => p.id === updated.id);
  if (idx >= 0) state.patients[idx] = updated;
  else state.patients.unshift(updated);
  state.currentPatientId = updated.id;
  saveLocalState();
  await syncPatientToCloud(updated);
  renderPatientsList();
  renderRoomsView();
  if (!silent) showToast("Dossier patient enregistré");
}

export function renderPatientsList() {
  if ($("patient-count")) $("patient-count").textContent = String(state.patients.length);
  const container = $("patients-container");
  if (!container) return;
  const q = ($("search-patient")?.value || "").trim().toLowerCase();
  const list = state.patients.filter((p) => !q || `${p.nom || ""} ${p.prenom || ""} ${p.motif || ""}`.toLowerCase().includes(q));
  container.innerHTML = list.length
    ? list.map((p) => `
        <div class="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-2">
          <div>
            <div class="font-bold text-sm text-slate-800">${escapeHtml(`${p.nom || ""} ${p.prenom || ""}`.trim() || "Patient")}</div>
            <div class="text-xs text-slate-500">${escapeHtml(p.motif || "Sans motif")}</div>
          </div>
          <button type="button" onclick="openPatientEditor('${escapeJsArg(p.id)}', 'obs')" class="px-3 py-1.5 bg-medical-600 text-white rounded-xl text-xs font-bold">Ouvrir</button>
        </div>`).join("")
    : `<div class="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">Aucun patient trouvé.</div>`;
}

function buildObservationFromFormOrPatient(p = null) {
  const v = (id, fb) => ($(id)?.value || fb || "").trim();
  return [
    "OBSERVATION MÉDICALE PSYCHIATRIQUE",
    "================================",
    `IDENTITÉ : ${`${v("field-nom", p?.nom)} ${v("field-prenom", p?.prenom)}`.trim()} | ${v("field-age", p?.age)} | Sexe : ${v("field-sexe", p?.sexe)}`,
    v("field-motif", p?.motif) ? `\nMOTIF :\n${v("field-motif", p?.motif)}` : "",
    v("field-biographie", p?.biographie) ? `\nBIOGRAPHIE :\n${v("field-biographie", p?.biographie)}` : "",
    v("field-hdm", p?.hdm) ? `\nHISTOIRE DE LA MALADIE :\n${v("field-hdm", p?.hdm)}` : "",
    v("field-traitement", p?.traitement) ? `\nTRAITEMENT / CAT :\n${v("field-traitement", p?.traitement)}` : ""
  ].filter(Boolean).join("\n");
}

export function generateObservationText() {
  if ($("field-obs-medicale")) $("field-obs-medicale").value = buildObservationFromFormOrPatient();
  showToast("Observation générée");
}

export function copyObservationForAI() {
  navigator.clipboard?.writeText(($("field-obs-medicale")?.value || "").trim() || buildObservationFromFormOrPatient());
  showToast("Observation copiée pour l'IA");
}

export async function exportToWordDocx() {
  const text = ($("field-obs-medicale")?.value || "").trim() || buildObservationFromFormOrPatient();
  if (window.docx && window.saveAs) {
    const { Document, Packer, Paragraph, TextRun } = window.docx;
    const docWord = new Document({ sections: [{ children: text.split("\n").map((l) => new Paragraph({ children: [new TextRun(l)] })) }] });
    window.saveAs(await Packer.toBlob(docWord), "Observation_MedObs.docx");
    showToast("Export Word (.docx) généré");
  }
}

export function addTag(text) {
  const el = $("field-hdm");
  if (el) el.value = el.value.trim() ? `${el.value.trim()}, ${text.toLowerCase()}` : text;
}

export function addOmTag(id, text) {
  const el = $(id);
  if (el) el.value = el.value.trim() ? `${el.value.trim()}, ${text}` : text;
}

export function toggleGynecoBlock() {
  $("atcd-gyneco-block")?.classList.toggle("hidden", ($("field-sexe")?.value || "M") !== "F");
}

export function toggleToxDetails() {}
export function checkToxNone() {}
export function checkPsyNone() {}
export function checkMedNone() {}
export function addGynecoTag(t) { if ($("atcd-gyneco-free")) $("atcd-gyneco-free").value += ( $("atcd-gyneco-free").value ? ". " : "" ) + t; }
export function fillBioSectionField(id, t) { if ($(id)) $(id).value += ( $(id).value ? " ; " : "" ) + t; }
export function validateBioSectionToGlobal(label, id) {
  const val = ($(id)?.value || "").trim();
  if (val && $("field-biographie")) {
    $("field-biographie").value += ($("field-biographie").value ? "\n" : "") + `• ${label} : ${val}`;
    showToast("Ajouté à la biographie");
  }
}
export function validateAllBioSectionsToGlobal() {}
export function toggleAutoPsyOM() {}
export function suggestParacliniqueFromCourses() {}
export function generateDiagnosticHypothesesSection() {}
export function generateObservationWithAI() { generateObservationText(); }
export function toggleAutoPsyEvo() {}
export function toggleAutoPhyEvo() {}
export function generateEvolutionText() {
  if ($("evo-presentation-text")) $("evo-presentation-text").value = `${$("evo-jour-tag")?.value || "Évolution"} — ${$("evo-resume-text")?.value || ""}\nCAT : ${$("evo-cat-text")?.value || ""}`;
}
export function generateEvolutionWithAI() { generateEvolutionText(); }
export async function addEvolutionEntry() {
  const p = state.patients.find((x) => x.id === state.currentPatientId);
  if (!p) return;
  if (!$("evo-presentation-text")?.value.trim()) generateEvolutionText();
  p.evolutions = p.evolutions || [];
  p.evolutions.push({
    id: "evo_" + Date.now(),
    date: new Date().toLocaleDateString("fr-FR"),
    dateKey: getTodayDateKey(0),
    jour: ($("evo-jour-tag")?.value || "").trim() || `J${p.evolutions.length + 1}`,
    resume: ($("evo-resume-text")?.value || "").trim(),
    presentation: ($("evo-presentation-text")?.value || "").trim(),
    cat: ($("evo-cat-text")?.value || "").trim()
  });
  saveLocalState();
  await syncPatientToCloud(p);
  renderEvolutionsList();
  showToast("Évolution enregistrée");
}
export function renderEvolutionsList() {
  const p = state.patients.find((x) => x.id === state.currentPatientId);
  if ($("evo-count")) $("evo-count").textContent = String((p?.evolutions || []).length);
  if ($("evo-history-list")) {
    $("evo-history-list").innerHTML = [...(p?.evolutions || [])].reverse().map((ev) => `
      <div class="bg-white p-3 rounded-xl border text-xs">
        <div class="font-bold">${escapeHtml(ev.jour)} • ${escapeHtml(ev.date)}</div>
        <div class="whitespace-pre-line font-mono mt-1">${escapeHtml(ev.presentation)}</div>
      </div>`).join("");
  }
}
export function copyEvolutionForAI() { navigator.clipboard?.writeText($("evo-presentation-text")?.value || ""); showToast("Évolution copiée"); }
export function refreshPresentationTab() {
  const p = state.patients.find((x) => x.id === state.currentPatientId);
  if (!p) return;
  if ($("pres-patient-title")) $("pres-patient-title").textContent = `${p.nom || ""} ${p.prenom || ""}`.trim() || "Patient";
  if ($("pres-evo-output")) $("pres-evo-output").textContent = (p.evolutions || []).slice(-1)[0]?.presentation || "Aucune évolution.";
  if ($("pres-obs-output")) $("pres-obs-output").textContent = p.observationMedicale || buildObservationFromFormOrPatient(p);
}
export function selectPresentationDate(dk) { state.selectedEvoDateKey = dk; refreshPresentationTab(); }
export function extendEvolutionHistory(d = 7) { state.evolutionDaysOffset += d; refreshPresentationTab(); }
export function jumpToTodayEvolution() { state.selectedEvoDateKey = getTodayDateKey(0); refreshPresentationTab(); }
export function copyElementText(id) { navigator.clipboard?.writeText($(id)?.textContent || ""); showToast("Copié"); }
export function copyPresentationFull() { navigator.clipboard?.writeText(`${$("pres-evo-output")?.textContent || ""}\n\n${$("pres-obs-output")?.textContent || ""}`); showToast("Tout copié"); }

export function openGroupsModal() { $("groups-modal")?.classList.remove("hidden"); }
export function closeGroupsModal() { $("groups-modal")?.classList.add("hidden"); }
export function handleCreateGroup() {
  const name = ($("new-group-name")?.value || "").trim();
  if (!name) return;
  state.groups.push({ id: "grp_" + Date.now(), name, members: [] });
  saveLocalState();
  openGroupsModal();
  showToast(`Groupe "${name}" créé`);
}

export function toggleMessengerBubble() { toggleMessengerWindow(); }
export function toggleMessengerWindow() {
  $("messenger-window")?.classList.toggle("hidden");
  if (!$("messenger-window")?.classList.contains("hidden")) switchMessengerGroup();
}
export function switchMessengerGroup() {
  const channelId = $("messenger-group-select")?.value || "global";
  const box = $("messenger-messages");
  if (!box) return;
  if (typeof state.unsubscribeMessages === "function") state.unsubscribeMessages();

  if (!db) {
    const msgs = JSON.parse(localStorage.getItem(`medobs_msgs_${channelId}`) || "[]");
    renderMessages(box, msgs);
    return;
  }

  const q = query(collection(db, "messages"), where("channelId", "==", channelId), orderBy("createdAt", "asc"), limit(80));
  state.unsubscribeMessages = onSnapshot(q, (snap) => {
    renderMessages(box, snap.docs.map((d) => ({
      ...d.data(),
      timeStr: d.data().createdAt?.toDate ? d.data().createdAt.toDate().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : ""
    })));
  });
}

function renderMessages(box, msgs) {
  const myUid = getActiveUserId();
  box.innerHTML = msgs.length
    ? msgs.map((m) => `
        <div class="flex ${m.senderUid === myUid ? "justify-end" : "justify-start"}">
          <div class="max-w-[85%] px-3 py-2 rounded-2xl ${m.senderUid === myUid ? "bg-indigo-600 text-white" : "bg-white border text-slate-800"}">
            ${m.senderUid !== myUid ? `<div class="text-[10px] font-bold text-indigo-600">${escapeHtml(m.senderName || "Collègue")}</div>` : ""}
            <div class="whitespace-pre-line break-words">${escapeHtml(m.text || "")}</div>
          </div>
        </div>`).join("")
    : `<div class="text-center text-slate-400 text-[11px] py-4">Aucun message pour le moment.</div>`;
  box.scrollTop = box.scrollHeight;
}

export async function sendMessengerMessage() {
  const input = $("messenger-input");
  const text = (input?.value || "").trim();
  if (!text) return;
  const channelId = $("messenger-group-select")?.value || "global";
  const senderName = getCurrentAuthorLabel();
  const senderUid = getActiveUserId();

  if (!db) {
    const k = `medobs_msgs_${channelId}`;
    const msgs = JSON.parse(localStorage.getItem(k) || "[]");
    msgs.push({ text, senderName, senderUid, timeStr: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) });
    localStorage.setItem(k, JSON.stringify(msgs));
    renderMessages($("messenger-messages"), msgs);
    input.value = "";
    return;
  }

  await addDoc(collection(db, "messages"), { channelId, text, senderName, senderUid, createdAt: serverTimestamp() });
  input.value = "";
}

Object.assign(window, {
  handleLogin, handleSignUp, handlePasswordReset, bypassAuth, handleLogout,
  openAccountModal, closeAccountModal, toggleThemeMode,
  saveUserTemplateFromUI, editUserTemplate, resetTemplateEditor, loadCurrentFormAsNewTemplate,
  deleteUserTemplate, resetAccountTemplates, applySelectedUserTemplate,
  switchView, switchFormTab, setRoomFilter, createRoomFromUI, addBedToRoomFromUI,
  addQuickNumberedBeds, selectRoomBed, startNewPatient, openPatientEditor, saveCurrentPatient,
  renderPatientsList, generateObservationText, generateObservationWithAI, copyObservationForAI,
  exportToWordDocx, addTag, addOmTag, toggleGynecoBlock, toggleToxDetails, checkToxNone,
  checkPsyNone, checkMedNone, addGynecoTag, fillBioSectionField, validateBioSectionToGlobal,
  validateAllBioSectionsToGlobal, toggleAutoPsyOM, suggestParacliniqueFromCourses,
  generateDiagnosticHypothesesSection, toggleAutoPsyEvo, toggleAutoPhyEvo, generateEvolutionText,
  generateEvolutionWithAI, addEvolutionEntry, copyEvolutionForAI, selectPresentationDate,
  extendEvolutionHistory, jumpToTodayEvolution, copyElementText, copyPresentationFull,
  openGroupsModal, closeGroupsModal, handleCreateGroup, toggleMessengerBubble,
  toggleMessengerWindow, switchMessengerGroup, sendMessengerMessage
});

document.addEventListener("DOMContentLoaded", () => {
  loadLocalState();
  updateAccountHeaderUI(auth?.currentUser || null);
  renderPatientsList();
  renderRoomsView();
});
