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

    let app, auth, db;
    try {
      app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);
    } catch(e) {
      console.warn("Mode local de secours activé :", e);
    }
    
    const DEFAULT_ROOMS = [
      { id: 'room_a', name: 'Salle A', beds: ['Lit 1', 'Lit 2', 'Lit 3', 'Lit 4'] },
      { id: 'room_b', name: 'Salle B', beds: ['Lit 1', 'Lit 2', 'Lit 3', 'Lit 4'] }
    ];

    window.db = db;
    window.auth = auth;
    window.colRef = db ? collection(db, "patients_medobs") : null;
    window.doc = doc;
    window.setDoc = setDoc;
    window.deleteDoc = deleteDoc;

    window.patients = JSON.parse(localStorage.getItem('medobs_patients_local') || '[]');
    window.groups = JSON.parse(localStorage.getItem('medobs_groups_local') || '[]');
    const savedRooms = JSON.parse(localStorage.getItem('medobs_rooms_catalog') || 'null');
    window.roomsCatalog = Array.isArray(savedRooms) && savedRooms.length ? savedRooms : [...DEFAULT_ROOMS];
    window.currentPatientId = null;
    window.selectedRoomPatientId = null;
    window.selectedBedSlot = null;
    window.roomFilter = 'all';

    let activeEvoDate = getTodayISO();
let historyDaysSpan = 14;


      syncRoomsCatalogWithPatients();
      renderGroupOptions();
      updateAccountHeaderUI();
      updatePatientCount();
      renderPatientsList();
      renderRoomsView();
    });

    let unsubscribeOwn = null;
    let unsubscribeShared = null;
    let unsubscribeGroups = null;

    window.accountProfile = JSON.parse(localStorage.getItem('medobs_account_profile') || '{"displayName":"","matricule":"","backupEmail":"","mode":"local"}');

    function normalizeMatricule(raw) {
      return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    }

    function getOrCreateDeviceId() {
      let devId = localStorage.getItem('medobs_device_id');
      if (!devId) {
        devId = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem('medobs_device_id', devId);
      }
      return devId;
    }

    function getCurrentAuthorLabel() {
      const mat = normalizeMatricule(window.accountProfile?.matricule || '');
      const name = (window.accountProfile?.displayName || '').trim();
      const email = (auth && auth.currentUser && auth.currentUser.email) ? auth.currentUser.email : '';
      if (name && mat) return `${name} (${mat})`;
      if (mat) return mat;
      if (name) return name;
      if (email) return email;
      return 'Utilisateur local';
    }

    function getActiveUserId() {
      return (auth && auth.currentUser && auth.currentUser.uid) ? auth.currentUser.uid : 'local_user';
    }

    function buildAuthEmailFromInput(matriculeRaw, backupEmailRaw) {
      const cleanEmail = String(backupEmailRaw || '').trim().toLowerCase();
      if (cleanEmail && cleanEmail.includes('@') && !cleanEmail.endsWith('@medobs.local')) {
        return cleanEmail;
      }
      const mat = normalizeMatricule(matriculeRaw);
      if (!mat) return cleanEmail;
      const slug = mat.toLowerCase().replace(/[^a-z0-9_-]/g, '');
      return `${slug || 'user'}@medobs.local`;
    }

    function updateAccountHeaderUI(user = null) {
      const labelEl = document.getElementById('header-account-label');
      const activeUser = user || (auth && auth.currentUser ? auth.currentUser : null);
      const savedName = (window.accountProfile && window.accountProfile.displayName) || '';
      const savedMat = normalizeMatricule(window.accountProfile?.matricule || '');
      if (activeUser) {
        if (labelEl) labelEl.innerText = savedMat || savedName || activeUser.email || 'Compte';
      } else {
        if (labelEl) labelEl.innerText = savedMat || savedName || 'Mode Local';
      }
    }

    function openAccountModal() {
      const activeUser = (auth && auth.currentUser) ? auth.currentUser : null;
      const savedName = (window.accountProfile && window.accountProfile.displayName) || '';
      const savedMat = normalizeMatricule(window.accountProfile?.matricule || '');
      const savedBackupEmail = (window.accountProfile && window.accountProfile.backupEmail) || '';
      const devId = getOrCreateDeviceId();

      const badge = document.getElementById('acc-mode-badge');
      const nameEl = document.getElementById('acc-display-name');
      const matEl = document.getElementById('acc-matricule');
      const emailEl = document.getElementById('acc-email');
      const devEl = document.getElementById('acc-device');
      const uidEl = document.getElementById('acc-uid');

      if (activeUser) {
        if (badge) {
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800';
          badge.innerText = 'Firebase Connecté';
        }
        if (nameEl) nameEl.innerText = savedName || savedMat || (activeUser.email ? activeUser.email.split('@')[0] : 'Compte Firebase');
        if (matEl) matEl.innerText = 'Matricule : ' + (savedMat || 'Non défini');
        const realEmail = savedBackupEmail || (activeUser.email && !activeUser.email.endsWith('@medobs.local') ? activeUser.email : '');
        if (emailEl) emailEl.innerText = 'E-mail de secours : ' + (realEmail || 'Non renseigné');
        if (uidEl) uidEl.innerText = 'UID : ' + activeUser.uid;
      } else {
        if (badge) {
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800';
          badge.innerText = 'Mode Local / Hors-ligne';
        }
        if (nameEl) nameEl.innerText = savedName || 'Utilisateur local';
        if (matEl) matEl.innerText = 'Matricule : ' + (savedMat || 'Non défini');
        if (emailEl) emailEl.innerText = 'E-mail de secours : ' + (savedBackupEmail || 'Non renseigné');
        if (uidEl) uidEl.innerText = 'UID : local_user';
      }

      if (devEl) devEl.innerText = 'Appareil actif (ID) : ' + devId;

      const editName = document.getElementById('acc-edit-name');
      const editMat = document.getElementById('acc-edit-matricule');
      const editEmail = document.getElementById('acc-edit-email');
      if (editName) editName.value = savedName;
      if (editMat) editMat.value = savedMat;
      if (editEmail) editEmail.value = savedBackupEmail;

      document.getElementById('account-modal')?.classList.remove('hidden');
    }

    function closeAccountModal() {
      document.getElementById('account-modal')?.classList.add('hidden');
    }

    function switchToLoginScreen() {
      closeAccountModal();
      document.getElementById('app-container')?.classList.add('hidden');
      document.getElementById('auth-screen')?.classList.remove('hidden');
    }

    async function saveAccountProfile() {
      const nameVal = (document.getElementById('acc-edit-name')?.value || '').trim();
      const matVal = normalizeMatricule(document.getElementById('acc-edit-matricule')?.value || '');
      const emailVal = (document.getElementById('acc-edit-email')?.value || '').trim().toLowerCase();

      window.accountProfile = {
        ...(window.accountProfile || {}),
        displayName: nameVal,
        matricule: matVal,
        backupEmail: emailVal
      };
      localStorage.setItem('medobs_account_profile', JSON.stringify(window.accountProfile));
      updateAccountHeaderUI();
      openAccountModal();
      const user = (auth && auth.currentUser) ? auth.currentUser : null;
      if (user) await syncUserProfile(user, { forceDevice: true });
      showToast("Profil et matricule enregistrés");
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
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medobs_sauvegarde_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Sauvegarde JSON téléchargée");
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
        snap.forEach(d => { existingDoc = d.data(); });
        const remoteDev = existingDoc?.activeDeviceId || '';
        const lastSeen = existingDoc?.lastDevicePingAt ? new Date(existingDoc.lastDevicePingAt).getTime() : 0;
        const isRecent = lastSeen > 0 && (Date.now() - lastSeen) < (15 * 60 * 1000);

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
        const savedMat = normalizeMatricule(window.accountProfile?.matricule || '');
        const savedBackupEmail = (window.accountProfile?.backupEmail || '').trim().toLowerCase();
        const displayName = (window.accountProfile && window.accountProfile.displayName) || savedMat || user.email?.split('@')[0] || '';
        const payload = {
          uid: user.uid,
          email: (user.email || "").toLowerCase(),
          backupEmail: savedBackupEmail || ((user.email && !user.email.endsWith('@medobs.local')) ? user.email.toLowerCase() : ''),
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
      docsArray.forEach(item => byId.set(item.id, item));
      window.patients = Array.from(byId.values());
      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
      updatePatientCount();
      renderPatientsList();
      renderRoomsView();
      if (window.selectedRoomPatientId) {
        selectRoomPatient(window.selectedRoomPatientId);
      }
    }

    if (auth) {
      onAuthStateChanged(auth, async (user) => {
        updateAccountHeaderUI(user);
        if (user) {
          const authScr = document.getElementById('auth-screen');
          const appCont = document.getElementById('app-container');
          if (authScr && !authScr.classList.contains('hidden')) {
            authScr.classList.add('hidden');
            if (appCont) appCont.classList.remove('hidden');
            switchView('rooms');
          }
        }
        if (user && db) {
          await syncUserProfile(user);
          let ownDocs = [];
          let sharedDocs = [];
          const recompute = () => mergeCloudPatients([...ownDocs, ...sharedDocs]);

          if (!unsubscribeOwn) {
            const qOwn = query(collection(db, "patients_medobs"), where("ownerId", "==", user.uid));
            unsubscribeOwn = onSnapshot(qOwn, (snapshot) => {
              ownDocs = [];
              snapshot.forEach((docSnap) => ownDocs.push({ id: docSnap.id, ...docSnap.data() }));
              recompute();
            }, () => {});
          }

          if (!unsubscribeShared) {
            const qShared = query(collection(db, "patients_medobs"), where("memberIds", "array-contains", user.uid));
            unsubscribeShared = onSnapshot(qShared, (snapshot) => {
              sharedDocs = [];
              snapshot.forEach((docSnap) => sharedDocs.push({ id: docSnap.id, ...docSnap.data() }));
              recompute();
            }, () => {});
          }

          if (!unsubscribeGroups) {
            const qGroups = query(collection(db, "groups"), where("members", "array-contains", user.uid));
            unsubscribeGroups = onSnapshot(qGroups, (snapshot) => {
              const gList = [];
              snapshot.forEach((docSnap) => gList.push({ id: docSnap.id, ...docSnap.data() }));
              window.groups = gList;
              localStorage.setItem('medobs_groups_local', JSON.stringify(window.groups));
              renderGroupOptions();
              renderGroupsList();
            }, () => {});
          }
        }
      });
    }

    function setAuthFeedback(errMsg = '', infoMsg = '') {
      const errorEl = document.getElementById('auth-error');
      const infoEl = document.getElementById('auth-info');
      if (errorEl) {
        errorEl.innerText = errMsg || '';
        errorEl.classList.toggle('hidden', !errMsg);
      }
      if (infoEl) {
        infoEl.innerText = infoMsg || '';
        infoEl.classList.toggle('hidden', !infoMsg);
      }
    }

    function captureAuthInputs() {
      const nameVal = (document.getElementById('auth-display-name')?.value || '').trim();
      const matVal = normalizeMatricule(document.getElementById('auth-matricule')?.value || '');
      const emailVal = (document.getElementById('auth-email')?.value || '').trim().toLowerCase();
      window.accountProfile = {
        ...(window.accountProfile || {}),
        displayName: nameVal || (window.accountProfile?.displayName || ''),
        matricule: matVal || (window.accountProfile?.matricule || ''),
        backupEmail: emailVal || (window.accountProfile?.backupEmail || '')
      };
      localStorage.setItem('medobs_account_profile', JSON.stringify(window.accountProfile));
      return { nameVal, matVal, emailVal };
    }

    function bypassAuth() {
      captureAuthInputs();
      window.accountProfile = { ...(window.accountProfile || {}), mode: 'local' };
      localStorage.setItem('medobs_account_profile', JSON.stringify(window.accountProfile));
      getOrCreateDeviceId();
      updateAccountHeaderUI(null);
      document.getElementById('auth-screen').classList.add('hidden');
      document.getElementById('app-container').classList.remove('hidden');
      switchView('rooms');
      showToast("Mode local / hors-ligne activé");
    }

    async function resolveLoginEmail(matVal, emailVal) {
      if (matVal && db) {
        try {
          const snap = await getDocs(query(collection(db, "users"), where("matricule", "==", matVal)));
          let foundEmail = '';
          snap.forEach(d => {
            const data = d.data();
            if (data?.email) foundEmail = data.email;
            else if (data?.backupEmail) foundEmail = data.backupEmail;
          });
          if (foundEmail) return foundEmail;
        } catch (_) {}
      }
      return buildAuthEmailFromInput(matVal, emailVal);
    }

    async function handleLogin() {
      const { matVal, emailVal } = captureAuthInputs();
      const password = document.getElementById('auth-password').value;
      const forceDevice = !!document.getElementById('auth-force-device')?.checked;
      setAuthFeedback('', '');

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
        const loginEmail = await resolveLoginEmail(matVal, emailVal);
        const cred = await signInWithEmailAndPassword(auth, loginEmail, password);
        const devCheck = await validateOrClaimSingleDevice(cred.user, forceDevice);
        if (!devCheck.ok) {
          await signOut(auth);
          setAuthFeedback(devCheck.reason);
          return;
        }
        await syncUserProfile(cred.user, { forceDevice: true });
        updateAccountHeaderUI(cred.user);
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('app-container').classList.remove('hidden');
        switchView('rooms');
        showToast("Connecté (" + (matVal || cred.user.email) + ")");
      } catch (err) {
        const code = err?.code || '';
        let msg = err?.message || "Connexion impossible.";
        if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
          msg = "Matricule / e-mail ou mot de passe incorrect.";
        } else if (code === 'auth/invalid-email') {
          msg = "Format d'identifiant ou d'e-mail invalide.";
        } else if (code === 'auth/network-request-failed') {
          msg = "Pas de réseau : vous pouvez utiliser le 'Mode local / hors-ligne'.";
        }
        setAuthFeedback(msg);
      }
    }

    async function handleSignUp() {
      const { matVal, emailVal } = captureAuthInputs();
      const password = document.getElementById('auth-password').value;
      setAuthFeedback('', '');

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
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('app-container').classList.remove('hidden');
        switchView('rooms');
        showToast("Compte créé sur cet appareil !");
      } catch (err) {
        const code = err?.code || '';
        let msg = err?.message || "Création de compte impossible.";
        if (code === 'auth/email-already-in-use') {
          msg = "Ce matricule ou cet e-mail est déjà utilisé. Cliquez sur 'Se connecter'.";
        } else if (code === 'auth/invalid-email') {
          msg = "Adresse e-mail de secours invalide.";
        } else if (code === 'auth/network-request-failed') {
          msg = "Pas de réseau : utilisez le 'Mode local / hors-ligne'.";
        }
        setAuthFeedback(msg);
      }
    }

    async function handlePasswordReset() {
      const { matVal, emailVal } = captureAuthInputs();
      setAuthFeedback('', '');
      let targetEmail = emailVal;
      if (!targetEmail && matVal && db) {
        try {
          const snap = await getDocs(query(collection(db, "users"), where("matricule", "==", matVal)));
          snap.forEach(d => {
            const data = d.data();
            if (data?.backupEmail) targetEmail = data.backupEmail;
            else if (data?.email && !data.email.endsWith('@medobs.local')) targetEmail = data.email;
          });
        } catch (_) {}
      }
      if (!targetEmail || targetEmail.endsWith('@medobs.local')) {
        setAuthFeedback("Saisissez votre adresse e-mail de secours pour recevoir le lien de réinitialisation.");
        return;
      }
      try {
        if (!auth) throw new Error("Firebase Auth indisponible");
        await sendPasswordResetEmail(auth, targetEmail);
        setAuthFeedback('', "E-mail de réinitialisation envoyé à " + targetEmail);
      } catch (err) {
        setAuthFeedback(err?.message || "Impossible d'envoyer l'e-mail de réinitialisation.");
      }
    }

    async function handlePasswordResetFromAccount() {
      const savedBackup = (window.accountProfile?.backupEmail || '').trim();
      const userEmail = (auth && auth.currentUser && auth.currentUser.email && !auth.currentUser.email.endsWith('@medobs.local'))
        ? auth.currentUser.email
        : '';
      const email = savedBackup || userEmail;
      if (!email) {
        switchToLoginScreen();
        setAuthFeedback("Renseignez un e-mail de secours puis cliquez sur 'Mot de passe oublié ?'.");
        return;
      }
      try {
        await sendPasswordResetEmail(auth, email);
        showToast("Lien de réinitialisation envoyé à " + email);
      } catch (err) {
        alert("Erreur : " + (err?.message || err));
      }
    }

    async function handleLogout() {
      [unsubscribeOwn, unsubscribeShared, unsubscribeGroups].forEach(unsub => { if (unsub) unsub(); });
      unsubscribeOwn = null;
      unsubscribeShared = null;
      unsubscribeGroups = null;
      const uid = auth?.currentUser?.uid;
      if (uid) localStorage.removeItem(`medobs_active_device_${uid}`);
      if (auth) try { await signOut(auth); } catch (_) {}
      document.getElementById('app-container').classList.add('hidden');
      document.getElementById('auth-screen').classList.remove('hidden');
    }


export {
  app, auth, db,
  normalizeMatricule, getOrCreateDeviceId, getCurrentAuthorLabel, getActiveUserId,
  buildAuthEmailFromInput, updateAccountHeaderUI, openAccountModal, closeAccountModal,
  switchToLoginScreen, saveAccountProfile, exportLocalBackupJSON,
  checkMatriculeUniqueness, validateOrClaimSingleDevice, syncUserProfile,
  mergeCloudPatients, setAuthFeedback, captureAuthInputs, bypassAuth,
  resolveLoginEmail, handleLogin, handleSignUp, handlePasswordReset,
  handlePasswordResetFromAccount, handleLogout
};
