<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>MedObs — Psychiatrie, Neurologie &amp; Suivi Clinique</title>

  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: "class",
      theme: {
        extend: {
          colors: {
            medical: {
              50: "#f0f9ff",
              100: "#e0f2fe",
              500: "#0ea5e9",
              600: "#0284c7",
              700: "#0369a1",
              800: "#075985",
              900: "#0c4a6e"
            }
          }
        }
      }
    };
  </script>

  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  <script src="https://unpkg.com/docx@8.5.0/build/index.umd.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js"></script>

  <style>
    /* =====================================================================
       MEDOBS — STYLES INTÉGRÉS & MODE SOMBRE COMPLET
    ===================================================================== */
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-tap-highlight-color: transparent;
    }

    .clinical-prose {
      font-family: Georgia, "Times New Roman", serif;
      line-height: 1.75;
    }

    .touch-btn {
      transition: transform 0.08s ease;
    }

    .touch-btn:active {
      transform: scale(0.97);
    }

    ::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }

    ::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 9999px;
    }

    html.dark ::-webkit-scrollbar-thumb {
      background: #475569;
    }

    /* Mode sombre : surfaces, cartes, champs, modales et Messenger */
    html.dark,
    html.dark body {
      background-color: #090d16;
      color: #f1f5f9;
    }

    html.dark .bg-white {
      background-color: #111827 !important;
      color: #f1f5f9 !important;
    }

    html.dark .bg-slate-50,
    html.dark .bg-slate-50\/70 {
      background-color: #0f172a !important;
      color: #e2e8f0 !important;
    }

    html.dark .bg-slate-100,
    html.dark .bg-slate-200 {
      background-color: #1e293b !important;
      color: #e2e8f0 !important;
    }

    html.dark .bg-sky-50,
    html.dark .bg-sky-50\/60,
    html.dark .bg-sky-50\/70 {
      background-color: #0c273a !important;
      color: #e0f2fe !important;
    }

    html.dark .bg-indigo-50,
    html.dark .bg-indigo-50\/60 {
      background-color: #171b38 !important;
      color: #e0e7ff !important;
    }

    html.dark .bg-rose-50,
    html.dark .bg-rose-50\/30,
    html.dark .bg-rose-50\/50 {
      background-color: #2c121a !important;
      color: #ffe4e6 !important;
    }

    html.dark .bg-emerald-50,
    html.dark .bg-emerald-50\/30 {
      background-color: #0b2920 !important;
      color: #d1fae5 !important;
    }

    html.dark .bg-amber-50,
    html.dark .bg-amber-50\/70 {
      background-color: #2b1f0b !important;
      color: #fef3c7 !important;
    }

    html.dark .border-slate-100,
    html.dark .border-slate-200,
    html.dark .border-slate-200\/80,
    html.dark .border-sky-100,
    html.dark .border-sky-200,
    html.dark .border-indigo-200,
    html.dark .border-rose-200,
    html.dark .border-emerald-200,
    html.dark .border-amber-200 {
      border-color: #334155 !important;
    }

    html.dark .text-slate-900,
    html.dark .text-slate-800,
    html.dark .text-slate-700 {
      color: #f1f5f9 !important;
    }

    html.dark .text-slate-600,
    html.dark .text-slate-500 {
      color: #94a3b8 !important;
    }

    html.dark .text-slate-400 {
      color: #64748b !important;
    }

    html.dark .text-sky-900,
    html.dark .text-sky-800,
    html.dark .text-sky-700,
    html.dark .text-medical-700,
    html.dark .text-medical-600 {
      color: #38bdf8 !important;
    }

    html.dark .text-indigo-900,
    html.dark .text-indigo-700,
    html.dark .text-indigo-600 {
      color: #a5b4fc !important;
    }

    html.dark .text-emerald-800 {
      color: #6ee7b7 !important;
    }

    html.dark .text-rose-800,
    html.dark .text-rose-700 {
      color: #fda4af !important;
    }

    html.dark .text-amber-900 {
      color: #fcd34d !important;
    }

    html.dark input,
    html.dark textarea,
    html.dark select {
      background-color: #0b1120 !important;
      color: #f8fafc !important;
      border-color: #334155 !important;
    }

    html.dark input::placeholder,
    html.dark textarea::placeholder {
      color: #64748b !important;
    }

    html.dark footer {
      background-color: #111827 !important;
      border-color: #1e293b !important;
    }

    html.dark .hover\:bg-white:hover,
    html.dark .hover\:bg-slate-50:hover,
    html.dark .hover\:bg-slate-100:hover {
      background-color: #1e293b !important;
    }
  </style>
</head>

<body class="bg-slate-50 text-slate-800 antialiased selection:bg-medical-500 selection:text-white">

  <!-- TOAST NOTIFICATION -->
  <div id="toast" class="fixed top-4 right-4 z-50 hidden items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl text-sm font-medium">
    <i class="fa-solid fa-circle-check text-emerald-400"></i>
    <span id="toast-text">Action effectuée</span>
  </div>

  <!-- =====================================================================
       ÉCRAN DE CONNEXION / INSCRIPTION
  ====================================================================== -->
  <div id="auth-screen" class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-medical-900 via-medical-700 to-slate-900">
    <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
      <div class="text-center space-y-2">
        <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-medical-100 text-medical-700 text-2xl shadow-inner">
          <i class="fa-solid fa-brain"></i>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 tracking-tight">MedObs</h1>
        <p class="text-xs sm:text-sm text-slate-500">Observations Médicales, Neuro-Psychiatrie &amp; Suivi Hospitalier</p>
      </div>

      <div id="auth-error" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"></div>
      <div id="auth-info" class="hidden p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium"></div>

      <div class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Matricule ou Identifiant</label>
          <input type="text" id="auth-matricule" placeholder="ex: MAT2026-001" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-medical-500 outline-none uppercase" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">E-mail de secours / récupération (optionnel pour matricule)</label>
          <input type="email" id="auth-email" placeholder="secours@hopital.mg" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-medical-500 outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nom / Prénom (pour inscription)</label>
          <input type="text" id="auth-display-name" placeholder="ex: Dr Rindratiana" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-medical-500 outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Mot de passe</label>
          <input type="password" id="auth-password" placeholder="••••••••" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-medical-500 outline-none" />
        </div>

        <label class="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer pt-0.5">
          <input type="checkbox" id="auth-force-device" class="rounded border-slate-300 text-medical-600 focus:ring-medical-500" />
          <span>Transférer la session sur cet appareil</span>
        </label>

        <div class="flex justify-end">
          <button type="button" onclick="if(typeof handlePasswordReset==='function'){handlePasswordReset();}else{showAuthFallbackMsg('Module de réinitialisation indisponible.', true);}" class="text-[11px] font-semibold text-medical-700 hover:text-medical-900 underline">
            Mot de passe oublié ? (envoyer à l'e-mail de secours)
          </button>
        </div>

        <div class="pt-2 space-y-2.5">
          <button type="button" onclick="if(typeof handleLogin==='function'){handleLogin();}else{showAuthFallbackMsg('Chargement du module en cours ou erreur dans app.js.', true);}" class="w-full py-3 bg-medical-600 hover:bg-medical-700 text-white font-semibold rounded-xl text-sm shadow-lg shadow-medical-600/30 transition touch-btn">
            Se connecter
          </button>
          <button type="button" onclick="if(typeof handleSignUp==='function'){handleSignUp();}else{showAuthFallbackMsg('Chargement du module en cours ou erreur dans app.js.', true);}" class="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-sm transition touch-btn">
            Créer un compte
          </button>
        </div>
      </div>

      <div class="relative flex py-1 items-center">
        <div class="flex-grow border-t border-slate-200"></div>
        <span class="flex-shrink mx-3 text-[11px] uppercase tracking-wider text-slate-400">ou</span>
        <div class="flex-grow border-t border-slate-200"></div>
      </div>

      <button type="button" onclick="bypassAuth()" class="w-full py-2.5 px-4 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition touch-btn">
        <i class="fa-solid fa-wifi-slash"></i>
        <span>Accès hors-ligne / Sans compte (Mode Local)</span>
      </button>
    </div>
  </div>

  <!-- =====================================================================
       APPLICATION PRINCIPALE
  ====================================================================== -->
  <div id="app-container" class="hidden min-h-screen flex flex-col pb-20">

    <!-- Top Header -->
    <header class="bg-medical-700 text-white sticky top-0 z-30 shadow-md">
      <div class="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <i class="fa-solid fa-hospital-user text-xl text-sky-200 shrink-0"></i>
          <div class="truncate">
            <span class="font-bold text-sm sm:text-base tracking-tight">MedObs</span>
            <span id="sync-status" class="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-100 font-medium">Actif</span>
          </div>
        </div>

        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
          <button type="button" onclick="toggleThemeMode()" id="header-theme-btn" class="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition touch-btn" title="Basculer thème clair / sombre">
            <i id="header-theme-icon" class="fa-solid fa-moon text-sky-200"></i>
            <span id="header-theme-label" class="hidden sm:inline">Sombre</span>
          </button>

          <button type="button" onclick="openGroupsModal()" class="text-xs bg-teal-500/25 hover:bg-teal-500/35 border border-teal-300/30 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition touch-btn relative" title="Groupes &amp; Messagerie">
            <i class="fa-solid fa-users text-teal-100"></i>
            <span class="hidden sm:inline">Groupes</span>
            <span id="header-messenger-badge" class="hidden bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">0</span>
          </button>

          <button type="button" onclick="openAccountModal()" class="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition touch-btn" title="Gérer le compte, mot de passe et e-mail de secours">
            <i class="fa-solid fa-user-gear text-sky-200"></i>
            <span id="header-account-label" class="hidden md:inline max-w-[130px] truncate">Compte</span>
          </button>

          <button type="button" onclick="handleLogout()" class="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition touch-btn" title="Déconnexion">
            <i class="fa-solid fa-right-from-bracket"></i>
            <span class="hidden sm:inline">Quitter</span>
          </button>
        </div>
      </div>

      <!-- Barre configuration IA -->
      <div class="bg-medical-800/90 border-t border-white/10 px-3 sm:px-4 py-1.5">
        <div class="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div class="flex items-center gap-1.5 flex-1 min-w-[200px]">
            <i class="fa-solid fa-key text-amber-300"></i>
            <input type="password" id="openrouter-api-key" placeholder="Clé API Gemini / OpenRouter / Groq / Mistral..." class="w-full bg-white/10 text-white placeholder-sky-200/70 px-2.5 py-1 rounded-lg border border-white/15 focus:outline-none focus:bg-white/20 text-xs" />
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-sky-200 hidden sm:inline">Modèle :</span>
            <select id="openrouter-model" class="bg-medical-900 text-white border border-white/20 rounded-lg px-2 py-1 text-xs outline-none">
              <option value="google|gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Google AI Studio)</option>
              <option value="google|gemini-2.5-flash">Gemini 2.5 Flash (Google AI Studio)</option>
              <option value="google|gemini-2.5-pro">Gemini 2.5 Pro (Google AI Studio)</option>
              <option value="openrouter|openai/gpt-4o-mini">OpenRouter · GPT-4o Mini</option>
              <option value="openrouter|deepseek/deepseek-chat">OpenRouter · DeepSeek Chat</option>
              <option value="openrouter|meta-llama/llama-3.3-70b-instruct:free">OpenRouter · Llama 3.3 70B (Gratuit)</option>
              <option value="groq|llama-3.3-70b-versatile">Groq · Llama 3.3 70B</option>
              <option value="mistral|mistral-small-latest">Mistral · Small Latest</option>
            </select>
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-4 space-y-4">

      <!-- =================================================================
           VUE 0 : SALLES & LITS (TOURNÉE JOURNALIÈRE)
      ================================================================== -->
      <section id="view-rooms" class="space-y-4">
        <div class="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
                <i class="fa-solid fa-bed-pulse text-medical-600"></i>
                <span>Salles &amp; Lits — Suivi Quotidien</span>
              </h2>
              <p id="rooms-today-label" class="text-xs text-slate-500">Tournée du jour</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <span id="rooms-stats-badge" class="text-xs font-bold px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">0 / 0 validés</span>
              <div class="flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold">
                <button type="button" onclick="setRoomFilter('all')" id="rflt-all" class="px-2.5 py-1 rounded-lg bg-white text-slate-800 shadow-sm">Tous</button>
                <button type="button" onclick="setRoomFilter('pending')" id="rflt-pending" class="px-2.5 py-1 rounded-lg text-slate-600">À faire</button>
                <button type="button" onclick="setRoomFilter('done')" id="rflt-done" class="px-2.5 py-1 rounded-lg text-slate-600">Validés</button>
              </div>
            </div>
          </div>

          <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div id="rooms-progress-bar" class="h-full bg-emerald-500 transition-all duration-300" style="width: 0%"></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1 text-xs">
            <div class="flex gap-1.5">
              <input type="text" id="new-room-name-input" placeholder="Nouvelle salle (ex: Salle B)..." class="flex-1 px-3 py-2 border rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-medical-500" />
              <button type="button" onclick="createRoomFromUI()" class="px-3 py-2 bg-medical-600 hover:bg-medical-700 text-white rounded-xl font-bold shrink-0 touch-btn">
                <i class="fa-solid fa-plus"></i> Salle
              </button>
            </div>

            <div class="flex gap-1.5">
              <select id="bed-target-room-select" class="px-2.5 py-2 border rounded-xl bg-slate-50 font-semibold outline-none"></select>
              <input type="text" id="new-bed-name-input" placeholder="Nom lit (ex: Lit 3)..." class="flex-1 px-2.5 py-2 border rounded-xl bg-slate-50 focus:bg-white outline-none" />
              <button type="button" onclick="addBedToRoomFromUI()" class="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shrink-0 touch-btn">
                <i class="fa-solid fa-bed"></i> + Lit
              </button>
            </div>

            <div class="flex gap-1.5">
              <button type="button" onclick="addQuickNumberedBeds()" class="flex-1 px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl font-bold touch-btn">
                <i class="fa-solid fa-layer-group mr-1"></i> + Lits 1..5 rapides
              </button>
              <input type="text" id="room-search-input" oninput="renderRoomsView()" placeholder="Filtrer lit/patient..." class="w-36 px-2.5 py-2 border rounded-xl bg-slate-50 outline-none" />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div id="rooms-list-container" class="lg:col-span-5 space-y-3"></div>

          <div class="lg:col-span-7 bg-white p-4 rounded-2xl shadow-sm border border-slate-200 min-h-[340px]">
            <div id="room-empty-state" class="text-center py-12 text-slate-400 text-xs space-y-2">
              <i class="fa-solid fa-bed text-3xl text-slate-300"></i>
              <p>Sélectionnez un lit à gauche pour afficher ou rédiger l'évolution du patient.</p>
            </div>

            <div id="room-free-bed-panel" class="hidden space-y-3 text-xs">
              <div class="flex items-center justify-between border-b pb-2">
                <div>
                  <span id="free-bed-title" class="font-bold text-sm text-slate-800">Lit</span>
                  <span class="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">Lit libre — Rédaction directe</span>
                </div>
                <button type="button" onclick="openFullFormForSelectedBed()" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold touch-btn">
                  <i class="fa-solid fa-up-right-from-square mr-1"></i> Fiche complète
                </button>
              </div>

              <div class="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1">
                <label class="font-bold text-sky-900 block">Associer un patient existant à ce lit (optionnel) :</label>
                <select id="free-bed-existing-patient" onchange="prefillExistingPatientForBed()" class="w-full p-2 border rounded-lg bg-white font-semibold">
                  <option value="">-- Nouveau dossier patient sur ce lit --</option>
                </select>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input type="text" id="free-bed-nom" placeholder="Nom" class="p-2 border rounded-lg" />
                <input type="text" id="free-bed-prenom" placeholder="Prénom" class="p-2 border rounded-lg" />
                <input type="text" id="free-bed-age" placeholder="Âge (ex: 28 ans)" class="p-2 border rounded-lg" />
                <select id="free-bed-sexe" class="p-2 border rounded-lg bg-white">
                  <option value="M">Homme (M)</option>
                  <option value="F">Femme (F)</option>
                </select>
              </div>

              <input type="text" id="free-bed-motif" placeholder="Motif d'hospitalisation / diagnostic..." class="w-full p-2 border rounded-lg font-semibold" />

              <div>
                <label class="font-bold text-slate-700 block mb-1">Évolution / Notes cliniques du jour :</label>
                <textarea id="free-bed-notes" rows="4" placeholder="Rédigez ici l'évolution du jour, l'examen mental/physique ou les éléments d'observation..." class="w-full p-2.5 border rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-medical-500"></textarea>
              </div>

              <div>
                <label class="font-bold text-slate-700 block mb-1">Traitement / Conduite à tenir (CAT) :</label>
                <input type="text" id="free-bed-cat" placeholder="ex: Poursuite traitement, surveillance..." class="w-full p-2 border rounded-lg" />
              </div>

              <div class="flex flex-wrap gap-2 pt-1">
                <button type="button" onclick="saveBedDraftPatient(false)" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow touch-btn">
                  <i class="fa-solid fa-check mr-1"></i> Enregistrer sur ce lit
                </button>
                <button type="button" onclick="saveBedDraftPatient(true)" class="px-3.5 py-2.5 bg-medical-600 hover:bg-medical-700 text-white rounded-xl font-bold shadow touch-btn">
                  Enregistrer &amp; Ouvrir fiche
                </button>
                <button type="button" onclick="openFreeBedPresentation()" class="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow touch-btn">
                  Présentation
                </button>
              </div>
            </div>

            <div id="room-detail-panel" class="hidden space-y-4">
              <div class="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <h3 id="room-ws-title" class="text-base font-bold text-slate-900">Patient</h3>
                    <span id="room-ws-status" class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">En attente</span>
                  </div>
                  <p id="room-ws-motif" class="text-xs text-slate-500 mt-0.5">Motif</p>
                </div>

                <div class="flex items-center gap-1.5 text-xs">
                  <input type="text" id="room-ws-salle" placeholder="Salle" class="w-24 px-2 py-1.5 border rounded-lg bg-slate-50 font-semibold" />
                  <input type="text" id="room-ws-lit" placeholder="Lit" class="w-20 px-2 py-1.5 border rounded-lg bg-slate-50 font-semibold" />
                  <button type="button" onclick="saveRoomBedFromPanel()" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold touch-btn" title="Enregistrer Salle / Lit">
                    <i class="fa-solid fa-floppy-disk"></i>
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap gap-2 text-xs">
                <button type="button" onclick="goToEvolutionEntryForSelectedBed()" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow touch-btn flex items-center gap-1.5">
                  <i class="fa-solid fa-pen-to-square"></i> Rédiger / Valider Évolution du Jour
                </button>
                <button type="button" onclick="jumpToEditorTemplate('obs')" class="px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl font-bold touch-btn">
                  Fiche Observation
                </button>
                <button type="button" onclick="openRoomPresentation()" class="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold touch-btn">
                  <i class="fa-solid fa-display mr-1"></i> Présentation
                </button>
              </div>

              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600">
                    <i class="fa-solid fa-clock-rotate-left text-medical-600 mr-1"></i> Évolutions (Plus récente en haut)
                  </h4>
                </div>
                <div id="room-retrograde-evos" class="space-y-2 max-h-60 overflow-y-auto pr-1"></div>
              </div>

              <div class="pt-2 border-t space-y-2">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <h4 class="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    <i class="fa-solid fa-file-lines mr-1"></i> Observation Complète (A → Z)
                  </h4>
                  <div class="flex gap-1.5">
                    <button type="button" onclick="copyRoomObservationAtoZ()" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold">
                      <i class="fa-regular fa-copy mr-1"></i> Copier
                    </button>
                    <button type="button" onclick="exportRoomObservationWord()" class="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold">
                      <i class="fa-solid fa-file-word mr-1"></i> Word
                    </button>
                  </div>
                </div>
                <div id="room-full-obs-text" class="p-3 rounded-xl bg-slate-50 border text-xs font-mono whitespace-pre-line max-h-56 overflow-y-auto text-slate-700"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================
           VUE 1 : LISTE DES PATIENTS
      ================================================================== -->
      <section id="view-list" class="hidden space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200">
          <div class="flex items-center gap-2">
            <h2 class="text-base font-bold text-slate-800">Patients</h2>
            <span id="patient-count" class="text-xs bg-medical-100 text-medical-800 font-bold px-2.5 py-0.5 rounded-full">0</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="relative flex-1 sm:w-64">
              <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
              <input type="text" id="search-patient" oninput="renderPatientsList()" placeholder="Rechercher nom, motif, âge..." class="w-full pl-8 pr-3 py-1.5 bg-slate-100 focus:bg-white border border-transparent focus:border-medical-500 rounded-xl text-xs outline-none transition" />
            </div>
            <button type="button" onclick="startNewPatient()" class="bg-medical-600 hover:bg-medical-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow touch-btn shrink-0">
              <i class="fa-solid fa-plus"></i>
              <span>Nouveau</span>
            </button>
          </div>
        </div>

        <div id="patients-container" class="space-y-2.5"></div>

        <div id="records-manager-panel" class="hidden bg-white p-4 rounded-2xl shadow-md border border-medical-200 space-y-3 text-xs">
          <div class="flex items-center justify-between border-b pb-2">
            <div>
              <h3 id="mgr-patient-title" class="font-bold text-sm text-slate-900">Gestion des enregistrements</h3>
              <p id="mgr-patient-meta" class="text-[11px] text-slate-500"></p>
            </div>
            <button type="button" onclick="closeRecordsManager()" class="text-slate-400 hover:text-slate-700 text-base">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div class="flex flex-wrap gap-2">
            <button type="button" id="mgr-edit-obs-btn" class="px-3 py-1.5 bg-medical-600 hover:bg-medical-700 text-white rounded-xl font-bold touch-btn">
              <i class="fa-solid fa-pen-to-square mr-1"></i> Modifier l'observation
            </button>
            <button type="button" id="mgr-sync-btn" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold touch-btn">
              <i class="fa-solid fa-cloud-arrow-up mr-1"></i> Synchroniser
            </button>
          </div>

          <div class="space-y-1.5">
            <div class="font-bold text-slate-700">Évolutions enregistrées (modifier ou supprimer) :</div>
            <div id="mgr-evolutions-list" class="space-y-1.5 max-h-48 overflow-y-auto"></div>
          </div>

          <div id="mgr-evo-edit-box" class="hidden p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
            <div class="font-bold text-amber-900">Modifier l'évolution sélectionnée</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="text" id="mgr-edit-evo-jour" placeholder="Jour (ex: J3)" class="p-2 border rounded-lg bg-white" />
              <input type="text" id="mgr-edit-evo-resume" placeholder="Résumé synthétique" class="p-2 border rounded-lg bg-white" />
            </div>
            <textarea id="mgr-edit-evo-pres" rows="3" placeholder="Texte de l'évolution..." class="w-full p-2 border rounded-lg bg-white font-mono"></textarea>
            <input type="text" id="mgr-edit-evo-cat" placeholder="CAT / Traitement" class="w-full p-2 border rounded-lg bg-white" />
            <div class="flex gap-2">
              <button type="button" onclick="saveEditedEvolution()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold">
                Enregistrer la modification
              </button>
              <button type="button" onclick="cancelEditEvolution()" class="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-bold">
                Annuler
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================
           VUE 2 : FICHE PATIENT (OBSERVATION & ÉVOLUTIONS)
      ================================================================== -->
      <section id="view-form" class="hidden space-y-4">
        <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <button type="button" onclick="switchView('list')" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 touch-btn">
              <i class="fa-solid fa-arrow-left"></i>
            </button>
            <div class="truncate">
              <h2 id="display-patient-name" class="text-sm sm:text-base font-bold text-slate-900 truncate">Nouveau Patient</h2>
              <p id="display-patient-info" class="text-[11px] text-slate-500 truncate">Observation psychiatrique &amp; suivi</p>
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <span id="form-save-status-badge" class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">Brouillon</span>
            <button type="button" onclick="saveCurrentPatient(false)" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow touch-btn flex items-center gap-1">
              <i class="fa-solid fa-floppy-disk"></i><span>Enregistrer</span>
            </button>
            <button type="button" onclick="copyObservationForAI()" class="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold flex items-center gap-1 touch-btn" title="Copier l'observation pour coller dans une IA externe">
              <i class="fa-solid fa-robot"></i><span class="hidden sm:inline">Copier IA</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-1.5 bg-slate-200/80 p-1 rounded-2xl text-xs font-bold">
          <button type="button" onclick="switchFormTab('obs')" id="tab-btn-obs" class="py-2.5 rounded-xl bg-white text-medical-700 shadow flex items-center justify-center gap-1.5 transition">
            <i class="fa-solid fa-file-medical"></i>
            <span>Observation</span>
          </button>
          <button type="button" onclick="switchFormTab('evo')" id="tab-btn-evo" class="py-2.5 rounded-xl text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5 transition">
            <i class="fa-solid fa-chart-line"></i>
            <span>Évolutions (<span id="evo-count">0</span>)</span>
          </button>
          <button type="button" onclick="switchFormTab('presentation')" id="tab-btn-presentation" class="py-2.5 rounded-xl text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5 transition">
            <i class="fa-solid fa-display"></i>
            <span>Présentation</span>
          </button>
        </div>

        <!-- TAB 1: OBSERVATION MÉDICALE -->
        <div id="tab-content-obs" class="space-y-4">

          <div class="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center gap-2 text-xs">
            <span class="font-bold text-slate-700 flex items-center gap-1.5">
              <i class="fa-solid fa-layer-group text-medical-600"></i> Modèles du compte :
            </span>
            <select id="user-template-select" class="flex-1 min-w-[180px] p-2 border rounded-xl bg-slate-50 font-semibold outline-none">
              <option value="">-- Insérer un modèle de mon compte --</option>
            </select>
            <button type="button" onclick="applySelectedUserTemplate('field-obs-medicale')" class="px-3 py-2 bg-medical-600 hover:bg-medical-700 text-white rounded-xl font-bold touch-btn">
              Insérer
            </button>
            <button type="button" onclick="openAccountModal()" class="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold touch-btn">
              Gérer / Zéro
            </button>
          </div>

          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
              <i class="fa-solid fa-id-card"></i> Identité &amp; Données Socio-Démographiques
            </h4>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div><label class="font-medium text-slate-500">Nom</label><input type="text" id="field-nom" placeholder="Nom" class="w-full p-2 border rounded-lg font-semibold"></div>
              <div><label class="font-medium text-slate-500">Prénom(s)</label><input type="text" id="field-prenom" placeholder="Prénom(s)" class="w-full p-2 border rounded-lg font-semibold"></div>
              <div><label class="font-medium text-slate-500">Âge</label><input type="text" id="field-age" placeholder="ex: 24 ans" class="w-full p-2 border rounded-lg"></div>
              <div>
                <label class="font-medium text-slate-500">Sexe</label>
                <select id="field-sexe" onchange="toggleGynecoBlock()" class="w-full p-2 border rounded-lg bg-white">
                  <option value="M">Masculin (M)</option>
                  <option value="F">Féminin (F)</option>
                </select>
              </div>
              <div><label class="font-medium text-slate-500">État civil</label><input type="text" id="field-etatcivil" placeholder="Célibataire..." class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Profession</label><input type="text" id="field-profession" placeholder="Profession..." class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">NSE (Socio-Éco)</label><input type="text" id="field-nse" placeholder="Niveau..." class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Scolarité</label><input type="text" id="field-scolarite" placeholder="Niveau..." class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Religion</label><input type="text" id="field-religion" placeholder="Religion..." class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Fratrie</label><input type="text" id="field-fratrie" placeholder="ex: 2/5..." class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Originaire de</label><input type="text" id="field-origine" placeholder="Ville..." class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Nationalité</label><input type="text" id="field-nationalite" value="Malagasy" class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Salle</label><input type="text" id="field-salle" placeholder="ex: Salle 1" class="w-full p-2 border rounded-lg"></div>
              <div><label class="font-medium text-slate-500">Lit</label><input type="text" id="field-lit" placeholder="ex: Lit 02" class="w-full p-2 border rounded-lg"></div>
              <div class="col-span-2">
                <label class="font-medium text-slate-500">Partager avec un groupe</label>
                <select id="field-shared-group" class="w-full p-2 border rounded-lg bg-white">
                  <option value="">Privé (moi uniquement)</option>
                </select>
              </div>
            </div>
            <div class="pt-2">
              <label class="text-xs font-medium text-slate-500">Motif principal d'hospitalisation</label>
              <input type="text" id="field-motif" placeholder="ex: Trouble du comportement..." class="w-full p-2 border rounded-lg text-sm font-semibold">
            </div>
          </div>

          <!-- ANTÉCÉDENTS (ATCD) INTERACTIFS -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
              <i class="fa-solid fa-notes-medical"></i> Antécédents (ATCD) Interactifs
            </h4>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-3 text-xs">
              <span class="font-bold text-slate-700 flex items-center gap-1.5"><i class="fa-solid fa-wine-glass-drop text-amber-600"></i> A. Habitudes Toxiques :</span>
              <div class="grid grid-cols-2 md:grid-cols-5 gap-1.5">
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-tox-chip" data-tox-key="alcool" value="Alcool" onchange="toggleToxDetails()"> Alcool</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-tox-chip" data-tox-key="tabac" value="Tabac" onchange="toggleToxDetails()"> Tabac</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-tox-chip" data-tox-key="cannabis" value="Cannabis / THC" onchange="toggleToxDetails()"> Cannabis / THC</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-tox-chip" data-tox-key="medicaments" value="Médicaments détournés" onchange="toggleToxDetails()"> Médicaments</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer font-bold text-slate-600"><input type="checkbox" id="atcd-tox-none" onchange="checkToxNone(this)"> Aucune habitude toxique</label>
              </div>

              <div id="tox-per-substance-container" class="space-y-2.5">
                <div id="tox-card-alcool" class="hidden p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                  <div class="font-bold text-amber-900">Questionnaire spécifique — Alcool (Éthylisme)</div>
                  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                    <input type="text" id="tox-alcool-debut" placeholder="Date de début / Ancienneté" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-alcool-quantite" placeholder="Type / Quantité / Fréquence" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-alcool-derniere" placeholder="Dernière prise" class="w-full p-2 border rounded-lg bg-white border-rose-200">
                    <input type="text" id="tox-alcool-arret" placeholder="Raison d'arrêt / Sevrage" class="w-full p-2 border rounded-lg bg-white">
                  </div>
                </div>
                <div id="tox-card-tabac" class="hidden p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                  <div class="font-bold text-amber-900">Questionnaire spécifique — Tabac</div>
                  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                    <input type="text" id="tox-tabac-debut" placeholder="Date de début / Ancienneté" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-tabac-quantite" placeholder="Quantité (PA / Cig/j)" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-tabac-derniere" placeholder="Dernière prise" class="w-full p-2 border rounded-lg bg-white border-rose-200">
                    <input type="text" id="tox-tabac-arret" placeholder="Raison d'arrêt / Dépendance" class="w-full p-2 border rounded-lg bg-white">
                  </div>
                </div>
                <div id="tox-card-cannabis" class="hidden p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                  <div class="font-bold text-amber-900">Questionnaire spécifique — Cannabis / THC</div>
                  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                    <input type="text" id="tox-cannabis-debut" placeholder="Date de début / Ancienneté" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-cannabis-quantite" placeholder="Quantité / Mode / Fréquence" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-cannabis-derniere" placeholder="Dernière prise" class="w-full p-2 border rounded-lg bg-white border-rose-200">
                    <input type="text" id="tox-cannabis-arret" placeholder="Raison d'arrêt / Effets" class="w-full p-2 border rounded-lg bg-white">
                  </div>
                </div>
                <div id="tox-card-medicaments" class="hidden p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                  <div class="font-bold text-amber-900">Questionnaire spécifique — Médicaments détournés</div>
                  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                    <input type="text" id="tox-medicaments-debut" placeholder="Molécule / Début" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-medicaments-quantite" placeholder="Posologie / Fréquence" class="w-full p-2 border rounded-lg bg-white">
                    <input type="text" id="tox-medicaments-derniere" placeholder="Dernière prise" class="w-full p-2 border rounded-lg bg-white border-rose-200">
                    <input type="text" id="tox-medicaments-arret" placeholder="Raison d'arrêt / Contexte" class="w-full p-2 border rounded-lg bg-white">
                  </div>
                </div>
              </div>

              <textarea id="atcd-tox-free" rows="2" placeholder="✎ Autres précisions toxiques complémentaires..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-3 text-xs">
              <span class="font-bold text-slate-700 flex items-center gap-1.5"><i class="fa-solid fa-brain text-indigo-600"></i> B. Antécédents Psychiatriques :</span>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-psy-chip" value="Hospitalisation en psychiatrie antérieure"> Hospitalisation en psychiatrie</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-psy-chip" value="Épisodes thymiques / MMD antérieurs"> Épisodes thymiques / MMD</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer font-bold text-slate-600"><input type="checkbox" id="atcd-psy-none" onchange="checkPsyNone(this)"> Pas d'ATCD psychiatrique</label>
              </div>
              <textarea id="atcd-psy-free" rows="2" placeholder="✎ Précisions psychiatriques..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-3 text-xs">
              <span class="font-bold text-slate-700 flex items-center gap-1.5"><i class="fa-solid fa-heart-pulse text-rose-600"></i> C. Antécédents Médicaux :</span>
              <div class="grid grid-cols-2 md:grid-cols-3 gap-1.5">
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-med-chip" value="Épilepsie / Crises convulsives"> Épilepsie / Crises</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="atcd-med-chip" value="HTA / Diabète"> HTA / Diabète</label>
                <label class="flex items-center gap-1.5 bg-white p-2 rounded-lg border cursor-pointer font-bold text-slate-600"><input type="checkbox" id="atcd-med-none" onchange="checkMedNone(this)"> Pas d'ATCD médical</label>
              </div>
              <textarea id="atcd-med-free" rows="2" placeholder="✎ Précisions médicales..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div id="atcd-gyneco-block" class="hidden p-3 bg-rose-50/50 rounded-xl border border-rose-200 space-y-2.5 text-xs">
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <span class="tag-title font-bold text-rose-800 w-full">
                  <i class="fa-solid fa-venus text-rose-600 mr-1"></i> D. Antécédents Gynéco-Obstétricaux :
                </span>
                <button type="button" class="chip bg-white text-rose-700 border border-rose-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-rose-100 transition-colors" onclick="addGynecoTag('Cycles réguliers, RAS')">+ Cycles réguliers</button>
                <button type="button" class="chip bg-white text-rose-700 border border-rose-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-rose-100 transition-colors" onclick="addGynecoTag('Ménarche : RAS')">+ Ménarche</button>
                <button type="button" class="chip bg-white text-rose-700 border border-rose-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-rose-100 transition-colors" onclick="addGynecoTag('Gestité / Parité : à préciser')">+ Gestité / Parité</button>
                <button type="button" class="chip bg-white text-rose-700 border border-rose-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-rose-100 transition-colors" onclick="addGynecoTag('Pas de grossesse en cours')">+ Pas de grossesse en cours</button>
                <button type="button" class="chip bg-white text-rose-700 border border-rose-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-rose-100 transition-colors" onclick="addGynecoTag('Contraception : à préciser')">+ Contraception</button>
                <button type="button" class="chip bg-white text-rose-700 border border-rose-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-rose-100 transition-colors" onclick="addGynecoTag('Ménopause : RAS')">+ Ménopause</button>
              </div>
              <textarea id="atcd-gyneco-free" rows="2" placeholder="G... P..., cycles, DDR, contraception..." class="w-full p-2 border border-rose-200 rounded-lg bg-white"></textarea>
            </div>
          </div>

          <!-- BIOGRAPHIE -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-3 text-xs">
            <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
              <i class="fa-solid fa-book-open-reader"></i> Biographie (Saisie par étape &amp; Validation)
            </h4>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2">
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <span class="tag-title font-bold text-slate-700 w-full">1. Grossesse et naissance :</span>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-grossesse-naissance', 'Grossesse : RAS')">+ Grossesse RAS</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-grossesse-naissance', 'Déroulement de l\'accouchement : RAS')">+ Accouchement RAS</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-grossesse-naissance', 'Accouchement par voie basse')">+ Voie basse</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-grossesse-naissance', 'Césarienne')">+ Césarienne</button>
              </div>
              <div class="flex gap-1.5">
                <input type="text" id="bio-grossesse-naissance" placeholder="Précisions grossesse, accouchement..." class="flex-1 p-2 border rounded-lg bg-white">
                <button type="button" onclick="validateBioSectionToGlobal('Grossesse et naissance', 'bio-grossesse-naissance')" class="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shrink-0 touch-btn">
                  <i class="fa-solid fa-check"></i> Valider
                </button>
              </div>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2">
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <span class="tag-title font-bold text-slate-700 w-full">2. Développement psychomoteur :</span>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-dev-psychomoteur', 'Allaitement maternel : RAS')">+ Allaitement maternel</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-dev-psychomoteur', 'Marche (18 mois) : RAS')">+ Marche (18 mois)</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-dev-psychomoteur', 'Début de la parole : RAS')">+ Début parole</button>
              </div>
              <div class="flex gap-1.5">
                <input type="text" id="bio-dev-psychomoteur" placeholder="Allaitement, diversification, parole, marche..." class="flex-1 p-2 border rounded-lg bg-white">
                <button type="button" onclick="validateBioSectionToGlobal('Développement psychomoteur', 'bio-dev-psychomoteur')" class="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shrink-0 touch-btn">
                  <i class="fa-solid fa-check"></i> Valider
                </button>
              </div>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2">
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <span class="tag-title font-bold text-slate-700 w-full">3. Vie scolaire &amp; sociale :</span>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-vie-scolaire', 'Début scolarité : RAS')">+ Début</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-vie-scolaire', 'Relation avec ses camarades : RAS')">+ Camarades</button>
              </div>
              <div class="flex gap-1.5">
                <input type="text" id="bio-vie-scolaire" placeholder="Début, niveau, relations..." class="flex-1 p-2 border rounded-lg bg-white">
                <button type="button" onclick="validateBioSectionToGlobal('Vie scolaire', 'bio-vie-scolaire')" class="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shrink-0 touch-btn">
                  <i class="fa-solid fa-check"></i> Valider
                </button>
              </div>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2">
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <span class="tag-title font-bold text-slate-700 w-full">4. Puberté, personnalité &amp; entourage :</span>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-personnalite', 'Personnalité : RAS')">+ Personnalité RAS</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-personnalite', 'Sociable')">+ Sociable</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full cursor-pointer hover:bg-sky-100" onclick="fillBioSectionField('bio-personnalite', 'Réservé / introverti')">+ Réservé</button>
              </div>
              <div class="flex gap-1.5">
                <input type="text" id="bio-personnalite" placeholder="Puberté, vie affective, personnalité, entourage..." class="flex-1 p-2 border rounded-lg bg-white">
                <button type="button" onclick="validateBioSectionToGlobal('Personnalité & entourage', 'bio-personnalite')" class="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shrink-0 touch-btn">
                  <i class="fa-solid fa-check"></i> Valider
                </button>
              </div>
            </div>

            <div class="p-3 bg-sky-50/70 rounded-xl border border-sky-200 space-y-2">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <label class="font-bold text-sky-900">Biographie complète intégrée (Synthèse globale) :</label>
                <button type="button" onclick="validateAllBioSectionsToGlobal()" class="px-3 py-1.5 bg-medical-600 hover:bg-medical-700 text-white rounded-lg font-bold shadow touch-btn flex items-center gap-1.5">
                  <i class="fa-solid fa-check-double"></i> Valider tout dans la Biographie
                </button>
              </div>
              <textarea id="field-biographie" rows="4" placeholder="Les sections validées s'intègrent automatiquement ici..." class="w-full p-2.5 border border-sky-200 rounded-lg bg-white leading-relaxed"></textarea>
            </div>
          </div>

          <!-- HDM -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
              <i class="fa-solid fa-wand-magic-sparkles"></i> Histoire de la Maladie (HdM) - Saisie Rapide
            </h4>

            <div class="tags-group flex flex-wrap gap-1.5 items-center">
              <span class="tag-title text-xs font-bold text-slate-500 w-full">Sommeil &amp; Comportement :</span>
              <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full text-xs cursor-pointer hover:bg-sky-100" onclick="addTag(&quot;Insomnie d'endormissement&quot;)">+ Insomnie d'endormissement</button>
              <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full text-xs cursor-pointer hover:bg-sky-100" onclick="addTag('Insomnie totale')">+ Insomnie totale</button>
              <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full text-xs cursor-pointer hover:bg-sky-100" onclick="addTag('Fatigue au réveil')">+ Fatigue au réveil</button>
              <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full text-xs cursor-pointer hover:bg-sky-100" onclick="addTag('Déambulation et propos inintelligibles')">+ Déambulation / Propos inintelligibles</button>
            </div>

            <div class="tags-group flex flex-wrap gap-1.5 items-center mt-2">
              <span class="tag-title text-xs font-bold text-slate-500 w-full">Somatique, Instinctuel &amp; Traitement :</span>
              <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full text-xs cursor-pointer hover:bg-sky-100" onclick="addTag('Appétit conservé')">+ Appétit conservé</button>
              <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full text-xs cursor-pointer hover:bg-sky-100" onclick="addTag('Sans fièvre')">+ Sans fièvre</button>
              <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full text-xs cursor-pointer hover:bg-sky-100" onclick="addTag('Aucun traitement reçu au préalable')">+ Aucun traitement reçu</button>
            </div>

            <textarea id="field-hdm" rows="4" placeholder="Tapez les notes brutes / mots-clés de l'HdM ici..." class="w-full p-2.5 border rounded-xl bg-slate-50 text-xs mt-2 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"></textarea>
          </div>

          <!-- BILANS PARACLINIQUES -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-3 text-xs">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
                <i class="fa-solid fa-vial-circle-check"></i> Bilans Paracliniques à Demander &amp; Résultats Attendus
              </h4>
              <button type="button" onclick="suggestParacliniqueFromCourses()" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-[11px] font-bold shadow touch-btn flex items-center gap-1.5">
                <i class="fa-solid fa-book-medical"></i> Proposer selon les cours
              </button>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <textarea id="field-paraclinique-demande" rows="4" placeholder="1. Bilans paracliniques à demander..." class="w-full p-2.5 border rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-medical-500"></textarea>
              <textarea id="field-paraclinique-attendus" rows="4" placeholder="2. Résultats attendus..." class="w-full p-2.5 border rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-medical-500"></textarea>
            </div>
          </div>

          <!-- EXAMEN PHYSIQUE -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
              <i class="fa-solid fa-stethoscope"></i> Examen Physique
            </h4>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <span class="font-bold text-slate-700 block">1. État Général</span>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-gen-chip" value="Bon état général."> Bon état général</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-gen-chip" value="Apyrétique."> Apyrétique</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-gen-chip" value="Absence de signes de déshydratation."> Absence de signes de déshydratation</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-gen-chip" value="Absence de détresse respiratoire."> Absence de détresse respiratoire</label>
              </div>
              <textarea id="om-gen-free" rows="2" placeholder="✎ Précisions état général..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <span class="font-bold text-slate-700 block">2. Constantes Vitales</span>
              <input type="text" id="om-constantes" placeholder="ex: PA: 120/80 mmHg, Pouls: 78/min, T°: 36.8°C, SpO2: 98%" class="w-full p-2 border rounded-lg bg-white">
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <span class="font-bold text-slate-700 block">3. Examen Cardiovasculaire</span>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-cardio-chip" value="Absence de cyanose."> Absence de cyanose</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-cardio-chip" value="Absence de turgescence jugulaire."> Absence de turgescence jugulaire</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-cardio-chip" value="Absence d'œdèmes des membres inférieurs."> Absence d'œdèmes des MI</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-cardio-chip" value="Choc de pointe palpable non dévié."> Choc de pointe palpable non dévié</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-cardio-chip" value="B1/B2 réguliers, pas de souffle."> B1/B2 réguliers, pas de souffle</label>
              </div>
              <textarea id="om-cardio-free" rows="2" placeholder="✎ Précisions cardiovasculaires..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <span class="font-bold text-slate-700 block">4. Examen Pleuropulmonaire</span>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-pulmo-chip" value="Thorax symétrique, mouvements respiratoires réguliers et symétriques."> Thorax et mouvements symétriques</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-pulmo-chip" value="Murmure vésiculaire bien perçu et symétrique, sans râles."> Murmure vésiculaire normal, pas de râles</label>
              </div>
              <textarea id="om-pulmo-free" rows="2" placeholder="✎ Précisions pleuropulmonaires..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <span class="font-bold text-slate-700 block">5. Examen Abdominal</span>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-abdo-chip" value="Abdomen souple, indolore, sans masse palpable ni organomégalie."> Abdomen souple, indolore</label>
              </div>
              <textarea id="om-abdo-free" rows="2" placeholder="✎ Précisions abdominales..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <span class="font-bold text-slate-700 block">6. Examen Neurologique (Normal)</span>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-neuro-chip" value="Conscient, vigilant, bien orienté, Glasgow 15/15 (E4V5M6)."> Conscient, Glasgow 15/15</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-neuro-chip" value="Paires crâniennes (I à XII) intactes."> Paires crâniennes I à XII intactes</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-neuro-chip" value="Force musculaire conservée aux 4 membres (5/5 MRC)."> Force 5/5 MRC aux 4 membres</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-neuro-chip" value="ROT présents et symétriques, Babinski absent."> ROT présents et symétriques, Babinski absent</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-neuro-chip" value="Marche et coordination normales, Romberg négatif."> Marche et coordination normales</label>
              </div>
              <textarea id="om-neuro-free" rows="2" placeholder="✎ Précisions neurologiques..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <span class="font-bold text-slate-700 block">7. Aires Ganglionnaires</span>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="om-gang-chip" value="Aires ganglionnaires libres."> Aires ganglionnaires libres</label>
              </div>
              <textarea id="om-gang-free" rows="2" placeholder="✎ Précisions aires ganglionnaires..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>
          </div>

          <!-- EXAMEN PSYCHIATRIQUE INITIAL (OM) -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
                <i class="fa-solid fa-brain"></i> Examen Psychiatrique Initial (OM) — Saisie Rapide &amp; Caractéristiques
              </h4>
              <label class="flex items-center gap-1 text-[11px] text-medical-700 bg-slate-50 px-2 py-1 rounded border cursor-pointer font-semibold">
                <input type="checkbox" onchange="toggleAutoPsyOM(this)"> Remplissage auto (signes normaux/négatifs)
              </label>
            </div>

            <div class="bg-slate-50 p-3 rounded-xl space-y-2 border text-xs">
              <span class="font-bold text-slate-700 block">A. Présentation, Contact, Comportement &amp; Psychomotricité :</span>
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Tenue adaptée')">+ Tenue adaptée</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Négligence vestimentaire / hygiène à préciser')">+ Négligence / hygiène</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Contact facile et coopérant')">+ Contact facile</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Contact réticent / méfiant')">+ Contact réticent</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Hypomimie')">+ Hypomimie</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Mimique expressive / hypermimie')">+ Mimique / hypermimie</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Pas d\'agitation psychomotrice')">+ Pas d'agitation</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Agitation psychomotrice (intensité/contexte)')">+ Agitation</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Ralentissement psychomoteur')">+ Ralentissement</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pres-free', 'Stéréotypies / maniérisme / catatonie')">+ Stéréotypies / catatonie</button>
              </div>
              <textarea id="om-pres-free" rows="2" placeholder="✎ Caractéristiques présentation, contact, mimique, psychomotricité..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="bg-slate-50 p-3 rounded-xl space-y-2 border text-xs">
              <span class="font-bold text-slate-700 block">B. Conduites Instinctuelles :</span>
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-inst-free', 'Sommeil conservé (durée/qualité)')">+ Sommeil conservé</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-inst-free', 'Insomnie (endormissement / réveils / totale / durée)')">+ Insomnie</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-inst-free', 'Hypersomnie')">+ Hypersomnie</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-inst-free', 'Alimentation normale')">+ Alimentation normale</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-inst-free', 'Hyporexie / refus alimentaire / amaigrissement')">+ Appétit / refus</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-inst-free', 'Contrôle sphinctérien conservé')">+ Sphincters normaux</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-inst-free', 'Comportement sexuel et relations amoureuses : à préciser')">+ Conduite sexuelle</button>
              </div>
              <textarea id="om-inst-free" rows="2" placeholder="✎ Caractéristiques sommeil, appétit/poids, sphincters, vie sexuelle..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="bg-slate-50 p-3 rounded-xl space-y-2 border text-xs">
              <span class="font-bold text-slate-700 block">C. Conduites Sociales &amp; Dangerosité :</span>
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-soc-free', 'Pas d\'idées ni de tentatives de suicide')">+ Pas d'idées suicidaires</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-soc-free', 'Idées / tentatives de suicide (scénario, intentionnalité, létalité)')">+ Risque suicidaire</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-soc-free', 'Pas d\'hétéro-agressivité notée')">+ Pas d'hétéro-agressivité</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-soc-free', 'Hétéro-agressivité verbale / physique (cible, contexte)')">+ Hétéro-agressivité</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-soc-free', 'Pas de fugue')">+ Pas de fugue</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-soc-free', 'Fugues / vols pathologiques / actes médico-légaux (préciser)')">+ Fugue / vols / actes</button>
              </div>
              <textarea id="om-soc-free" rows="2" placeholder="✎ Caractéristiques conduites sociales, suicidaires, hétéro-agressivité..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="bg-slate-50 p-3 rounded-xl space-y-2 border text-xs">
              <span class="font-bold text-slate-700 block">D. Fonctions Supérieures, Pensée, Perceptions &amp; Conscience (Insight) :</span>
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Orientation temporo-spatiale conservée')">+ Orientation T-S</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Attention / concentration conservées')">+ Attention / mémoire</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Langage cohérent et fluide (pas d\'aphasie ni incohérence)')">+ Langage cohérent</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Cours de la pensée normal, pas de barrage ni relâchement associatif')">+ Cours pensée normal</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Troubles du cours de la pensée (tachypsychie / bradypsychie / barrage / coq-à-l\'âne / dissociation)')">+ Troubles du cours</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Idées / thèmes délirants (mécanisme, thème, systématisation, adhésion)')">+ Délire (thème/mécanisme)</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Pas d\'hallucination')">+ Pas d'hallucination</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Hallucinations (auditives / visuelles / cénesthésiques / olfactives, fréquence, adhésion)')">+ Hallucinations</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-pens-free', 'Conscience des troubles (insight) : bonne / partielle / absente')">+ Insight / conscience</button>
              </div>
              <textarea id="om-pens-free" rows="2" placeholder="✎ Caractéristiques fonctions supérieures, délire, hallucinations, insight..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>

            <div class="bg-slate-50 p-3 rounded-xl space-y-2 border text-xs">
              <span class="font-bold text-slate-700 block">E. Expression des Affects, Humeur &amp; Anxiété :</span>
              <div class="tags-group flex flex-wrap gap-1.5 items-center">
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-aff-free', 'Humeur athymique / neutre')">+ Humeur neutre</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-aff-free', 'Humeur triste / dépressive (intensité, durée, anhédonie)')">+ Humeur triste</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-aff-free', 'Humeur expansive / exaltée / irritable / labile')">+ Humeur expansive/irritable</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-aff-free', 'Affects adaptés / émoussés / discordants (préciser)')">+ Affects / réactivité</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-aff-free', 'Pas d\'anxiété manifeste')">+ Pas d'anxiété</button>
                <button type="button" class="chip bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-sky-100" onclick="addOmTag('om-aff-free', 'Anxiété / angoisse (type, intensité, signes somatiques)')">+ Anxiété / angoisse</button>
              </div>
              <textarea id="om-aff-free" rows="2" placeholder="✎ Caractéristiques humeur, affects, anxiété..." class="w-full p-2 border rounded-lg bg-white mt-1"></textarea>
            </div>
          </div>

          <!-- TRAITEMENT -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
              <i class="fa-solid fa-scale-balanced"></i> Traitement Prescrit
            </h4>
            <div>
              <textarea id="field-traitement" rows="3" placeholder="Prescriptions..." class="w-full p-2 border rounded-lg text-xs font-mono"></textarea>
            </div>
          </div>

          <!-- HYPOTHÈSES DIAGNOSTIQUES -->
          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 space-y-3 text-xs">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
                <i class="fa-solid fa-diagram-project"></i> Discussion &amp; Hypothèses Diagnostiques (Selon le Cours)
              </h4>
              <button type="button" onclick="generateDiagnosticHypothesesSection()" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow touch-btn flex items-center gap-1.5">
                <i class="fa-solid fa-wand-magic-sparkles"></i> Générer
              </button>
            </div>
            <div class="space-y-2.5">
              <div>
                <label class="font-bold text-slate-700 block mb-1">Hypothèse diagnostique :</label>
                <textarea id="field-hypothese-diag" rows="2" placeholder="Hypothèse diagnostique principale..." class="w-full p-2.5 border rounded-xl bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-medical-500 leading-relaxed"></textarea>
              </div>
              <div>
                <label class="font-bold text-emerald-800 block mb-1">Arguments pour :</label>
                <textarea id="field-hypothese-pour" rows="4" placeholder="Paragraphe argumenté en faveur de l'hypothèse..." class="w-full p-2.5 border border-emerald-200 rounded-xl bg-emerald-50/30 focus:bg-white outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed"></textarea>
              </div>
              <div>
                <label class="font-bold text-rose-800 block mb-1">Arguments contre :</label>
                <textarea id="field-hypothese-contre" rows="4" placeholder="Paragraphe sur les diagnostics différentiels / limites..." class="w-full p-2.5 border border-rose-200 rounded-xl bg-rose-50/30 focus:bg-white outline-none focus:ring-2 focus:ring-rose-500 leading-relaxed"></textarea>
              </div>
            </div>
          </div>

          <!-- OBSERVATION MÉDICALE GÉNÉRÉE ET EXPORT WORD -->
          <div class="bg-indigo-50/60 p-4 rounded-2xl shadow-sm border border-indigo-200 space-y-3">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                <i class="fa-solid fa-file-pen"></i> Observation Médicale Complète (Générée &amp; Prête)
              </h4>
              <div class="flex gap-2 flex-wrap">
                <button type="button" onclick="generateObservationText()" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow touch-btn flex items-center gap-1.5">
                  <i class="fa-solid fa-bolt"></i> Local
                </button>
                <button type="button" onclick="generateObservationWithAI()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow touch-btn flex items-center gap-1.5">
                  <i class="fa-solid fa-wand-magic-sparkles"></i> 🤖 IA
                </button>
                <button type="button" onclick="exportToWordDocx()" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow touch-btn flex items-center gap-1.5">
                  <i class="fa-solid fa-file-word"></i> Word
                </button>
              </div>
            </div>
            <textarea id="field-obs-medicale" rows="14" placeholder="Cliquez sur '🤖 IA' ou 'Local'..." class="w-full p-3 border border-indigo-200 rounded-xl bg-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/25 font-mono leading-relaxed"></textarea>
          </div>

          <button type="button" onclick="saveCurrentPatient()" class="w-full py-3.5 bg-medical-600 hover:bg-medical-700 text-white rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-2 touch-btn">
            <i class="fa-solid fa-floppy-disk"></i> Enregistrer le Dossier Patient (Firebase &amp; Local)
          </button>

        </div>

        <!-- TAB 2: ÉVOLUTIONS JOURNALIÈRES -->
        <div id="tab-content-evo" class="hidden space-y-4">
          <div class="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div class="flex items-center justify-between border-b pb-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-medical-600 flex items-center gap-1.5">
                <i class="fa-solid fa-notes-medical"></i> Saisie Évolution Journalière du Patient
              </h4>
              <span id="evo-date-display" class="text-xs font-bold text-medical-700 bg-sky-50 px-2 py-1 rounded border border-sky-100">--/--/----</span>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <h5 class="font-bold text-slate-700">1. Résumé Syndromique du Jour</h5>
              <div class="grid grid-cols-2 md:grid-cols-3 gap-2">
                <div>
                  <label class="font-medium text-slate-500">Jour d'hospitalisation</label>
                  <input type="text" id="evo-jour-tag" placeholder="ex: J2 d'hospitalisation" class="w-full p-2 border rounded-lg font-semibold">
                </div>
                <div class="col-span-2">
                  <label class="font-medium text-slate-500">Résumé synthétique / fait marquant</label>
                  <input type="text" id="evo-resume-text" placeholder="ex: Patient stable" class="w-full p-2 border rounded-lg">
                </div>
              </div>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-3 text-xs">
              <div class="flex items-center justify-between">
                <h5 class="font-bold text-slate-700">2. Examen Psychiatrique du Jour</h5>
                <label class="flex items-center gap-1 text-[11px] text-medical-700 bg-white px-2 py-1 rounded border cursor-pointer font-semibold">
                  <input type="checkbox" onchange="toggleAutoPsyEvo(this)"> Remplissage auto
                </label>
              </div>
              <div class="grid grid-cols-2 md:grid-cols-4 gap-1.5">
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="evo-pres-chip" value="Tenue adaptée"> Tenue adaptée</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="evo-pres-chip" value="Contact facile"> Contact facile</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="evo-inst-chip" value="Sommeil conservé"> Sommeil conservé</label>
                <label class="flex items-center gap-1 bg-white p-2 rounded-lg border cursor-pointer"><input type="checkbox" class="evo-pens-chip" value="Cours pensée normal"> Cours pensée normal</label>
              </div>
              <textarea id="evo-pres-free" rows="1.5" placeholder="✎ Présentation / contact..." class="w-full p-2 border rounded-lg bg-white"></textarea>
              <textarea id="evo-inst-free" rows="1.5" placeholder="✎ Conduites instinctuelles..." class="w-full p-2 border rounded-lg bg-white"></textarea>
              <textarea id="evo-pens-free" rows="1.5" placeholder="✎ Fonctions supérieures / pensée..." class="w-full p-2 border rounded-lg bg-white"></textarea>
              <textarea id="evo-aff-free" rows="1.5" placeholder="✎ Affects / humeur..." class="w-full p-2 border rounded-lg bg-white"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-3 text-xs">
              <div class="flex items-center justify-between">
                <h5 class="font-bold text-slate-700">3. Examen Physique &amp; Neurologique du Jour</h5>
                <label class="flex items-center gap-1 text-[11px] text-medical-700 bg-white px-2 py-1 rounded border cursor-pointer font-semibold">
                  <input type="checkbox" onchange="toggleAutoPhyEvo(this)"> Remplissage auto
                </label>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                <label class="flex items-center gap-1 p-2 bg-white rounded-lg border cursor-pointer"><input type="checkbox" class="evo-phy-chip" value="Bon état général, apyrétique"> Bon état général, apyrétique</label>
                <label class="flex items-center gap-1 p-2 bg-white rounded-lg border cursor-pointer"><input type="checkbox" class="evo-phy-chip" value="Conscient, Glasgow 15/15"> Conscient, GCS 15/15</label>
              </div>
              <textarea id="evo-phy-free" rows="2" placeholder="✎ Précisions examens physiques..." class="w-full p-2 border rounded-lg bg-white"></textarea>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border space-y-2 text-xs">
              <h5 class="font-bold text-slate-700">4. Traitement &amp; Conduite à Tenir (CAT) du jour</h5>
              <textarea id="evo-cat-text" rows="2" placeholder="ex: Poursuite du traitement..." class="w-full p-2 border rounded-lg bg-white"></textarea>
            </div>

            <div class="p-3 bg-sky-50/60 rounded-xl border border-sky-100 space-y-2 text-xs">
              <div class="flex items-center justify-between flex-wrap gap-1">
                <h5 class="font-bold text-sky-800">5. Présentation de l'Évolution</h5>
                <div class="flex gap-1.5">
                  <button type="button" onclick="generateEvolutionText()" class="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[11px] font-bold shadow touch-btn">
                    Générer / Actualiser
                  </button>
                  <button type="button" onclick="generateEvolutionWithAI()" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold shadow touch-btn">
                    🤖 IA Évol.
                  </button>
                </div>
              </div>
              <textarea id="evo-presentation-text" rows="3" placeholder="Texte synthétique de l'évolution du jour..." class="w-full p-2.5 border border-sky-200 rounded-xl bg-white font-mono text-xs"></textarea>
            </div>

            <div class="flex flex-wrap gap-2 pt-2">
              <button type="button" onclick="addEvolutionEntry()" class="flex-1 min-w-[160px] py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5 touch-btn">
                <i class="fa-solid fa-plus-circle"></i> Enregistrer l'Évolution
              </button>
              <button type="button" onclick="saveCurrentPatient(false)" class="px-4 py-2.5 bg-medical-600 hover:bg-medical-700 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5 touch-btn">
                <i class="fa-solid fa-floppy-disk"></i> Enregistrer Dossier
              </button>
              <button type="button" onclick="copyEvolutionForAI()" class="flex-1 min-w-[160px] py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5 touch-btn">
                <i class="fa-solid fa-robot"></i> 📋 Copier Évol. pour l'IA
              </button>
            </div>
          </div>

          <div id="evo-history-list" class="space-y-3"></div>
        </div>

        <!-- TAB 3: FICHE DE PRÉSENTATION -->
        <section id="tab-content-presentation" class="hidden space-y-4 pres-page">
          <div class="pres-hero rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
            <div class="space-y-0.5">
              <span class="pres-badge text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                Mode Présentation
              </span>
              <h2 id="pres-patient-title" class="text-base sm:text-lg font-extrabold text-slate-900">Présentation clinique</h2>
              <p id="pres-patient-meta" class="text-xs text-slate-500">Aucun patient sélectionné</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="refreshPresentationTab()" class="pres-btn text-xs px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer">Actualiser</button>
              <button type="button" onclick="exportToWordDocx()" class="pres-btn text-xs px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Word</button>
              <button type="button" onclick="copyPresentationFull()" class="pres-btn-primary text-xs px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer">Tout copier</button>
            </div>
          </div>

          <div class="pres-card pres-timeline rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="extendEvolutionHistory(7)" class="pres-btn text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer">+7j en arrière</button>
                <button type="button" onclick="jumpToTodayEvolution()" class="pres-btn-primary text-xs px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer">Aujourd'hui</button>
              </div>
            </div>
            <div id="evo-dates-bar" class="flex gap-2 overflow-x-auto pb-1.5"></div>
            <div id="evo-cards-stream" class="flex gap-3 overflow-x-auto pb-2"></div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <div class="pres-card rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <h3 class="text-sm font-extrabold text-slate-800">Rédaction d'évolution</h3>
                <button type="button" onclick="copyElementText('pres-evo-output')" class="pres-btn text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer">Copier</button>
              </div>
              <div id="pres-evo-output" class="clinical-prose text-xs sm:text-sm text-slate-800 whitespace-pre-line bg-slate-50 rounded-xl p-4 border border-slate-200/80 min-h-[240px] max-h-[500px] overflow-y-auto"></div>
            </div>

            <div class="pres-card rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <h3 class="text-sm font-extrabold text-slate-800">Observation médicale rédigée</h3>
                <button type="button" onclick="copyElementText('pres-obs-output')" class="pres-btn text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer">Copier</button>
              </div>
              <div id="pres-obs-output" class="clinical-prose text-xs sm:text-sm text-slate-800 whitespace-pre-line bg-slate-50 rounded-xl p-4 border border-slate-200/80 min-h-[240px] max-h-[500px] overflow-y-auto"></div>
            </div>
          </div>
        </section>

    </main>

    <!-- Bottom Navigation -->
    <footer class="bg-white border-t border-slate-200 fixed bottom-0 left-0 right-0 z-30">
      <div class="max-w-5xl mx-auto grid grid-cols-3 p-1.5 gap-1">
        <button type="button" onclick="switchView('rooms')" id="nav-btn-rooms" class="py-2 flex flex-col items-center text-medical-600 font-bold text-xs rounded-xl bg-sky-50">
          <i class="fa-solid fa-bed-pulse text-base"></i>
          <span>Salles &amp; Lits</span>
        </button>
        <button type="button" onclick="switchView('list')" id="nav-btn-list" class="py-2 flex flex-col items-center text-slate-500 font-medium text-xs rounded-xl hover:bg-slate-50">
          <i class="fa-solid fa-list-ul text-base"></i>
          <span>Patients</span>
        </button>
        <button type="button" onclick="startNewPatient()" id="nav-btn-new" class="py-2 flex flex-col items-center text-slate-500 font-medium text-xs rounded-xl hover:bg-slate-50">
          <i class="fa-solid fa-circle-plus text-base"></i>
          <span>Nouveau Dossier</span>
        </button>
      </div>
    </footer>
  </div>

  <!-- MODAL COMPTE & TEMPLATES PERSONNALISÉS PAR COMPTE -->
  <div id="account-modal" class="hidden fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
    <div class="bg-white w-full max-w-md rounded-2xl shadow-2xl p-5 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b pb-2.5">
        <h3 class="font-bold text-sm text-slate-800 flex items-center gap-2">
          <i class="fa-solid fa-user-doctor text-medical-600"></i> Mon Compte &amp; Sécurité
        </h3>
        <button type="button" onclick="closeAccountModal()" class="text-slate-400 hover:text-slate-700 text-base">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="p-3 rounded-xl bg-slate-50 border space-y-1">
        <div class="text-[11px] text-slate-500">Connecté en tant que :</div>
        <div id="account-current-email" class="font-bold text-slate-800 text-xs break-all">—</div>
        <div id="account-current-matricule" class="font-mono text-[11px] font-bold text-medical-700">Matricule : —</div>
        <div id="account-current-uid" class="font-mono text-[10px] text-slate-400 break-all"></div>
      </div>

      <div class="space-y-2 border-t pt-3">
        <label class="font-bold text-slate-700 block">Nom / Identifiant clinique affiché</label>
        <div class="flex gap-2">
          <input type="text" id="account-display-name" placeholder="ex: Dr Rindratiana" class="flex-1 p-2 border rounded-lg">
          <button type="button" onclick="handleUpdateDisplayName()" class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold touch-btn">
            Enregistrer
          </button>
        </div>
      </div>

      <div class="space-y-2 border-t pt-3">
        <label class="font-bold text-slate-700 block">E-mail de secours / relais de sécurité</label>
        <div class="flex gap-2">
          <input type="email" id="account-recovery-email" placeholder="secours@email.com" class="flex-1 p-2 border rounded-lg">
          <button type="button" onclick="handleUpdateRecoveryEmail()" class="px-3 py-2 bg-medical-600 hover:bg-medical-700 text-white rounded-lg font-bold touch-btn">
            Mettre à jour
          </button>
        </div>
        <button type="button" onclick="handleSendResetForCurrentUser()" class="text-[11px] font-semibold text-medical-600 hover:text-medical-800 underline">
          Envoyer un e-mail de réinitialisation du mot de passe à l'adresse de secours
        </button>
      </div>

      <div class="space-y-2 border-t pt-3">
        <label class="font-bold text-slate-700 block">Changer le mot de passe</label>
        <input type="password" id="account-current-password" placeholder="Mot de passe actuel" class="w-full p-2 border rounded-lg">
        <input type="password" id="account-new-password" placeholder="Nouveau mot de passe (min. 6 caractères)" class="w-full p-2 border rounded-lg">
        <button type="button" onclick="handleChangePassword()" class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold touch-btn">
          Mettre à jour le mot de passe
        </button>
      </div>

      <div id="user-templates-panel" class="space-y-2.5 border-t pt-3">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold text-slate-800 flex items-center gap-1.5">
            <i class="fa-solid fa-layer-group text-medical-600"></i> Mes Templates (Modifications à chaud)
          </span>
          <span id="user-templates-count" class="text-[11px] font-bold text-slate-500">0 modèle(s)</span>
        </div>

        <input type="hidden" id="tpl-edit-id">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input type="text" id="tpl-name-input" placeholder="Nom du modèle" class="sm:col-span-2 p-2 border rounded-lg bg-slate-50 font-semibold">
          <select id="tpl-category-input" class="p-2 border rounded-lg bg-slate-50 font-semibold">
            <option value="obs">Observation</option>
            <option value="evo">Évolution</option>
            <option value="cat">CAT / Traitement</option>
          </select>
        </div>

        <textarea id="tpl-content-input" rows="3" placeholder="Contenu du modèle ({{NOM}}, {{AGE}}, {{MOTIF}}, {{SALLE}}, {{LIT}})..." class="w-full p-2 border rounded-lg bg-slate-50 font-mono text-xs"></textarea>

        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="saveUserTemplateFromUI()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold touch-btn">
            Enregistrer
          </button>
          <button type="button" onclick="loadCurrentFormAsNewTemplate()" class="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-bold touch-btn">
            Copier obs. actuelle
          </button>
          <button type="button" onclick="resetAccountTemplates()" class="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold touch-btn">
            Réinitialiser
          </button>
        </div>

        <div id="user-templates-list" class="space-y-1.5 max-h-36 overflow-y-auto"></div>
      </div>
    </div>
  </div>

  <!-- BULLE FLOTTANTE MESSAGERIE TYPE FACEBOOK MESSENGER -->
  <div id="messenger-bubble" class="fixed bottom-20 right-4 z-40">
    <button type="button" onclick="if(typeof toggleMessengerWindow==='function'){toggleMessengerWindow();}" id="messenger-fab" class="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl flex items-center justify-center text-lg touch-btn relative" title="Messagerie Privée &amp; Groupes">
      <i class="fa-brands fa-facebook-messenger"></i>
      <span id="messenger-badge" class="hidden absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">0</span>
    </button>

    <div id="messenger-window" class="hidden"></div>
  </div>

  <!-- Filet de sécurité : déblocage mode local & affichage messages sur auth-screen -->
  <script>
    function showAuthFallbackMsg(message, isError) {
      var errEl = document.getElementById("auth-error");
      var infoEl = document.getElementById("auth-info");
      if (isError && errEl) {
        errEl.textContent = message;
        errEl.classList.remove("hidden");
        if (infoEl) infoEl.classList.add("hidden");
      } else if (infoEl) {
        infoEl.textContent = message;
        infoEl.classList.remove("hidden");
        if (errEl) errEl.classList.add("hidden");
      }
    }

    (function () {
      var savedTheme = localStorage.getItem("medobs_theme") || localStorage.getItem("medobs_theme_v2");
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
      }

      if (typeof window.bypassAuth !== "function") {
        window.bypassAuth = function () {
          var authEl = document.getElementById("auth-screen");
          var appEl = document.getElementById("app-container");
          var statusEl = document.getElementById("sync-status");
          if (authEl) authEl.classList.add("hidden");
          if (appEl) appEl.classList.remove("hidden");
          if (statusEl) statusEl.textContent = "Mode Local";
          if (typeof window.renderRoomsView === "function") window.renderRoomsView();
          if (typeof window.renderPatientsList === "function") window.renderPatientsList();
        };
      }
    })();
  </script>

  <script type="module" src="./js/firebase-auth.js"></script>
  <script type="module" src="./js/app.js"></script>
</body>
</html>
