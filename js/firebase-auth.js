import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDIFxrQMQyx6sB9vvNPe1sTZeS1DMdbXvY",
  authDomain: "pulse-77283.firebaseapp.com",
  projectId: "pulse-77283",
  storageBucket: "pulse-77283.firebasestorage.app",
  messagingSenderId: "5062047853",
  appId: "1:5062047853:web:1f2a8887f9fbf14619e764",
  measurementId: "G-44W7SKHX93"
};

let app = null;
let auth = null;
let db = null;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.warn("Mode local de secours activé :", e);
}

const DEFAULT_ROOMS = [
  { id: "room_a", name: "Salle A", beds: ["Lit 1", "Lit 2", "Lit 3", "Lit 4"] },
  { id: "room_b", name: "Salle B", beds: ["Lit 1", "Lit 2", "Lit 3", "Lit 4"] }
];

window.db = db;
window.auth = auth;
window.colRef = db ? collection(db, "patients_medobs") : null;
window.doc = doc;
window.setDoc = setDoc;
window.deleteDoc = deleteDoc;

function safeParseJson(raw, fallback) {
  try {
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

window.patients = safeParseJson(localStorage.getItem("medobs_patients_local"), []);
if (!Array.isArray(window.patients)) window.patients = [];

window.groups = safeParseJson(localStorage.getItem("medobs_groups_local"), []);
if (!Array.isArray(window.groups)) window.groups = [];

const savedRooms = safeParseJson(localStorage.getItem("medobs_rooms_catalog"), null);
window.roomsCatalog = Array.isArray(savedRooms) && savedRooms.length ? savedRooms : [...DEFAULT_ROOMS];

window.currentPatientId = window.currentPatientId || null;
window.selectedRoomPatientId = window.selectedRoomPatientId || null;
window.selectedBedSlot = window.selectedBedSlot || null;
window.roomFilter = window.roomFilter || "all";

window.activeEvoDate =
  window.activeEvoDate ||
  (() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  })();
window.historyDaysSpan = window.historyDaysSpan || 14;

window.accountProfile = safeParseJson(localStorage.getItem("medobs_account_profile"), {
  displayName: "",
  matricule: "",
  backupEmail: "",
  mode: "local"
});

let unsubscribeOwn = null;
let unsubscribeShared = null;
let unsubscribeGroups = null;

function normalizeMatricule(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

function getOrCreateDeviceId() {
  let devId = localStorage.getItem("medobs_device_id");
  if (!devId) {
    devId = "dev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
    localStorage.setItem("medobs_device_id", devId);
  }
  return devId;
}

function getCurrentAuthorLabel() {
  const mat = normalizeMatricule(window.accountProfile?.matricule || "");
  const name = (window.accountProfile?.displayName || "").trim();
  const email = auth && auth.currentUser && auth.currentUser.email ? auth.currentUser.email : "";
  if (name && mat) return `${name} (${mat})`;
  if (mat) return mat;
  if (name) return name;
  if (email) return email;
  return "Utilisateur local";
}

function getActiveUserId() {
  return auth && auth.currentUser && auth.currentUser.uid ? auth.currentUser.uid : "local_user";
}

function buildAuthEmailFromInput(matriculeRaw, backupEmailRaw) {
  const cleanEmail = String(backupEmailRaw || "").trim().toLowerCase();
  if (cleanEmail && cleanEmail.includes("@") && !cleanEmail.endsWith("@medobs.local")) {
    return cleanEmail;
  }
  const mat = normalizeMatricule(matriculeRaw);
  if (!mat) return cleanEmail;
  const slug = mat.toLowerCase().replace(/[^a-z0-9_-]/g, "");
  return `${slug || "user"}@medobs.local`;
}

function updateAccountHeaderUI(user = null) {
  const labelEl = document.getElementById("header-account-label");
  const activeUser = user || (auth && auth.currentUser ? auth.currentUser : null);
  const savedName = (window.accountProfile && window.accountProfile.displayName) || "";
  const savedMat = normalizeMatricule(window.accountProfile?.matricule || "");
  if (labelEl) {
    labelEl.innerText = savedMat || savedName || (activeUser && activeUser.email) || "Mode Local";
  }
}

function openAccountModal() {
  const activeUser = auth && auth.currentUser ? auth.currentUser : null;
  const savedName = (window.accountProfile && window.accountProfile.displayName) || "";
  const savedMat = normalizeMatricule(window.accountProfile?.matricule || "");
  const savedBackupEmail = (window.accountProfile && window.accountProfile.backupEmail) || "";
  const devId = getOrCreateDeviceId();

  const badge = document.getElementById("acc-mode-badge");
  const nameEl = document.getElementById("acc-display-name");
  const matEl = document.getElementById("acc-matricule");
  const emailEl = document.getElementById("acc-email");
  const devEl = document.getElementById("acc-device");
  const uidEl = document.getElementById("acc-uid");

  if (activeUser) {
    if (badge) {
      badge.className = "px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800";
      badge.innerText = "Firebase Connecté";
    }
    if (nameEl) nameEl.innerText = savedName || savedMat || (activeUser.email ? activeUser.email.split("@")[0] : "Compte Firebase");
    if (matEl) matEl.innerText = "Matricule : " + (savedMat || "Non défini");
    const realEmail =
      savedBackupEmail || (activeUser.email && !activeUser.email.endsWith("@medobs.local") ? activeUser.email : "");
    if (emailEl) emailEl.innerText = "E-mail de secours : " + (realEmail || "Non renseigné");
    if (uidEl) uidEl.innerText = "UID : " + activeUser.uid;
  } else {
    if (badge) {
      badge.className = "px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800";
      badge.innerText = "Mode Local / Hors-ligne";
    }
    if (nameEl) nameEl.innerText = savedName || "Utilisateur local";
    if (matEl) matEl.innerText = "Matricule : " + (savedMat || "Non défini");
    if (emailEl) emailEl.innerText = "E-mail de secours : " + (savedBackupEmail || "Non renseigné");
    if (uidEl) uidEl.innerText = "UID : local_user";
  }

  if (devEl) devEl.innerText = "Appareil actif (ID) : " + devId;

  const editName = document.getElementById("acc-edit-name");
  const editMat = document.getElementById("acc-edit-matricule");
  const editEmail = document.getElementById("acc-edit-email");
  if (editName) editName.value = savedName;
  if (editMat) editMat.value = savedMat;
  if (editEmail) editEmail.value = savedBackupEmail;

  document.getElementById("account-modal")?.classList.remove("hidden");
}

function closeAccountModal() {
  document.getElementById("account-modal")?.classList.add("hidden");
}

function switchToLoginScreen() {
  closeAccountModal();
  document.getElementById("app-container")?.classList.add("hidden");
  document.getElementById("auth-screen")?.classList.remove("hidden");
}

async function saveAccountProfile() {
  const nameVal = (document.getElementById("acc-edit-name")?.value || "").trim();
  const matVal = normalizeMatricule(document.getElementById("acc-edit-matricule")?.value || "");
  const emailVal = (document.getElementById("acc-edit-email")?.value || "").trim().toLowerCase();

  window.accountProfile = {
    ...(window.accountProfile || {}),
    displayName: nameVal,
    matricule: matVal,
    backupEmail: emailVal
  };
  localStorage.setItem("medobs_account_profile", JSON.stringify(window.accountProfile));
  updateAccountHeaderUI();
  openAccountModal();
  const user = auth && auth.currentUser ? auth.currentUser : null;
  if (user) await syncUserProfile(user, { forceDevice: true });
  if (typeof window.showToast === "function") window.showToast("Profil et matricule enregistrés");
}

function exportLocalBackupJSON() {
  const payload = {
    exportedAt: new Date().toISOString(),
    accountProfile: window.accountProfile || {},
    deviceId: getOrCreateDeviceId(),
    patients: window.patients || [],
    groups: window.groups || [],
    roomsCatalog: window.roomsCatalog || []
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `medobs_sauvegarde_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  if (typeof window.showToast === "function") window.showToast("Sauvegarde JSON téléchargée");
}

async function checkMatriculeUniqueness(matricule) {
  if (!db || !matricule) return true;
  try {
    const snap = await getDocs(query(collection(db, "users"), where("matricule", "==", matricule)));
    return snap.empty;
  } catch (_) {
    return true;
  }
}

async function validateOrClaimSingleDevice(user, forceDevice = false) {
  const devId = getOrCreateDeviceId();
  const localLockKey = `medobs_active_device_${user.uid}`;
  const localLockedDev = localStorage.getItem(localLockKey);

  if (!db) {
    if (localLockedDev && localLockedDev !== devId && !forceDevice) {
      return {
        ok: false,
        reason: `Ce compte est déjà actif sur un autre appareil (${localLockedDev}). Cochez "Transférer la session sur cet appareil" pour basculer.`
      };
    }
    localStorage.setItem(localLockKey, devId);
    return { ok: true, devId };
  }

  try {
    const snap = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)));
    let existingDoc = null;
    snap.forEach((d) => {
      existingDoc = d.data();
    });
    const remoteDev = existingDoc?.activeDeviceId || "";
    const lastSeen = existingDoc?.lastDevicePingAt ? new Date(existingDoc.lastDevicePingAt).getTime() : 0;
    const isRecent = lastSeen > 0 && Date.now() - lastSeen < 15 * 60 * 1000;

    if (remoteDev && remoteDev !== devId && isRecent && !forceDevice) {
      return {
        ok: false,
        reason: "Compte déjà actif sur un autre appareil. Cochez 'Transférer la session sur cet appareil' pour prendre la main ici."
      };
    }
    localStorage.setItem(localLockKey, devId);
    return { ok: true, devId };
  } catch (_) {
    if (localLockedDev && localLockedDev !== devId && !forceDevice) {
      return {
        ok: false,
        reason: "Ce compte est déjà lié à un autre appareil. Cochez 'Transférer la session sur cet appareil' pour basculer."
      };
    }
    localStorage.setItem(localLockKey, devId);
    return { ok: true, devId };
  }
}

async function syncUserProfile(user, opts = {}) {
  if (!db || !user) return;
  try {
    const devId = getOrCreateDeviceId();
    const savedMat = normalizeMatricule(window.accountProfile?.matricule || "");
    const savedBackupEmail = (window.accountProfile?.backupEmail || "").trim().toLowerCase();
    const displayName =
      (window.accountProfile && window.accountProfile.displayName) || savedMat || user.email?.split("@")[0] || "";
    const payload = {
      uid: user.uid,
      email: (user.email || "").toLowerCase(),
      backupEmail:
        savedBackupEmail ||
        (user.email && !user.email.endsWith("@medobs.local") ? user.email.toLowerCase() : ""),
      matricule: savedMat,
      displayName,
      activeDeviceId: devId,
      lastDevicePingAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, "users", user.uid), payload, { merge: true });
    if (opts.forceDevice) {
      localStorage.setItem(`medobs_active_device_${user.uid}`, devId);
    }
  } catch (_) {}
}

function mergeCloudPatients(docsArray) {
  const byId = new Map();
  (window.patients || []).forEach((item) => {
    if (item && item.id) byId.set(item.id, item);
  });
  docsArray.forEach((item) => {
    if (item && item.id) {
      const prev = byId.get(item.id) || {};
      byId.set(item.id, { ...prev, ...item });
    }
  });
  window.patients = Array.from(byId.values());
  localStorage.setItem("medobs_patients_local", JSON.stringify(window.patients));
  if (typeof window.renderPatientsList === "function") window.renderPatientsList();
  if (typeof window.renderRoomsView === "function") window.renderRoomsView();
}

function detachListeners() {
  [unsubscribeOwn, unsubscribeShared, unsubscribeGroups].forEach((unsub) => {
    if (typeof unsub === "function") {
      try {
        unsub();
      } catch (_) {}
    }
  });
  unsubscribeOwn = null;
  unsubscribeShared = null;
  unsubscribeGroups = null;
}

if (auth) {
  onAuthStateChanged(auth, async (user) => {
    updateAccountHeaderUI(user);
    if (!user) {
      detachListeners();
      return;
    }

    const authScr = document.getElementById("auth-screen");
    const appCont = document.getElementById("app-container");
    if (authScr && !authScr.classList.contains("hidden")) {
      authScr.classList.add("hidden");
      if (appCont) appCont.classList.remove("hidden");
      if (typeof window.switchView === "function") window.switchView("rooms");
    }

    if (db) {
      await syncUserProfile(user);
      detachListeners();

      let ownDocs = [];
      let sharedDocs = [];
      const recompute = () => mergeCloudPatients([...ownDocs, ...sharedDocs]);

      const qOwn = query(collection(db, "patients_medobs"), where("ownerId", "==", user.uid));
      unsubscribeOwn = onSnapshot(
        qOwn,
        (snapshot) => {
          ownDocs = [];
          snapshot.forEach((docSnap) => ownDocs.push({ id: docSnap.id, ...docSnap.data() }));
          recompute();
        },
        () => {}
      );

      const qShared = query(collection(db, "patients_medobs"), where("memberIds", "array-contains", user.uid));
      unsubscribeShared = onSnapshot(
        qShared,
        (snapshot) => {
          sharedDocs = [];
          snapshot.forEach((docSnap) => sharedDocs.push({ id: docSnap.id, ...docSnap.data() }));
          recompute();
        },
        () => {}
      );

      const qGroups = query(collection(db, "groups"), where("members", "array-contains", user.uid));
      unsubscribeGroups = onSnapshot(
        qGroups,
        (snapshot) => {
          const gList = [];
          snapshot.forEach((docSnap) => gList.push({ id: docSnap.id, ...docSnap.data() }));
          window.groups = gList;
          localStorage.setItem("medobs_groups_local", JSON.stringify(window.groups));
        },
        () => {}
      );
    }
  });
}

function setAuthFeedback(errMsg = "", infoMsg = "") {
  const errorEl = document.getElementById("auth-error");
  const infoEl = document.getElementById("auth-info");
  if (errorEl) {
    errorEl.innerText = errMsg || "";
    errorEl.classList.toggle("hidden", !errMsg);
  }
  if (infoEl) {
    infoEl.innerText = infoMsg || "";
    infoEl.classList.toggle("hidden", !infoMsg);
  }
}

function captureAuthInputs() {
  const nameVal = (document.getElementById("auth-display-name")?.value || "").trim();
  const matVal = normalizeMatricule(document.getElementById("auth-matricule")?.value || "");
  const emailVal = (document.getElementById("auth-email")?.value || "").trim().toLowerCase();
  window.accountProfile = {
    ...(window.accountProfile || {}),
    displayName: nameVal || window.accountProfile?.displayName || "",
    matricule: matVal || window.accountProfile?.matricule || "",
    backupEmail: emailVal || window.accountProfile?.backupEmail || ""
  };
  localStorage.setItem("medobs_account_profile", JSON.stringify(window.accountProfile));
  return { nameVal, matVal, emailVal };
}

function bypassAuth() {
  captureAuthInputs();
  window.accountProfile = { ...(window.accountProfile || {}), mode: "local" };
  localStorage.setItem("medobs_account_profile", JSON.stringify(window.accountProfile));
  getOrCreateDeviceId();
  updateAccountHeaderUI(null);
  const authEl = document.getElementById("auth-screen");
  const appEl = document.getElementById("app-container");
  if (authEl) authEl.classList.add("hidden");
  if (appEl) appEl.classList.remove("hidden");
  if (typeof window.switchView === "function") window.switchView("rooms");
  if (typeof window.showToast === "function") window.showToast("Mode local / hors-ligne activé");
}

async function resolveLoginEmail(matVal, emailVal) {
  const fallbackEmail = buildAuthEmailFromInput(matVal, emailVal);
  if (matVal && db) {
    try {
      const snap = await getDocs(query(collection(db, "users"), where("matricule", "==", matVal)));
      let foundEmail = "";
      snap.forEach((d) => {
        const data = d.data();
        if (data?.email) foundEmail = data.email;
        else if (data?.backupEmail) foundEmail = data.backupEmail;
      });
      if (foundEmail) return foundEmail;
    } catch (_) {}
  }
  return fallbackEmail;
}

async function handleLogin() {
  const { matVal, emailVal } = captureAuthInputs();
  const password = document.getElementById("auth-password")?.value || "";
  const forceDevice = !!document.getElementById("auth-force-device")?.checked;
  setAuthFeedback("", "");

  if (!matVal && !emailVal) {
    setAuthFeedback("Veuillez saisir votre numéro de matricule (ou votre e-mail de secours).");
    return;
  }
  if (!password) {
    setAuthFeedback("Veuillez saisir votre mot de passe.");
    return;
  }

  try {
    if (!auth) throw new Error("Firebase Auth indisponible");
    const primaryEmail = await resolveLoginEmail(matVal, emailVal);
    const matFallbackEmail = buildAuthEmailFromInput(matVal, "");

    let cred;
    try {
      cred = await signInWithEmailAndPassword(auth, primaryEmail, password);
    } catch (firstErr) {
      if (
        matFallbackEmail &&
        matFallbackEmail !== primaryEmail &&
        (firstErr?.code === "auth/invalid-credential" ||
          firstErr?.code === "auth/user-not-found" ||
          firstErr?.code === "auth/wrong-password")
      ) {
        cred = await signInWithEmailAndPassword(auth, matFallbackEmail, password);
      } else {
        throw firstErr;
      }
    }

    const devCheck = await validateOrClaimSingleDevice(cred.user, forceDevice);
    if (!devCheck.ok) {
      await signOut(auth);
      setAuthFeedback(devCheck.reason);
      return;
    }

    await syncUserProfile(cred.user, { forceDevice: true });
    updateAccountHeaderUI(cred.user);
    document.getElementById("auth-screen")?.classList.add("hidden");
    document.getElementById("app-container")?.classList.remove("hidden");
    if (typeof window.switchView === "function") window.switchView("rooms");
    if (typeof window.showToast === "function") window.showToast("Connecté (" + (matVal || cred.user.email) + ")");
  } catch (err) {
    const code = err?.code || "";
    let msg = err?.message || "Connexion impossible.";
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
      msg = "Matricule / e-mail ou mot de passe incorrect.";
    } else if (code === "auth/invalid-email") {
      msg = "Format d'identifiant ou d'e-mail invalide.";
    } else if (code === "auth/network-request-failed") {
      msg = "Pas de réseau : vous pouvez utiliser le 'Mode local / hors-ligne'.";
    }
    setAuthFeedback(msg);
  }
}

async function handleSignUp() {
  const { matVal, emailVal } = captureAuthInputs();
  const password = document.getElementById("auth-password")?.value || "";
  setAuthFeedback("", "");

  if (!matVal && !emailVal) {
    setAuthFeedback("Saisissez un numéro de matricule (et/ou un e-mail de secours).");
    return;
  }
  if (password.length < 6) {
    setAuthFeedback("Le mot de passe doit contenir au moins 6 caractères.");
    return;
  }

  try {
    if (!auth) throw new Error("Firebase Auth indisponible");
    if (matVal) {
      const isUnique = await checkMatriculeUniqueness(matVal);
      if (!isUnique) {
        setAuthFeedback(`Le matricule ${matVal} est déjà utilisé par un autre compte.`);
        return;
      }
    }
    const authEmail = buildAuthEmailFromInput(matVal, emailVal);
    const cred = await createUserWithEmailAndPassword(auth, authEmail, password);
    getOrCreateDeviceId();
    await syncUserProfile(cred.user, { forceDevice: true });
    updateAccountHeaderUI(cred.user);
    document.getElementById("auth-screen")?.classList.add("hidden");
    document.getElementById("app-container")?.classList.remove("hidden");
    if (typeof window.switchView === "function") window.switchView("rooms");
    if (typeof window.showToast === "function") window.showToast("Compte créé sur cet appareil !");
  } catch (err) {
    const code = err?.code || "";
    let msg = err?.message || "Création de compte impossible.";
    if (code === "auth/email-already-in-use") {
      msg = "Ce matricule ou cet e-mail est déjà utilisé. Cliquez sur 'Se connecter'.";
    } else if (code === "auth/invalid-email") {
      msg = "Adresse e-mail de secours invalide.";
    } else if (code === "auth/network-request-failed") {
      msg = "Pas de réseau : utilisez le 'Mode local / hors-ligne'.";
    }
    setAuthFeedback(msg);
  }
}

async function handlePasswordReset() {
  const { matVal, emailVal } = captureAuthInputs();
  setAuthFeedback("", "");
  let targetEmail = emailVal;
  if (!targetEmail && matVal && db) {
    try {
      const snap = await getDocs(query(collection(db, "users"), where("matricule", "==", matVal)));
      snap.forEach((d) => {
        const data = d.data();
        if (data?.backupEmail) targetEmail = data.backupEmail;
        else if (data?.email && !data.email.endsWith("@medobs.local")) targetEmail = data.email;
      });
    } catch (_) {}
  }
  if (!targetEmail || targetEmail.endsWith("@medobs.local")) {
    setAuthFeedback("Saisissez votre adresse e-mail de secours pour recevoir le lien de réinitialisation.");
    return;
  }
  try {
    if (!auth) throw new Error("Firebase Auth indisponible");
    await sendPasswordResetEmail(auth, targetEmail);
    setAuthFeedback("", "E-mail de réinitialisation envoyé à " + targetEmail);
  } catch (err) {
    setAuthFeedback(err?.message || "Impossible d'envoyer l'e-mail de réinitialisation.");
  }
}

async function handlePasswordResetFromAccount() {
  const savedBackup = (window.accountProfile?.backupEmail || "").trim();
  const userEmail =
    auth && auth.currentUser && auth.currentUser.email && !auth.currentUser.email.endsWith("@medobs.local")
      ? auth.currentUser.email
      : "";
  const email = savedBackup || userEmail;
  if (!email) {
    switchToLoginScreen();
    setAuthFeedback("Renseignez un e-mail de secours puis cliquez sur 'Mot de passe oublié ?'.");
    return;
  }
  try {
    if (!auth) throw new Error("Firebase Auth indisponible");
    await sendPasswordResetEmail(auth, email);
    if (typeof window.showToast === "function") window.showToast("Lien de réinitialisation envoyé à " + email);
  } catch (err) {
    alert("Erreur : " + (err?.message || err));
  }
}

async function handleLogout() {
  detachListeners();
  const uid = auth?.currentUser?.uid;
  if (uid) localStorage.removeItem(`medobs_active_device_${uid}`);
  if (auth) {
    try {
      await signOut(auth);
    } catch (_) {}
  }
  document.getElementById("app-container")?.classList.add("hidden");
  document.getElementById("auth-screen")?.classList.remove("hidden");
}

Object.assign(window, {
  handleLogin,
  handleSignUp,
  handlePasswordReset,
  handlePasswordResetFromAccount,
  bypassAuth,
  handleLogout,
  openAccountModal,
  closeAccountModal,
  switchToLoginScreen,
  saveAccountProfile,
  exportLocalBackupJSON,
  updateAccountHeaderUI,
  getCurrentAuthorLabel,
  getActiveUserId
});

export {
  app,
  auth,
  db,
  normalizeMatricule,
  getOrCreateDeviceId,
  getCurrentAuthorLabel,
  getActiveUserId,
  buildAuthEmailFromInput,
  updateAccountHeaderUI,
  openAccountModal,
  closeAccountModal,
  switchToLoginScreen,
  saveAccountProfile,
  exportLocalBackupJSON,
  checkMatriculeUniqueness,
  validateOrClaimSingleDevice,
  syncUserProfile,
  mergeCloudPatients,
  setAuthFeedback,
  captureAuthInputs,
  bypassAuth,
  resolveLoginEmail,
  handleLogin,
  handleSignUp,
  handlePasswordReset,
  handlePasswordResetFromAccount,
  handleLogout
};
```[cite: 5, 6]

<ElicitationsGroup message="Souhaitez-vous passer au fichier suivant ?">
  <Elicitation label="Générer js/app.js" query="Génère maintenant la version corrigée de js/app.js."/>
  <Elicitation label="Générer js/rooms.js" query="Génère maintenant la version corrigée de js/rooms.js."/>
  <Elicitation label="Générer js/observation.js" query="Génère maintenant la version corrigée de js/observation.js."/>
</ElicitationsGroup>
