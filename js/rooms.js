function getTodayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getCurrentPatient() {
  const id = window.currentPatientId || window.selectedRoomPatientId;
  if (!id || !Array.isArray(window.patients)) return null;
  return window.patients.find(p => p.id === id) || null;
}

function getEvolutionsList() {
  const p = getCurrentPatient();
  if (p && Array.isArray(p.evolutions)) return p.evolutions;
  return Array.isArray(window.currentEvolutions) ? window.currentEvolutions : [];
}

function getAllTimelineDates() {
  const set = new Set();
  const today = getTodayISO();
  const [y, m, d] = today.split('-').map(Number);

  for (let i = 0; i <= historyDaysSpan; i++) {
    const dt = new Date(y, m - 1, d - i);
    set.add(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`);
  }

  getEvolutionsList().forEach(ev => {
    const iso = (ev.dateISO || ev.date || ev.createdAt || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) set.add(iso);
  });

  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

function formatDateBadge(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    dayName: iso === getTodayISO() ? "Auj." : dt.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''),
    dayNum: String(d).padStart(2, '0'),
    monthName: dt.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')
  };
}

function renderEvolutionChronology() {
  const datesBar = document.getElementById('evo-dates-bar');
  const cardsStream = document.getElementById('evo-cards-stream');
  if (!datesBar || !cardsStream) return;

  const dates = getAllTimelineDates();
  const evolutions = getEvolutionsList();

  const mapByDate = {};
  evolutions.forEach(ev => {
    const iso = (ev.dateISO || ev.date || ev.createdAt || '').slice(0, 10);
    if (!iso) return;
    if (!mapByDate[iso]) mapByDate[iso] = [];
    mapByDate[iso].push(ev);
  });

  datesBar.innerHTML = dates.map(iso => {
    const { dayName, dayNum, monthName } = formatDateBadge(iso);
    const selected = iso === activeEvoDate;
    const count = (mapByDate[iso] || []).length;

    return `
      <button
        type="button"
        onclick="focusEvolutionDate('${iso}')"
        class="shrink-0 min-w-[78px] px-3 py-2.5 rounded-2xl border flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
          selected
            ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
            : 'bg-white text-slate-800 border-slate-200 hover:bg-sky-50'
        }"
      >
        <span class="text-[11px] font-bold uppercase ${selected ? 'text-sky-100' : 'text-slate-400'}">${dayName}</span>
        <span class="text-lg font-extrabold leading-tight">${dayNum}</span>
        <span class="text-[11px] font-medium ${selected ? 'text-sky-100' : 'text-slate-500'}">${monthName}</span>
        <span class="mt-0.5 text-[10px] px-1.5 rounded-full font-bold ${
          count > 0
            ? (selected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700')
            : 'opacity-0'
        }">${count || 0}</span>
      </button>
    `;
  }).join('');

  cardsStream.innerHTML = dates.map(iso => {
    const { dayName, dayNum, monthName } = formatDateBadge(iso);
    const items = mapByDate[iso] || [];
    const isSelected = iso === activeEvoDate;

    const bodyHtml = items.length > 0
      ? items.map((ev, i) => `
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
            <div class="text-[11px] font-bold text-slate-400 mb-1">${ev.jour || `Note #${i + 1}`}</div>
            ${ev.presentation || ev.resume || ev.text || ev.content || ''}
            ${ev.cat ? `<div class="text-[11px] text-slate-500 mt-1"><strong>CAT :</strong> ${ev.cat}</div>` : ''}
          </div>
        `).join('')
      : `<div class="text-xs text-slate-400 italic py-4 text-center">Aucune évolution saisie pour cette date.</div>`;

    return `
      <div
        id="evo-card-${iso}"
        onclick="focusEvolutionDate('${iso}')"
        class="snap-start shrink-0 w-[290px] sm:w-[340px] bg-white rounded-2xl border p-3.5 flex flex-col gap-2.5 transition-all cursor-pointer ${
          isSelected ? 'border-sky-500 ring-2 ring-sky-500/20' : 'border-slate-200'
        }"
      >
        <div class="flex items-center justify-between border-b border-slate-100 pb-2">
          <div>
            <div class="text-xs font-extrabold text-slate-800">${dayName} ${dayNum} ${monthName}</div>
            <div class="text-[11px] text-slate-400">${iso}</div>
          </div>
          <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${
            items.length > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
          }">
            ${items.length > 0 ? `${items.length} entrée${items.length > 1 ? 's' : ''}` : 'Vide'}
          </span>
        </div>
        <div class="space-y-2 max-h-56 overflow-y-auto pr-0.5">
          ${bodyHtml}
        </div>
      </div>
    `;
  }).join('');

  refreshPresentationEvolutionPreview();
}

function focusEvolutionDate(iso) {
  activeEvoDate = iso;
  renderEvolutionChronology();
  const card = document.getElementById(`evo-card-${iso}`);
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  const dateBadge = document.getElementById('pres-active-date-badge');
  if (dateBadge) {
    dateBadge.textContent = iso === getTodayISO() ? `Date : Aujourd'hui (${iso})` : `Date : ${iso}`;
  }
}

function jumpToTodayEvolution() {
  focusEvolutionDate(getTodayISO());
}

function extendEvolutionHistory(days = 7) {
  historyDaysSpan += days;
  renderEvolutionChronology();
}

function getGeneratedObservationSource() {
  const candidates = [
    document.getElementById('field-obs-medicale')?.value,
    window.lastGeneratedObservation
  ];

  for (const val of candidates) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }

  if (typeof collectFormDataForSkeleton === 'function' && typeof buildStrictObservationDraft === 'function') {
    try {
      const data = collectFormDataForSkeleton();
      return buildStrictObservationDraft(data).trim();
    } catch (_) {}
  }
  return '';
}

function refreshPresentationEvolutionPreview() {
  const evoEl = document.getElementById('pres-evo-output');
  if (!evoEl) return;

  const list = getEvolutionsList();
  const targetDate = activeEvoDate || getTodayISO();
  const matching = list.filter(ev => (ev.dateISO || ev.date || ev.createdAt || '').slice(0, 10) === targetDate);

  if (matching.length > 0) {
    evoEl.textContent = matching
      .map((ev, i) => {
        const head = [ev.jour, ev.date].filter(Boolean).join(' · ') || `Note #${i + 1}`;
        const body = [
          ev.resume ? `Résumé : ${ev.resume}` : '',
          ev.presentation || ev.text || ev.content || '',
          ev.cat ? `CAT : ${ev.cat}` : ''
        ].filter(Boolean).join('\n');
        return `--- ${head} ---\n${body}`;
      })
      .join('\n\n');
    return;
  }

  if (list.length > 0) {
    const first = list[0];
    const txt = (first.presentation || first.resume || first.text || first.content || '').trim();
    const header = [first.jour, first.date].filter(Boolean).join(' — ');
    evoEl.textContent = txt ? (header ? `[${header}]\n${txt}` : txt) : 'Aucune évolution rédigée pour le moment.';
    return;
  }

  evoEl.textContent = 'Aucune évolution rédigée pour le moment.';
}

function refreshPresentationTab() {
  const titleEl = document.getElementById('pres-patient-title');
  const metaEl = document.getElementById('pres-patient-meta');
  const dateBadge = document.getElementById('pres-active-date-badge');
  const obsEl = document.getElementById('pres-obs-output');

  const patient = getCurrentPatient();
  if (titleEl) {
    const fullName = [patient?.nom, patient?.prenom].filter(Boolean).join(' ').trim();
    titleEl.textContent = fullName || 'Présentation clinique';
  }
  if (metaEl) {
    const infos = [
      patient?.age ? `${patient.age} ans` : '',
      patient?.sexe === 'F' ? 'Femme' : patient?.sexe === 'M' ? 'Homme' : '',
      patient?.salle ? `Salle ${patient.salle}` : '',
      patient?.lit ? `Lit ${patient.lit}` : ''
    ].filter(Boolean);
    metaEl.textContent = infos.length > 0 ? infos.join(' · ') : 'Dossier courant';
  }
  if (dateBadge) {
    const d = activeEvoDate || getTodayISO();
    dateBadge.textContent = d === getTodayISO() ? `Date : Aujourd'hui (${d})` : `Date : ${d}`;
  }
  if (obsEl) {
    const obsText = getGeneratedObservationSource();
    obsEl.textContent = obsText || 'Aucune observation rédigée pour le moment.';
  }

  refreshPresentationEvolutionPreview();
}

function copyElementText(elementId) {
  const el = document.getElementById(elementId);
  const text = (el?.innerText || '').trim();
  if (!text) return;
  navigator.clipboard?.writeText(text).then(() => {
    if (typeof showToast === 'function') showToast("Copié dans le presse-papiers !");
  }).catch(() => {});
}

function copyPresentationFull() {
  const obs = (document.getElementById('pres-obs-output')?.innerText || '').trim();
  const evo = (document.getElementById('pres-evo-output')?.innerText || '').trim();
  const combined = ['=== ÉVOLUTION ===', evo, '', '=== OBSERVATION MÉDICALE ===', obs].join('\n');
  navigator.clipboard?.writeText(combined).then(() => {
    if (typeof showToast === 'function') showToast("Présentation complète copiée !");
  }).catch(() => {});
}
    

    function todayDateKey() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function isEvolutionValidatedToday(patient) {
      const evos = patient.evolutions || [];
      const tKey = todayDateKey();
      const todayFr = new Date().toLocaleDateString('fr-FR');
      return evos.some(e => {
        if (e.validee === false) return false;
        if (e.dateISO && String(e.dateISO).startsWith(tKey)) return true;
        if (e.date && String(e.date).startsWith(todayFr)) return true;
        return false;
      });
    }

    function setRoomFilter(flt) {
      window.roomFilter = flt;
      ['all', 'pending', 'done'].forEach(k => {
        const el = document.getElementById('rflt-' + k);
        if (!el) return;
        el.classList.toggle('ring-2', k === flt);
        el.classList.toggle('ring-medical-600', k === flt);
      });
      renderRoomsView();
    }

    function selectRoomPatient(patientId) {
      const p = window.patients.find(x => x.id === patientId);
      if (!p) return;
      window.selectedRoomPatientId = p.id;
      renderRoomsView();

      document.getElementById('room-empty-state').classList.add('hidden');
      document.getElementById('room-detail-panel').classList.remove('hidden');

      const done = isEvolutionValidatedToday(p);
      document.getElementById('room-ws-title').innerText = `${p.nom || 'Patient'} ${p.prenom || ''} ${p.age ? '(' + p.age + ')' : ''}`.trim();
      document.getElementById('room-ws-motif').innerText = p.motif || 'Observation médicale';
      document.getElementById('room-ws-salle').value = p.salle || '';
      document.getElementById('room-ws-lit').value = p.lit || '';

      const statusBadge = document.getElementById('room-ws-status');
      statusBadge.className = `text-[11px] font-bold px-2.5 py-0.5 rounded-full ${done ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800 cursor-pointer hover:bg-amber-200 underline'}`;
      statusBadge.innerText = done ? 'Évolution du jour validée' : "→ Saisir l'évolution";
      statusBadge.onclick = () => goToEvolutionEntryForSelectedBed();

      const sortedEvos = [...(p.evolutions || [])].sort((a, b) =>
        String(b.dateISO || b.date || '').localeCompare(String(a.dateISO || a.date || ''))
      );

      document.getElementById('room-retrograde-evos').innerHTML = sortedEvos.length === 0
        ? `<div class="text-xs text-slate-400 italic p-3 bg-slate-50 rounded-xl border">Aucune évolution enregistrée.</div>`
        : sortedEvos.map(e => `
          <div class="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
            <div class="flex items-center justify-between font-bold">
              <span class="text-medical-700">${e.jour || 'Évolution'}</span>
              <span class="text-[10px] text-slate-500">${e.date || ''}</span>
            </div>
            ${e.resume ? `<div><strong>Résumé :</strong> ${e.resume}</div>` : ''}
            ${e.presentation ? `<div class="bg-white p-2 rounded-lg border text-slate-700 whitespace-pre-line font-mono text-[11px]">${e.presentation}</div>` : ''}
            ${e.cat ? `<div class="text-slate-600"><strong>CAT :</strong> ${e.cat}</div>` : ''}
          </div>
        `).join('');

      const obsFull = (p.obs_medicale && p.obs_medicale.trim())
        ? sanitizeGeneratedObservation(p.obs_medicale)
        : buildStrictObservationDraft(p);
      document.getElementById('room-full-obs-text').innerText = obsFull;
    }

    async function saveRoomBedFromPanel() {
      if (!window.selectedRoomPatientId) return;
      const p = window.patients.find(x => x.id === window.selectedRoomPatientId);
      if (!p) return;
      p.salle = document.getElementById('room-ws-salle').value.trim();
      p.lit = document.getElementById('room-ws-lit').value.trim();
      p.updatedAt = new Date().toISOString();
      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
      if (db && window.colRef) {
        try { await setDoc(doc(db, "patients_medobs", p.id), p, { merge: true }); } catch (_) {}
      }
      showToast("Salle / Lit mis à jour");
      renderRoomsView();
      selectRoomPatient(p.id);
    }

    async function validateRoomEvolutionToday() {
      if (!window.selectedRoomPatientId) return;
      const p = window.patients.find(x => x.id === window.selectedRoomPatientId);
      if (!p) return;

      const jour = document.getElementById('room-evo-jour').value.trim() || "Évolution du jour";
      const resume = document.getElementById('room-evo-resume').value.trim();
      const presentation = document.getElementById('room-evo-presentation').value.trim();
      const cat = document.getElementById('room-evo-cat').value.trim();

      if (!resume && !presentation && !cat) {
        alert("Renseignez au moins le résumé, la présentation ou la CAT avant de valider.");
        return;
      }

      const now = new Date();
      const entry = {
        dateISO: now.toISOString(),
        date: now.toLocaleDateString('fr-FR') + ' ' + now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        author: getCurrentAuthorLabel(),
        authorId: getActiveUserId(),
        jour,
        resume,
        presentation,
        cat,
        validee: true
      };

      const updatedEvolutions = [entry, ...(p.evolutions || [])];
      p.evolutions = updatedEvolutions;
      p.updatedAt = now.toISOString();
      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));

      if (db && window.colRef && auth && auth.currentUser) {
        try {
          await setDoc(doc(db, "patients_medobs", p.id), { evolutions: updatedEvolutions, updatedAt: p.updatedAt }, { merge: true });
        } catch (e) {
          console.error("Erreur Firestore évolution :", e);
          alert("Évolution enregistrée en local, mais erreur Firebase : " + (e.message || e.code));
        }
      }

      document.getElementById('room-evo-jour').value = '';
      document.getElementById('room-evo-resume').value = '';
      document.getElementById('room-evo-presentation').value = '';
      document.getElementById('room-evo-cat').value = '';

      showToast("Évolution du jour validée !");
      renderRoomsView();
      selectRoomPatient(p.id);
    }

    function jumpToEditorTemplate(tab, runAI) {
      if (!window.selectedRoomPatientId) return;
      loadPatientIntoForm(window.selectedRoomPatientId);
      switchFormTab(tab);
      if (runAI && tab === 'obs' && document.getElementById('openrouter-api-key')?.value.trim()) {
        generateObservationWithAI();
      } else if (runAI && tab === 'evo' && document.getElementById('openrouter-api-key')?.value.trim()) {
        generateEvolutionWithAI();
      }
    }

    function openRoomPresentation() {
      if (!window.selectedRoomPatientId) return;
      loadPatientIntoForm(window.selectedRoomPatientId);
      switchFormTab('presentation');
    }

    function openFreeBedPresentation() {
      openFullFormForSelectedBed();
      switchFormTab('presentation');
    }

    function goToEvolutionEntryForSelectedBed() {
      if (!window.selectedRoomPatientId) return;
      loadPatientIntoForm(window.selectedRoomPatientId);
      switchFormTab('evo');
      setTimeout(() => {
        const input = document.getElementById('evo-jour-tag');
        if (input) {
          input.focus();
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
    }

    function openRoomTodayEvolution(patientId) {
      const p = window.patients.find(x => x.id === patientId);
      if (!p) return;
      loadPatientIntoForm(p.id);
      switchFormTab('evo');
      setTimeout(() => {
        const input = document.getElementById('evo-jour-tag');
        if (input) {
          input.focus();
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
    }

    function copyRoomObservationAtoZ() {
      const txt = document.getElementById('room-full-obs-text')?.innerText || '';
      navigator.clipboard.writeText(txt).then(() => showToast("Observation A → Z copiée !"));
    }

    function saveRoomsCatalogLocal() {
      localStorage.setItem('medobs_rooms_catalog', JSON.stringify(window.roomsCatalog || []));
    }

    function syncRoomsCatalogWithPatients() {
      if (!Array.isArray(window.roomsCatalog) || window.roomsCatalog.length === 0) {
        window.roomsCatalog = [...DEFAULT_ROOMS];
      }
      (window.patients || []).forEach(p => {
        const sName = (p.salle || '').trim();
        const bName = (p.lit || '').trim();
        if (!sName) return;
        let room = window.roomsCatalog.find(r => r.name.toLowerCase() === sName.toLowerCase());
        if (!room) {
          room = { id: 'room_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), name: sName, beds: [] };
          window.roomsCatalog.push(room);
        }
        if (bName && !room.beds.some(b => b.toLowerCase() === bName.toLowerCase())) {
          room.beds.push(bName);
        }
      });
      saveRoomsCatalogLocal();
      refreshBedRoomSelect();
    }

    function refreshBedRoomSelect(preferredRoomName = '') {
      const sel = document.getElementById('bed-target-room-select');
      if (!sel) return;
      const rooms = window.roomsCatalog || [];
      if (rooms.length === 0) {
        sel.innerHTML = `<option value="">Aucune salle</option>`;
        return;
      }
      const prev = preferredRoomName || sel.value;
      sel.innerHTML = rooms.map(r => `<option value="${r.name}">${r.name}</option>`).join('');
      if (prev && rooms.some(r => r.name === prev)) {
        sel.value = prev;
      }
    }

    function createRoomFromUI() {
      const input = document.getElementById('new-room-name-input');
      const name = (input?.value || '').trim();
      if (!name) {
        alert("Entrez un nom de salle (ex: Salle A).");
        return;
      }
      const exists = (window.roomsCatalog || []).some(r => r.name.toLowerCase() === name.toLowerCase());
      if (!exists) {
        window.roomsCatalog.push({
          id: 'room_' + Date.now(),
          name,
          beds: ['Lit 1', 'Lit 2']
        });
        saveRoomsCatalogLocal();
      }
      refreshBedRoomSelect(name);
      input.value = '';
      renderRoomsView();
      showToast(`Salle "${name}" créée avec Lit 1 et Lit 2`);
    }

    function addBedToRoomFromUI() {
      const sel = document.getElementById('bed-target-room-select');
      const bedInput = document.getElementById('new-bed-name-input');
      const roomName = (sel?.value || '').trim();
      const bedName = (bedInput?.value || '').trim();
      if (!roomName) {
        alert("Créez ou sélectionnez d'abord une salle.");
        return;
      }
      if (!bedName) {
        alert("Entrez un nom de lit (ex: Lit 2).");
        return;
      }
      const room = window.roomsCatalog.find(r => r.name === roomName);
      if (!room) return;
      if (!room.beds.some(b => b.toLowerCase() === bedName.toLowerCase())) {
        room.beds.push(bedName);
        saveRoomsCatalogLocal();
      }
      bedInput.value = '';
      renderRoomsView();
      selectBedSlot(roomName, bedName);
      showToast(`${bedName} ajouté dans ${roomName}`);
    }

    function addQuickNumberedBeds() {
      const sel = document.getElementById('bed-target-room-select');
      const roomName = (sel?.value || '').trim();
      if (!roomName) {
        alert("Sélectionnez d'abord une salle.");
        return;
      }
      const room = window.roomsCatalog.find(r => r.name === roomName);
      if (!room) return;
      for (let i = 1; i <= 5; i++) {
        const label = `Lit ${i}`;
        if (!room.beds.some(b => b.toLowerCase() === label.toLowerCase())) {
          room.beds.push(label);
        }
      }
      saveRoomsCatalogLocal();
      renderRoomsView();
      showToast(`Lits 1 à 5 disponibles dans ${roomName}`);
    }

    function deleteRoomFromUI(roomName, ev) {
      if (ev) ev.stopPropagation();
      if (!confirm(`Supprimer la salle "${roomName}" de la liste ?`)) return;
      window.roomsCatalog = (window.roomsCatalog || []).filter(r => r.name !== roomName);
      saveRoomsCatalogLocal();
      refreshBedRoomSelect();
      renderRoomsView();
      showToast(`Salle "${roomName}" retirée`);
    }

    function deleteBedFromRoom(roomName, bedName, ev) {
      if (ev) ev.stopPropagation();
      const room = (window.roomsCatalog || []).find(r => r.name === roomName);
      if (!room) return;
      room.beds = room.beds.filter(b => b !== bedName);
      saveRoomsCatalogLocal();
      renderRoomsView();
      showToast(`${bedName} retiré de ${roomName}`);
    }

    function renderRoomsView() {
      const container = document.getElementById('rooms-list-container');
      const statsEl = document.getElementById('rooms-stats-badge');
      if (!container) return;

      syncRoomsCatalogWithPatients();

      const q = (document.getElementById('room-search-input')?.value || '').toLowerCase().trim();
      const doneCount = window.patients.filter(isEvolutionValidatedToday).length;
      if (statsEl) statsEl.innerText = `${doneCount} / ${window.patients.length} validés`;
      if (typeof updateTourProgress === 'function') updateTourProgress(doneCount, window.patients.length);

      const roomMap = new Map();
      (window.roomsCatalog || []).forEach(r => {
        roomMap.set(r.name, [...(r.beds || [])]);
      });
      (window.patients || []).forEach(p => {
        const sName = (p.salle || '').trim();
        if (!sName) return;
        if (!roomMap.has(sName)) roomMap.set(sName, []);
        const bName = (p.lit || '').trim();
        if (bName && !roomMap.get(sName).includes(bName)) {
          roomMap.get(sName).push(bName);
        }
      });

      let html = '';
      roomMap.forEach((bedsList, roomName) => {
        const roomPatients = (window.patients || []).filter(p => (p.salle || '').trim() === roomName);
        const sortedBeds = [...bedsList].sort((a, b) => String(a).localeCompare(String(b), 'fr', { numeric: true }));

        const bedItemsHtml = sortedBeds.map(bedName => {
          const occupant = roomPatients.find(p => String(p.lit || '').trim().toLowerCase() === String(bedName).trim().toLowerCase());
          const done = occupant ? isEvolutionValidatedToday(occupant) : false;

          if (window.roomFilter === 'pending' && (!occupant || done)) return '';
          if (window.roomFilter === 'done' && (!occupant || !done)) return '';

          if (q) {
            const hay = `${roomName} ${bedName} ${occupant?.nom || ''} ${occupant?.prenom || ''} ${occupant?.motif || ''}`.toLowerCase();
            if (!hay.includes(q)) return '';
          }

          const isSelected = window.selectedBedSlot &&
            window.selectedBedSlot.roomName === roomName &&
            window.selectedBedSlot.bedName === bedName;

          if (occupant) {
            return `
              <div onclick="selectBedSlot('${roomName.replace(/'/g, "\\'")}', '${bedName.replace(/'/g, "\\'")}')" class="w-full text-left p-2.5 rounded-xl border transition cursor-pointer touch-btn ${isSelected ? 'border-medical-600 bg-sky-50' : 'border-slate-200 bg-slate-50/70 hover:border-sky-300'}">
                <div class="flex items-center justify-between gap-1">
                  <span class="text-xs font-extrabold text-slate-800"><i class="fa-solid fa-bed text-medical-600 mr-1"></i>${bedName}</span>
                  <a href="#tab-content-evo" onclick="event.preventDefault(); event.stopPropagation(); openRoomTodayEvolution('${occupant.id}');" class="text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer ${done ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800 hover:bg-amber-200 underline'}">
                    ${done ? '✓ Validée' : "→ Saisir l'évolution"}
                  </a>
                </div>
                <div class="text-xs font-semibold text-slate-900 mt-1">${occupant.nom || 'Patient'} ${occupant.prenom || ''}</div>
                <div class="text-[11px] text-slate-500 truncate">${occupant.motif || 'Sans motif'}</div>
              </div>
            `;
          }

          return `
            <div onclick="selectBedSlot('${roomName.replace(/'/g, "\\'")}', '${bedName.replace(/'/g, "\\'")}')" class="w-full text-left p-2.5 rounded-xl border border-dashed transition cursor-pointer touch-btn flex items-center justify-between gap-2 ${isSelected ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-300 bg-white hover:border-indigo-400'}">
              <div>
                <div class="text-xs font-bold text-slate-700"><i class="fa-solid fa-bed text-slate-400 mr-1"></i>${bedName}</div>
                <div class="text-[11px] text-indigo-600 font-medium mt-0.5">+ Lit libre — Cliquer pour rédiger</div>
              </div>
              <button type="button" onclick="deleteBedFromRoom('${roomName.replace(/'/g, "\\'")}', '${bedName.replace(/'/g, "\\'")}', event)" class="p-1 text-slate-300 hover:text-rose-500" title="Retirer ce lit">
                <i class="fa-solid fa-xmark text-xs"></i>
              </button>
            </div>
          `;
        }).filter(Boolean).join('');

        if (!bedItemsHtml) return;

        html += `
          <div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div class="flex items-center justify-between text-xs font-bold text-slate-700 border-b pb-1.5">
              <span><i class="fa-solid fa-door-open text-medical-600 mr-1"></i>${roomName}</span>
              <div class="flex items-center gap-2">
                <span class="text-[11px] text-slate-400">${sortedBeds.length} lit(s)</span>
                <button type="button" onclick="deleteRoomFromUI('${roomName.replace(/'/g, "\\'")}', event)" class="text-slate-300 hover:text-rose-600" title="Supprimer la salle"><i class="fa-solid fa-trash text-[11px]"></i></button>
              </div>
            </div>
            <div class="space-y-1.5">
              ${bedItemsHtml}
            </div>
          </div>
        `;
      });

      if (!html) {
        container.innerHTML = `<div class="bg-white p-6 rounded-2xl border text-center text-xs text-slate-400">Aucun lit / patient dans ce filtre.</div>`;
        return;
      }
      container.innerHTML = html;
    }

    function selectBedSlot(roomName, bedName) {
      window.selectedBedSlot = { roomName, bedName };
      renderRoomsView();

      const occupant = (window.patients || []).find(p =>
        (p.salle || '').trim().toLowerCase() === String(roomName).trim().toLowerCase() &&
        (p.lit || '').trim().toLowerCase() === String(bedName).trim().toLowerCase()
      );

      if (occupant) {
        document.getElementById('room-free-bed-panel').classList.add('hidden');
        selectRoomPatient(occupant.id);
        return;
      }

      window.selectedRoomPatientId = null;
      document.getElementById('room-empty-state').classList.add('hidden');
      document.getElementById('room-detail-panel').classList.add('hidden');
      const freePanel = document.getElementById('room-free-bed-panel');
      freePanel.classList.remove('hidden');

      document.getElementById('free-bed-title').innerText = `${roomName} — ${bedName}`;

      const existingSel = document.getElementById('free-bed-existing-patient');
      existingSel.innerHTML = `<option value="">-- Nouveau dossier patient sur ce lit (${bedName}) --</option>` +
        (window.patients || []).map(p => `<option value="${p.id}">${p.nom || 'Patient'} ${p.prenom || ''} (${p.salle ? p.salle + ' ' : ''}${p.lit || 'sans lit'})</option>`).join('');

      document.getElementById('free-bed-nom').value = '';
      document.getElementById('free-bed-prenom').value = '';
      document.getElementById('free-bed-age').value = '';
      document.getElementById('free-bed-sexe').value = 'M';
      document.getElementById('free-bed-motif').value = '';
      document.getElementById('free-bed-notes').value = '';
      document.getElementById('free-bed-cat').value = '';
    }

    function prefillExistingPatientForBed() {
      const pid = document.getElementById('free-bed-existing-patient')?.value || '';
      if (!pid) return;
      const p = (window.patients || []).find(x => x.id === pid);
      if (!p) return;
      document.getElementById('free-bed-nom').value = p.nom || '';
      document.getElementById('free-bed-prenom').value = p.prenom || '';
      document.getElementById('free-bed-age').value = p.age || '';
      document.getElementById('free-bed-sexe').value = p.sexe || 'M';
      document.getElementById('free-bed-motif').value = p.motif || '';
      document.getElementById('free-bed-notes').value = p.hdm || p.obs_medicale || '';
      document.getElementById('free-bed-cat').value = p.traitement || '';
    }

    async function saveBedDraftPatient(goToFullForm = false) {
      if (!window.selectedBedSlot) return;
      const { roomName, bedName } = window.selectedBedSlot;
      const existingId = document.getElementById('free-bed-existing-patient')?.value || '';
      const nom = (document.getElementById('free-bed-nom')?.value || '').trim() || `Patient ${bedName}`;
      const prenom = (document.getElementById('free-bed-prenom')?.value || '').trim();
      const age = (document.getElementById('free-bed-age')?.value || '').trim();
      const sexe = document.getElementById('free-bed-sexe')?.value || 'M';
      const motif = (document.getElementById('free-bed-motif')?.value || '').trim() || `Admission ${bedName} (${roomName})`;
      const notes = (document.getElementById('free-bed-notes')?.value || '').trim();
      const cat = (document.getElementById('free-bed-cat')?.value || '').trim();

      const basePatient = existingId ? window.patients.find(x => x.id === existingId) : null;
      const pId = basePatient ? basePatient.id : ('patient_' + Date.now());
      const currentUser = (auth && auth.currentUser) ? auth.currentUser : null;

      const patientObj = {
        ...(basePatient || {}),
        id: pId,
        ownerId: basePatient?.ownerId || (currentUser ? currentUser.uid : 'local_user'),
        memberIds: basePatient?.memberIds || [(currentUser ? currentUser.uid : 'local_user')],
        salle: roomName,
        lit: bedName,
        nom,
        prenom,
        age,
        sexe,
        motif,
        hdm: notes || (basePatient?.hdm || ''),
        traitement: cat || (basePatient?.traitement || ''),
        updatedAt: new Date().toISOString(),
        evolutions: basePatient?.evolutions || []
      };

      if (!patientObj.obs_medicale) {
        patientObj.obs_medicale = buildStrictObservationDraft(patientObj);
      }

      const idx = window.patients.findIndex(x => x.id === pId);
      if (idx >= 0) window.patients[idx] = patientObj;
      else window.patients.push(patientObj);

      localStorage.setItem('medobs_patients_local', JSON.stringify(window.patients));
      let bedCloudMsg = `Rédaction enregistrée en local sur ${roomName} — ${bedName}`;
      if (db && window.colRef) {
        if (!auth || !auth.currentUser) {
          bedCloudMsg = `Enregistré en local sur ${roomName} — ${bedName} (non connecté à Firebase)`;
        } else {
          try {
            await setDoc(doc(db, "patients_medobs", pId), patientObj, { merge: true });
            bedCloudMsg = `Rédaction enregistrée sur Firebase & Local (${roomName} — ${bedName})`;
          } catch (e) {
            console.error("Erreur Firestore lit :", e);
            alert("Enregistré en local, mais erreur Firebase Firestore : " + (e.message || e.code));
          }
        }
      }

      updatePatientCount();
      renderPatientsList();
      renderRoomsView();
      showToast(bedCloudMsg);

      if (goToFullForm) {
        loadPatientIntoForm(pId);
      } else {
        selectBedSlot(roomName, bedName);
      }
    }

    function openFullFormForSelectedBed() {
      if (!window.selectedBedSlot) {
        startNewPatient();
        return;
      }
      const { roomName, bedName } = window.selectedBedSlot;
      startNewPatient();
      if (document.getElementById('field-salle')) document.getElementById('field-salle').value = roomName || '';
      if (document.getElementById('field-lit')) document.getElementById('field-lit').value = bedName || '';
      document.getElementById('field-nom').value = (document.getElementById('free-bed-nom')?.value || '').trim();
      document.getElementById('field-prenom').value = (document.getElementById('free-bed-prenom')?.value || '').trim();
      document.getElementById('field-age').value = (document.getElementById('free-bed-age')?.value || '').trim();
      document.getElementById('field-sexe').value = document.getElementById('free-bed-sexe')?.value || 'M';
      document.getElementById('field-motif').value = (document.getElementById('free-bed-motif')?.value || '').trim();
      document.getElementById('field-hdm').value = (document.getElementById('free-bed-notes')?.value || '').trim();
      document.getElementById('field-traitement').value = (document.getElementById('free-bed-cat')?.value || '').trim();
    }


    // =========================================================================
    // RÈGLES DE GESTION & DISSOLUTION DES GROUPES (4 POINTS)

export {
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
};
