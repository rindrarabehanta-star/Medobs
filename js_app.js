import {
  app, auth, db,
  normalizeMatricule, getOrCreateDeviceId, getCurrentAuthorLabel, getActiveUserId,
  buildAuthEmailFromInput, updateAccountHeaderUI, openAccountModal, closeAccountModal,
  switchToLoginScreen, saveAccountProfile, exportLocalBackupJSON,
  checkMatriculeUniqueness, validateOrClaimSingleDevice, syncUserProfile,
  mergeCloudPatients, setAuthFeedback, captureAuthInputs, bypassAuth,
  resolveLoginEmail, handleLogin, handleSignUp, handlePasswordReset,
  handlePasswordResetFromAccount, handleLogout
} from './firebase-auth.js';

import {
  PSYCHIATRIE_SKELETON_TEMPLATE, AI_FEW_SHOT_EXAMPLES, AI_PROMPTS_CONFIG,
  addTag, collectFormDataForSkeleton, addBioTag, sanitizeGeneratedObservation,
  buildStrictObservationDraft, generateObservationText, callSelectedAIProvider,
  generateObservationWithAI, generateEvolutionWithAI, triggerBlobDownload,
  exportWordHtmlFallback, exportToWordDocx, exportRoomObservationWord,
  generateEvolutionText, toggleToxDetails, checkToxNone, checkPsyNone,
  checkMedNone, toggleGynecoBlock, addGynecoTag, toggleAutoPsyOM,
  toggleAutoPsyEvo, toggleAutoPhyEvo
} from './observation.js';

import {
  getTodayISO, getCurrentPatient, getEvolutionsList, getAllTimelineDates,
  formatDateBadge, renderEvolutionChronology, focusEvolutionDate,
  jumpToTodayEvolution, extendEvolutionHistory, getGeneratedObservationSource,
  refreshPresentationEvolutionPreview, refreshPresentationTab,
  copyElementText, copyPresentationFull, todayDateKey,
  isEvolutionValidatedToday, setRoomFilter, selectRoomPatient,
  saveRoomBedFromPanel, validateRoomEvolutionToday, jumpToEditorTemplate,
  openRoomPresentation, openFreeBedPresentation, goToEvolutionEntryForSelectedBed,
  openRoomTodayEvolution, copyRoomObservationAtoZ, saveRoomsCatalogLocal,
  syncRoomsCatalogWithPatients, refreshBedRoomSelect, createRoomFromUI,
  addBedToRoomFromUI, addQuickNumberedBeds, deleteRoomFromUI,
  deleteBedFromRoom, renderRoomsView, selectBedSlot,
  prefillExistingPatientForBed, saveBedDraftPatient, openFullFormForSelectedBed
} from './rooms.js';

    const THEME_STORAGE_KEY = 'medobs_ui_theme_mode';

    function applyThemeMode(mode) {
      const isDark = mode === 'dark';
      document.documentElement.classList.toggle('dark-theme', isDark);
      document.body.classList.toggle('dark-theme', isDark);
      const icon = document.getElementById('header-theme-icon');
      const label = document.getElementById('header-theme-label');
      if (icon) {
        icon.className = isDark ? 'fa-solid fa-sun text-amber-300' : 'fa-solid fa-moon text-sky-200';
      }
      if (label) {
        label.innerText = isDark ? 'Clair' : 'Sombre';
      }
    }

    function toggleThemeMode(e) {
      if (e && e.preventDefault) e.preventDefault();
      const next = document.documentElement.classList.contains('dark-theme') ? 'light' : 'dark';
      localStorage.setItem(THEME_STORAGE_KEY, next);
      applyThemeMode(next);
      showToast(next === 'dark' ? 'Mode Obsidian (sombre) activé' : 'Mode Tactile Bento (clair) activé');
    }
    window.toggleThemeMode = toggleThemeMode;

    function updateTourProgress(doneCount, totalCount) {
      const bar = document.getElementById('rooms-progress-bar');
      if (!bar) return;
      const pct = totalCount > 0 ? Math.min(100, Math.round((doneCount / totalCount) * 100)) : 0;
      bar.style.width = pct + '%';
    }

    document.addEventListener('DOMContentLoaded', () => {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'light';
      applyThemeMode(savedTheme);
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        const formSec = document.getElementById('view-form');
        if (formSec && !formSec.classList.contains('hidden')) {
          e.preventDefault();
          if (typeof saveCurrentPatient === 'function') saveCurrentPatient(true);
        }
      }
    });

    Object.assign(window, {
      handleLogin, handleSignUp, handleLogout, bypassAuth,
      toggleAutoPsyOM, toggleAutoPsyEvo, toggleAutoPhyEvo,
      switchView, switchFormTab, startNewPatient, saveCurrentPatient,
      loadPatientIntoForm, deletePatient, renderPatientsList,
      addEvolutionEntry, copyObservationForAI, copyEvolutionForAI,
      toggleMessengerBubble, sendMessage, sendQuickPrompt,
      generateObservationText, generateObservationWithAI,
      generateEvolutionText, generateEvolutionWithAI,
      toggleToxDetails, checkToxNone, checkPsyNone, checkMedNone,
      toggleGynecoBlock, addGynecoTag,
      generateStaffReport, addTag, exportToWordDocx, exportRoomObservationWord, goToEvolutionEntryForSelectedBed,
      setRoomFilter, renderRoomsView, selectRoomPatient, selectBedSlot,
      createRoomFromUI, addBedToRoomFromUI, addQuickNumberedBeds,
      deleteRoomFromUI, deleteBedFromRoom, saveBedDraftPatient,
      prefillExistingPatientForBed, openFullFormForSelectedBed,
      saveRoomBedFromPanel, validateRoomEvolutionToday,
      jumpToEditorTemplate, copyRoomObservationAtoZ,
      openGroupsModal, closeGroupsModal, handleCreateGroup,
      handleRenameGroup, handleAddGroupMember, handleRemoveOrLeaveGroup,
      requestDissolveGroup, cancelDissolveGroup, confirmDissolveGroup,
      addBioTag, openRoomPresentation, openFreeBedPresentation, openRoomTodayEvolution,
      openRecordsManager, closeRecordsManager, syncPatientToFirebase,
      startEditEvolution, cancelEditEvolution, saveEditedEvolution, deleteEvolutionItem,
      refreshPresentationTab,
      refreshPresentationEvolutionPreview,
     renderEvolutionChronology,
      focusEvolutionDate,
      jumpToTodayEvolution,
      extendEvolutionHistory,
      copyPresentationFull,
      copyElementText,
      openAccountModal,
      closeAccountModal,
      switchToLoginScreen,
      saveAccountProfile,
      exportLocalBackupJSON,
      handlePasswordReset,
      handlePasswordResetFromAccount
     });

    document.addEventListener("DOMContentLoaded", () => {
      const todayStr = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const rLabel = document.getElementById('rooms-today-label');
      if (rLabel) rLabel.innerText = todayStr;
      const evoDateEl = document.getElementById('evo-date-display');
      if (evoDateEl) evoDateEl.innerText = new Date().toLocaleDateString('fr-FR');
      const sexeEl = document.getElementById('field-sexe');
      if (sexeEl) {
  sexeEl.addEventListener('change', toggleGynecoBlock);
  toggleGynecoBlock();
    function switchView(viewName) {
      document.getElementById('view-rooms').classList.toggle('hidden', viewName !== 'rooms');
      document.getElementById('view-list').classList.toggle('hidden', viewName !== 'list');
      document.getElementById('view-form').classList.toggle('hidden', viewName !== 'form');

      const roomsBtn = document.getElementById('nav-btn-rooms');
      const listBtn = document.getElementById('nav-btn-list');
      const newBtn = document.getElementById('nav-btn-new');
      if (roomsBtn) roomsBtn.className = "py-2 flex flex-col items-center text-xs rounded-xl " + (viewName === 'rooms' ? "text-medical-600 font-bold bg-sky-50" : "text-slate-500 font-medium hover:bg-slate-50");
      if (listBtn) listBtn.className = "py-2 flex flex-col items-center text-xs rounded-xl " + (viewName === 'list' ? "text-medical-600 font-bold bg-sky-50" : "text-slate-500 font-medium hover:bg-slate-50");
      if (newBtn) newBtn.className = "py-2 flex flex-col items-center text-xs rounded-xl " + (viewName === 'form' ? "text-medical-600 font-bold bg-sky-50" : "text-slate-500 font-medium hover:bg-slate-50");

      if (viewName === 'rooms') renderRoomsView();
    }

    
function switchFormTab(tab) {
      document.getElementById('tab-content-obs').classList.toggle('hidden', tab !== 'obs');
      document.getElementById('tab-content-evo').classList.toggle('hidden', tab !== 'evo');
      const presSec = document.getElementById('tab-content-presentation');
      if (presSec) presSec.classList.toggle('hidden', tab !== 'presentation');

      document.getElementById('tab-btn-obs').className = tab === 'obs' ? "py-2 rounded-lg text-center bg-white text-medical-700 font-bold shadow" : "py-2 rounded-lg text-center text-slate-600 hover:text-slate-900 font-semibold";
      document.getElementById('tab-btn-evo').className = tab === 'evo' ? "py-2 rounded-lg text-center bg-white text-medical-700 font-bold shadow" : "py-2 rounded-lg text-center text-slate-600 hover:text-slate-900 font-semibold";
      const presBtn = document.getElementById('tab-btn-presentation');
      if (presBtn) {
        presBtn.className = tab === 'presentation'
          ? "py-2 rounded-lg text-center bg-white text-medical-700 font-bold shadow"
          : "py-2 rounded-lg text-center text-slate-600 hover:text-slate-900 font-semibold";
      }

      if (tab === 'presentation') {
        if (typeof renderEvolutionChronology === 'function') renderEvolutionChronology();
        if (typeof refreshPresentationTab === 'function') refreshPresentationTab();
      }
    }
    function startNewPatient() {
      window.currentPatientId = 'patient_' + Date.now();
      document.querySelectorAll('#view-form input, #view-form textarea').forEach(el => {
        if (el.type === 'checkbox') el.checked = false;
        else if (el.id !== 'openrouter-api-key') el.value = '';
        const gynecoFree = document.getElementById('atcd-gyneco-free');
        if (gynecoFree) gynecoFree.value = '';
    toggleGynecoBlock();
      });
      document.getElementById('field-sexe').value = 'M';
      document.getElementById('field-nationalite').value = 'Malagasy';
      if (document.getElementById('field-shared-group')) document.getElementById('field-shared-group').value = '';
      updateFormHeader("Nouveau Patient", "Observation Clinique & Sémiologique");
      renderEvolutionsList([]);
      switchView('form');
      switchFormTab('obs');
    }

    async function saveCurrentPatient(stayInForm = false) {
      const nom = document.getElementById('field-nom').value.trim() || 'Patient';
      const prenom = document.getElementById('field-prenom').value.trim() || '';
      const motif = document.getElementById('field-motif').value.trim() || 'Sans motif';
      const pId = window.currentPatientId || ('patient_' + Date.now());
      window.currentPatientId = pId;
      const existingPatient = window.patients.find(p => p.id === pId);
      const currentUser = (auth && auth.currentUser) ? auth.currentUser : null;
      const ownerId = existingPatient?.ownerId || (currentUser ? currentUser.uid : 'local_user');
      const selectedGroupId = document.getElementById('field-shared-group')?.value || '';
      const grp = window.groups.find(g => g.id === selectedGroupId);
      const sharedGroupIds = selectedGroupId
        ? Array.from(new Set([...(existingPatient?.sharedGroupIds || []), selectedGroupId]))
        : (existingPatient?.sharedGroupIds || []);
      const memberIds = Array.from(new Set([
        ownerId,
        ...(existingPatient?.memberIds || []),
        ...(grp?.members || [])
      ]));

      if (!document.getElementById('field-obs-medicale').value.trim()) {
        generateObservationText();
      }

      const patientData = {
        id: pId,
        ownerId,
        sharedGroupIds,
        memberIds,
        salle: document.getElementById('field-salle')?.value.trim() || existingPatient?.salle || '',
        lit: document.getElementById('field-lit')?.value.trim() || existingPatient?.lit || '',
        nom,
        prenom,
        age: document.getElementById('field-age').value,
        sexe: document.getElementById('field-sexe').value,
        etatcivil: document.getElementById('field-etatcivil').value,
        profession: document.getElementById('field-profession').value,
        nse: document.getElementById('field-nse').value,
        scolarite: document.getElementById('field-scolarite').value,
        religion: document.getElementById('field-religion').value,
        fratrie: document.getElementById('field-fratrie').value,
        origine: document.getElementById('field-origine').value,
        nationalite: document.getElementById('field-nationalite').value,
        motif,
        atcdGyneco: document.getElementById('atcd-gyneco-free')?.value || '',
        atcdMedFree: document.getElementById('atcd-med-free')?.value || '',
        atcdPsyFree: document.getElementById('atcd-psy-free')?.value || '',
        atcdToxFree: document.getElementById('atcd-tox-free')?.value || '',
        biographie: document.getElementById('field-biographie').value,
        hdm: document.getElementById('field-hdm').value,
        obs_medicale: sanitizeGeneratedObservation(document.getElementById('field-obs-medicale').value),
        traitement: document.getElementById('field-traitement').value,
        updatedAt: new Date().toISOString(),
        evolutions: existingPatient ? (existingPatient.evolutions || []) : []
      };

      const idx = window.patients.findIndex(p => p.id === pId);
      if (idx >= 0) window.patients[idx] = patientData;
      else window.patients.push(patientData);
      
      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
      updatePatientCount();
      renderPatientsList();
      renderRoomsView();

      if (db && window.colRef) {
        if (!auth || !auth.currentUser) {
          showToast("Enregistré en local uniquement (connectez-vous pour synchroniser Firebase)");
        } else {
          try {
            await setDoc(doc(db, "patients_medobs", pId), patientData, { merge: true });
            showToast("Dossier enregistré sur Firebase & Local !");
          } catch (e) {
            console.error("Écriture Cloud échouée :", e);
            alert("Sauvegardé en local, mais erreur Firebase Firestore : " + (e.message || e.code));
          }
        }
      } else {
        showToast("Dossier enregistré en local !");
      }

      updateSaveStatusBadge(db && window.colRef && auth && auth.currentUser ? 'cloud' : 'local');
      if (!stayInForm) {
        switchView('list');
      }
    }

    function updateSaveStatusBadge(mode) {
      const badge = document.getElementById('form-save-status-badge');
      if (!badge) return;
      if (mode === 'cloud') {
        badge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800';
        badge.innerHTML = '<i class="fa-solid fa-cloud-check mr-1"></i> Enregistré Firebase';
      } else if (mode === 'local') {
        badge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-100 text-sky-800';
        badge.innerHTML = '<i class="fa-solid fa-hard-drive mr-1"></i> Enregistré Local';
      } else {
        badge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800';
        badge.innerHTML = '<i class="fa-solid fa-pen mr-1"></i> Modifications non enregistrées';
      }
    }

    let managedPatientId = null;
    let editingEvoIndex = null;

    function openRecordsManager(patientId, event) {
      if (event) event.stopPropagation();
      const p = (window.patients || []).find(x => x.id === patientId);
      if (!p) return;
      managedPatientId = p.id;
      editingEvoIndex = null;
      const panel = document.getElementById('records-manager-panel');
      if (!panel) return;
      panel.classList.remove('hidden');
      document.getElementById('mgr-evo-edit-box')?.classList.add('hidden');

      document.getElementById('mgr-patient-title').innerText = `${p.nom || 'Patient'} ${p.prenom || ''} ${p.age ? '(' + p.age + ')' : ''}`.trim();
      const updatedLabel = p.updatedAt ? new Date(p.updatedAt).toLocaleString('fr-FR') : 'Date inconnue';
      const locLabel = [p.salle, p.lit].filter(Boolean).join(' — ') || 'Sans lit';
      document.getElementById('mgr-patient-meta').innerText = `${locLabel} · Mis à jour : ${updatedLabel} · ${p.motif || 'Sans motif'}`;

      const editBtn = document.getElementById('mgr-edit-obs-btn');
      if (editBtn) editBtn.onclick = () => loadPatientIntoForm(p.id);

      const syncBtn = document.getElementById('mgr-sync-btn');
      if (syncBtn) syncBtn.onclick = () => syncPatientToFirebase(p.id);

      renderManagedEvolutions(p);
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function closeRecordsManager() {
      managedPatientId = null;
      editingEvoIndex = null;
      document.getElementById('records-manager-panel')?.classList.add('hidden');
      document.getElementById('mgr-evo-edit-box')?.classList.add('hidden');
    }

    async function syncPatientToFirebase(patientId) {
      const p = (window.patients || []).find(x => x.id === patientId);
      if (!p) return;
      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
      if (!db || !window.colRef) {
        showToast("Sauvegardé en local (Firebase non configuré)");
        return;
      }
      if (!auth || !auth.currentUser) {
        alert("Connectez-vous à votre compte Firebase pour synchroniser vers le cloud.");
        return;
      }
      try {
        await setDoc(doc(db, "patients_medobs", p.id), p, { merge: true });
        showToast("Dossier synchronisé avec Firebase !");
      } catch (e) {
        console.error("Erreur sync Firebase :", e);
        alert("Erreur de synchronisation Firebase : " + (e.message || e.code));
      }
    }

    function renderManagedEvolutions(p) {
      const listEl = document.getElementById('mgr-evolutions-list');
      if (!listEl) return;
      const evos = p.evolutions || [];
      if (evos.length === 0) {
        listEl.innerHTML = `<div class="text-xs text-slate-400 italic p-3 bg-slate-50 rounded-xl border">Aucune évolution enregistrée pour ce patient.</div>`;
        return;
      }
      listEl.innerHTML = evos.map((ev, idx) => `
        <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
          <div class="flex items-center justify-between gap-2">
            <div>
              <span class="font-bold text-medical-700">${ev.jour || 'Évolution'}</span>
              <span class="text-[10px] text-slate-500 ml-2">${ev.date || ''}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="startEditEvolution(${idx})" class="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg font-bold text-[11px]">
                <i class="fa-solid fa-pen"></i> Modifier
              </button>
              <button type="button" onclick="deleteEvolutionItem(${idx})" class="px-2 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg font-bold text-[11px]">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>
          ${ev.resume ? `<div><strong>Résumé :</strong> ${ev.resume}</div>` : ''}
          ${ev.presentation ? `<div class="bg-white p-2 rounded-lg border text-slate-700 whitespace-pre-line font-mono text-[11px]">${ev.presentation}</div>` : ''}
          ${ev.cat ? `<div class="text-slate-600"><strong>CAT :</strong> ${ev.cat}</div>` : ''}
        </div>
      `).join('');
    }

    function startEditEvolution(idx) {
      const p = (window.patients || []).find(x => x.id === managedPatientId);
      if (!p || !p.evolutions || !p.evolutions[idx]) return;
      editingEvoIndex = idx;
      const ev = p.evolutions[idx];
      document.getElementById('mgr-edit-evo-jour').value = ev.jour || '';
      document.getElementById('mgr-edit-evo-resume').value = ev.resume || '';
      document.getElementById('mgr-edit-evo-pres').value = ev.presentation || '';
      document.getElementById('mgr-edit-evo-cat').value = ev.cat || '';
      document.getElementById('mgr-evo-edit-box').classList.remove('hidden');
    }

    function cancelEditEvolution() {
      editingEvoIndex = null;
      document.getElementById('mgr-evo-edit-box')?.classList.add('hidden');
    }

    async function saveEditedEvolution() {
      if (!managedPatientId || editingEvoIndex === null) return;
      const p = (window.patients || []).find(x => x.id === managedPatientId);
      if (!p || !p.evolutions || !p.evolutions[editingEvoIndex]) return;

      const now = new Date();
      p.evolutions[editingEvoIndex] = {
        ...p.evolutions[editingEvoIndex],
        jour: document.getElementById('mgr-edit-evo-jour').value.trim() || p.evolutions[editingEvoIndex].jour,
        resume: document.getElementById('mgr-edit-evo-resume').value.trim(),
        presentation: document.getElementById('mgr-edit-evo-pres').value.trim(),
        cat: document.getElementById('mgr-edit-evo-cat').value.trim(),
        updatedAt: now.toISOString(),
        validee: true
      };
      p.updatedAt = now.toISOString();

      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
      if (db && window.colRef && auth && auth.currentUser) {
        try {
          await setDoc(doc(db, "patients_medobs", p.id), { evolutions: p.evolutions, updatedAt: p.updatedAt }, { merge: true });
          showToast("Évolution modifiée et enregistrée sur Firebase !");
        } catch (e) {
          alert("Modifié en local, mais erreur Firebase : " + (e.message || e.code));
        }
      } else {
        showToast("Évolution modifiée en local !");
      }

      cancelEditEvolution();
      renderManagedEvolutions(p);
      renderRoomsView();
      if (window.selectedRoomPatientId === p.id) selectRoomPatient(p.id);
    }

    async function deleteEvolutionItem(idx) {
      if (!managedPatientId) return;
      const p = (window.patients || []).find(x => x.id === managedPatientId);
      if (!p || !p.evolutions || !p.evolutions[idx]) return;
      if (!confirm("Supprimer cette évolution ?")) return;

      p.evolutions.splice(idx, 1);
      p.updatedAt = new Date().toISOString();
      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));

      if (db && window.colRef && auth && auth.currentUser) {
        try {
          await setDoc(doc(db, "patients_medobs", p.id), { evolutions: p.evolutions, updatedAt: p.updatedAt }, { merge: true });
        } catch (e) {
          console.error("Erreur suppression évolution Firebase :", e);
        }
      }

      renderManagedEvolutions(p);
      renderRoomsView();
      if (window.selectedRoomPatientId === p.id) selectRoomPatient(p.id);
      showToast("Évolution supprimée");
    }

    function loadPatientIntoForm(patientId) {
      const p = window.patients.find(p => p.id === patientId);
      if (!p) return;
      window.currentPatientId = p.id;

      document.getElementById('field-nom').value = p.nom || '';
      document.getElementById('field-prenom').value = p.prenom || '';
      document.getElementById('field-age').value = p.age || '';
      document.getElementById('field-sexe').value = p.sexe || 'M';
      const gynecoFree = document.getElementById('atcd-gyneco-free');
      if (gynecoFree) gynecoFree.value = p.atcdGyneco || '';
      toggleGynecoBlock();
      document.getElementById('field-etatcivil').value = p.etatcivil || '';
      document.getElementById('field-profession').value = p.profession || '';
      document.getElementById('field-nse').value = p.nse || '';
      document.getElementById('field-scolarite').value = p.scolarite || '';
      document.getElementById('field-religion').value = p.religion || '';
      document.getElementById('field-fratrie').value = p.fratrie || '';
      document.getElementById('field-origine').value = p.origine || '';
      document.getElementById('field-nationalite').value = p.nationalite || 'Malagasy';
      if (document.getElementById('field-salle')) document.getElementById('field-salle').value = p.salle || '';
      if (document.getElementById('field-lit')) document.getElementById('field-lit').value = p.lit || '';
      if (document.getElementById('field-shared-group')) {
        document.getElementById('field-shared-group').value = (p.sharedGroupIds && p.sharedGroupIds[0]) || '';
      }
      document.getElementById('field-motif').value = p.motif || '';
      document.getElementById('field-biographie').value = p.biographie || '';
      document.getElementById('field-hdm').value = p.hdm || '';
      document.getElementById('field-obs-medicale').value = p.obs_medicale || '';
      document.getElementById('field-traitement').value = p.traitement || '';

      updateFormHeader(`${p.nom || 'Patient'} ${p.prenom || ''}`, p.motif || '');
      renderEvolutionsList(p.evolutions || []);
      switchView('form');
      switchFormTab('obs');
    }

    async function deletePatient(patientId, event) {
      event.stopPropagation();
      const target = (window.patients || []).find(p => p.id === patientId);
      const actorId = getActiveUserId();
      if (target && target.ownerId && target.ownerId !== 'local_user' && actorId !== 'local_user' && target.ownerId !== actorId) {
        alert("Suppression réservée au créateur du dossier.");
        return;
      }
      if (confirm("Supprimer ce dossier ?")) {
        try {
          if (db) await deleteDoc(doc(db, "patients_medobs", patientId));
        } catch(e) {}
        window.patients = window.patients.filter(p => p.id !== patientId);
        localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
        updatePatientCount();
        renderPatientsList();
        renderRoomsView();
        showToast("Dossier supprimé");
      }
    }

    function updateFormHeader(title, subtitle) {
      document.getElementById('display-patient-name').innerText = title;
      document.getElementById('display-patient-info').innerText = subtitle;
    }

    function updatePatientCount() {
      document.getElementById('patient-count').innerText = window.patients.length;
    }

    function renderPatientsList() {
      const container = document.getElementById('patients-container');
      const searchQuery = (document.getElementById('search-patient')?.value || '').toLowerCase();
      const filtered = window.patients.filter(p => 
        (p.nom && p.nom.toLowerCase().includes(searchQuery)) || 
        (p.prenom && p.prenom.toLowerCase().includes(searchQuery)) || 
        (p.motif && p.motif.toLowerCase().includes(searchQuery))
      );

      if (filtered.length === 0) {
        container.innerHTML = `<div class="text-center py-10 bg-white rounded-2xl border border-dashed p-6"><p class="text-sm font-semibold text-slate-500">Aucun patient enregistré</p></div>`;
        return;
      }
      container.innerHTML = filtered.map(p => `
        <div onclick="loadPatientIntoForm('${p.id}')" class="bg-white p-3.5 rounded-2xl border shadow-sm hover:border-sky-400 transition cursor-pointer flex items-center justify-between touch-btn">
          <div>
            <h4 class="font-bold text-slate-800 text-sm">${p.nom || 'Patient'} ${p.prenom || ''} (${p.age || '?'} ans)${p.salle || p.lit ? ` — <span class="text-medical-700">${p.salle || ''} ${p.lit || ''}</span>` : ''}</h4>
            <p class="text-xs text-slate-600 line-clamp-1">${p.motif || 'Sans motif'}</p>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="openRecordsManager('${p.id}', event)" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold">
              <i class="fa-solid fa-sliders"></i> Gérer
            </button>
            <button onclick="deletePatient('${p.id}', event)" class="p-2 text-slate-300 hover:text-rose-500"><i class="fa-solid fa-trash-can text-sm"></i></button>
          </div>
        </div>
      `).join('');
    }
    // =========================================================================
    const MEDOBS_GROUP_ROLES = {
      ADMIN: 'admin',
      MEMBER: 'member'
    };

    window.pendingGroupDissolutionId = null;

    function canManageMedObsGroup(group, userId) {
      if (!group || !userId) return false;
      if (userId === 'local_user') return true;
      return group.createdBy === userId || (Array.isArray(group.adminIds) && group.adminIds.includes(userId));
    }

    function isMedObsGroupActive(group) {
      return !!group && group.status !== 'dissolved';
    }

    function getActiveMedObsGroups() {
      return (window.groups || []).filter(isMedObsGroupActive);
    }

    async function persistGroupAndRecordsState(groupObj, updatedRecords = null) {
      window.groups = (window.groups || []).map(g => g.id === groupObj.id ? groupObj : g);
      localStorage.setItem('medobs_groups_local', JSON.stringify(window.groups));

      if (Array.isArray(updatedRecords)) {
        window.patients = updatedRecords;
        localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
        updatePatientCount();
        renderPatientsList();
        renderRoomsView();
      }

      const user = (auth && auth.currentUser) ? auth.currentUser : null;
      if (db && user) {
        try {
          await setDoc(doc(db, "groups", groupObj.id), groupObj, { merge: true });
        } catch (e) {
          console.warn("Erreur sync groupe Firestore :", e);
        }

        if (Array.isArray(updatedRecords)) {
          for (const rec of updatedRecords) {
            if (rec && rec._groupDetached) {
              const cleanRec = { ...rec };
              delete cleanRec._groupDetached;
              try {
                await setDoc(doc(db, "patients_medobs", cleanRec.id), cleanRec, { merge: true });
              } catch (e) {
                console.warn("Erreur détachement groupe patient Firestore :", e);
              }
            }
          }
        }
      }
    }

    async function handleRenameGroup(groupId) {
      const grp = (window.groups || []).find(g => g.id === groupId);
      const actorId = getActiveUserId();
      if (!grp || !isMedObsGroupActive(grp)) return;
      if (!canManageMedObsGroup(grp, actorId)) {
        alert("Seul le créateur ou l'administrateur du groupe peut le renommer.");
        return;
      }
      const nextName = prompt("Nouveau nom du groupe (ex: Garde / Unité / Période) :", grp.name || "");
      if (nextName === null) return;
      const trimmed = nextName.trim();
      if (!trimmed) {
        alert("Le nom du groupe ne peut pas être vide.");
        return;
      }

      const updatedGroup = {
        ...grp,
        name: trimmed,
        updatedAt: new Date().toISOString()
      };
      await persistGroupAndRecordsState(updatedGroup);
      renderGroupOptions();
      renderGroupsList();
      showToast(`Groupe renommé en "${trimmed}"`);
    }

    async function handleAddGroupMember(groupId) {
      const grp = (window.groups || []).find(g => g.id === groupId);
      const actorId = getActiveUserId();
      if (!grp || !isMedObsGroupActive(grp)) return;
      if (!canManageMedObsGroup(grp, actorId)) {
        alert("Seul le créateur ou l'administrateur peut ajouter un membre.");
        return;
      }
      const rawIdentifier = prompt("Matricule ou e-mail de secours du membre à ajouter :");
      if (rawIdentifier === null) return;
      const cleanId = rawIdentifier.trim();
      if (!cleanId) {
        alert("Veuillez saisir un matricule ou un e-mail valide.");
        return;
      }

      let resolvedMemberId = cleanId;
      const user = (auth && auth.currentUser) ? auth.currentUser : null;
      if (db && user) {
        const lower = cleanId.toLowerCase();
        const mat = normalizeMatricule(cleanId);
        try {
          if (mat) {
            const snapMat = await getDocs(query(collection(db, "users"), where("matricule", "==", mat)));
            snapMat.forEach(d => { resolvedMemberId = d.id; });
          }
          if (resolvedMemberId === cleanId) {
            const snapMail = await getDocs(query(collection(db, "users"), where("email", "==", lower)));
            snapMail.forEach(d => { resolvedMemberId = d.id; });
          }
          if (resolvedMemberId === cleanId) {
            const snapBackup = await getDocs(query(collection(db, "users"), where("backupEmail", "==", lower)));
            snapBackup.forEach(d => { resolvedMemberId = d.id; });
          }
        } catch (_) {}
      }

      const members = Array.isArray(grp.members) ? grp.members : [];
      if (members.includes(resolvedMemberId) || members.includes(cleanId)) {
        alert("Ce membre fait déjà partie du groupe.");
        return;
      }

      const updatedGroup = {
        ...grp,
        members: [...members, resolvedMemberId],
        updatedAt: new Date().toISOString()
      };
      await persistGroupAndRecordsState(updatedGroup);
      renderGroupsList();
      showToast("Membre ajouté au groupe");
    }

    async function handleRemoveOrLeaveGroup(groupId, targetMemberId = null) {
      const grp = (window.groups || []).find(g => g.id === groupId);
      const actorId = getActiveUserId();
      if (!grp || !isMedObsGroupActive(grp)) return;

      const memberToRemove = targetMemberId || actorId;
      const isSelfLeaving = actorId === memberToRemove;

      if (!isSelfLeaving && !canManageMedObsGroup(grp, actorId)) {
        alert("Vous n'avez pas l'autorisation de retirer ce membre.");
        return;
      }

      if (isSelfLeaving && memberToRemove === grp.createdBy && (grp.members || []).length > 1) {
        alert("En tant que créateur, dissolvez le groupe ou retirez d'abord les autres membres avant de le quitter.");
        return;
      }

      const updatedMembers = (grp.members || []).filter(m => m !== memberToRemove);
      const updatedGroup = {
        ...grp,
        members: updatedMembers,
        updatedAt: new Date().toISOString()
      };

      await persistGroupAndRecordsState(updatedGroup);
      renderGroupOptions();
      renderGroupsList();
      showToast(isSelfLeaving ? "Vous avez quitté le groupe" : "Membre retiré du groupe");
    }

    function requestDissolveGroup(groupId) {
      const grp = (window.groups || []).find(g => g.id === groupId);
      const actorId = getActiveUserId();
      if (!grp || !isMedObsGroupActive(grp)) return;
      if (!canManageMedObsGroup(grp, actorId)) {
        alert("Seul le créateur ou l'administrateur peut dissoudre le groupe.");
        return;
      }
      window.pendingGroupDissolutionId = groupId;
      renderGroupsList();
    }

    function cancelDissolveGroup() {
      window.pendingGroupDissolutionId = null;
      renderGroupsList();
    }

    async function confirmDissolveGroup(groupId, keepPeriodTrace = true) {
      const grp = (window.groups || []).find(g => g.id === groupId);
      const actorId = getActiveUserId();
      if (!grp || !isMedObsGroupActive(grp)) return;
      if (!canManageMedObsGroup(grp, actorId)) {
        alert("Seul le créateur ou l'administrateur peut dissoudre le groupe.");
        return;
      }

      const dissolvedAt = new Date().toISOString();

      // Règle de sécurité : aucun dossier patient n'est supprimé ; seul le lien au groupe est retiré
      const updatedRecords = (window.patients || []).map(rec => {
        const sharedIds = Array.isArray(rec.sharedGroupIds) ? rec.sharedGroupIds : [];
        if (!sharedIds.includes(grp.id)) return rec;

        const remainingGroupIds = sharedIds.filter(id => id !== grp.id);
        const existingTraces = Array.isArray(rec.groupHistoryTraces) ? rec.groupHistoryTraces : [];
        return {
          ...rec,
          sharedGroupIds: remainingGroupIds,
          groupHistoryTraces: keepPeriodTrace
            ? [...existingTraces, { groupId: grp.id, groupName: grp.name, dissolvedAt }]
            : existingTraces,
          updatedAt: dissolvedAt,
          _groupDetached: true
        };
      });

      const dissolvedGroup = {
        ...grp,
        status: 'dissolved',
        dissolvedAt,
        dissolvedBy: actorId,
        archivedSnapshot: keepPeriodTrace
          ? {
              id: grp.id,
              name: grp.name,
              membersCount: (grp.members || []).length,
              createdAt: grp.createdAt || dissolvedAt,
              dissolvedAt
            }
          : null
      };

      window.pendingGroupDissolutionId = null;
      await persistGroupAndRecordsState(dissolvedGroup, updatedRecords);

      const selGroup = document.getElementById('field-shared-group');
      if (selGroup && selGroup.value === grp.id) {
        selGroup.value = '';
      }

      renderGroupOptions();
      renderGroupsList();
      showToast(`Groupe "${grp.name}" dissous — tous les dossiers patients sont conservés`);
    }

    function renderGroupOptions() {
      const sel = document.getElementById('field-shared-group');
      if (!sel) return;
      const currentVal = sel.value;
      const activeGroups = getActiveMedObsGroups();
      sel.innerHTML = `<option value="">Privé (moi uniquement)</option>` +
        activeGroups.map(g => `<option value="${g.id}">${g.name || g.id}</option>`).join('');
      sel.value = activeGroups.some(g => g.id === currentVal) ? currentVal : '';
    }

    function renderGroupsList() {
      const box = document.getElementById('groups-list-box');
      if (!box) return;
      const actorId = getActiveUserId();
      const activeGroups = getActiveMedObsGroups();
      const archivedGroups = (window.groups || []).filter(g => g.status === 'dissolved' && g.archivedSnapshot);

      if (activeGroups.length === 0 && archivedGroups.length === 0) {
        box.innerHTML = `<div class="text-slate-400 italic">Aucun groupe créé pour l'instant.</div>`;
        return;
      }

      const activeHtml = activeGroups.map(g => {
        const isAdmin = canManageMedObsGroup(g, actorId);
        const membersCount = (g.members || []).length;
        const isConfirming = window.pendingGroupDissolutionId === g.id;
        const safeId = String(g.id).replace(/'/g, "\\'");

        return `
          <div class="p-2.5 rounded-xl border bg-slate-50 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div>
                <span class="font-bold text-slate-800">${g.name || g.id}</span>
                <span class="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${isAdmin ? 'bg-teal-100 text-teal-800' : 'bg-slate-200 text-slate-700'}">${isAdmin ? 'Admin' : 'Membre'}</span>
              </div>
              <span class="text-[10px] text-slate-500 font-semibold">${membersCount} membre(s)</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${isAdmin ? `
                <button type="button" onclick="handleRenameGroup('${safeId}')" class="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 border text-[11px] font-semibold text-slate-700">Renommer</button>
                <button type="button" onclick="handleAddGroupMember('${safeId}')" class="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 border text-[11px] font-semibold text-teal-700">+ Membre</button>
                <button type="button" onclick="requestDissolveGroup('${safeId}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[11px] font-bold text-rose-700">Dissoudre</button>
              ` : `
                <button type="button" onclick="handleRemoveOrLeaveGroup('${safeId}')" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-800">Quitter le groupe</button>
              `}
            </div>
            ${isConfirming ? `
              <div class="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-900 space-y-2">
                <p class="font-semibold">Dissoudre « ${g.name || g.id} » (${membersCount} membre(s)) ? Le groupe sera retiré pour tous les membres. Aucun dossier patient ne sera supprimé.</p>
                <div class="flex flex-wrap gap-1.5">
                  <button type="button" onclick="confirmDissolveGroup('${safeId}', true)" class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold">Confirmer (garder trace période)</button>
                  <button type="button" onclick="confirmDissolveGroup('${safeId}', false)" class="px-2.5 py-1 rounded-lg bg-rose-800 hover:bg-rose-900 text-white font-semibold">Dissoudre sans trace</button>
                  <button type="button" onclick="cancelDissolveGroup()" class="px-2.5 py-1 rounded-lg bg-white border text-slate-700 font-semibold">Annuler</button>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      const archiveHtml = archivedGroups.length > 0 ? `
        <div class="pt-2 border-t space-y-1">
          <span class="text-[10px] font-bold uppercase text-slate-400">Traces de périodes dissoutes</span>
          ${archivedGroups.map(g => `
            <div class="p-2 rounded-lg border border-dashed bg-slate-50/70 text-[11px] text-slate-500 flex items-center justify-between">
              <span>${g.archivedSnapshot.name}</span>
              <span class="text-[10px]">${(g.archivedSnapshot.dissolvedAt || '').slice(0, 10)}</span>
            </div>
          `).join('')}
        </div>
      ` : '';

      box.innerHTML = (activeHtml || `<div class="text-slate-400 italic">Aucun groupe actif.</div>`) + archiveHtml;
    }

    function openGroupsModal() {
      renderGroupsList();
      document.getElementById('groups-modal').classList.remove('hidden');
    }

    function closeGroupsModal() {
      document.getElementById('groups-modal').classList.add('hidden');
    }

    async function handleCreateGroup() {
      const name = document.getElementById('new-group-name').value.trim();
      const rawEmails = document.getElementById('new-group-emails').value.trim();
      if (!name) {
        alert("Donnez un nom au groupe.");
        return;
      }
      const user = (auth && auth.currentUser) ? auth.currentUser : null;
      const memberIds = new Set([user ? user.uid : 'local_user']);
      const identifiers = rawEmails.split(',').map(s => s.trim()).filter(Boolean);

      if (db && user) {
        for (const rawId of identifiers) {
          const lower = rawId.toLowerCase();
          const mat = normalizeMatricule(rawId);
          try {
            if (mat) {
              const snapMat = await getDocs(query(collection(db, "users"), where("matricule", "==", mat)));
              snapMat.forEach(d => memberIds.add(d.id));
            }
            const snapMail = await getDocs(query(collection(db, "users"), where("email", "==", lower)));
            snapMail.forEach(d => memberIds.add(d.id));
            const snapBackup = await getDocs(query(collection(db, "users"), where("backupEmail", "==", lower)));
            snapBackup.forEach(d => memberIds.add(d.id));
          } catch (_) {}
        }
      }

      const groupObj = {
        id: 'group_' + Date.now(),
        name,
        createdBy: user ? user.uid : 'local_user',
        members: Array.from(memberIds),
        createdAt: new Date().toISOString()
      };

      window.groups = [...(window.groups || []), groupObj];
      localStorage.setItem('medobs_groups_local', JSON.stringify(window.groups));
      if (db && user) {
        try { await setDoc(doc(db, "groups", groupObj.id), groupObj); } catch (_) {}
      }

      document.getElementById('new-group-name').value = '';
      document.getElementById('new-group-emails').value = '';
      renderGroupOptions();
      renderGroupsList();
      showToast("Groupe créé !");
    }

    async function addEvolutionEntry() {
      if (!window.currentPatientId) return;
      const p = window.patients.find(p => p.id === window.currentPatientId);
      if (!p) return;

      const now = new Date();
      const evoData = {
        dateISO: now.toISOString(),
        date: now.toLocaleDateString('fr-FR') + ' ' + now.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'}),
        author: getCurrentAuthorLabel(),
        authorId: getActiveUserId(),
        jour: document.getElementById('evo-jour-tag').value.trim() || "J2 d'hospitalisation",
        resume: document.getElementById('evo-resume-text').value.trim(),
        presentation: document.getElementById('evo-presentation-text').value.trim(),
        cat: document.getElementById('evo-cat-text').value.trim(),
        validee: true
      };

      const updatedEvolutions = [evoData, ...(p.evolutions || [])];

      try {
        if (db) await setDoc(doc(db, "patients_medobs", window.currentPatientId), { evolutions: updatedEvolutions }, { merge: true });
      } catch(e) {}

      p.evolutions = updatedEvolutions;
      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
      showToast("Évolution enregistrée !");
      renderEvolutionsList(updatedEvolutions);
      renderRoomsView();
    }

    function renderEvolutionsList(evos) {
      document.getElementById('evo-count').innerText = evos ? evos.length : 0;
      const container = document.getElementById('evo-history-list');
      if (!evos || evos.length === 0) {
        container.innerHTML = `<div class="text-center py-4 text-xs text-slate-400 bg-white rounded-xl border">Aucune évolution enregistrée</div>`;
        return;
      }
      const sorted = [...evos].sort((a, b) => String(b.dateISO || b.date || '').localeCompare(String(a.dateISO || a.date || '')));
      container.innerHTML = sorted.map(e => `
        <div class="bg-white p-3 rounded-xl border space-y-1 text-xs">
          <div class="font-bold text-medical-700">${e.jour} - ${e.date}</div>
          ${e.presentation ? `<p class="bg-sky-50 p-2 rounded text-slate-800 font-mono"><strong>Présentation :</strong> ${e.presentation}</p>` : ''}
          ${e.resume ? `<p><strong>Résumé :</strong> ${e.resume}</p>` : ''}
          ${e.cat ? `<p><strong>CAT :</strong> ${e.cat}</p>` : ''}
        </div>
      `).join('');
    }

    function generateStaffReport() {
      if (!document.getElementById('field-obs-medicale').value.trim()) {
        generateObservationText();
      }
      const nom = document.getElementById('field-nom').value || 'Patient';
      const obsMed = document.getElementById('field-obs-medicale').value || '';
      const traitement = document.getElementById('field-traitement').value || '';

      const output = `
        <div class="space-y-4 text-slate-800 text-xs font-mono bg-slate-50 p-4 rounded-xl border border-slate-200">
          <p><strong>- Dossier patient : ${nom}</strong></p>
          <div>
            <p class="font-bold text-medical-700 underline">- Synthèse de l'Observation Médicale :</p>
            <p class="whitespace-pre-line">${obsMed}</p>
          </div>
          <div>
            <p class="font-bold text-medical-700 underline">- Traitement :</p>
            <p class="whitespace-pre-line">${traitement}</p>
          </div>
        </div>
      `;
      document.getElementById('staff-report-output').innerHTML = output;
      showToast("Fiche d'évolution actualisée !");
    }

    function copyObservationForAI() {
      if (!document.getElementById('field-obs-medicale').value.trim()) {
        generateObservationText();
      }
      const obsVal = document.getElementById('field-obs-medicale').value;
      navigator.clipboard.writeText(obsVal).then(() => showToast("📋 Observation copiée !"));
    }

    function copyEvolutionForAI() {
      const evoText = document.getElementById('evo-presentation-text').value;
      navigator.clipboard.writeText(evoText).then(() => showToast("📋 Évolution copiée !"));
    }

    function toggleMessengerBubble() {
      document.getElementById('messenger-window').classList.toggle('hidden');
    }

    function sendQuickPrompt(text) {
      document.getElementById('chat-input').value = text;
      sendMessage();
    }

    async function sendMessage() {
      const input = document.getElementById('chat-input');
      const text = input.value.trim();
      if (!text) return;
      const chatContainer = document.getElementById('chat-messages');
      const safeUserText = text.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
      chatContainer.innerHTML += `<div class="flex items-start justify-end gap-2"><div class="bg-indigo-600 text-white p-3 rounded-2xl shadow-sm max-w-[85%]">${safeUserText}</div></div>`;
      input.value = '';
      chatContainer.scrollTop = chatContainer.scrollHeight;

      const loadingId = 'ai-loading-' + Date.now();
      chatContainer.innerHTML += `<div id="${loadingId}" class="flex items-start gap-2"><div class="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">IA</div><div class="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 text-slate-400 italic max-w-[85%]">Rédaction en cours...</div></div>`;
      chatContainer.scrollTop = chatContainer.scrollHeight;

      try {
        const reply = await callSelectedAIProvider(
          "Tu es un assistant clinicien senior expert en psychiatrie et neurologie. Réponds de manière précise, structurée et concise en français.",
          text
        );
        const safeReply = reply.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
        const loader = document.getElementById(loadingId);
        if (loader) {
          loader.innerHTML = `<div class="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">IA</div><div class="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 text-slate-700 max-w-[85%] leading-relaxed">${safeReply}</div>`;
        }
      } catch (err) {
        const loader = document.getElementById(loadingId);
        if (loader) {
          loader.innerHTML = `<div class="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">!</div><div class="bg-rose-50 p-3 rounded-2xl shadow-sm border border-rose-200 text-rose-700 max-w-[85%]">${err.message}</div>`;
        }
      }
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    function showToast(msg) {
      const t = document.getElementById('toast');
      if (!t) return;
      document.getElementById('toast-text').innerText = msg;
      t.classList.add('flex');
      t.classList.remove('hidden');
      setTimeout(() => {
        t.classList.remove('flex');
        t.classList.add('hidden');
      }, 2500);
    }
