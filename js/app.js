import {
  auth,
  db,
  normalizeMatricule,
  getOrCreateDeviceId,
  getCurrentAuthorLabel,
  getActiveUserId,
  updateAccountHeaderUI,
  openAccountModal,
  closeAccountModal,
  switchToLoginScreen,
  saveAccountProfile,
  exportLocalBackupJSON,
  bypassAuth,
  handleLogin,
  handleSignUp,
  handlePasswordReset,
  handlePasswordResetFromAccount,
  handleLogout
} from "./firebase-auth.js";

const STORAGE_KEYS = {
  STATE: "medobs_app_state_v1",
  PATIENTS: "medobs_patients_local",
  ROOMS: "medobs_rooms_catalog"
};

function todayIsoDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function defaultRoomsCatalog() {
  return [
    {
      id: "room_a",
      name: "Salle A",
      beds: [
        { id: "bed_a1", name: "Lit 1", validatedDate: null },
        { id: "bed_a2", name: "Lit 2", validatedDate: null },
        { id: "bed_a3", name: "Lit 3", validatedDate: null },
        { id: "bed_a4", name: "Lit 4", validatedDate: null }
      ]
    },
    {
      id: "room_b",
      name: "Salle B",
      beds: [
        { id: "bed_b1", name: "Lit 1", validatedDate: null },
        { id: "bed_b2", name: "Lit 2", validatedDate: null },
        { id: "bed_b3", name: "Lit 3", validatedDate: null },
        { id: "bed_b4", name: "Lit 4", validatedDate: null }
      ]
    }
  ];
}

function normalizeRoomsData(rawRooms) {
  if (!Array.isArray(rawRooms) || rawRooms.length === 0) {
    return defaultRoomsCatalog();
  }
  return rawRooms.map((room, rIdx) => {
    const roomId = room?.id || `room_${rIdx + 1}`;
    const roomName = room?.name || `Salle ${String.fromCharCode(65 + rIdx)}`;
    const rawBeds = Array.isArray(room?.beds) && room.beds.length > 0 ? room.beds : ["Lit 1", "Lit 2", "Lit 3", "Lit 4"];
    const beds = rawBeds.map((bed, bIdx) => {
      if (typeof bed === "string") {
        return {
          id: `${roomId}_bed_${bIdx + 1}`,
          name: bed,
          validatedDate: null
        };
      }
      return {
        id: bed?.id || `${roomId}_bed_${bIdx + 1}`,
        name: bed?.name || `Lit ${bIdx + 1}`,
        validatedDate: bed?.validatedDate || null
      };
    });
    return {
      id: roomId,
      name: roomName,
      beds
    };
  });
}

const appState = {
  currentView: "rooms",
  activeEvoDate: todayIsoDate(),
  historyDaysSpan: 14,
  roomFilter: "all",
  rooms: defaultRoomsCatalog()
};

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (_) {
    return fallback;
  }
}

function showToast(message, isError = false) {
  let toast = document.getElementById("medobs-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "medobs-toast";
    toast.className =
      "fixed bottom-5 right-5 z-[9999] px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg transition-opacity duration-200 pointer-events-none opacity-0";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = isError
    ? "fixed bottom-5 right-5 z-[9999] px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg bg-rose-700 text-white opacity-100"
    : "fixed bottom-5 right-5 z-[9999] px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg bg-slate-900 text-white opacity-100";

  clearTimeout(window.__medobsToastTimer);
  window.__medobsToastTimer = setTimeout(() => {
    toast.classList.remove("opacity-100");
    toast.classList.add("opacity-0");
  }, 2600);
}

function saveLocalState() {
  try {
    localStorage.setItem(
      STORAGE_KEYS.STATE,
      JSON.stringify({
        currentView: appState.currentView,
        activeEvoDate: appState.activeEvoDate,
        historyDaysSpan: appState.historyDaysSpan,
        roomFilter: appState.roomFilter
      })
    );
    localStorage.setItem(STORAGE_KEYS.ROOMS, JSON.stringify(appState.rooms));
    window.roomsCatalog = appState.rooms;
    window.activeEvoDate = appState.activeEvoDate;
    window.historyDaysSpan = appState.historyDaysSpan;
    window.roomFilter = appState.roomFilter;
  } catch (_) {}
}

function loadLocalState() {
  const savedState = safeReadJson(STORAGE_KEYS.STATE, null);
  if (savedState && typeof savedState === "object") {
    if (savedState.currentView) appState.currentView = savedState.currentView;
    if (savedState.activeEvoDate) appState.activeEvoDate = savedState.activeEvoDate;
    if (savedState.historyDaysSpan) appState.historyDaysSpan = Number(savedState.historyDaysSpan) || 14;
    if (savedState.roomFilter) appState.roomFilter = savedState.roomFilter;
  }

  const savedRooms = safeReadJson(STORAGE_KEYS.ROOMS, null) ?? window.roomsCatalog;
  appState.rooms = normalizeRoomsData(savedRooms);
  window.roomsCatalog = appState.rooms;
  window.activeEvoDate = appState.activeEvoDate;
  window.historyDaysSpan = appState.historyDaysSpan;
  window.roomFilter = appState.roomFilter;

  const savedPatients = safeReadJson(STORAGE_KEYS.PATIENTS, null);
  if (Array.isArray(savedPatients) && (!Array.isArray(window.patients) || window.patients.length === 0)) {
    window.patients = savedPatients;
  }
}

function switchView(viewName) {
  const target = viewName || "rooms";
  appState.currentView = target;
  saveLocalState();

  const viewMap = {
    rooms: "view-rooms",
    patients: "view-patients",
    observation: "view-observation",
    evolution: "view-evolution"
  };

  Object.entries(viewMap).forEach(([key, elId]) => {
    const el = document.getElementById(elId);
    if (el) {
      el.classList.toggle("hidden", key !== target);
    }
  });

  document.querySelectorAll("[data-nav-view]").forEach((btn) => {
    const isActive = btn.getAttribute("data-nav-view") === target;
    btn.classList.toggle("bg-sky-600", isActive);
    btn.classList.toggle("text-white", isActive);
  });

  if (target === "rooms" && typeof window.renderRoomsView === "function") {
    window.renderRoomsView();
  } else if (target === "patients" && typeof window.renderPatientsList === "function") {
    window.renderPatientsList();
  } else if (target === "observation" && typeof window.renderObservationView === "function") {
    window.renderObservationView();
  } else if (target === "evolution" && typeof window.renderEvolutionView === "function") {
    window.renderEvolutionView();
  }
}

function renderPatientsList() {
  const container = document.getElementById("patients-list-container");
  if (!container) return;

  const list = Array.isArray(window.patients) ? window.patients : [];
  if (list.length === 0) {
    container.innerHTML =
      '<div class="p-4 rounded-xl border border-slate-200 bg-white text-xs text-slate-500">Aucun patient enregistré pour le moment.</div>';
    return;
  }

  container.innerHTML = list
    .map((p) => {
      const name = p?.name || p?.fullName || p?.patientName || "Patient sans nom";
      const roomInfo = [p?.roomName || p?.room, p?.bedName || p?.bed].filter(Boolean).join(" • ") || "Non affecté";
      const id = p?.id || "";
      return `
        <div class="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3">
          <div>
            <div class="text-sm font-bold text-slate-900">${name}</div>
            <div class="text-xs text-slate-500">${roomInfo}</div>
          </div>
          <button type="button" onclick="if(typeof window.openPatientObservation==='function'){window.openPatientObservation('${id}');}" class="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold">
            Ouvrir
          </button>
        </div>
      `;
    })
    .join("");
}

function renderAll() {
  saveLocalState();
  updateAccountHeaderUI(auth?.currentUser || null);
  renderPatientsList();
  if (typeof window.renderRoomsView === "function") {
    window.renderRoomsView();
  }
}

Object.assign(window, {
  appState,
  todayIsoDate,
  defaultRoomsCatalog,
  normalizeRoomsData,
  safeReadJson,
  showToast,
  saveLocalState,
  loadLocalState,
  switchView,
  renderPatientsList,
  renderAll,
  normalizeMatricule,
  getOrCreateDeviceId,
  getCurrentAuthorLabel,
  getActiveUserId,
  updateAccountHeaderUI,
  openAccountModal,
  closeAccountModal,
  switchToLoginScreen,
  saveAccountProfile,
  exportLocalBackupJSON,
  bypassAuth,
  handleLogin,
  handleSignUp,
  handlePasswordReset,
  handlePasswordResetFromAccount,
  handleLogout,
  auth,
  db
});

document.addEventListener("DOMContentLoaded", () => {
  loadLocalState();
  renderAll();
});

export {
  appState,
  showToast,
  saveLocalState,
  loadLocalState,
  switchView,
  renderPatientsList,
  renderAll
};
