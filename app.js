    const LEGACY_PASS_KEY = 'mi_inner_circle_pass_v1';
    const VAULT_IDB_NAME = 'mi_vault_keys_v2';
    const VAULT_IDB_STORE = 'keys';
    const VAULT_KEY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
    const IDLE_LOCK_MS = 30 * 60 * 1000;
    const VAULT_SYNC_KEY = 'mi_vault_sync_event_v1';
    const VAULT_CHECK_MIN_INTERVAL_MS = 60000;
    const VAULT_HEARTBEAT_MS = 180000;
    const DISCORD_MEMBER_SESSION_KEY = 'mi_discord_member_v1';
    const THEME_STORAGE_KEY = 'mi_vault_theme_v1';
    const VIEW_STORAGE_KEY = 'mi_vault_view_v1';
    const BOOKMARKS_STORAGE_KEY = 'mi_bookmarks_v1';
    const INSTALL_DISMISSED_KEY = 'mi_install_dismissed_v1';
    const TRIAL_PASSCODE = 'TRIAL1';
    const TRIAL_SESSION_KEY = 'mi_trial_session_v1';
    const TRIAL_LEAD_STORAGE_KEY = 'mi_trial_lead_v1';
    const TRIAL_DEVICE_ID_KEY = 'mi_trial_device_id_v1';
    const TRIAL_IDB_DEVICE_KEY = 'device_id';
    const TRIAL_IDB_LOCK_KEY = 'trial_lock';
    // Deployed Cloudflare Worker gateway (Discord Role OAuth + Private KV Playbooks + Route B 7-Day Trial)
    const TRIAL_LEAD_ENDPOINT = 'https://mi-trial-leads.igmuslims.workers.dev';
    const TAB_SESSION_KEY = 'mi_vault_tab_session_v1';
    const VAULT_PERSIST_KEY = 'mi_vault_persist_v2';
    const VAULT_BOOT_HINT_KEY = 'mi_vault_boot_hint_v1';
    const STREAK_CACHE_KEY = 'mi_streak_cache_v1';
    const STREAK_GOAL_SEC = 420; // 7 minutes per local calendar day
    const STREAK_SYNC_INTERVAL_SEC = 120; // Flush to Cloudflare KV every 2 min of active reading
    const STREAK_IDLE_PAUSE_MS = 90000; // Pause timer after 90s with zero scroll/tap/key activity
    const STREAK_NAV_CIRCUMFERENCE = 59.69;
    const STREAK_MODAL_CIRCUMFERENCE = 257.61;
    const SVG_LOCK = '<svg class="icon-sm" style="width:13px; height:13px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
    const SVG_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

    let pendingTrialRemember = false;
    let pendingTrialOtpData = null; // { ig, email, igSource, maskedEmail }
    let trialOtpCooldownTimer = null;
    let trialOtpCooldownUntil = 0;
    let trialOtpVerifying = false;
    let trialCountdownTimer = null;
    let cachedTrialDeviceId = '';
    const trialSessionOpenedGuides = {};
    let trialOpenedViaVipInvite = false;
    const memberActivitySentSet = {};

    let activeSection = 'home';
    let vaultMode = 'locked'; // 'locked' | 'trial' | 'full'
    let trialUpgradeOtherGuideId = 'refute-02';
    let activeMemberSession = null; // { memberToken, expiresAt, user: { id, username, displayName, watermarkId } }
    let vaultSessionPersistent = false;
    let idleLockTimer = null;
    let lastVaultCheckAt = 0;
    let vaultCheckInFlight = null;
    let vaultHeartbeatTimer = null;
    let streakTickTimer = null;
    let streakSyncInFlight = false;
    let streakLastInteractionAt = 0;
    let streakLastTickDayKey = '';
    let streakLastLocalSaveAt = 0;
    let streakCelebratedDayKey = '';
    let streakActiveState = null; // { discordId, server, unsentByDay, lastSyncedAt }
    let vaultChannel = null;
    let kineticObserver = null;
    let vaultUnlocked = false;
    let activeTrack = 'invite';
    let vaultSubFilter = 'all'; // 'all' | 'bookmarked' | 'progress'
    let hubSortOrder = 'desc'; // 'desc' | 'asc'
    let activeView = 'grid';
    let quranFilter = 'all';
    let quranView = 'grid';
    let riyadFilter = 'all';
    let riyadView = 'grid';
    let seerahFilter = 'all';
    let seerahView = 'grid';
    let divineFilter = 'all';
    let divineView = 'grid';
    let storiesFilter = 'all';
    let storiesView = 'grid';
    let introFilter = 'all';
    let introView = 'grid';
    let hisnFilter = 'all';
    let hisnView = 'grid';
    let readerIsOpen = false;
    let activeSurahNum = null;
    let activeRiyadNum = null;
    let activeSeerahNum = null;
    let activeDivineNum = null;
    let activeStoryId = null;
    let activeIntroNum = null;
    let activeHisnNum = null;
    let activeReaderContext = null; // { scope: 'quran'|'riyad'|'seerah'|'divine'|'stories'|'intro'|'hisn'|'vault', id: number|string, label: string }
    let deferredInstallPrompt = null;
    let toastTimer = null;

    const decryptedCache = {};
    const publicHtmlCache = {};
    const MAX_PUBLIC_HTML_CACHE = 15;
    const APP_ASSET_VER = 'v48';
    let activeReaderLaunchId = 0;
    let activeReaderStorageKey = '';
    let activeReaderAbortCtrl = null;
    let lastFocusedBeforeReader = null;
    const vendorJsonTextCache = {};

    function getCachedPublicHtml(key) {
      if (!Object.prototype.hasOwnProperty.call(publicHtmlCache, key)) return '';
      const val = publicHtmlCache[key];
      delete publicHtmlCache[key];
      publicHtmlCache[key] = val;
      return val;
    }

    function setCachedPublicHtml(key, html) {
      if (Object.prototype.hasOwnProperty.call(publicHtmlCache, key)) {
        delete publicHtmlCache[key];
      }
      publicHtmlCache[key] = html;
      const keys = Object.keys(publicHtmlCache);
      while (keys.length > MAX_PUBLIC_HTML_CACHE) {
        delete publicHtmlCache[keys.shift()];
      }
    }

    async function fetchChapterHtml(filePath, launchId) {
      const cached = getCachedPublicHtml(filePath);
      if (cached) return cached;
      if (activeReaderAbortCtrl) {
        try { activeReaderAbortCtrl.abort(); } catch (e) {}
      }
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      activeReaderAbortCtrl = ctrl;
      const res = await fetch(filePath + '?v=' + APP_ASSET_VER, ctrl ? { signal: ctrl.signal } : undefined);
      if (launchId !== activeReaderLaunchId) return null;
      if (!res.ok) throw new Error('Could not load ' + filePath + '.');
      const rawHtml = await res.text();
      if (launchId !== activeReaderLaunchId) return null;
      setCachedPublicHtml(filePath, rawHtml);
      return rawHtml;
    }

    const BASE_SITE_TITLE = 'Muslims Invite \u2014 Interactive Islamic Knowledge & Dawah Hub';
    const SECTION_TITLES = {
      home: BASE_SITE_TITLE,
      libraries: 'All 7 Free Islamic Libraries (251 Chapters) \u2014 Muslims Invite',
      intro: 'Introduction to Islam (5 Chapters) \u2014 Muslims Invite',
      hisn: 'Hisn al-Muslim: Fortress of the Muslim (5 Guides) \u2014 Muslims Invite',
      quran: 'The Noble Quran (114 Interactive Surahs) \u2014 Muslims Invite',
      riyad: 'Hadith: Riyad as-Salihin (20 Books) \u2014 Muslims Invite',
      stories: 'Stories of the Prophets & the Quran (47) \u2014 Muslims Invite',
      seerah: 'Prophet\u2019s Biography: The Sealed Nectar (44) \u2014 Muslims Invite',
      divine: 'Books: The Divine Reality (16 Chapters) \u2014 Muslims Invite',
      roadmap: 'Knowledge Hub Roadmap \u2014 Muslims Invite'
    };

    function updatePageTitle(readerTitle) {
      if (readerTitle) {
        document.title = readerTitle + ' \u2014 Muslims Invite';
        return;
      }
      if (activeSection === 'home' && vaultUnlocked) {
        document.title = vaultMode === 'trial'
          ? 'Trial Pass Vault \u2014 Muslims Invite'
          : 'Inner Circle Vault \u2014 Muslims Invite';
        return;
      }
      document.title = SECTION_TITLES[activeSection] || BASE_SITE_TITLE;
    }

    const UPCOMING_SECTIONS = {
      'quran-mushaf': {
        badge: 'Next Drop',
        title: 'Quran — Mushaf Reading Mode (Indo-Pak & Uthmani)',
        subtitle: 'A dedicated, distraction-free full Quran reading workspace built for daily Tilawah alongside our 114 interactive study companions.',
        items: [
          { head: 'Dual Authentic Scripts', desc: 'Switch effortlessly between classic 15-line Indo-Pak (Nastaliq-style) and Madani Uthmani codex typography.' },
          { head: 'Juz, Hizb & Last-Read Sync', desc: 'Resume your exact Ayah or page instantly across Light Parchment and Dark Midnight reading modes.' }
        ]
      },
      'more-books': {
        badge: 'Expanding Books Hub',
        title: 'More Islamic Books',
        subtitle: 'Expanding the Books hub beyond The Divine Reality with new chapter-by-chapter interactive companions to timeless and modern classics.',
        items: [
          { head: 'Aqeedah, Tazkiyah & Dawah', desc: 'Curated works on rational faith proofs, purification of the heart, comparative scripture, and Prophetic wisdom.' },
          { head: 'Community-Guided Queue', desc: 'Help choose the very next book study by submitting and upvoting titles inside <a href="https://discord.gg/7QAtZQb4Vq" target="_blank" rel="noopener" class="code-link" title="Open #feedback on Discord"><code>#feedback</code></a> on Discord.' }
        ]
      }
    };

    const SVG_CHECK = '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
    const SVG_EXT = '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>';
    const SVG_ARROW = '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
    const SVG_BM_OFF = '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>';
    const SVG_BM_ON = '<svg class="icon-sm" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>';

    /* ---------- TOAST & DOWNLOAD BRIDGE ---------- */
    function showToast(msg) {
      const el = document.getElementById('mi-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('is-shown');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function() {
        el.classList.remove('is-shown');
      }, 2600);
    }

    window.miHostTriggerDownload = function(o) {
      try {
        const opts = o || {};
        const rawContent = Array.isArray(opts.content) ? opts.content.join('\n') : String(opts.content || '');
        const ctype = opts.contentType || 'text/plain;charset=utf-8';
        const fname = opts.filename || 'muslims-invite-export.txt';
        const blob = new Blob([rawContent], { type: ctype });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fname;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(function() {
          URL.revokeObjectURL(url);
          if (a.parentNode) a.parentNode.removeChild(a);
        }, 1500);
        showToast('Downloaded ' + fname);
        return true;
      } catch (e) {
        showToast('Could not start download');
        return false;
      }
    };

    /* ---------- BOOKMARKS & PROGRESS HELPERS ---------- */
    function loadBookmarks() {
      try {
        const parsed = JSON.parse(localStorage.getItem(BOOKMARKS_STORAGE_KEY) || '{}');
        return {
          quran: Array.isArray(parsed.quran) ? parsed.quran : [],
          riyad: Array.isArray(parsed.riyad) ? parsed.riyad : [],
          seerah: Array.isArray(parsed.seerah) ? parsed.seerah : [],
          divine: Array.isArray(parsed.divine) ? parsed.divine : [],
          stories: Array.isArray(parsed.stories) ? parsed.stories : [],
          intro: Array.isArray(parsed.intro) ? parsed.intro : [],
          hisn: Array.isArray(parsed.hisn) ? parsed.hisn : [],
          vault: Array.isArray(parsed.vault) ? parsed.vault : []
        };
      } catch (e) {
        return { quran: [], riyad: [], seerah: [], divine: [], stories: [], intro: [], hisn: [], vault: [] };
      }
    }

    function saveBookmarks(data) {
      try { localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
    }

    function isBookmarked(scope, id) {
      const bm = loadBookmarks();
      return Array.isArray(bm[scope]) && bm[scope].indexOf(id) !== -1;
    }

    function toggleBookmark(scope, id, event) {
      if (event) event.stopPropagation();
      const bm = loadBookmarks();
      const list = bm[scope];
      if (!Array.isArray(list)) return;
      const idx = list.indexOf(id);
      const added = idx === -1;
      if (added) list.push(id);
      else list.splice(idx, 1);
      saveBookmarks(bm);
      showToast(added ? 'Bookmarked' : 'Bookmark removed');
      syncReaderBookmarkButton();
      if (scope === 'quran') renderQuran();
      if (scope === 'riyad') renderRiyad();
      if (scope === 'seerah') renderSeerah();
      if (scope === 'divine') renderDivine();
      if (scope === 'stories') renderStories();
      if (scope === 'intro') renderIntro();
      if (scope === 'hisn') renderHisn();
      if (scope === 'vault' && vaultUnlocked) {
        if (vaultMode === 'full' && added) {
          const mBmGuide = getCatalog().find(function(g) { return g.id === id; });
          if (mBmGuide) {
            reportMemberActivity('playbook_bookmarked', { guideId: mBmGuide.id, title: mBmGuide.title, track: mBmGuide.track, number: mBmGuide.number });
          }
        }
        if (vaultMode === 'trial' && added) {
          const bmGuide = getCatalog().find(function(g) { return g.id === id; });
          if (bmGuide && !isGuideUnlockedInCurrentMode(bmGuide)) {
            recordTrialLockedBookmark(bmGuide);
          }
        }
        renderGuides();
      }
    }

    function toggleActiveReaderBookmark() {
      if (!activeReaderContext) return;
      toggleBookmark(activeReaderContext.scope, activeReaderContext.id);
    }

    function syncReaderBookmarkButton() {
      const btn = document.getElementById('btn-reader-bookmark');
      if (!btn || !activeReaderContext) return;
      const active = isBookmarked(activeReaderContext.scope, activeReaderContext.id);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.style.color = active ? 'var(--accent-blue)' : '';
      btn.innerHTML = active ? SVG_BM_ON : SVG_BM_OFF;
      btn.title = active ? 'Remove bookmark' : 'Bookmark';
    }

    function hasSavedProgress(keyId) {
      try {
        const raw = localStorage.getItem('mi_vault_state_' + keyId);
        return Boolean(raw && raw !== 'null' && raw !== '{}');
      } catch (e) { return false; }
    }

    /* ---------- SMART PWA SERVICE WORKER & INSTALL ENGINE ---------- */
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js').catch(function() {});
      });
    }

    function isAlreadyStandalone() {
      const urlPwa = new URLSearchParams(window.location.search).get('source') === 'pwa';
      const standalone = window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.navigator.standalone === true ||
        document.referrer.indexOf('android-app://') === 0 ||
        urlPwa;
      if (standalone) {
        try { localStorage.setItem(INSTALL_DISMISSED_KEY, '1'); } catch (e) {}
      }
      return standalone;
    }

    function isInstallDismissed() {
      try { return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1'; } catch (e) { return false; }
    }

    function dismissInstallPrompt() {
      try { localStorage.setItem(INSTALL_DISMISSED_KEY, '1'); } catch (e) {}
      const btn = document.getElementById('btn-install-app');
      if (btn) btn.style.display = 'none';
      closeModal('install-modal');
      showToast('Install button hidden');
    }

    window.addEventListener('beforeinstallprompt', function(e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (!isAlreadyStandalone() && !isInstallDismissed()) {
        const btn = document.getElementById('btn-install-app');
        if (btn) btn.style.display = 'inline-flex';
      }
    });

    window.addEventListener('appinstalled', function() {
      deferredInstallPrompt = null;
      try { localStorage.setItem(INSTALL_DISMISSED_KEY, '1'); } catch (e) {}
      const btn = document.getElementById('btn-install-app');
      if (btn) btn.style.display = 'none';
    });

    async function handleInstallClick() {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          try { localStorage.setItem(INSTALL_DISMISSED_KEY, '1'); } catch (e) {}
          const btn = document.getElementById('btn-install-app');
          if (btn) btn.style.display = 'none';
        }
        deferredInstallPrompt = null;
        return;
      }

      const ua = navigator.userAgent || '';
      const isInApp = /Instagram|FBAN|FBAV|TikTok|Snapchat/i.test(ua);
      const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const body = document.getElementById('install-modal-body');

      if (isInApp) {
        body.innerHTML =
          '<p style="color:var(--ink-secondary); font-size:0.92rem; margin:0;">You are currently inside an in-app browser, which blocks Home Screen installation. Follow these 2 quick steps:</p>' +
          '<ol class="install-steps">' +
            '<li><span class="step-badge">1</span><span>Tap the <strong>menu (&bull;&bull;&bull;)</strong> in the top corner and select <strong>Open in Browser</strong> (Safari or Chrome).</span></li>' +
            '<li><span class="step-badge">2</span><span>Once opened in Safari or Chrome, tap <strong>Install App</strong> again to add Muslims Invite to your Home Screen!</span></li>' +
          '</ol>';
      } else if (isIOS) {
        body.innerHTML =
          '<p style="color:var(--ink-secondary); font-size:0.92rem; margin:0;">Apple iOS requires adding web apps via the browser Share menu (1-tap prompts are blocked by iOS across all browsers):</p>' +
          '<ol class="install-steps">' +
            '<li><span class="step-badge">1</span><span>Tap the <strong>Share</strong> icon <svg class="icon-sm" style="color:var(--accent-blue);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg> at the bottom of Safari (or top-right address bar in Chrome).</span></li>' +
            '<li><span class="step-badge">2</span><span>Scroll down, tap <strong>Add to Home Screen</strong>, ensure <strong>Open as Web App</strong> is enabled, and tap <strong>Add</strong>.</span></li>' +
          '</ol>';
      } else {
        body.innerHTML =
          '<p style="color:var(--ink-secondary); font-size:0.92rem; margin:0;">Install Muslims Invite directly onto your device for 1-click access:</p>' +
          '<ol class="install-steps">' +
            '<li><span class="step-badge">1</span><span>Open your browser’s top-right menu (<strong>&vellip;</strong>) or look for the <strong>Install icon</strong> in the address bar.</span></li>' +
            '<li><span class="step-badge">2</span><span>Select <strong>Install Muslims Invite</strong> or <strong>Add to Home Screen</strong>.</span></li>' +
          '</ol>';
      }

      openModal('install-modal');
    }

    /* ---------- MODALS & BACKUP / TRUST CONTROLS ---------- */
    let lastFocusedBeforeModal = null;

    function syncBackgroundInert() {
      const hasModal = Boolean(getOpenModal());
      const bgInert = Boolean(hasModal || readerIsOpen);
      ['site-header', 'main-content', 'bmc-floating-fab', 'back-to-top'].forEach(function(elId) {
        const el = document.getElementById(elId);
        if (el) el.inert = bgInert;
      });
      const footer = document.querySelector('.site-footer');
      if (footer) footer.inert = bgInert;
      const readerEl = document.getElementById('reader-overlay');
      if (readerEl) readerEl.inert = hasModal;
      const pipEl = document.getElementById('mi-pip-player');
      if (pipEl) pipEl.inert = hasModal;
    }

    function openModal(id) {
      const m = document.getElementById(id);
      if (!m) return;
      lastFocusedBeforeModal = document.activeElement;
      m.style.display = 'flex';
      syncBackgroundInert();
      const closeBtn = m.querySelector('.install-sheet-head button');
      const sheet = m.querySelector('.install-sheet');
      if (closeBtn && typeof closeBtn.focus === 'function') {
        try { closeBtn.focus({ preventScroll: true }); } catch (e) {}
      } else if (sheet) {
        if (!sheet.hasAttribute('tabindex')) sheet.setAttribute('tabindex', '-1');
        try { sheet.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    function closeModal(id) {
      const m = document.getElementById(id);
      if (!m || m.style.display === 'none') return;
      m.style.display = 'none';
      syncBackgroundInert();
      if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
        try { lastFocusedBeforeModal.focus({ preventScroll: true }); } catch (e) {}
      }
      lastFocusedBeforeModal = null;
    }

    const ALL_MODAL_IDS = ['mi-omnibox-modal', 'mi-streak-modal', 'install-modal', 'backup-modal', 'about-modal', 'privacy-modal', 'report-modal', 'trial-upgrade-modal', 'trial-expired-modal', 'bmc-hub-modal'];

    const BMC_SUPPORT_WIDGET_URL = 'https://buymeacoffee.com/widget/page/Muslims.invite?description=Support%20the%20Dawah%20Studio!&color=%23182642';
    let bmcIframeLoaded = false;

    function switchBmcTab(mode) {
      const target = mode === 'membership' ? 'membership' : 'support';
      const tabSup = document.getElementById('bmc-tab-support');
      const tabMem = document.getElementById('bmc-tab-membership');
      const panSup = document.getElementById('bmc-panel-support');
      const panMem = document.getElementById('bmc-panel-membership');
      const titleEl = document.getElementById('bmc-modal-title');
      const catalog = getCatalog();
      const total = catalog.length || 80;
      const inviteCount = catalog.filter(function(g) { return g.track === 'invite'; }).length;
      const refuteCount = catalog.filter(function(g) { return g.track === 'refute'; }).length;

      const tabMemLbl = document.getElementById('bmc-tab-mem-label');
      if (tabMemLbl) tabMemLbl.textContent = 'Inner Circle (' + total + ')';
      const memHeading = document.getElementById('bmc-mem-heading');
      if (memHeading) memHeading.textContent = 'Unlock All ' + total + ' Dawah Playbooks';
      const memPerk = document.getElementById('bmc-mem-perk-count');
      if (memPerk) memPerk.innerHTML = '<strong>All ' + total + ' Interactive Playbooks</strong> &mdash; ' + inviteCount + ' Muslims Invite + ' + refuteCount + ' Muslims Refute + every weekly drop';

      if (tabSup) {
        tabSup.classList.toggle('is-active', target === 'support');
        tabSup.setAttribute('aria-selected', target === 'support' ? 'true' : 'false');
        tabSup.setAttribute('tabindex', target === 'support' ? '0' : '-1');
      }
      if (tabMem) {
        tabMem.classList.toggle('is-active', target === 'membership');
        tabMem.setAttribute('aria-selected', target === 'membership' ? 'true' : 'false');
        tabMem.setAttribute('tabindex', target === 'membership' ? '0' : '-1');
      }
      if (panSup) panSup.hidden = target !== 'support';
      if (panMem) panMem.hidden = target !== 'membership';
      if (titleEl) titleEl.textContent = target === 'membership' ? 'Join the Inner Circle' : 'Support the Dawah Studio';

      if (target === 'support' && !bmcIframeLoaded) {
        const iframe = document.getElementById('bmc-support-iframe');
        if (iframe) {
          iframe.setAttribute('src', BMC_SUPPORT_WIDGET_URL);
          bmcIframeLoaded = true;
        }
      }
    }

    function openBmcModal(mode) {
      closeAllModals();
      switchBmcTab(mode === 'membership' ? 'membership' : 'support');
      openModal('bmc-hub-modal');
    }

    function signInWithDiscordFromBmcModal() {
      closeModal('bmc-hub-modal');
      if (readerIsOpen) closeReader();
      startDiscordSignIn(false);
    }

    function copyTruthForIgDm() {
      function fallbackCopy() {
        try {
          const ta = document.createElement('textarea');
          ta.value = 'TRUTH';
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, 5);
          document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (err) {}
      }
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText('TRUTH').catch(fallbackCopy);
        } else {
          fallbackCopy();
        }
      } catch (e) {
        fallbackCopy();
      }
      showToast('"TRUTH" copied — paste & send in our IG DM!');
    }

    /* ---------- FLOATING IN-SITE PICTURE-IN-PICTURE (PiP) REEL PLAYER ---------- */
    function extractIgReelShortcode(url) {
      const m = String(url || '').match(/instagram\.com\/(?:[^\/\s]+\/)?(?:reel|reels|p)\/([A-Za-z0-9_-]+)/i);
      return m ? m[1] : '';
    }

    function openReelPip(reelUrl, title) {
      const code = extractIgReelShortcode(reelUrl);
      const cleanUrl = String(reelUrl || '').trim();
      if (!code) {
        if (cleanUrl) window.open(cleanUrl, '_blank', 'noopener');
        return false;
      }
      const panel = document.getElementById('mi-pip-player');
      const iframe = document.getElementById('mi-pip-iframe');
      const loader = document.getElementById('mi-pip-loader');
      const titleEl = document.getElementById('mi-pip-title');
      const extLink = document.getElementById('mi-pip-ext-link');
      const footLink = document.getElementById('mi-pip-foot-link');
      if (!panel || !iframe) return false;

      if (titleEl) titleEl.textContent = title || 'Instagram Reel';
      if (extLink) extLink.setAttribute('href', cleanUrl);
      if (footLink) footLink.setAttribute('href', cleanUrl);
      if (loader) loader.classList.remove('is-ready');
      panel.classList.remove('is-minimized');
      panel.classList.toggle('is-compact', window.innerWidth <= 640);
      panel.hidden = false;

      const embedUrl = 'https://www.instagram.com/reel/' + encodeURIComponent(code) + '/embed/';
      if (iframe.getAttribute('src') !== embedUrl) {
        iframe.setAttribute('src', embedUrl);
      } else if (loader) {
        loader.classList.add('is-ready');
      }
      return true;
    }

    function closeReelPip() {
      const panel = document.getElementById('mi-pip-player');
      const iframe = document.getElementById('mi-pip-iframe');
      if (iframe) iframe.setAttribute('src', 'about:blank');
      if (panel) {
        panel.hidden = true;
        panel.classList.remove('is-minimized', 'is-compact');
        panel.style.left = '';
        panel.style.top = '';
        panel.style.right = '';
        panel.style.bottom = '';
      }
    }

    function togglePipMinimize() {
      const panel = document.getElementById('mi-pip-player');
      if (!panel) return;
      panel.classList.toggle('is-minimized');
    }

    function togglePipSize() {
      const panel = document.getElementById('mi-pip-player');
      if (!panel) return;
      panel.classList.remove('is-minimized');
      panel.classList.toggle('is-compact');
    }

    (function initReelPipDrag() {
      const panel = document.getElementById('mi-pip-player');
      const handle = document.getElementById('mi-pip-drag-handle');
      if (!panel || !handle) return;
      let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
      handle.addEventListener('pointerdown', function(e) {
        if (e.target && e.target.closest && e.target.closest('button, a')) return;
        const rect = panel.getBoundingClientRect();
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        origLeft = rect.left;
        origTop = rect.top;
        panel.style.left = rect.left + 'px';
        panel.style.top = rect.top + 'px';
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
        panel.classList.add('is-dragging');
        try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      });
      handle.addEventListener('pointermove', function(e) {
        if (!dragging) return;
        const maxX = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
        const maxY = Math.max(8, window.innerHeight - panel.offsetHeight - 8);
        const nx = Math.min(maxX, Math.max(8, origLeft + (e.clientX - startX)));
        const ny = Math.min(maxY, Math.max(8, origTop + (e.clientY - startY)));
        panel.style.left = nx + 'px';
        panel.style.top = ny + 'px';
      });
      function stopDrag(e) {
        if (!dragging) return;
        dragging = false;
        panel.classList.remove('is-dragging');
        try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      handle.addEventListener('pointerup', stopDrag);
      handle.addEventListener('pointercancel', stopDrag);
      window.addEventListener('resize', function() {
        if (panel.hidden || !panel.style.left) return;
        const rect = panel.getBoundingClientRect();
        const maxX = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
        const maxY = Math.max(8, window.innerHeight - panel.offsetHeight - 8);
        panel.style.left = Math.min(maxX, Math.max(8, rect.left)) + 'px';
        panel.style.top = Math.min(maxY, Math.max(8, rect.top)) + 'px';
      }, { passive: true });
    })();

    // Capture-phase handler: opens in-site Floating PiP Reel player + tracks 100% of Trial & Post-Trial Upgrade & Reel clicks
    function handleTrialOutboundTrack(e) {
      if (e.type === 'auxclick' && e.button !== 1) return;
      if (e.type === 'click' && e.button !== 0) return;
      const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!link) return;
      const href = (link.getAttribute('href') || '').trim().toLowerCase().replace(/\/+$/, '');
      if (href === 'https://buymeacoffee.com/muslims.invite/membership' && (vaultMode === 'trial' || (vaultMode === 'locked' && Boolean(getStoredTrialLead())))) {
        recordTrialUpgradeClick(resolveTrialUpgradeSource(link));
        return;
      }
      if (link.classList.contains('nb-reel-pill') || link.id === 'btn-sample-reel') {
        const gid = link.getAttribute('data-guide-id') || '';
        const reelGuide = getCatalog().find(function(g) { return g.id === gid; });
        if (vaultMode === 'full' && reelGuide) {
          reportMemberActivity('reel_watched', { guideId: reelGuide.id, title: reelGuide.title, track: reelGuide.track, number: reelGuide.number });
        }
        if (vaultMode === 'trial' && reelGuide) {
          recordTrialReelWatch(reelGuide);
        }
        // On normal left-click without modifiers, open floating in-site PiP player so members watch & read simultaneously
        if (e.type === 'click' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          const rawUrl = link.getAttribute('href') || '';
          if (extractIgReelShortcode(rawUrl)) {
            e.preventDefault();
            e.stopPropagation();
            const label = reelGuide ? ('#' + String(reelGuide.number).padStart(2, '0') + ' · ' + reelGuide.title) : 'Instagram Reel';
            openReelPip(rawUrl, label);
          }
        }
      }
    }
    document.addEventListener('click', handleTrialOutboundTrack, true);
    document.addEventListener('auxclick', handleTrialOutboundTrack, true);

    // Intercept Buy Me a Coffee Support links to open our in-site Support Widget modal (Membership links go directly to BMAC)
    document.addEventListener('click', function(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!link || link.getAttribute('data-bmc-direct') === 'true') return;
      const href = (link.getAttribute('href') || '').trim().toLowerCase().replace(/\/+$/, '');
      if (href === 'https://buymeacoffee.com/muslims.invite') {
        e.preventDefault();
        openBmcModal('support');
      }
    });

    /* ---------- TRIAL LEAD CAPTURE, LIVE VALIDATION & SINGLE-CARD DISCORD SYNC ---------- */
    const IG_DUMMY_BLOCKLIST = new Set([
      'trial', 'trial1', 'hikmah2026', 'test', 'testing', 'tester', 'none', 'na', 'null', 'nil',
      'user', 'username', 'instagram', 'insta', 'ig', 'handle', 'yourname', 'yourhandle',
      'instagram_handle', 'admin', 'guest', 'anonymous', 'anon', 'fake', 'demo', 'sample',
      'asdf', 'asdfg', 'qwerty', 'qwert', 'zxcv', 'abc', 'abcd', 'abcde', 'xyz', '123', '1234', '12345',
      'muslims.invite', 'muslims.refute', 'muslims.explain', 'muslims.network', 'muslimsinvite'
    ]);
    const EMAIL_DOMAIN_TYPOS = {
      'gmial.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
      'gmaill.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com',
      'gmail.con': 'gmail.com', 'gmal.com': 'gmail.com', 'gimail.com': 'gmail.com',
      'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahho.com': 'yahoo.com',
      'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
      'outlok.com': 'outlook.com', 'outllok.com': 'outlook.com', 'outloo.com': 'outlook.com',
      'icloud.co': 'icloud.com', 'icoud.com': 'icloud.com', 'iclod.com': 'icloud.com',
      'protonmial.com': 'protonmail.com'
    };
    const DISPOSABLE_EMAIL_DOMAINS = new Set([
      'mailinator.com', 'tempmail.com', 'temp-mail.org', 'guerrillamail.com', 'guerrillamailblock.com',
      '10minutemail.com', 'yopmail.com', 'sharklasers.com', 'trashmail.com', 'throwawaymail.com',
      'getnada.com', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com', 'mohmal.com'
    ]);

    let trialLeadSyncChain = Promise.resolve();
    let trialLastDedupKey = '';
    let trialLastDedupAt = 0;
    let trialPrefilledFromManyChat = '';

    function resolveTrialUpgradeSource(link) {
      if (!link) return 'Upgrade CTA';
      const id = link.id || '';
      if (id === 'trial-modal-bmac-cta') return 'Locked Playbook Modal';
      if (id === 'trial-expired-bmac-cta') return 'Trial Expired Modal';
      if (id === 'trial-banner-cta') return 'Top Trial Banner';
      if (id === 'btn-sample-unlock') return 'Reader Top Bar';
      if (id === 'bmc-membership-checkout-btn') return 'Support Modal IC Tab';
      if (id === 'nav-join-btn') return 'Header Join Button';
      if (link.closest('#vault-trial-bottom-banner')) return 'Bottom Upgrade Banner';
      return (link.textContent || 'Upgrade CTA').trim().slice(0, 45);
    }

    function normalizeIgHandle(raw) {
      const cleaned = String(raw || '')
        .trim()
        .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
        .replace(/[?#].*$/, '')
        .replace(/\/.*$/, '')
        .replace(/^@+/, '')
        .trim()
        .toLowerCase();
      return cleaned ? ('@' + cleaned) : '';
    }

    function validateIgHandle(raw) {
      const normalized = normalizeIgHandle(raw);
      if (!normalized) return { ok: false, normalized: '', reason: 'Enter your Instagram @handle (e.g. @yourname).' };
      const body = normalized.slice(1);
      if (body.length < 2) return { ok: false, normalized: normalized, reason: 'Instagram username must be at least 2 characters.' };
      if (body.length > 30) return { ok: false, normalized: normalized, reason: 'Instagram usernames are at most 30 characters.' };
      if (/[^a-z0-9._]/.test(body)) return { ok: false, normalized: normalized, reason: 'Only letters, numbers, dots (.), and underscores (_) are allowed.' };
      if (body.startsWith('.') || body.endsWith('.')) return { ok: false, normalized: normalized, reason: 'Instagram usernames cannot start or end with a dot.' };
      if (body.indexOf('..') !== -1) return { ok: false, normalized: normalized, reason: 'Instagram usernames cannot contain consecutive dots (..).' };
      if (body === 'trial' || body === 'trial1' || body === 'hikmah2026') {
        return { ok: false, normalized: normalized, reason: 'Enter your real Instagram username — not a placeholder handle.' };
      }
      if (IG_DUMMY_BLOCKLIST.has(body) || /^(.)\1{3,}$/.test(body)) {
        return { ok: false, normalized: normalized, reason: 'Please enter your real Instagram @handle so we can reach you if you need help.' };
      }
      return { ok: true, normalized: normalized, reason: '' };
    }

    function validateEmailInput(raw) {
      const email = String(raw || '').trim().toLowerCase();
      if (!email) return { ok: false, email: '', typoSuggestion: '', reason: 'Enter your email address to activate your 7-day Trial Pass.' };
      if (!/^[a-z0-9.!#$%&*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) || email.indexOf('..') !== -1) {
        return { ok: false, email: email, typoSuggestion: '', reason: 'Please enter a valid email address (e.g. name@gmail.com).' };
      }
      const parts = email.split('@');
      const local = parts[0];
      const domain = parts[1];
      const tld = domain.slice(domain.lastIndexOf('.') + 1);
      if (tld.length < 2) {
        return { ok: false, email: email, typoSuggestion: '', reason: 'Please enter a valid email address (e.g. name@gmail.com).' };
      }
      if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
        return { ok: false, email: email, typoSuggestion: '', reason: 'Please use a permanent email address (disposable emails are not supported).' };
      }
      if (EMAIL_DOMAIN_TYPOS[domain]) {
        const fixed = local + '@' + EMAIL_DOMAIN_TYPOS[domain];
        return { ok: false, email: email, typoSuggestion: fixed, reason: 'Looks like a typo in "' + domain + '".' };
      }
      return { ok: true, email: email, typoSuggestion: '', reason: '' };
    }

    function applyEmailTypoFix(fixedEmail) {
      const emailInp = document.getElementById('trial-lead-email');
      if (emailInp) {
        emailInp.value = fixedEmail;
        emailInp.focus();
      }
      validateTrialLeadFields(false);
    }

    function setTrialFieldVisual(wrapId, statusId, state) {
      const wrap = document.getElementById(wrapId);
      const st = document.getElementById(statusId);
      if (!wrap) return;
      wrap.classList.toggle('is-valid', state === 'valid');
      wrap.classList.toggle('is-invalid', state === 'invalid');
      if (st) {
        st.textContent = state === 'valid' ? '\u2713' : (state === 'invalid' ? '\u2715' : '');
      }
    }

    function validateTrialLeadFields(forceAll) {
      const igInp = document.getElementById('trial-lead-ig');
      const emailInp = document.getElementById('trial-lead-email');
      const errEl = document.getElementById('trial-lead-err');
      const typoEl = document.getElementById('trial-lead-typo');
      const rawIg = igInp ? igInp.value.trim() : '';
      const rawEmail = emailInp ? emailInp.value.trim() : '';

      const igRes = validateIgHandle(rawIg);
      if (igInp && igRes.ok && /^https?:\/\/(www\.)?instagram\.com\//i.test(rawIg)) {
        igInp.value = igRes.normalized;
      }
      const emRes = validateEmailInput(rawEmail);

      if (rawIg || forceAll) setTrialFieldVisual('trial-lead-ig-wrap', 'trial-lead-ig-status', igRes.ok ? 'valid' : 'invalid');
      else setTrialFieldVisual('trial-lead-ig-wrap', 'trial-lead-ig-status', 'idle');

      if (rawEmail || forceAll) setTrialFieldVisual('trial-lead-email-wrap', 'trial-lead-email-status', emRes.ok ? 'valid' : 'invalid');
      else setTrialFieldVisual('trial-lead-email-wrap', 'trial-lead-email-status', 'idle');

      if (typoEl) {
        if (emRes.typoSuggestion) {
          const suggested = emRes.typoSuggestion;
          if (typoEl.dataset.suggested !== suggested || typoEl.hidden) {
            typoEl.textContent = '';
            typoEl.dataset.suggested = suggested;
            const span = document.createElement('span');
            span.appendChild(document.createTextNode('Did you mean '));
            const strong = document.createElement('strong');
            strong.textContent = suggested;
            span.appendChild(strong);
            span.appendChild(document.createTextNode('?'));
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'trial-lead-typo-btn';
            btn.textContent = 'Fix Email';
            // Prevent email input onblur from rebuilding/swallowing click while focused
            btn.addEventListener('mousedown', function(e) { e.preventDefault(); });
            btn.addEventListener('click', function() { applyEmailTypoFix(suggested); });
            typoEl.appendChild(span);
            typoEl.appendChild(btn);
            typoEl.hidden = false;
          }
        } else {
          typoEl.dataset.suggested = '';
          typoEl.textContent = '';
          typoEl.hidden = true;
        }
      }

      if (errEl) {
        let msg = '';
        if ((rawIg || forceAll) && !igRes.ok) msg = igRes.reason;
        else if ((rawEmail || forceAll) && !emRes.ok && !emRes.typoSuggestion) msg = emRes.reason;
        if (msg) {
          errEl.textContent = msg;
          errEl.style.display = 'block';
        } else {
          errEl.textContent = '';
          errEl.style.display = 'none';
        }
      }
      return { igRes: igRes, emRes: emRes };
    }

    function normalizeLeadRecord(p) {
      if (!p || typeof p.ig !== 'string' || !p.ig || typeof p.email !== 'string' || !p.email) return null;
      const lockedMap = {};
      if (Array.isArray(p.clickedLocked)) {
        p.clickedLocked.forEach(function(item) {
          if (typeof item === 'string' && item) lockedMap[item] = { count: 1, topic: '' };
        });
      } else if (p.clickedLocked && typeof p.clickedLocked === 'object') {
        Object.keys(p.clickedLocked).forEach(function(k) {
          const v = p.clickedLocked[k];
          lockedMap[k] = (v && typeof v === 'object')
            ? { count: Number(v.count) || 1, topic: String(v.topic || '') }
            : { count: Number(v) || 1, topic: '' };
        });
      }
      return {
        ig: p.ig,
        email: p.email,
        igSource: (p.igSource === 'manychat' || p.igSource === 'ig_dm') ? p.igSource : 'manual',
        emailVerified: Boolean(p.emailVerified),
        activatedAt: p.activatedAt || new Date().toISOString(),
        expiresAt: typeof p.expiresAt === 'number' ? p.expiresAt : 0,
        lastActiveAt: p.lastActiveAt || p.activatedAt || new Date().toISOString(),
        discordMessageId: typeof p.discordMessageId === 'string' ? p.discordMessageId : '',
        trialToken: typeof p.trialToken === 'string' ? p.trialToken : '',
        expiredNotified: Boolean(p.expiredNotified),
        openedSamples: (p.openedSamples && typeof p.openedSamples === 'object' && !Array.isArray(p.openedSamples)) ? p.openedSamples : {},
        clickedLocked: lockedMap,
        bookmarkedLocked: Array.isArray(p.bookmarkedLocked) ? p.bookmarkedLocked : [],
        reelsWatched: Array.isArray(p.reelsWatched) ? p.reelsWatched : [],
        upgradeClicks: (p.upgradeClicks && typeof p.upgradeClicks === 'object')
          ? { count: Number(p.upgradeClicks.count) || 0, sources: Array.isArray(p.upgradeClicks.sources) ? p.upgradeClicks.sources : [] }
          : { count: 0, sources: [] },
        returnVisits: Number(p.returnVisits) || 0,
        recentEvents: Array.isArray(p.recentEvents) ? p.recentEvents : []
      };
    }

    async function idbPutRecord(recordKey, val) {
      try {
        const db = await openVaultKeyDb();
        await new Promise(function(resolve, reject) {
          const tx = db.transaction(VAULT_IDB_STORE, 'readwrite');
          tx.objectStore(VAULT_IDB_STORE).put(val, recordKey);
          tx.oncomplete = function() { db.close(); resolve(); };
          tx.onerror = function() { db.close(); reject(tx.error); };
        });
        return true;
      } catch (e) {
        return false;
      }
    }

    async function idbGetRecord(recordKey) {
      try {
        const db = await openVaultKeyDb();
        return await new Promise(function(resolve) {
          const tx = db.transaction(VAULT_IDB_STORE, 'readonly');
          const req = tx.objectStore(VAULT_IDB_STORE).get(recordKey);
          req.onsuccess = function() { db.close(); resolve(req.result || null); };
          req.onerror = function() { db.close(); resolve(null); };
        });
      } catch (e) {
        return null;
      }
    }

    async function getOrCreateTrialDeviceId() {
      if (cachedTrialDeviceId) return cachedTrialDeviceId;
      let id = '';
      try { id = String(localStorage.getItem(TRIAL_DEVICE_ID_KEY) || '').trim(); } catch (e) {}
      if (!id || id.length < 12) {
        const idbRec = await idbGetRecord(TRIAL_IDB_DEVICE_KEY);
        if (idbRec && typeof idbRec.id === 'string' && idbRec.id.length >= 12) {
          id = idbRec.id;
        }
      }
      if (!id || id.length < 12) {
        id = 'dev_' + createTabSessionId().replace(/[^a-zA-Z0-9_-]/g, '');
      }
      cachedTrialDeviceId = id;
      try { localStorage.setItem(TRIAL_DEVICE_ID_KEY, id); } catch (e) {}
      await idbPutRecord(TRIAL_IDB_DEVICE_KEY, { id: id, updatedAt: Date.now() });
      return id;
    }

    async function savePersistentTrialLock(lead) {
      if (!lead) return;
      saveStoredTrialLead(lead);
      await idbPutRecord(TRIAL_IDB_LOCK_KEY, {
        ig: lead.ig,
        email: lead.email,
        emailVerified: Boolean(lead.emailVerified),
        activatedAt: lead.activatedAt,
        expiresAt: Number(lead.expiresAt) || 0,
        discordMessageId: lead.discordMessageId || '',
        trialToken: lead.trialToken || '',
        expiredNotified: Boolean(lead.expiredNotified)
      });
    }

    async function loadPersistentTrialLock() {
      const lsLead = getStoredTrialLead();
      const idbLock = await idbGetRecord(TRIAL_IDB_LOCK_KEY);
      if (lsLead && lsLead.emailVerified && lsLead.expiresAt > 0) {
        if (idbLock && typeof idbLock.expiresAt === 'number' && idbLock.expiresAt > 0 && idbLock.expiresAt < lsLead.expiresAt) {
          lsLead.expiresAt = idbLock.expiresAt;
        }
        return lsLead;
      }
      if (idbLock && idbLock.emailVerified && typeof idbLock.expiresAt === 'number' && idbLock.expiresAt > 0) {
        const restored = normalizeLeadRecord(idbLock);
        if (restored) saveStoredTrialLead(restored);
        return restored;
      }
      return lsLead;
    }

    function formatTrialTimeRemaining(expiresAt) {
      const diff = (Number(expiresAt) || 0) - Date.now();
      if (diff <= 0) return { expired: true, urgent: true, shortText: 'Trial Ended', longText: 'Trial Ended' };
      const totalMins = Math.max(1, Math.ceil(diff / 60000));
      const days = Math.floor(totalMins / 1440);
      const hours = Math.floor((totalMins % 1440) / 60);
      const mins = totalMins % 60;
      const urgent = diff <= (48 * 60 * 60 * 1000);
      let label = '';
      if (days >= 1) label = days + 'd ' + hours + 'h left';
      else if (hours >= 1) label = hours + 'h ' + mins + 'm left';
      else label = mins + 'm left';
      return {
        expired: false,
        urgent: urgent,
        shortText: label,
        longText: urgent ? ('Final 48h \u00B7 ' + label) : ('7-Day Trial \u00B7 ' + label)
      };
    }

    function updateTrialCountdownUI() {
      const pill = document.getElementById('trial-banner-countdown');
      if (vaultMode !== 'trial') {
        if (pill) pill.hidden = true;
        return;
      }
      const lead = getStoredTrialLead();
      const expiresAt = lead && lead.expiresAt ? lead.expiresAt : 0;
      if (!expiresAt) {
        if (pill) pill.hidden = true;
        return;
      }
      const info = formatTrialTimeRemaining(expiresAt);
      if (info.expired) {
        showTrialExpiredScreen(expiresAt);
        return;
      }
      if (pill) {
        pill.textContent = '\u23F3 ' + info.longText;
        pill.classList.toggle('is-urgent', info.urgent);
        pill.hidden = false;
      }
      const readerPill = document.getElementById('reader-mode-pill');
      if (readerPill && readerIsOpen && activeReaderContext && activeReaderContext.scope === 'vault') {
        readerPill.textContent = 'Trial \u00B7 ' + info.shortText;
      }
    }

    function stopTrialCountdownTicker() {
      if (trialCountdownTimer) {
        clearInterval(trialCountdownTimer);
        trialCountdownTimer = null;
      }
      const pill = document.getElementById('trial-banner-countdown');
      if (pill) pill.hidden = true;
    }

    function startTrialCountdownTicker() {
      stopTrialCountdownTicker();
      updateTrialCountdownUI();
      trialCountdownTimer = setInterval(updateTrialCountdownUI, 60000);
    }

    async function showTrialExpiredScreen(expiresAt, opts) {
      const options = opts || {};
      stopTrialCountdownTicker();
      closeTrialLeadBar();
      const lead = await loadPersistentTrialLock();
      if (lead) {
        if (expiresAt && (!lead.expiresAt || expiresAt < lead.expiresAt)) {
          lead.expiresAt = expiresAt;
        }
        if (!lead.expiredNotified) {
          lead.expiredNotified = true;
          pushLeadTimeline(lead, '7-Day Trial Pass expired');
          await savePersistentTrialLock(lead);
          syncTrialLeadCard('trial_expired', 'expired');
        } else {
          await savePersistentTrialLock(lead);
        }
      }
      try {
        localStorage.removeItem(TRIAL_SESSION_KEY);
        const rawTab = sessionStorage.getItem(TAB_SESSION_KEY);
        if (rawTab && JSON.parse(rawTab).mode === 'trial') {
          sessionStorage.removeItem(TAB_SESSION_KEY);
        }
      } catch (e) {}

      if (vaultMode === 'trial') {
        if (readerIsOpen) closeReader(true);
        lockVault('', { broadcast: false });
      }

      const total = getCatalog().length || 80;
      const expBtnLbl = document.getElementById('trial-expired-bmac-label');
      if (expBtnLbl) expBtnLbl.textContent = 'Unlock All ' + total + ' Playbooks (Join Inner Circle)';
      document.querySelectorAll('[data-mi-total-playbooks]').forEach(function(el) { el.textContent = String(total); });
      if (!options.silent) {
        openModal('trial-expired-modal');
      }
    }

    async function checkTrialStatusWithServer() {
      if (vaultMode !== 'trial') return;
      const endpoint = getLeadEndpointUrl();
      const lead = await loadPersistentTrialLock();
      if (!endpoint || !lead) return;
      if (lead.expiresAt && Date.now() >= lead.expiresAt) {
        showTrialExpiredScreen(lead.expiresAt);
        return;
      }
      try {
        const deviceId = await getOrCreateTrialDeviceId();
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'check_status',
            igHandle: lead.ig,
            email: lead.email,
            deviceId: deviceId,
            trialToken: lead.trialToken || '',
            leadState: {
              igSource: lead.igSource,
              emailVerified: lead.emailVerified,
              activatedAt: lead.activatedAt,
              expiresAt: lead.expiresAt,
              lastActiveAt: lead.lastActiveAt,
              openedSamples: lead.openedSamples,
              clickedLocked: lead.clickedLocked,
              bookmarkedLocked: lead.bookmarkedLocked,
              reelsWatched: lead.reelsWatched,
              upgradeClicks: lead.upgradeClicks,
              returnVisits: lead.returnVisits,
              recentEvents: lead.recentEvents
            }
          }),
          mode: 'cors'
        });
        if (!res || !res.ok) return;
        const data = await res.json().catch(function() { return null; });
        if (!data) return;
        if (data.status === 'expired') {
          showTrialExpiredScreen(data.expiresAt || Date.now());
        } else if (data.status === 'active' && typeof data.expiresAt === 'number' && data.expiresAt > Date.now()) {
          if (lead.expiresAt !== data.expiresAt) {
            lead.expiresAt = data.expiresAt;
            await savePersistentTrialLock(lead);
            updateTrialCountdownUI();
          }
        }
      } catch (e) {}
    }

    function getStoredTrialLead() {
      try {
        const raw = localStorage.getItem(TRIAL_LEAD_STORAGE_KEY);
        if (!raw) return null;
        return normalizeLeadRecord(JSON.parse(raw));
      } catch (e) {}
      return null;
    }

    function saveStoredTrialLead(lead) {
      try {
        localStorage.setItem(TRIAL_LEAD_STORAGE_KEY, JSON.stringify(lead));
      } catch (e) {}
    }

    function pushLeadTimeline(lead, label) {
      if (!Array.isArray(lead.recentEvents)) lead.recentEvents = [];
      lead.recentEvents.push({ at: new Date().toISOString(), label: label });
      if (lead.recentEvents.length > 8) lead.recentEvents = lead.recentEvents.slice(-8);
      lead.lastActiveAt = new Date().toISOString();
    }

    function getLeadEndpointUrl() {
      return TRIAL_LEAD_ENDPOINT;
    }

    function syncTrialLeadCard(eventType, dedupKey) {
      const endpoint = getLeadEndpointUrl();
      if (!endpoint) return;
      const now = Date.now();
      const key = eventType + ':' + (dedupKey || '');
      if (key === trialLastDedupKey && (now - trialLastDedupAt) < 2500) return;
      trialLastDedupKey = key;
      trialLastDedupAt = now;

      // Serialize POST/PATCH calls so rapid clicks right after activation wait for discordMessageId (guarantees 1 card!)
      trialLeadSyncChain = trialLeadSyncChain.then(async function() {
        const latest = getStoredTrialLead();
        if (!latest) return;
        const hpEl = document.getElementById('trial-lead-hp');
        const deviceId = await getOrCreateTrialDeviceId();
        const payload = {
          event: eventType,
          igHandle: latest.ig,
          email: latest.email,
          deviceId: deviceId,
          trialToken: latest.trialToken || '',
          website: hpEl ? String(hpEl.value || '') : '',
          messageId: latest.discordMessageId || '',
          timestamp: new Date().toISOString(),
          leadState: {
            igSource: latest.igSource,
            emailVerified: Boolean(latest.emailVerified),
            activatedAt: latest.activatedAt,
            expiresAt: latest.expiresAt || 0,
            lastActiveAt: latest.lastActiveAt,
            openedSamples: latest.openedSamples,
            clickedLocked: latest.clickedLocked,
            bookmarkedLocked: latest.bookmarkedLocked,
            reelsWatched: latest.reelsWatched,
            upgradeClicks: latest.upgradeClicks,
            returnVisits: latest.returnVisits,
            recentEvents: latest.recentEvents
          }
        };
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            keepalive: true,
            mode: 'cors'
          });
          if (res && res.ok) {
            const data = await res.json().catch(function() { return null; });
            if (data && typeof data.messageId === 'string' && /^\d{15,22}$/.test(data.messageId)) {
              const fresh = getStoredTrialLead();
              if (fresh && fresh.discordMessageId !== data.messageId) {
                fresh.discordMessageId = data.messageId;
                await savePersistentTrialLock(fresh);
              }
            }
            if (data && data.expired && vaultMode === 'trial') {
              showTrialExpiredScreen(Date.now());
            }
          }
        } catch (e) {}
      });
    }

    function recordTrialSampleOpen(guide) {
      const lead = getStoredTrialLead();
      if (!lead || !guide) return;
      const label = (guide.track === 'refute' ? 'Refute' : 'Invite') + ' #' + String(guide.number).padStart(2, '0');
      lead.openedSamples[label] = (Number(lead.openedSamples[label]) || 0) + 1;
      pushLeadTimeline(lead, 'Opened sample ' + label + ' (' + guide.title + ')');
      saveStoredTrialLead(lead);
      syncTrialLeadCard('playbook_opened', guide.id);
    }

    function recordTrialLockedClick(guide) {
      const lead = getStoredTrialLead();
      if (!lead || !guide) return;
      const label = '#' + String(guide.number).padStart(2, '0') + ' (' + guide.track + ') — ' + guide.title;
      const prev = lead.clickedLocked[label];
      lead.clickedLocked[label] = {
        count: (prev ? (Number(prev.count) || 1) : 0) + 1,
        topic: guide.topic || ''
      };
      pushLeadTimeline(lead, 'Tapped locked ' + label);
      saveStoredTrialLead(lead);
      syncTrialLeadCard('locked_playbook_clicked', guide.id);
    }

    function recordTrialLockedBookmark(guide) {
      const lead = getStoredTrialLead();
      if (!lead || !guide) return;
      const label = '#' + String(guide.number).padStart(2, '0') + ' (' + guide.track + ') ' + guide.title;
      if (lead.bookmarkedLocked.indexOf(label) === -1) {
        lead.bookmarkedLocked.push(label);
        pushLeadTimeline(lead, 'Bookmarked locked #' + String(guide.number).padStart(2, '0') + ' (' + guide.track + ')');
        saveStoredTrialLead(lead);
        syncTrialLeadCard('locked_bookmarked', guide.id);
      }
    }

    function recordTrialReelWatch(guide) {
      const lead = getStoredTrialLead();
      if (!lead || !guide) return;
      const label = '#' + String(guide.number).padStart(2, '0') + ' (' + guide.track + ')';
      if (lead.reelsWatched.indexOf(label) === -1) {
        lead.reelsWatched.push(label);
      }
      pushLeadTimeline(lead, 'Watched Reel for ' + label);
      saveStoredTrialLead(lead);
      syncTrialLeadCard('reel_watched', guide.id);
    }

    function recordTrialUpgradeClick(sourceLabel) {
      const lead = getStoredTrialLead();
      if (!lead) return;
      const src = String(sourceLabel || 'Upgrade CTA').trim().slice(0, 45);
      lead.upgradeClicks.count = (Number(lead.upgradeClicks.count) || 0) + 1;
      if (lead.upgradeClicks.sources.indexOf(src) === -1) {
        lead.upgradeClicks.sources.push(src);
      }
      pushLeadTimeline(lead, 'Clicked Upgrade (' + src + ')');
      saveStoredTrialLead(lead);
      syncTrialLeadCard('upgrade_clicked', src + ':' + lead.upgradeClicks.count);
    }

    function recordTrialReturn() {
      const lead = getStoredTrialLead();
      if (!lead) return;
      lead.returnVisits = (Number(lead.returnVisits) || 0) + 1;
      pushLeadTimeline(lead, 'Returned to Trial Vault');
      saveStoredTrialLead(lead);
      syncTrialLeadCard('trial_returned', String(lead.returnVisits));
    }

    function setTrialGateError(msg) {
      const errEl = document.getElementById('trial-lead-err');
      if (!errEl) return;
      if (msg) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
      } else {
        errEl.textContent = '';
        errEl.style.display = 'none';
      }
    }

    function clearOtpResendTimer() {
      if (trialOtpCooldownTimer) {
        clearInterval(trialOtpCooldownTimer);
        trialOtpCooldownTimer = null;
      }
    }

    function startOtpResendCooldown(seconds) {
      clearOtpResendTimer();
      const sec = Math.max(1, Number(seconds) || 60);
      trialOtpCooldownUntil = Date.now() + sec * 1000;
      const btn = document.getElementById('trial-otp-resend-btn');
      function tick() {
        if (!btn) return;
        const left = Math.ceil((trialOtpCooldownUntil - Date.now()) / 1000);
        if (left <= 0) {
          clearOtpResendTimer();
          btn.disabled = false;
          btn.textContent = 'Resend code';
        } else {
          btn.disabled = true;
          btn.textContent = 'Resend in ' + left + 's';
        }
      }
      tick();
      trialOtpCooldownTimer = setInterval(tick, 1000);
    }

    function setTrialGateStep(step, maskedEmail) {
      const contactStep = document.getElementById('trial-step-contact');
      const otpStep = document.getElementById('trial-step-otp');
      const kicker = document.getElementById('trial-lead-kicker');
      const maskedEl = document.getElementById('trial-otp-masked-email');
      const otpInp = document.getElementById('trial-otp-input');
      setTrialGateError('');
      if (step === 'otp') {
        if (contactStep) contactStep.hidden = true;
        if (otpStep) otpStep.hidden = false;
        if (kicker) kicker.innerHTML = trialOpenedViaVipInvite
          ? '<span class="sec-live-dot" aria-hidden="true"></span><span>Private Instagram Invite &middot; Step 2 of 2</span>'
          : '<span class="sec-live-dot" aria-hidden="true"></span><span>Step 2 of 2 &middot; Verify Email</span>';
        if (maskedEl && maskedEmail) maskedEl.textContent = maskedEmail;
        if (otpInp) {
          otpInp.value = '';
          setTimeout(function() { try { otpInp.focus(); } catch (e) {} }, 60);
        }
      } else {
        if (contactStep) contactStep.hidden = false;
        if (otpStep) otpStep.hidden = true;
        if (kicker) kicker.innerHTML = trialOpenedViaVipInvite
          ? '<span class="sec-live-dot" aria-hidden="true"></span><span>Private Instagram Invite Unlocked &middot; Step 1 of 2</span>'
          : '<span class="sec-live-dot" aria-hidden="true"></span><span>7-Day Free Trial &middot; Step 1 of 2</span>';
      }
    }

    function backToTrialContactStep() {
      pendingTrialOtpData = null;
      clearOtpResendTimer();
      setTrialGateStep('contact');
      const emailInp = document.getElementById('trial-lead-email');
      if (emailInp) { try { emailInp.focus(); } catch (e) {} }
    }

    function openTrialLeadBar(rememberFlag, prefillIgOverride, vipInviteCode) {
      trialOpenedViaVipInvite = Boolean(vipInviteCode);
      pendingTrialRemember = Boolean(rememberFlag);
      pendingTrialOtpData = null;
      clearOtpResendTimer();
      setTrialGateStep('contact');
      const bar = document.getElementById('trial-lead-bar');
      const igInp = document.getElementById('trial-lead-ig');
      if (!bar) return;
      try {
        const params = new URLSearchParams(window.location.search);
        const preIg = prefillIgOverride || params.get('ig') || params.get('instagram') || '';
        if (preIg && igInp && !igInp.value) {
          const norm = normalizeIgHandle(preIg);
          igInp.value = norm;
          trialPrefilledFromManyChat = norm;
        }
      } catch (e) {}
      bar.hidden = false;
      validateTrialLeadFields(false);
      bar.classList.toggle('is-vip-invite', trialOpenedViaVipInvite);
      const promptEl = document.getElementById('trial-lead-prompt');
      if (promptEl) {
        if (trialOpenedViaVipInvite) {
          const safePre = (igInp && igInp.value) ? String(igInp.value).replace(/[^a-zA-Z0-9._@]/g, '') : '';
          promptEl.innerHTML = safePre
            ? ('Welcome <strong>' + safePre + '</strong> &mdash; your private 7-day Trial Pass from <strong>@muslims.invite</strong> is unlocked. Enter your email to get your 6-digit verification code.')
            : 'Your private 7-day Trial Pass from <strong>@muslims.invite</strong> is unlocked. Enter your <strong>Instagram @handle</strong> and <strong>Email</strong> to receive your 6-digit verification code.';
        } else {
          promptEl.innerHTML = 'Enter your <strong>Instagram @handle</strong> and <strong>Email</strong> &mdash; we&rsquo;ll send a quick 6-digit code to activate your 7-day Trial Pass.';
        }
      }
      try { bar.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      setTimeout(function() {
        const emailInp = document.getElementById('trial-lead-email');
        if (igInp && !igInp.value) igInp.focus();
        else if (emailInp) emailInp.focus();
      }, 80);
    }

    function closeTrialLeadBar() {
      trialOpenedViaVipInvite = false;
      const vipBar = document.getElementById('trial-lead-bar');
      if (vipBar) vipBar.classList.remove('is-vip-invite');
      pendingTrialOtpData = null;
      clearOtpResendTimer();
      const bar = document.getElementById('trial-lead-bar');
      if (bar) bar.hidden = true;
    }

    async function completeTrialUnlock(rememberFlag, expiresAtOverride) {
      const catalog = getCatalog();
      const lead = getStoredTrialLead();
      const expiresAt = Number(expiresAtOverride) || (lead && lead.expiresAt) || (Date.now() + VAULT_KEY_TTL_MS);
      if (expiresAt <= Date.now()) {
        await showTrialExpiredScreen(expiresAt);
        return;
      }

      activeMemberSession = null;
      vaultMode = 'trial';
      vaultSessionPersistent = Boolean(rememberFlag);

      try {
        localStorage.removeItem(LEGACY_PASS_KEY);
        sessionStorage.removeItem(LEGACY_PASS_KEY);
        localStorage.removeItem(VAULT_BOOT_HINT_KEY);
        localStorage.removeItem(VAULT_PERSIST_KEY);
        localStorage.removeItem(DISCORD_MEMBER_SESSION_KEY);
        if (rememberFlag) {
          sessionStorage.removeItem(TAB_SESSION_KEY);
          localStorage.setItem(TRIAL_SESSION_KEY, JSON.stringify({
            mode: 'trial',
            expiresAt: expiresAt
          }));
        } else {
          localStorage.removeItem(TRIAL_SESSION_KEY);
          sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify({
            mode: 'trial',
            expiresAt: Math.min(expiresAt, Date.now() + IDLE_LOCK_MS)
          }));
        }
      } catch (err) {}

      closeTrialLeadBar();
      openHub(true, 'trial');
      const tCount = getTrialUnlockedGuides().length || 2;
      showToast('7-Day Trial active \u2014 ' + tCount + ' of ' + catalog.length + ' playbooks unlocked');
      if (!rememberFlag) resetIdleLockTimer();
    }

    async function requestTrialOtpCode(ig, email, igSource) {
      const submitBtn = document.getElementById('trial-lead-submit-btn');
      const submitLbl = document.getElementById('trial-lead-submit-label');
      const endpoint = getLeadEndpointUrl();
      if (submitBtn) submitBtn.disabled = true;
      if (submitLbl) submitLbl.textContent = 'Sending code...';
      setTrialGateError('');

      try {
        const deviceId = await getOrCreateTrialDeviceId();
        const hpEl = document.getElementById('trial-lead-hp');
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'request_otp',
            igHandle: ig,
            email: email,
            igSource: igSource,
            deviceId: deviceId,
            website: hpEl ? String(hpEl.value || '') : ''
          }),
          mode: 'cors'
        });
        const data = await res.json().catch(function() { return null; });
        if (data && data.code === 'TRIAL_EXPIRED') {
          const expiredRec = normalizeLeadRecord({
            ig: ig,
            email: email,
            emailVerified: true,
            activatedAt: data.activatedAt ? new Date(data.activatedAt).toISOString() : new Date().toISOString(),
            expiresAt: data.expiresAt || Date.now(),
            expiredNotified: true
          });
          if (expiredRec) await savePersistentTrialLock(expiredRec);
          await showTrialExpiredScreen(data.expiresAt || Date.now());
          return;
        }
        if (data && data.ok && data.mode === 'otp_sent') {
          pendingTrialOtpData = {
            ig: ig,
            email: email,
            igSource: igSource,
            maskedEmail: data.maskedEmail || email
          };
          setTrialGateStep('otp', data.maskedEmail || email);
          startOtpResendCooldown(data.cooldownSec || 60);
          showToast('6-digit code sent to ' + (data.maskedEmail || email));
          return;
        }
        if (data && data.code === 'OTP_COOLDOWN') {
          pendingTrialOtpData = pendingTrialOtpData || { ig: ig, email: email, igSource: igSource, maskedEmail: email };
          setTrialGateStep('otp', pendingTrialOtpData.maskedEmail);
          startOtpResendCooldown(data.retryAfterSec || 60);
          setTrialGateError(data.error || 'Please wait before requesting another code.');
          return;
        }
        setTrialGateError((data && data.error) || 'Could not send verification code. Please check your email and try again.');
      } catch (err) {
        setTrialGateError('Network error while sending code. Please check your connection and try again.');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitLbl) submitLbl.textContent = 'Send 6-Digit Code';
      }
    }

    async function resendTrialOtpCode() {
      if (!pendingTrialOtpData) {
        backToTrialContactStep();
        return;
      }
      if (Date.now() < trialOtpCooldownUntil) return;
      await requestTrialOtpCode(pendingTrialOtpData.ig, pendingTrialOtpData.email, pendingTrialOtpData.igSource);
    }

    function handleTrialOtpInput(inp) {
      if (!inp) return;
      const digits = String(inp.value || '').replace(/\D+/g, '').slice(0, 6);
      if (inp.value !== digits) inp.value = digits;
      setTrialGateError('');
      if (digits.length === 6 && !trialOtpVerifying) {
        verifyTrialOtpCode();
      }
    }

    async function verifyTrialOtpCode() {
      if (trialOtpVerifying || !pendingTrialOtpData) return;
      const otpInp = document.getElementById('trial-otp-input');
      const verifyBtn = document.getElementById('trial-otp-verify-btn');
      const verifyLbl = document.getElementById('trial-otp-verify-label');
      const code = otpInp ? String(otpInp.value || '').replace(/\D+/g, '').slice(0, 6) : '';
      if (!/^\d{6}$/.test(code)) {
        setTrialGateError('Enter all 6 digits from your verification email.');
        if (otpInp) otpInp.focus();
        return;
      }

      trialOtpVerifying = true;
      if (verifyBtn) verifyBtn.disabled = true;
      if (verifyLbl) verifyLbl.textContent = 'Verifying...';
      setTrialGateError('');

      try {
        const endpoint = getLeadEndpointUrl();
        const deviceId = await getOrCreateTrialDeviceId();
        const hpEl = document.getElementById('trial-lead-hp');
        const existingLead = getStoredTrialLead();
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'verify_otp',
            igHandle: pendingTrialOtpData.ig,
            email: pendingTrialOtpData.email,
            otp: code,
            deviceId: deviceId,
            messageId: (existingLead && existingLead.discordMessageId) || '',
            website: hpEl ? String(hpEl.value || '') : ''
          }),
          mode: 'cors'
        });
        const data = await res.json().catch(function() { return null; });
        if (data && data.code === 'TRIAL_EXPIRED') {
          const expRec = normalizeLeadRecord({
            ig: pendingTrialOtpData.ig,
            email: pendingTrialOtpData.email,
            emailVerified: true,
            activatedAt: data.activatedAt ? new Date(data.activatedAt).toISOString() : new Date().toISOString(),
            expiresAt: data.expiresAt || Date.now(),
            expiredNotified: true
          });
          if (expRec) await savePersistentTrialLock(expRec);
          await showTrialExpiredScreen(data.expiresAt || Date.now());
          return;
        }
        if (data && data.ok && data.mode === 'verified') {
          const nowIso = new Date().toISOString();
          const activatedIso = data.activatedAt ? new Date(data.activatedAt).toISOString() : nowIso;
          const expiresAt = Number(data.expiresAt) || (Date.now() + VAULT_KEY_TTL_MS);
          const lead = normalizeLeadRecord({
            ig: pendingTrialOtpData.ig,
            email: pendingTrialOtpData.email,
            igSource: pendingTrialOtpData.igSource,
            emailVerified: true,
            activatedAt: activatedIso,
            expiresAt: expiresAt,
            lastActiveAt: nowIso,
            discordMessageId: data.messageId || (existingLead && existingLead.discordMessageId) || '',
            trialToken: data.trialToken || '',
            expiredNotified: false,
            recentEvents: [{ at: nowIso, label: data.resumed ? 'Resumed 7-Day Trial' : 'Verified email & activated 7-Day Trial' }]
          });
          await savePersistentTrialLock(lead);
          await completeTrialUnlock(pendingTrialRemember, expiresAt);
          return;
        }
        setTrialGateError((data && data.error) || 'Incorrect verification code. Please check your inbox and try again.');
        if (otpInp) { otpInp.focus(); otpInp.select(); }
      } catch (err) {
        setTrialGateError('Network error while verifying code. Please try again.');
      } finally {
        trialOtpVerifying = false;
        if (verifyBtn) verifyBtn.disabled = false;
        if (verifyLbl) verifyLbl.textContent = 'Verify & Unlock';
      }
    }

    async function handleTrialLeadSubmit(e) {
      e.preventDefault();
      const otpStep = document.getElementById('trial-step-otp');
      if (otpStep && !otpStep.hidden) {
        await verifyTrialOtpCode();
        return;
      }
      const igInp = document.getElementById('trial-lead-ig');
      const emailInp = document.getElementById('trial-lead-email');

      const checkRes = validateTrialLeadFields(true);
      if (!checkRes.igRes.ok) {
        if (igInp) igInp.focus();
        return;
      }
      if (!checkRes.emRes.ok) {
        if (emailInp) emailInp.focus();
        return;
      }

      const existingLock = await loadPersistentTrialLock();
      if (existingLock && existingLock.emailVerified && existingLock.expiresAt > 0 && Date.now() >= existingLock.expiresAt) {
        await showTrialExpiredScreen(existingLock.expiresAt);
        return;
      }

      const ig = checkRes.igRes.normalized;
      const email = checkRes.emRes.email;
      const igSource = (trialPrefilledFromManyChat && trialPrefilledFromManyChat === ig) ? 'manychat' : (trialOpenedViaVipInvite ? 'ig_dm' : 'manual');
      await requestTrialOtpCode(ig, email, igSource);
    }

    function getOpenModal() {
      for (let i = 0; i < ALL_MODAL_IDS.length; i++) {
        const el = document.getElementById(ALL_MODAL_IDS[i]);
        if (el && el.style.display === 'flex') return el;
      }
      return null;
    }

    function closeAllModals() {
      ALL_MODAL_IDS.forEach(closeModal);
    }

    function getTrialUnlockedGuides() {
      return getCatalog().filter(function(g) { return Boolean(g.isFreeSample && g.sampleFile); });
    }

    function formatTrialUnlockedLabels() {
      const list = getTrialUnlockedGuides();
      if (!list.length) return '2 unlocked Trial playbooks';
      return list.map(function(g) {
        return (g.track === 'refute' ? 'Muslims Refute' : 'Muslims Invite') + ' #' + String(g.number).padStart(2, '0');
      }).join(' and ');
    }

    function isGuideUnlockedInCurrentMode(guide) {
      if (!guide) return false;
      if (vaultMode === 'full') return true;
      if (vaultMode === 'trial') return Boolean(guide.isFreeSample && guide.sampleFile);
      return false;
    }

    function openTrialUpgradeModal(guideId) {
      const catalog = getCatalog();
      const total = catalog.length || 80;
      const inviteCount = catalog.filter(function(g) { return g.track === 'invite'; }).length;
      const refuteCount = catalog.filter(function(g) { return g.track === 'refute'; }).length;
      const trialUnlocked = getTrialUnlockedGuides();
      const trialCount = trialUnlocked.length || 2;
      const guide = catalog.find(function(g) { return g.id === guideId; });

      // Track locked playbook interest on the visitor's single live Lead Card
      if (vaultMode === 'trial' && guide) {
        recordTrialLockedClick(guide);
      }

      const kicker = document.getElementById('trial-modal-kicker');
      const heading = document.getElementById('trial-modal-guide-heading');
      const desc = document.getElementById('trial-modal-desc');
      const perkCount = document.getElementById('trial-modal-perk-count');
      const bmacLabel = document.getElementById('trial-modal-bmac-label');
      const otherBtn = document.getElementById('trial-modal-try-other-btn');
      const otherLbl = document.getElementById('trial-modal-try-other-label');

      if (kicker) kicker.textContent = 'Trial Pass Active \u00B7 ' + trialCount + ' of ' + total + ' Playbooks Unlocked';
      if (heading) {
        heading.textContent = guide
          ? ('Unlock #' + String(guide.number).padStart(2, '0') + ' \u2014 ' + guide.title)
          : ('Unlock All ' + total + ' Interactive Playbooks');
      }
      const unlockedDesc = formatTrialUnlockedLabels();
      const safeGuideTitle = guide ? String(guide.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';
      if (desc) {
        desc.innerHTML = guide
          ? ('<strong>' + safeGuideTitle + '</strong> is an Inner Circle exclusive. Your free Trial Pass unlocks <strong>' + unlockedDesc + '</strong>\u2014upgrade now to unlock all <strong>' + total + ' playbooks</strong> + <code>#real-life-scenarios</code> in Discord!')
          : ('You are currently browsing with your free Trial Pass (' + trialCount + ' of ' + total + ' playbooks unlocked). Upgrade to unlock all ' + total + ' playbooks + <code>#real-life-scenarios</code>!');
      }
      if (perkCount) {
        perkCount.innerHTML = '<strong>All ' + total + ' Interactive Playbooks</strong> \u2014 ' + inviteCount + ' Muslims Invite + ' + refuteCount + ' Muslims Refute + every weekly drop';
      }
      if (bmacLabel) bmacLabel.textContent = 'Unlock All ' + total + ' Playbooks + #real-life-scenarios';

      const targetTrack = guide ? guide.track : activeTrack;
      const otherTrack = targetTrack === 'invite' ? 'refute' : 'invite';
      const otherSample = trialUnlocked.find(function(g) { return g.track === otherTrack; }) || trialUnlocked[0];
      if (otherSample && otherBtn && otherLbl) {
        trialUpgradeOtherGuideId = otherSample.id;
        otherLbl.textContent = 'Try Unlocked #' + String(otherSample.number).padStart(2, '0') + ' (' + (otherSample.track === 'refute' ? 'Refute' : 'Invite') + ')';
        otherBtn.style.display = 'inline-flex';
      } else if (otherBtn) {
        otherBtn.style.display = 'none';
      }

      openModal('trial-upgrade-modal');
    }

    function openOtherTrialGuide() {
      closeModal('trial-upgrade-modal');
      const target = getCatalog().find(function(g) { return g.id === trialUpgradeOtherGuideId; });
      if (!target) return;
      if (activeTrack !== target.track) {
        setTrackFilter(target.track);
      }
      launchGuide(target.id);
    }

    function signInWithDiscordFromTrial() {
      closeAllModals();
      startDiscordSignIn(false);
    }

    function openBackupModal() {
      const st = document.getElementById('backup-status');
      if (st) st.textContent = '';
      openModal('backup-modal');
    }

    function openAboutModal() { openModal('about-modal'); }
    function openPrivacyModal() { openModal('privacy-modal'); }

    function openReportModal(prefillLabel) {
      const input = document.getElementById('report-item-input');
      const st = document.getElementById('report-status');
      if (st) st.textContent = '';
      if (input) {
        if (prefillLabel) input.value = prefillLabel;
        else if (activeReaderContext && activeReaderContext.label) input.value = activeReaderContext.label;
        else input.value = '';
      }
      openModal('report-modal');
    }

    async function copyReportSummary() {
      const item = (document.getElementById('report-item-input').value || '').trim() || 'General Site';
      const kind = document.getElementById('report-type-select').value;
      const notes = (document.getElementById('report-notes-input').value || '').trim();
      const payload = [
        'Muslims Invite Feedback Report',
        'Location: ' + item,
        'Type: ' + kind,
        'Details: ' + (notes || '(please describe issue here)'),
        'URL: ' + window.location.href
      ].join('\n');
      try {
        await navigator.clipboard.writeText(payload);
        document.getElementById('report-status').textContent = 'Copied report summary! Paste it into Discord #feedback.';
        showToast('Report copied to clipboard');
      } catch (e) {
        document.getElementById('report-status').textContent = 'Copy unavailable — please paste manually in Discord.';
      }
    }

    function exportProgressBackup() {
      const stateMap = {};
      let count = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        // Strictly export only study state & preferences; NEVER export auth tokens
        if (k.indexOf('mi_vault_state_') === 0 || k === BOOKMARKS_STORAGE_KEY || k === THEME_STORAGE_KEY || k === VIEW_STORAGE_KEY) {
          stateMap[k] = localStorage.getItem(k);
          count++;
        }
      }
      const backupObj = {
        app: 'MuslimsInvite',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: stateMap
      };
      const dateSlug = new Date().toISOString().slice(0, 10);
      window.miHostTriggerDownload({
        filename: 'muslims-invite-backup-' + dateSlug + '.json',
        contentType: 'application/json;charset=utf-8',
        content: JSON.stringify(backupObj, null, 2)
      });
      const st = document.getElementById('backup-status');
      if (st) st.textContent = 'Exported ' + count + ' saved items (session token excluded).';
    }

    function importProgressBackup(inputEl) {
      const file = inputEl && inputEl.files && inputEl.files[0];
      const st = document.getElementById('backup-status');
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        if (st) { st.style.color = 'var(--error)'; st.textContent = 'Backup file exceeds 2 MB limit.'; }
        inputEl.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = function() {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          if (!parsed || parsed.app !== 'MuslimsInvite' || typeof parsed.data !== 'object' || !parsed.data || Array.isArray(parsed.data)) {
            throw new Error('Invalid Muslims Invite backup file.');
          }
          let restored = 0;
          Object.keys(parsed.data).forEach(function(k) {
            if (!Object.prototype.hasOwnProperty.call(parsed.data, k)) return;
            const val = parsed.data[k];
            if (typeof val !== 'string' || val.length > 131072) return;
            // Strict key + value allowlist (never imports vault keys or arbitrary keys)
            if (k === THEME_STORAGE_KEY) {
              if (val === 'light' || val === 'dark') { localStorage.setItem(k, val); restored++; }
            } else if (k === VIEW_STORAGE_KEY) {
              if (val === 'grid' || val === 'list') { localStorage.setItem(k, val); restored++; }
            } else if (k === BOOKMARKS_STORAGE_KEY || (k.indexOf('mi_vault_state_') === 0 && k.length < 80)) {
              localStorage.setItem(k, val);
              restored++;
            }
          });
          applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || 'light');
          if (activeSection === 'quran') renderQuran();
          else if (activeSection === 'riyad') renderRiyad();
          else if (activeSection === 'seerah') renderSeerah();
          else if (activeSection === 'divine') renderDivine();
          else if (activeSection === 'stories') renderStories();
          else if (activeSection === 'intro') renderIntro();
          else if (activeSection === 'hisn') renderHisn();
          if (vaultUnlocked) renderGuides();
          if (st) st.textContent = 'Restored ' + restored + ' saved entries onto this device.';
          showToast('Progress restored (' + restored + ' items)');
        } catch (err) {
          if (st) {
            st.style.color = 'var(--error)';
            st.textContent = err.message || 'Could not read backup file.';
          }
        } finally {
          inputEl.value = '';
        }
      };
      reader.readAsText(file);
    }

    /* ---------- THEME & NAVIGATION WITH NATURAL BROWSER HISTORY ---------- */
    function applyTheme(theme, suppressFlash) {
      const t = theme === 'dark' ? 'dark' : 'light';
      if (suppressFlash) document.documentElement.classList.add('mi-theme-switching');
      document.documentElement.setAttribute('data-theme', t);
      try { localStorage.setItem(THEME_STORAGE_KEY, t); } catch (e) {}
      const metaTheme = document.getElementById('meta-theme-color');
      if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#182442' : '#F6EFE4');
      document.querySelectorAll('.theme-icon-sun').forEach(function(el) {
        el.style.display = t === 'dark' ? 'inline-block' : 'none';
      });
      document.querySelectorAll('.theme-icon-moon').forEach(function(el) {
        el.style.display = t === 'dark' ? 'none' : 'inline-block';
      });
      const openFrame = document.querySelector('#reader-mount iframe');
      if (openFrame && openFrame.contentWindow) {
        try { openFrame.contentWindow.postMessage({ type: 'mi-theme', theme: t }, '*'); } catch (e) {}
      }
      if (suppressFlash) {
        requestAnimationFrame(function() {
          requestAnimationFrame(function() { document.documentElement.classList.remove('mi-theme-switching'); });
        });
      }
    }

    function toggleTheme() {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    }

    function normalizeSection(sec) {
      if (sec === 'quran') return 'quran';
      if (sec === 'riyad' || sec === 'hadith') return 'riyad';
      if (sec === 'seerah' || sec === 'biography') return 'seerah';
      if (sec === 'divine' || sec === 'books' || sec === 'divine-reality') return 'divine';
      if (sec === 'stories' || sec === 'prophets' || sec === 'quran-stories' || sec === 'qasas') return 'stories';
      if (sec === 'intro' || sec === 'introduction' || sec === 'beginner' || sec === 'foundations') return 'intro';
      if (sec === 'hisn' || sec === 'hisn-al-muslim' || sec === 'hisnul-muslim' || sec === 'adhkar' || sec === 'duas' || sec === 'dua') return 'hisn';
      if (sec === 'libraries' || sec === 'free-libraries' || sec === 'free') return 'libraries';
      if (sec === 'roadmap' || UPCOMING_SECTIONS[sec]) return 'roadmap';
      return 'home';
    }

    function sectionToUrlParam(sec) {
      if (sec === 'riyad') return 'hadith';
      if (sec === 'seerah') return 'biography';
      if (sec === 'divine') return 'books';
      return sec;
    }

    function syncNavRailFade() {
      const nav = document.querySelector('.section-nav-bar');
      if (!nav) return;
      const maxScroll = nav.scrollWidth - nav.clientWidth;
      if (maxScroll <= 4) {
        nav.classList.remove('fade-left', 'fade-right', 'fade-both');
        return;
      }
      const atLeft = nav.scrollLeft <= 6;
      const atRight = nav.scrollLeft >= maxScroll - 6;
      nav.classList.toggle('fade-right', atLeft && !atRight);
      nav.classList.toggle('fade-left', !atLeft && atRight);
      nav.classList.toggle('fade-both', !atLeft && !atRight);
    }

    function openStoriesCollection(collection) {
      const targetCol = (collection === 'prophets' || collection === 'quran') ? collection : 'all';
      setStoriesFilter(targetCol, true);
      switchSection('stories', true);
      if (window.history && history.pushState) {
        const nextUrl = targetCol === 'all'
          ? window.location.pathname + '?section=stories'
          : window.location.pathname + '?section=stories&collection=' + targetCol;
        try { history.pushState({ section: 'stories', collection: targetCol }, '', nextUrl); } catch (e) {}
      }
    }

    function switchSection(sec, skipHistoryPush, highlightKey) {
      const legacyHighlight = UPCOMING_SECTIONS[sec] ? sec : highlightKey;
      const targetSec = normalizeSection(sec);
      if (sec === 'prophets') setStoriesFilter('prophets', true);
      else if (sec === 'quran-stories') setStoriesFilter('quran', true);
      const prevSection = activeSection;
      activeSection = targetSec;

      document.querySelectorAll('.sec-tab').forEach(function(btn) {
        const isAct = btn.getAttribute('data-sec') === targetSec;
        btn.classList.toggle('active', isAct);
        if (isAct) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
        if (isAct && btn.scrollIntoView) {
          try { btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {}
        }
      });

      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

      const vHome = document.getElementById('view-home');
      const vQuran = document.getElementById('view-quran');
      const vRiyad = document.getElementById('view-riyad');
      const vSeerah = document.getElementById('view-seerah');
      const vDivine = document.getElementById('view-divine');
      const vStories = document.getElementById('view-stories');
      const vIntro = document.getElementById('view-intro');
      const vHisn = document.getElementById('view-hisn');
      const vLibs = document.getElementById('view-libraries');
      const vRoad = document.getElementById('view-upcoming');
      vHome.classList.toggle('is-visible', targetSec === 'home');
      vHome.hidden = targetSec !== 'home';
      vQuran.classList.toggle('is-visible', targetSec === 'quran');
      vQuran.hidden = targetSec !== 'quran';
      if (vRiyad) {
        vRiyad.classList.toggle('is-visible', targetSec === 'riyad');
        vRiyad.hidden = targetSec !== 'riyad';
      }
      if (vSeerah) {
        vSeerah.classList.toggle('is-visible', targetSec === 'seerah');
        vSeerah.hidden = targetSec !== 'seerah';
      }
      if (vDivine) {
        vDivine.classList.toggle('is-visible', targetSec === 'divine');
        vDivine.hidden = targetSec !== 'divine';
      }
      if (vStories) {
        vStories.classList.toggle('is-visible', targetSec === 'stories');
        vStories.hidden = targetSec !== 'stories';
      }
      if (vIntro) {
        vIntro.classList.toggle('is-visible', targetSec === 'intro');
        vIntro.hidden = targetSec !== 'intro';
      }
      if (vHisn) {
        vHisn.classList.toggle('is-visible', targetSec === 'hisn');
        vHisn.hidden = targetSec !== 'hisn';
      }
      if (vLibs) {
        vLibs.classList.toggle('is-visible', targetSec === 'libraries');
        vLibs.hidden = targetSec !== 'libraries';
      }
      vRoad.classList.toggle('is-visible', targetSec === 'roadmap');
      vRoad.hidden = targetSec !== 'roadmap';

      if (!skipHistoryPush && targetSec !== prevSection && window.history && history.pushState) {
        const nextUrl = targetSec === 'home' ? window.location.pathname : window.location.pathname + '?section=' + sectionToUrlParam(targetSec);
        try { history.pushState({ section: targetSec }, '', nextUrl); } catch (e) {}
      }
      setTimeout(syncNavRailFade, 260);
      setTimeout(syncFloatingSupportFab, 100);

      const animateSwitch = targetSec !== prevSection;
      if (animateSwitch && vaultMode === 'full' && (targetSec === 'intro' || targetSec === 'quran' || targetSec === 'riyad' || targetSec === 'stories' || targetSec === 'seerah' || targetSec === 'divine')) {
        reportMemberActivity('library_explored', { section: targetSec });
      }
      if (animateSwitch) {
        const heavyStageMap = {
          quran: 'quran-stage',
          riyad: 'riyad-stage',
          seerah: 'seerah-stage',
          divine: 'divine-stage',
          stories: 'stories-stage',
          intro: 'intro-stage',
          hisn: 'hisn-stage'
        };
        if (heavyStageMap[prevSection]) {
          const oldStage = document.getElementById(heavyStageMap[prevSection]);
          if (oldStage) oldStage.innerHTML = '';
        }
      }
      if (targetSec === 'quran') {
        renderQuran(animateSwitch);
        initKineticReveals(vQuran);
      } else if (targetSec === 'riyad') {
        renderRiyad(animateSwitch);
        initKineticReveals(vRiyad);
      } else if (targetSec === 'seerah') {
        renderSeerah(animateSwitch);
        initKineticReveals(vSeerah);
      } else if (targetSec === 'divine') {
        renderDivine(animateSwitch);
        initKineticReveals(vDivine);
      } else if (targetSec === 'stories') {
        renderStories(animateSwitch);
        initKineticReveals(vStories);
      } else if (targetSec === 'intro') {
        renderIntro(animateSwitch);
        initKineticReveals(vIntro);
      } else if (targetSec === 'hisn') {
        renderHisn(animateSwitch);
        initKineticReveals(vHisn);
      } else if (targetSec === 'libraries') {
        initKineticReveals(vLibs);
      } else if (targetSec === 'roadmap') {
        renderRoadmapSection(legacyHighlight);
      } else {
        if (vaultUnlocked) renderGuides(animateSwitch);
        initKineticReveals(vHome);
      }
      updatePageTitle();
    }

    window.addEventListener('popstate', function(e) {
      const params = new URLSearchParams(window.location.search);
      const urlSurah = parseInt(params.get('surah'), 10);
      const hasUrlBook = params.has('book');
      const urlBook = hasUrlBook ? parseInt(params.get('book'), 10) : NaN;
      const hasUrlDr = params.has('dr');
      const urlDr = hasUrlDr ? parseInt(params.get('dr'), 10) : NaN;
      const hasUrlIntro = params.has('intro');
      const urlIntro = hasUrlIntro ? parseInt(params.get('intro'), 10) : NaN;
      const hasUrlHisn = params.has('hisn');
      const urlHisn = hasUrlHisn ? parseInt(params.get('hisn'), 10) : NaN;
      const hasUrlChapter = params.has('chapter');
      const urlChapter = hasUrlChapter ? parseInt(params.get('chapter'), 10) : NaN;
      const urlStoryParam = resolveStoryIdFromParams(params);
      const urlCollection = params.get('collection');
      const urlSample = params.get('sample');
      const urlSection = (e.state && e.state.section) ? e.state.section : (params.get('section') || 'home');

      if (urlSurah && isSurahLive(urlSurah)) {
        switchSection('quran', true);
        launchSurah(urlSurah, null, true);
        return;
      }
      if (!Number.isNaN(urlBook) && isRiyadLive(urlBook)) {
        switchSection('riyad', true);
        launchRiyadBook(urlBook, null, true);
        return;
      }
      if (!Number.isNaN(urlDr) && isDivineLive(urlDr)) {
        switchSection('divine', true);
        launchDivineChapter(urlDr, null, true);
        return;
      }
      if (normalizeSection(urlSection) === 'divine' && !Number.isNaN(urlChapter) && isDivineLive(urlChapter)) {
        switchSection('divine', true);
        launchDivineChapter(urlChapter, null, true);
        return;
      }
      if (!Number.isNaN(urlIntro) && isIntroLive(urlIntro)) {
        switchSection('intro', true);
        launchIntroChapter(urlIntro, null, true);
        return;
      }
      if (normalizeSection(urlSection) === 'intro' && !Number.isNaN(urlChapter) && isIntroLive(urlChapter)) {
        switchSection('intro', true);
        launchIntroChapter(urlChapter, null, true);
        return;
      }
      if (!Number.isNaN(urlHisn) && isHisnLive(urlHisn)) {
        switchSection('hisn', true);
        launchHisnGuide(urlHisn, null, true);
        return;
      }
      if (normalizeSection(urlSection) === 'hisn' && !Number.isNaN(urlChapter) && isHisnLive(urlChapter)) {
        switchSection('hisn', true);
        launchHisnGuide(urlChapter, null, true);
        return;
      }
      if (urlStoryParam) {
        switchSection('stories', true);
        launchStory(urlStoryParam, null, true);
        return;
      }
      if (!Number.isNaN(urlChapter) && isSeerahLive(urlChapter)) {
        switchSection('seerah', true);
        launchSeerahChapter(urlChapter, null, true);
        return;
      }
      if (urlSample === '1') {
        switchSection('home', true);
        if (vaultMode === 'trial' || vaultMode === 'full') {
          launchGuide('invite-01');
        } else {
          showLockNotice('Activate your free 7-day Trial Pass below to unlock Playbook #01 & Refute #02 instantly, or sign in with Discord.', true);
          openTrialLeadBar(true);
        }
        return;
      }
      if (readerIsOpen) {
        closeReader(true);
      }
      if (normalizeSection(urlSection) === 'stories') {
        setStoriesFilter((urlCollection === 'prophets' || urlCollection === 'quran') ? urlCollection : (urlSection === 'prophets' ? 'prophets' : (urlSection === 'quran-stories' ? 'quran' : 'all')), true);
      }
      switchSection(urlSection, true);
    });

    function renderRoadmapSection(highlightKey) {
      const stage = document.getElementById('upcoming-stage');
      if (!stage) return;

      const cardsHtml = Object.keys(UPCOMING_SECTIONS).map(function(key) {
        const data = UPCOMING_SECTIONS[key];
        const isHi = highlightKey === key;
        const bullets = data.items.map(function(item) {
          return '<li><strong>' + item.head + ':</strong> ' + item.desc + '</li>';
        }).join('');
        return (
          '<article class="roadmap-card' + (isHi ? ' is-highlighted' : '') + '" id="roadmap-' + key + '">' +
            '<div>' +
              '<span class="upcoming-pill">' +
                '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
                '<span>' + data.badge + ' &middot; In Production</span>' +
              '</span>' +
              '<h2>' + data.title + '</h2>' +
              '<p>' + data.subtitle + '</p>' +
              '<ul class="roadmap-bullets">' + bullets + '</ul>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      const liveQuranCard =
        '<article class="roadmap-card" id="roadmap-quran">' +
          '<div>' +
            '<span class="upcoming-pill is-live">' +
              '<span class="sec-live-dot"></span>' +
              '<span>Live &middot; All 114 Surahs Free</span>' +
            '</span>' +
            '<h2>The Noble Quran</h2>' +
            '<p>Complete interactive chapter-by-chapter study companions across all 114 Surahs (Meccan &amp; Medinan) — completely free for everyone.</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Morphology &amp; Structure:</strong> Word-by-word Arabic roots, ring structures, thematic maps, and key verses.</li>' +
              '<li><strong>Active Retention:</strong> Supplication vaults, reflection prompts, and auto-saving mastery checklists.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<button type="button" class="pill-btn pill-primary" style="height:38px;" onclick="switchSection(\'quran\')"><span>Open Quran Library</span>' + SVG_ARROW + '</button>' +
          '</div>' +
        '</article>';

      const liveRiyadCard =
        '<article class="roadmap-card" id="roadmap-hadith">' +
          '<div>' +
            '<span class="upcoming-pill is-live">' +
              '<span class="sec-live-dot"></span>' +
              '<span>Live &middot; Collection I (20 Books)</span>' +
            '</span>' +
            '<h2>Hadith — Riyad as-Salihin</h2>' +
            '<p>Complete interactive study companion to <em>The Meadows of the Righteous</em> by Imam an-Nawawi (Hadiths 1–1,896). Future Hadith collections will expand inside this section.</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Heart &amp; Daily Etiquette:</strong> Sincerity, patience, manners, eating, dress, greetings, and travel.</li>' +
              '<li><strong>Worship, Adhkar &amp; Du’a:</strong> Virtues, Hajj, morning/evening remembrance, and prophetic prayers.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<button type="button" class="pill-btn pill-primary" style="height:38px;" onclick="switchSection(\'riyad\')"><span>Open Hadith Library</span>' + SVG_ARROW + '</button>' +
          '</div>' +
        '</article>';

      const liveSeerahCard =
        '<article class="roadmap-card" id="roadmap-biography">' +
          '<div>' +
            '<span class="upcoming-pill is-live">' +
              '<span class="sec-live-dot"></span>' +
              '<span>Live &middot; Collection I (44 Chapters)</span>' +
            '</span>' +
            '<h2>Prophet&rsquo;s Biography — The Sealed Nectar</h2>' +
            '<p>Complete interactive Seerah by Safi-ur-Rahman al-Mubarakpuri (<em>Ar-Raheeq Al-Makhtum</em>, Chapters 1–44). Future biographies will expand inside this section.</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Interactive Historical Maps:</strong> Explore Arabia, the Hijrah, diplomatic envoys, Mu’tah, and Tabuk.</li>' +
              '<li><strong>Campaigns &amp; Character:</strong> Badr, Uhud, Al-Ahzab, Conquest of Makkah, Farewell Pilgrimage &amp; manners.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<button type="button" class="pill-btn pill-primary" style="height:38px;" onclick="switchSection(\'seerah\')"><span>Open Prophet&rsquo;s Biography</span>' + SVG_ARROW + '</button>' +
          '</div>' +
        '</article>';

      const liveDivineCard =
        '<article class="roadmap-card" id="roadmap-books">' +
          '<div>' +
            '<span class="upcoming-pill is-live">' +
              '<span class="sec-live-dot"></span>' +
              '<span>Live &middot; Book I (16 Chapters)</span>' +
            '</span>' +
            '<h2>Books — The Divine Reality</h2>' +
            '<p>Complete interactive philosophy &amp; faith study companion to Hamza Andreas Tzortzis’s book (Chapters 1–16). Future Islamic book studies will expand inside this section.</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Rational Proofs for God:</strong> Contingency, Consciousness, Fine-Tuning, Objective Morality, and Tawheed.</li>' +
              '<li><strong>Modern Objections &amp; Revelation:</strong> Problem of Evil, Scientism, the Inimitable Qur’an, and Prophethood.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<button type="button" class="pill-btn pill-primary" style="height:38px;" onclick="switchSection(\'divine\')"><span>Open Books Library</span>' + SVG_ARROW + '</button>' +
          '</div>' +
        '</article>';

      const liveStoriesCard =
        '<article class="roadmap-card" id="roadmap-stories">' +
          '<div>' +
            '<span class="upcoming-pill is-live">' +
              '<span class="sec-live-dot"></span>' +
              '<span>Live &middot; All 47 Stories Free</span>' +
            '</span>' +
            '<h2>Stories of the Prophets &amp; Stories of the Quran</h2>' +
            '<p>Two complete interactive storytelling libraries unified in one workspace — 28 prophetic biographies and 19 timeless Qur’anic narratives, free for everyone.</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Stories of the Prophets (28):</strong> Chronological journey from Adam (AS), Nuh, Ibrahim, Yusuf, and Musa to Isa and Muhammad (ﷺ).</li>' +
              '<li><strong>Stories of the Quran (19):</strong> Habil &amp; Qabil, Musa &amp; Al-Khidr, Ashab al-Kahf, Dhul-Qarnayn, Luqman’s Wisdom &amp; more.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<button type="button" class="pill-btn pill-primary" style="height:38px;" onclick="openStoriesCollection(\'all\')"><span>Open Stories Library</span>' + SVG_ARROW + '</button>' +
          '</div>' +
        '</article>';

      const liveIntroCard =
        '<article class="roadmap-card" id="roadmap-intro">' +
          '<div>' +
            '<span class="upcoming-pill is-live">' +
              '<span class="sec-live-dot"></span>' +
              '<span>Live &middot; All 5 Chapters Free</span>' +
            '</span>' +
            '<h2>Introduction to Islam</h2>' +
            '<p>A structured five-chapter beginner course for curious seekers, non-Muslim guests, and new Muslims—exploring the foundations of Islamic belief, worship, and purpose.</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Core Beliefs &amp; Pillars:</strong> What Is Islam, the Five Pillars of Islam, and the Six Pillars of Iman (Faith).</li>' +
              '<li><strong>Prophet &amp; Afterlife:</strong> The Story of Prophet Muhammad (ﷺ) and the four stages of the Hereafter.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<button type="button" class="pill-btn pill-primary" style="height:38px;" onclick="switchSection(\'intro\')"><span>Open Introduction to Islam</span>' + SVG_ARROW + '</button>' +
          '</div>' +
        '</article>';

      const liveHisnCard =
        '<article class="roadmap-card" id="roadmap-hisnul-muslim">' +
          '<div>' +
            '<span class="upcoming-pill is-live">' +
              '<span class="sec-live-dot"></span>' +
              '<span>Just Launched &middot; 5 Guides (83 Du‘as) Free</span>' +
            '</span>' +
            '<h2>Hisn al-Muslim (Fortress of the Muslim)</h2>' +
            '<p>Complete interactive sanctuary of daily Adhkar and authentic Qur’anic supplications with full Arabic script, translations, Hadith virtues, and built-in counters.</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Daily Adhkar (2 Guides):</strong> Fajr &amp; Asr/Maghrib Adhkar (16) and Everyday Duas (14).</li>' +
              '<li><strong>Qur’anic Du‘as (3 Guides):</strong> Rabbana (18), Rabbi (26), and Quranic Dua 2 (9) with recall tools.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<button type="button" class="pill-btn pill-primary" style="height:38px;" onclick="switchSection(\'hisn\')"><span>Open Hisn al-Muslim</span>' + SVG_ARROW + '</button>' +
          '</div>' +
        '</article>';

      const suggestCard =
        '<article class="roadmap-card is-full-span" id="roadmap-suggest">' +
          '<div>' +
            '<span class="upcoming-pill">' +
              '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
              '<span>Open to Suggestions</span>' +
            '</span>' +
            '<h2>Community Collection Requests</h2>' +
            '<p>Have a classical text, Seerah chapter, or modern objection you want turned into an interactive study companion next?</p>' +
            '<ul class="roadmap-bullets">' +
              '<li><strong>Vote on Upcoming Drops:</strong> Help prioritize which books and refutation topics ship first.</li>' +
              '<li><strong>Submit Topics in Discord:</strong> Share book ideas or Dawah questions directly in <a href="https://discord.gg/7QAtZQb4Vq" target="_blank" rel="noopener" class="code-link" title="Open #feedback on Discord"><code>#feedback</code></a>.</li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<a href="https://discord.gg/7QAtZQb4Vq" target="_blank" rel="noopener" class="pill-btn pill-tonal" style="height:38px;"><span>Suggest a Topic in #feedback</span>' + SVG_EXT + '</a>' +
          '</div>' +
        '</article>';

      stage.innerHTML =
        '<div class="hub-welcome">' +
          '<div class="hero-kicker" style="margin-bottom:0.85rem;"><span>Knowledge Hub Roadmap &middot; 2 Upcoming Drops</span></div>' +
          '<h1 class="hub-title">What&rsquo;s Coming Next &amp; Live Libraries</h1>' +
          '<p class="hub-subtitle">All seven flagship libraries (251 free chapters) and ' + getCatalog().length + ' Inner Circle playbooks are live today. Here is what we are building next—help prioritize upcoming drops inside <a href="https://discord.gg/7QAtZQb4Vq" target="_blank" rel="noopener" class="code-link" title="Open #feedback on Discord"><code>#feedback</code></a> on Discord.</p>' +
        '</div>' +
        '<h2 class="roadmap-section-label"><svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><span>Coming Next &middot; In Production</span></h2>' +
        '<div class="roadmap-grid">' + cardsHtml + suggestCard + '</div>' +
        '<h2 class="roadmap-section-label is-live-group"><span class="sec-live-dot"></span><span>Live Today &middot; All 7 Published Libraries</span></h2>' +
        '<div class="roadmap-grid">' + liveHisnCard + liveIntroCard + liveQuranCard + liveRiyadCard + liveStoriesCard + liveSeerahCard + liveDivineCard + '</div>' +
        '<div class="hub-support-banner">' +
          '<div class="hub-support-text">' +
            '<h3>Explore All Live Libraries</h3>' +
            '<p>Jump straight into any free interactive library below—or join Discord to suggest future Hadith collections, biographies, stories, and books.</p>' +
          '</div>' +
          '<div style="display:flex; flex-wrap:wrap; gap:0.65rem;">' +
            '<button type="button" class="pill-btn pill-primary" style="height:42px;" onclick="switchSection(\'hisn\')"><span>Hisn al-Muslim (5)</span>' + SVG_ARROW + '</button>' +
            '<button type="button" class="pill-btn pill-tonal" style="height:42px;" onclick="switchSection(\'intro\')"><span>Introduction to Islam (5)</span>' + SVG_ARROW + '</button>' +
            '<button type="button" class="pill-btn pill-tonal" style="height:42px;" onclick="switchSection(\'quran\')"><span>Quran (114)</span>' + SVG_ARROW + '</button>' +
            '<button type="button" class="pill-btn pill-tonal" style="height:42px;" onclick="switchSection(\'riyad\')"><span>Hadith (20)</span>' + SVG_ARROW + '</button>' +
            '<button type="button" class="pill-btn pill-tonal" style="height:42px;" onclick="openStoriesCollection(\'all\')"><span>Stories (47)</span>' + SVG_ARROW + '</button>' +
            '<button type="button" class="pill-btn pill-tonal" style="height:42px;" onclick="switchSection(\'seerah\')"><span>Prophet’s Biography (44)</span>' + SVG_ARROW + '</button>' +
            '<button type="button" class="pill-btn pill-tonal" style="height:42px;" onclick="switchSection(\'divine\')"><span>Books (16)</span>' + SVG_ARROW + '</button>' +
            '<a href="https://discord.gg/XMEbxz9Apa" target="_blank" rel="noopener" class="pill-btn pill-outline" style="height:42px;"><span>Discord</span></a>' +
          '</div>' +
        '</div>';

      initKineticReveals(stage);

      if (highlightKey) {
        const target = document.getElementById('roadmap-' + highlightKey);
        if (target && target.scrollIntoView) {
          setTimeout(function() { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
        }
      }
    }

    /* ---------- KINETIC SCROLL REVEAL & HEADER GLASS ELEVATION ---------- */
    function initKineticReveals(rootEl) {
      const scope = rootEl || document;
      const targets = scope.querySelectorAll('.home-quran-strip, .roadmap-card');
      if (!targets.length) return;

      const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || typeof window.IntersectionObserver !== 'function') {
        targets.forEach(function(el) {
          el.classList.add('mi-reveal', 'is-revealed');
          el.style.transitionDelay = '0ms';
        });
        return;
      }

      if (!kineticObserver) {
        kineticObserver = new IntersectionObserver(function(entries) {
          let batchIdx = 0;
          entries.forEach(function(entry) {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.style.transitionDelay = (Math.min(batchIdx, 3) * 28) + 'ms';
            batchIdx++;
            el.classList.add('is-revealed');
            kineticObserver.unobserve(el);
          });
        }, { rootMargin: '220px 0px 220px 0px', threshold: 0.01 });
      }

      const vh = window.innerHeight || 800;
      let initIdx = 0;
      targets.forEach(function(el) {
        if (el.classList.contains('is-revealed') || el.offsetParent === null) return;
        el.classList.add('mi-reveal');
        const rect = el.getBoundingClientRect();
        if (rect.top < vh + 200 && rect.bottom > -40) {
          el.style.transitionDelay = (Math.min(initIdx, 3) * 28) + 'ms';
          initIdx++;
          requestAnimationFrame(function() { el.classList.add('is-revealed'); });
        } else {
          kineticObserver.observe(el);
        }
      });
    }

    let scrollTopAnimId = 0;
    function smoothScrollToTop() {
      if (scrollTopAnimId) {
        cancelAnimationFrame(scrollTopAnimId);
        scrollTopAnimId = 0;
      }
      const startY = window.scrollY || document.documentElement.scrollTop || 0;
      const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || startY <= 4) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        return;
      }
      const duration = 420;
      const startTime = performance.now();
      let cancelled = false;
      function cancelAnim() {
        cancelled = true;
        if (scrollTopAnimId) {
          cancelAnimationFrame(scrollTopAnimId);
          scrollTopAnimId = 0;
        }
      }
      window.addEventListener('wheel', cancelAnim, { once: true, passive: true });
      window.addEventListener('touchstart', cancelAnim, { once: true, passive: true });
      window.addEventListener('pointerdown', cancelAnim, { once: true, passive: true });
      function step(now) {
        if (cancelled) return;
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextY = Math.round(startY * (1 - eased));
        window.scrollTo({ top: nextY, left: 0, behavior: 'instant' });
        if (t < 1) {
          scrollTopAnimId = requestAnimationFrame(step);
        } else {
          scrollTopAnimId = 0;
          window.removeEventListener('wheel', cancelAnim);
          window.removeEventListener('touchstart', cancelAnim);
          window.removeEventListener('pointerdown', cancelAnim);
        }
      }
      scrollTopAnimId = requestAnimationFrame(step);
    }

    function syncFloatingSupportFab() {
      const fab = document.getElementById('bmc-floating-fab');
      if (!fab) return;
      if (window.innerWidth > 820) {
        fab.classList.add('is-auto-hidden');
        return;
      }
      const y = window.scrollY || 0;
      const vh = window.innerHeight || 800;
      const isMobile = window.innerWidth <= 640;
      let hide = isMobile && y < 220;
      if (!hide) {
        const footer = document.querySelector('.site-footer');
        if (footer && footer.getBoundingClientRect().top < vh - 12) {
          hide = true;
        }
      }
      if (!hide) {
        const banners = document.querySelectorAll('.hub-support-banner');
        for (let i = 0; i < banners.length; i++) {
          const b = banners[i];
          if (b.offsetParent === null) continue;
          const r = b.getBoundingClientRect();
          if (r.top < vh - 12 && r.bottom > 80) {
            hide = true;
            break;
          }
        }
      }
      fab.classList.toggle('is-auto-hidden', hide);
    }

    window.addEventListener('scroll', function() {
      const y = window.scrollY || 0;
      const hdr = document.getElementById('site-header');
      if (hdr) hdr.classList.toggle('is-scrolled', y > 10);
      const btn = document.getElementById('back-to-top');
      if (btn) btn.classList.toggle('is-shown', y > 420);
      syncFloatingSupportFab();
    }, { passive: true });
    window.addEventListener('resize', syncFloatingSupportFab, { passive: true });
    window.addEventListener('DOMContentLoaded', function() {
      setTimeout(syncFloatingSupportFab, 120);
    });

    /* ---------- SHARED READER BRIDGE SHIM (SANDBOXED OPC RPC) & THEME PROPAGATION ---------- */
    function buildBridgeShim(guideId, rawHtml) {
      const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const origin = (window.location && window.location.origin && window.location.origin !== 'null')
        ? window.location.origin
        : '';
      let initialStateJson = 'null';
      try {
        const rawSaved = localStorage.getItem('mi_vault_state_' + guideId);
        if (rawSaved && rawSaved.length <= 131072) {
          JSON.parse(rawSaved);
          initialStateJson = rawSaved.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
        }
      } catch (e) { initialStateJson = 'null'; }
      let initialFontScale = 100;
      try {
        const rawScale = Number(localStorage.getItem('mi_font_scale_v1'));
        if (rawScale >= 90 && rawScale <= 125) initialFontScale = Math.round(rawScale);
      } catch (e) {}
      const hasEditorialFonts = /Cormorant\+Garamond/i.test(String(rawHtml || ''));
      const fontTags = hasEditorialFonts ? '' : (
        '<link rel="preconnect" href="https://fonts.googleapis.com">' +
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
        '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Amiri:wght@400;700&display=swap" rel="stylesheet">'
      );
      const themeCss = '<link rel="stylesheet" href="' + origin + '/quran-editorial.css?v=' + APP_ASSET_VER + '">';
      return fontTags + themeCss + '<script>' +
        '(function(){' +
        'var P_ORIGIN=' + JSON.stringify(origin || '*') + ';' +
        'var C_STATE=' + initialStateJson + ';' +
        'var miUserInteracted=false;' +
        'var miLastActPing=0;' +
        'var miFetchReqs={};' +
        'var miFetchSeq=0;' +
        'var miVendorRe=new RegExp("(/vendor/[a-z0-9._-]+\\\\.json)(?:\\\\?[^#]*)?$","i");' +
        'function postHost(msg){try{if(window.parent&&window.parent!==window){window.parent.postMessage(msg,P_ORIGIN);}}catch(err){}}' +
        'if(window.fetch){var _origFetch=window.fetch.bind(window);window.fetch=function(input,init){try{var urlStr=typeof input==="string"?input:(input&&input.url?input.url:"");var m=String(urlStr).match(miVendorRe);if(m&&(!init||!init.method||String(init.method).toUpperCase()==="GET")){return new Promise(function(resolve,reject){var id=++miFetchSeq;var timer=setTimeout(function(){delete miFetchReqs[id];reject(new Error("Vendor fetch timeout"));},12000);miFetchReqs[id]=function(res){clearTimeout(timer);if(res&&res.ok){resolve(new Response(res.text,{status:200,headers:{"Content-Type":"application/json"}}));}else{reject(new Error("Vendor fetch failed"));}};postHost({type:"mi-vendor-fetch",reqId:id,path:m[1]});});}}catch(e){}return _origFetch(input,init);};}' +
        'if(window.IntersectionObserver){var _NativeIO=window.IntersectionObserver;window.IntersectionObserver=function(cb,opts){var so=opts;if(opts&&typeof opts==="object"){so=Object.assign({},opts);if(typeof so.threshold==="number"&&so.threshold>0.01){so.threshold=0;}else if(Array.isArray(so.threshold)&&so.threshold.length&&so.threshold[0]>0.01){so.threshold=[0].concat(so.threshold);}}return new _NativeIO(cb,so);};window.IntersectionObserver.prototype=_NativeIO.prototype;}' +
        'document.documentElement.classList.add("in-iframe");' +
        'document.documentElement.setAttribute("data-mi-theme",' + JSON.stringify(currentTheme) + ');' +
        'document.documentElement.setAttribute("data-theme",' + JSON.stringify(currentTheme) + ');' +
        'document.documentElement.style.setProperty("--mi-font-scale-num",String(' + (initialFontScale / 100) + '));' +
        'function pingParentActivity(){var now=Date.now();if(now-miLastActPing>15000){miLastActPing=now;postHost({type:"mi-activity"});}}' +
        'function markInteracted(){miUserInteracted=true;pingParentActivity();}' +
        '["pointerdown","keydown","input","change","click"].forEach(function(ev){document.addEventListener(ev,markInteracted,true);});' +
        'var miScrollRaf=0;' +
        'function postScrollProgress(){if(miScrollRaf)return;miScrollRaf=requestAnimationFrame(function(){miScrollRaf=0;var doc=document.documentElement;var max=Math.max(1,doc.scrollHeight-window.innerHeight);var pct=Math.min(1,Math.max(0,(window.scrollY||doc.scrollTop||0)/max));postHost({type:"mi-scroll-progress",pct:pct});});}' +
        'window.addEventListener("scroll",function(){pingParentActivity();postScrollProgress();},{passive:true});' +
        'document.addEventListener("keydown",function(e){if(e.key==="Escape"){postHost({type:"mi-escape"});}});' +
        'window.addEventListener("error",function(ev){if(ev&&ev.message&&ev.message.indexOf("ResizeObserver loop")!==-1){ev.stopImmediatePropagation();ev.preventDefault();}},true);' +
        'function syncChartsTheme(){try{if(!window.Chart||!window.Chart.instances)return;var cs=getComputedStyle(document.documentElement);var cText=(cs.getPropertyValue("--on-surface")||"#231F20").trim();var cMuted=(cs.getPropertyValue("--on-surface-variant")||cText).trim();var cGrid=(cs.getPropertyValue("--outline-variant")||"#DFCEB4").trim();var insts=Array.isArray(window.Chart.instances)?window.Chart.instances:Object.values(window.Chart.instances);insts.forEach(function(ch){if(!ch||!ch.options)return;if(ch.options.scales){Object.keys(ch.options.scales).forEach(function(k){var sc=ch.options.scales[k];if(sc&&sc.ticks)sc.ticks.color=cText;if(sc&&sc.grid&&sc.grid.display!==false)sc.grid.color=cGrid;if(sc&&sc.title)sc.title.color=cMuted;});}if(ch.options.plugins&&ch.options.plugins.legend&&ch.options.plugins.legend.labels){ch.options.plugins.legend.labels.color=cText;}if(ch.options.plugins&&ch.options.plugins.title){ch.options.plugins.title.color=cText;}ch.update("none");});}catch(err){}}' +
        'document.addEventListener("DOMContentLoaded",function(){if(window.lucide&&typeof window.lucide.createIcons==="function"){try{window.lucide.createIcons();}catch(e){}}});' +
        'window.addEventListener("load",function(){try{window.scrollTo({top:0,left:0,behavior:"instant"});}catch(e){}if(window.lucide&&typeof window.lucide.createIcons==="function"){try{window.lucide.createIcons();}catch(e){}}setTimeout(syncChartsTheme,280);});' +
        'window.addEventListener("message",function(e){' +
          'if(!e||e.source!==window.parent)return;' +
          'if(P_ORIGIN!=="*"&&e.origin!==P_ORIGIN)return;' +
          'if(!e.data)return;' +
          'if(e.data.type==="mi-theme"){' +
            'var nt=e.data.theme==="dark"?"dark":"light";' +
            'document.documentElement.classList.add("mi-theme-switching");' +
            'document.documentElement.setAttribute("data-mi-theme",nt);' +
            'document.documentElement.setAttribute("data-theme",nt);' +
            'requestAnimationFrame(function(){document.documentElement.classList.remove("mi-theme-switching");syncChartsTheme();});' +
          '}else if(e.data.type==="mi-vendor-fetch-res"&&e.data.reqId&&miFetchReqs[e.data.reqId]){' +
            'var cb=miFetchReqs[e.data.reqId];delete miFetchReqs[e.data.reqId];cb(e.data);' +
          '}else if(e.data.type==="mi-font-scale"){' +
            'var sc=Math.min(125,Math.max(90,Math.round(Number(e.data.scale)||100)));' +
            'document.documentElement.style.setProperty("--mi-font-scale-num",String(sc/100));' +
          '}else if(e.data.type==="mi-scroll-to-id"&&typeof e.data.id==="string"){' +
            'var el=document.getElementById(e.data.id);if(el)el.scrollIntoView({behavior:"smooth",block:"start"});' +
          '}' +
        '});' +
        'window.notebookAppApi={' +
          'getAppState:function(){try{return Promise.resolve(C_STATE?JSON.parse(JSON.stringify(C_STATE)):null);}catch(e){return Promise.resolve(null);}},' +
          'setAppState:function(s){if(!miUserInteracted){return Promise.resolve();}try{C_STATE=s;postHost({type:"mi-state-save",state:s});}catch(e){}return Promise.resolve();},' +
          'triggerFileDownload:function(o){postHost({type:"mi-download",payload:o||{}});},' +
          'notifyAppReady:function(){}' +
        '};' +
        'document.addEventListener("click",function(e){' +
          'var el=e.target&&e.target.nodeType===1?e.target:(e.target?e.target.parentElement:null);' +
          'if(!el||!el.closest)return;' +
          'var rep=el.closest("a[href*=\\"?report=\\"]");' +
          'if(rep){e.preventDefault();postHost({type:"mi-open-report"});return;}' +
          'var link=el.closest("a[href^=\\"#\\"]");' +
          'if(!link)return;' +
          'var href=link.getAttribute("href");' +
          'if(!href||href==="#")return;' +
          'var targetId=href.slice(1);' +
          'var safeName=(window.CSS&&CSS.escape)?CSS.escape(targetId):targetId.replace(/["\\\\]/g,"");' +
          'var target=document.getElementById(targetId)||(safeName?document.querySelector("[name=\\""+safeName+"\\"]"):null);' +
          'if(target){e.preventDefault();target.scrollIntoView({behavior:"smooth",block:"start"});}' +
        '},true);' +
        '})();' +
        '<\/script>';
    }

    function rewriteCdnToSelfHostedVendor(html) {
      const origin = (window.location && window.location.origin && window.location.origin !== 'null')
        ? window.location.origin
        : '';
      if (!origin) return html;
      return String(html || '')
        .replace(/https?:\/\/unpkg\.com\/lucide@[^"'\s]+\/dist\/umd\/lucide\.min\.js/gi, origin + '/vendor/lucide.min.js')
        .replace(/https?:\/\/unpkg\.com\/leaflet@[^"'\s]+\/dist\/leaflet\.js/gi, origin + '/vendor/leaflet.min.js')
        .replace(/https?:\/\/unpkg\.com\/leaflet@[^"'\s]+\/dist\/leaflet\.css/gi, origin + '/vendor/leaflet.min.css')
        .replace(/https?:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js@[^"'\s]+\/dist\/chart\.umd\.min\.js/gi, origin + '/vendor/chart.umd.min.js')
        .replace(/https?:\/\/cdn\.jsdelivr\.net\/npm\/scrollama@[^"'\s]+\/(?:build|dist)\/scrollama\.min\.js/gi, origin + '/vendor/scrollama.min.js')
        .replace(/https?:\/\/cdn\.jsdelivr\.net\/npm\/d3@[^"'\s]+\/dist\/d3\.min\.js/gi, origin + '/vendor/d3.min.js')
        .replace(/https?:\/\/cdn\.jsdelivr\.net\/npm\/topojson-client@[^"'\s]+\/dist\/topojson-client\.min\.js/gi, origin + '/vendor/topojson-client.min.js')
        .replace(/https?:\/\/cdn\.jsdelivr\.net\/npm\/world-atlas@[^"'\s]+\/countries-(?:50m|110m)\.json/gi, origin + '/vendor/countries-50m.json');
    }

    function injectShimIntoHtml(html, guideId) {
      const origin = (window.location && window.location.origin && window.location.origin !== 'null')
        ? window.location.origin
        : '';
      const sandboxCsp = origin
        ? ('<meta http-equiv="Content-Security-Policy" content="default-src ' + origin + '; script-src ' + origin + ' \'unsafe-inline\'; style-src ' + origin + ' \'unsafe-inline\' https://fonts.googleapis.com; font-src ' + origin + ' https://fonts.gstatic.com data:; img-src ' + origin + ' data: blob:; connect-src ' + origin + '; frame-src ' + origin + ' blob:; object-src \'none\'; base-uri ' + origin + '; form-action \'none\';"><base href="' + origin + '/">')
        : '';
      let safeHtml = rewriteCdnToSelfHostedVendor(html)
        .replace(/<meta\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>\s*/gi, '')
        .replace(/<link\b[^>]*href=["'][^"']*quran-editorial\.css(?:\?[^"']*)?["'][^>]*>\s*/gi, '')
        .replace(/<script\b[^>]*src=["'][^"']*chapter-runtime\.js(?:\?[^"']*)?["'][^>]*><\/script>\s*/gi, '');
      if (sandboxCsp) {
        if (/<head[^>]*>/i.test(safeHtml)) {
          safeHtml = safeHtml.replace(/<head[^>]*>/i, function(m) { return m + '\n  ' + sandboxCsp; });
        } else {
          safeHtml = sandboxCsp + safeHtml;
        }
      }
      const shim = buildBridgeShim(guideId, safeHtml);
      if (/<\/head>/i.test(safeHtml)) {
        return safeHtml.replace(/<\/head>/i, shim + '</head>');
      }
      if (/<head>/i.test(safeHtml)) {
        return safeHtml.replace(/<head>/i, '<head>' + shim);
      }
      return shim + safeHtml;
    }

    function openInReader(rawHtml, storageKeyId, desktopTitle, mobileTitle, modeLabel, surahNumOrNull, readerCtx, isSample) {
      const wasOpen = readerIsOpen;
      if (!wasOpen) {
        lastFocusedBeforeReader = document.activeElement;
      }
      const bridgedHtml = injectShimIntoHtml(rawHtml, storageKeyId);
      const isNarrow = window.innerWidth <= 640;
      const titleEl = document.getElementById('reader-title');
      titleEl.textContent = (isNarrow && mobileTitle) ? mobileTitle : desktopTitle;
      titleEl.dataset.desktopTitle = desktopTitle;
      titleEl.dataset.mobileTitle = mobileTitle || desktopTitle;

      document.getElementById('reader-mode-pill').textContent = modeLabel;
      const unlockBtn = document.getElementById('btn-sample-unlock');
      if (unlockBtn) unlockBtn.style.display = isSample ? 'inline-flex' : 'none';
      const sampleReelBtn = document.getElementById('btn-sample-reel');
      const hasVaultReel = Boolean(readerCtx && readerCtx.scope === 'vault' && readerCtx.reelUrl);
      if (sampleReelBtn) {
        if (hasVaultReel) {
          sampleReelBtn.setAttribute('href', readerCtx.reelUrl);
          sampleReelBtn.setAttribute('data-guide-id', readerCtx.id || '');
          sampleReelBtn.setAttribute('aria-label', 'Watch ' + (readerCtx.label || 'Playbook') + ' Reel in Floating Player');
          sampleReelBtn.style.display = 'inline-flex';
        } else {
          sampleReelBtn.style.display = isSample ? 'inline-flex' : 'none';
        }
      }

      activeSurahNum = (readerCtx && readerCtx.scope === 'quran') ? surahNumOrNull : null;
      activeRiyadNum = (readerCtx && readerCtx.scope === 'riyad') ? surahNumOrNull : null;
      activeSeerahNum = (readerCtx && readerCtx.scope === 'seerah') ? surahNumOrNull : null;
      activeDivineNum = (readerCtx && readerCtx.scope === 'divine') ? surahNumOrNull : null;
      activeStoryId = (readerCtx && readerCtx.scope === 'stories') ? readerCtx.id : null;
      activeIntroNum = (readerCtx && readerCtx.scope === 'intro') ? surahNumOrNull : null;
      activeHisnNum = (readerCtx && readerCtx.scope === 'hisn') ? surahNumOrNull : null;
      activeReaderContext = readerCtx || null;
      activeReaderStorageKey = String(storageKeyId || '').replace(/[^a-z0-9_-]/gi, '');
      syncReaderBookmarkButton();

      const surahCtrl = document.getElementById('reader-surah-controls');
      if (activeSurahNum !== null) {
        surahCtrl.style.display = 'inline-flex';
        document.getElementById('btn-prev-surah').disabled = !isSurahLive(activeSurahNum - 1);
        document.getElementById('btn-next-surah').disabled = !isSurahLive(activeSurahNum + 1);
      } else if (activeRiyadNum !== null) {
        surahCtrl.style.display = 'inline-flex';
        document.getElementById('btn-prev-surah').disabled = !isRiyadLive(activeRiyadNum - 1);
        document.getElementById('btn-next-surah').disabled = !isRiyadLive(activeRiyadNum + 1);
      } else if (activeSeerahNum !== null) {
        surahCtrl.style.display = 'inline-flex';
        document.getElementById('btn-prev-surah').disabled = !isSeerahLive(activeSeerahNum - 1);
        document.getElementById('btn-next-surah').disabled = !isSeerahLive(activeSeerahNum + 1);
      } else if (activeDivineNum !== null) {
        surahCtrl.style.display = 'inline-flex';
        document.getElementById('btn-prev-surah').disabled = !isDivineLive(activeDivineNum - 1);
        document.getElementById('btn-next-surah').disabled = !isDivineLive(activeDivineNum + 1);
      } else if (activeStoryId !== null) {
        surahCtrl.style.display = 'inline-flex';
        document.getElementById('btn-prev-surah').disabled = !getAdjacentStoryId(activeStoryId, -1);
        document.getElementById('btn-next-surah').disabled = !getAdjacentStoryId(activeStoryId, 1);
      } else if (activeIntroNum !== null) {
        surahCtrl.style.display = 'inline-flex';
        document.getElementById('btn-prev-surah').disabled = !isIntroLive(activeIntroNum - 1);
        document.getElementById('btn-next-surah').disabled = !isIntroLive(activeIntroNum + 1);
      } else if (activeHisnNum !== null) {
        surahCtrl.style.display = 'inline-flex';
        document.getElementById('btn-prev-surah').disabled = !isHisnLive(activeHisnNum - 1);
        document.getElementById('btn-next-surah').disabled = !isHisnLive(activeHisnNum + 1);
      } else {
        surahCtrl.style.display = 'none';
      }

      const mount = document.getElementById('reader-mount');
      mount.innerHTML = '<div class="reader-loading" id="reader-loading-el"><span>Loading study companion...</span></div>';
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts allow-downloads allow-forms allow-popups allow-popups-to-escape-sandbox');
      frame.setAttribute('allow', 'clipboard-write');
      frame.setAttribute('title', desktopTitle);
      frame.onload = function() {
        const prog = document.getElementById('reader-progress-fill');
        if (prog) prog.style.transform = 'scaleX(0)';
        const loader = document.getElementById('reader-loading-el');
        if (loader) loader.style.display = 'none';
      };
      frame.srcdoc = bridgedHtml;
      mount.appendChild(frame);

      const overlay = document.getElementById('reader-overlay');
      const prog = document.getElementById('reader-progress-fill');
      if (prog) prog.style.transform = 'scaleX(0)';
      overlay.style.display = 'flex';
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      readerIsOpen = true;
      syncBackgroundInert();
      if (!wasOpen) {
        const backBtn = document.getElementById('btn-reader-back');
        if (backBtn && typeof backBtn.focus === 'function') {
          try { backBtn.focus({ preventScroll: true }); } catch (e) {}
        }
      }
      updatePageTitle(desktopTitle);
      syncReaderTocFromHtml(rawHtml);
      recordHubLastRead(readerCtx, storageKeyId, desktopTitle);
      scheduleNextChapterPrefetch(readerCtx);
      markStreakInteraction();
      updateStreakUi();
      try {
        const savedScale = Number(localStorage.getItem('mi_font_scale_v1')) || 100;
        if (savedScale !== 100) {
          setTimeout(function() {
            const f = document.querySelector('#reader-mount iframe');
            if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'mi-font-scale', scale: savedScale }, '*');
          }, 220);
        }
      } catch (e) {}
    }

    function closeReader(skipHistoryPush) {
      const tocPop = document.getElementById('reader-toc-popover');
      if (tocPop) tocPop.hidden = true;
      const tocBtn = document.getElementById('btn-reader-toc');
      if (tocBtn) tocBtn.setAttribute('aria-expanded', 'false');
      if (!readerIsOpen) return;
      flushStreakSync('reader_close', false);
      activeReaderLaunchId++;
      if (activeReaderAbortCtrl) {
        try { activeReaderAbortCtrl.abort(); } catch (e) {}
        activeReaderAbortCtrl = null;
      }
      const overlay = document.getElementById('reader-overlay');
      const prog = document.getElementById('reader-progress-fill');
      if (prog) prog.style.transform = 'scaleX(0)';
      overlay.style.display = 'none';
      overlay.setAttribute('aria-hidden', 'true');
      document.getElementById('reader-mount').innerHTML = '';
      document.body.style.overflow = '';
      readerIsOpen = false;
      syncBackgroundInert();
      activeSurahNum = null;
      activeRiyadNum = null;
      activeSeerahNum = null;
      activeDivineNum = null;
      activeStoryId = null;
      activeIntroNum = null;
      activeHisnNum = null;
      activeReaderContext = null;
      activeReaderStorageKey = '';

      if (!skipHistoryPush && window.history && history.pushState) {
        const nextUrl = activeSection === 'home'
          ? window.location.pathname
          : (activeSection === 'stories' && (storiesFilter === 'prophets' || storiesFilter === 'quran')
            ? window.location.pathname + '?section=stories&collection=' + storiesFilter
            : window.location.pathname + '?section=' + sectionToUrlParam(activeSection));
        try { history.pushState({ section: activeSection }, '', nextUrl); } catch (e) {}
      }

      if (activeSection === 'home' && vaultUnlocked) renderGuides();
      if (activeSection === 'quran') renderQuran();
      if (activeSection === 'riyad') renderRiyad();
      if (activeSection === 'seerah') renderSeerah();
      if (activeSection === 'divine') renderDivine();
      if (activeSection === 'stories') renderStories();
      if (activeSection === 'intro') renderIntro();
      if (activeSection === 'hisn') renderHisn();
      updatePageTitle();
      renderHomeResumeStrip();
      if (lastFocusedBeforeReader && typeof lastFocusedBeforeReader.focus === 'function' && document.contains(lastFocusedBeforeReader)) {
        try { lastFocusedBeforeReader.focus({ preventScroll: true }); } catch (e) {}
      }
      lastFocusedBeforeReader = null;
      updateStreakUi();
    }

    function stepReaderItem(delta) {
      if (activeSurahNum !== null) {
        const nextNum = activeSurahNum + delta;
        if (isSurahLive(nextNum)) launchSurah(nextNum);
        return;
      }
      if (activeRiyadNum !== null) {
        const nextBook = activeRiyadNum + delta;
        if (isRiyadLive(nextBook)) launchRiyadBook(nextBook);
        return;
      }
      if (activeSeerahNum !== null) {
        const nextCh = activeSeerahNum + delta;
        if (isSeerahLive(nextCh)) launchSeerahChapter(nextCh);
        return;
      }
      if (activeDivineNum !== null) {
        const nextDr = activeDivineNum + delta;
        if (isDivineLive(nextDr)) launchDivineChapter(nextDr);
        return;
      }
      if (activeStoryId !== null) {
        const nextId = getAdjacentStoryId(activeStoryId, delta);
        if (nextId) launchStory(nextId);
        return;
      }
      if (activeIntroNum !== null) {
        const nextIntro = activeIntroNum + delta;
        if (isIntroLive(nextIntro)) launchIntroChapter(nextIntro);
        return;
      }
      if (activeHisnNum !== null) {
        const nextHisn = activeHisnNum + delta;
        if (isHisnLive(nextHisn)) launchHisnGuide(nextHisn);
      }
    }

    async function shareActiveReaderItem(btn) {
      let shareUrl = '';
      let shareTitle = 'Muslims Invite';
      if (activeSurahNum !== null) {
        const surah = getSurahs().find(function(s) { return s[0] === activeSurahNum; });
        shareUrl = 'https://muslimsinvite.com/quran/' + activeSurahNum + '.html';
        shareTitle = surah ? ('Surah ' + surah[1] + ' (' + surah[3] + ') — Interactive Study') : 'Muslims Invite Quran';
      } else if (activeRiyadNum !== null) {
        const book = getRiyadBooks().find(function(b) { return b[0] === activeRiyadNum; });
        shareUrl = 'https://muslimsinvite.com/riyad/' + activeRiyadNum + '.html';
        shareTitle = book ? ('Riyad as-Salihin Book ' + book[0] + ': ' + book[1] + ' — Interactive Study') : 'Muslims Invite — Riyad as-Salihin';
      } else if (activeSeerahNum !== null) {
        const ch = getSeerahChapters().find(function(c) { return c[0] === activeSeerahNum; });
        shareUrl = 'https://muslimsinvite.com/seerah/' + activeSeerahNum + '.html';
        shareTitle = ch ? ('The Sealed Nectar Ch. ' + ch[0] + ': ' + ch[1] + ' — Interactive Seerah') : 'Muslims Invite — The Sealed Nectar';
      } else if (activeDivineNum !== null) {
        const dr = getDivineChapters().find(function(c) { return c[0] === activeDivineNum; });
        shareUrl = 'https://muslimsinvite.com/divine/' + activeDivineNum + '.html';
        shareTitle = dr ? ('The Divine Reality Ch. ' + dr[0] + ': ' + dr[1] + ' — Interactive Study') : 'Muslims Invite — The Divine Reality';
      } else if (activeStoryId !== null) {
        const st = findStoryById(activeStoryId);
        const colName = st && st[2] === 'prophets' ? 'Stories of the Prophets' : 'Stories of the Quran';
        shareUrl = st ? ('https://muslimsinvite.com/stories/' + st[2] + '/' + st[1] + '.html') : 'https://muslimsinvite.com/library.html#prophets';
        shareTitle = st ? (colName + ' #' + st[1] + ': ' + st[3] + ' — Interactive Study') : 'Muslims Invite — Stories';
      } else if (activeIntroNum !== null) {
        const ic = getIntroChapters().find(function(c) { return c[0] === activeIntroNum; });
        shareUrl = 'https://muslimsinvite.com/intro/' + activeIntroNum + '.html';
        shareTitle = ic ? ('Introduction to Islam Ch. ' + ic[0] + ': ' + ic[1] + ' — Interactive Course') : 'Muslims Invite — Introduction to Islam';
      } else if (activeHisnNum !== null) {
        const hg = getHisnGuides().find(function(g) { return g[0] === activeHisnNum; });
        shareUrl = 'https://muslimsinvite.com/hisn/' + activeHisnNum + '.html';
        shareTitle = hg ? ('Hisn al-Muslim Guide ' + hg[0] + ': ' + hg[1] + ' — Interactive Du‘a Companion') : 'Muslims Invite — Hisn al-Muslim';
      } else {
        return;
      }

      if (navigator.share) {
        try {
          await navigator.share({ title: shareTitle, url: shareUrl });
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
      }
      function copiedFeedback() {
        const orig = btn.innerHTML;
        btn.textContent = 'Copied';
        showToast('Share link copied');
        setTimeout(function() { btn.innerHTML = orig; }, 1600);
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(shareUrl);
          copiedFeedback();
          return;
        }
      } catch (e) {}
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        copiedFeedback();
      } catch (e) { showToast('Copy unavailable in this browser'); }
    }

    window.miHandleChildEscape = function() {
      if (readerIsOpen) closeReader();
    };

    window.addEventListener('message', function(e) {
      if (!e || !e.data || !readerIsOpen) return;
      const activeFrame = document.querySelector('#reader-mount iframe');
      if (!activeFrame || e.source !== activeFrame.contentWindow) return;
      const t = e.data.type;
      if (t === 'mi-scroll-progress') {
        markStreakInteraction();
        const fill = document.getElementById('reader-progress-fill');
        if (fill) {
          const pct = Math.min(1, Math.max(0, Number(e.data.pct) || 0));
          fill.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
        }
      } else if (t === 'mi-state-save' && activeReaderStorageKey) {
        try {
          const serialized = JSON.stringify(e.data.state);
          if (serialized && serialized.length <= 131072) {
            localStorage.setItem('mi_vault_state_' + activeReaderStorageKey, serialized);
          }
        } catch (err) {}
      } else if (t === 'mi-download' && e.data.payload && typeof e.data.payload === 'object') {
        const p = e.data.payload;
        const safeName = String(p.filename || 'muslims-invite-export.txt').replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 80) || 'muslims-invite-export.txt';
        window.miHostTriggerDownload({
          filename: safeName,
          contentType: typeof p.contentType === 'string' && /^text\/|^application\/json/i.test(p.contentType) ? p.contentType : 'text/plain;charset=utf-8',
          content: p.content
        });
      } else if (t === 'mi-activity') {
        resetIdleLockTimer();
        markStreakInteraction();
      } else if (t === 'mi-escape') {
        if (readerIsOpen) closeReader();
      } else if (t === 'mi-open-report') {
        openReportModal();
      } else if (t === 'mi-vendor-fetch' && e.data.reqId && typeof e.data.path === 'string') {
        const reqPath = e.data.path;
        const reqId = e.data.reqId;
        if (!/^\/vendor\/[a-z0-9._-]+\.json$/i.test(reqPath)) {
          try { activeFrame.contentWindow.postMessage({ type: 'mi-vendor-fetch-res', reqId: reqId, ok: false, text: '' }, '*'); } catch (err) {}
          return;
        }
        if (vendorJsonTextCache[reqPath]) {
          try { activeFrame.contentWindow.postMessage({ type: 'mi-vendor-fetch-res', reqId: reqId, ok: true, text: vendorJsonTextCache[reqPath] }, '*'); } catch (err) {}
          return;
        }
        fetch(reqPath).then(function(r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        }).then(function(txt) {
          vendorJsonTextCache[reqPath] = txt;
          try { activeFrame.contentWindow.postMessage({ type: 'mi-vendor-fetch-res', reqId: reqId, ok: true, text: txt }, '*'); } catch (err) {}
        }).catch(function() {
          try { activeFrame.contentWindow.postMessage({ type: 'mi-vendor-fetch-res', reqId: reqId, ok: false, text: '' }, '*'); } catch (err) {}
        });
      } else if (t === 'mi-open-other-trial' && vaultMode === 'trial') {
        const targetId = typeof e.data.guideId === 'string' ? e.data.guideId : '';
        const target = getTrialUnlockedGuides().find(function(g) { return g.id === targetId; });
        if (target) {
          activeTrack = target.track;
          closeReader();
          launchGuide(target.id);
        }
      } else if (t === 'mi-close-reader' && vaultMode === 'trial') {
        closeReader();
      } else if (t === 'mi-trial-upgrade-clicked' && vaultMode === 'trial') {
        recordTrialUpgradeClick(e.data.source || 'End of Playbook CTA');
      }
    });

    window.addEventListener('keydown', function(e) {
      const openModalEl = getOpenModal();
      const trapContainer = openModalEl || (readerIsOpen ? document.getElementById('reader-overlay') : null);
      if (e.key === 'Tab' && trapContainer) {
        const focusables = Array.from(trapContainer.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'
        )).filter(function(el) { return el.offsetParent !== null; });
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && (document.activeElement === first || !trapContainer.contains(document.activeElement))) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && (document.activeElement === last || !trapContainer.contains(document.activeElement))) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      if (e.key === 'Escape') {
        const pipEl = document.getElementById('mi-pip-player');
        if (openModalEl) {
          closeAllModals();
        } else if (pipEl && !pipEl.hidden) {
          closeReelPip();
        } else if (readerIsOpen) {
          closeReader();
        }
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !readerIsOpen && !openModalEl) {
        const tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        const targetSearch = activeSection === 'quran'
          ? document.getElementById('quran-search')
          : (activeSection === 'riyad'
            ? document.getElementById('riyad-search')
            : (activeSection === 'seerah'
              ? document.getElementById('seerah-search')
              : (activeSection === 'divine'
                ? document.getElementById('divine-search')
                : (activeSection === 'stories'
                  ? document.getElementById('stories-search')
                  : (activeSection === 'intro'
                    ? document.getElementById('intro-search')
                    : (vaultUnlocked ? document.getElementById('hub-search') : null))))));
        if (targetSearch) {
          e.preventDefault();
          setTimeout(function() { targetSearch.focus(); }, 0);
        }
      }
    });

    window.addEventListener('resize', function() {
      const titleEl = document.getElementById('reader-title');
      if (readerIsOpen && titleEl && titleEl.dataset.desktopTitle) {
        titleEl.textContent = window.innerWidth <= 640 ? titleEl.dataset.mobileTitle : titleEl.dataset.desktopTitle;
      }
    });

    /* ---------- PUBLIC QURAN LIBRARY ENGINE ---------- */
    function isSurahLive(num) {
      if (num < 1 || num > 114) return false;
      const maxLive = typeof window.QURAN_LIVE_MAX === 'number' ? window.QURAN_LIVE_MAX : 0;
      const extra = Array.isArray(window.QURAN_EXTRA_LIVE) ? window.QURAN_EXTRA_LIVE : [];
      return num <= maxLive || extra.indexOf(num) !== -1;
    }

    function getSurahs() {
      return Array.isArray(window.QURAN_SURAHS) ? window.QURAN_SURAHS : [];
    }

    function setQuranFilter(filter, skipAnimate) {
      quranFilter = filter;
      ['live', 'all', 'Meccan', 'Medinan', 'bookmarked', 'saved'].forEach(function(key) {
        const el = document.getElementById('qtab-' + key.toLowerCase());
        if (el) {
          const act = key === filter;
          el.classList.toggle('active', act);
          el.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
      renderQuran(!skipAnimate);
    }

    function setQuranViewMode(mode) {
      quranView = mode === 'list' ? 'list' : 'grid';
      const gb = document.getElementById('qview-grid-btn');
      const lb = document.getElementById('qview-list-btn');
      gb.classList.toggle('active', quranView === 'grid');
      lb.classList.toggle('active', quranView === 'list');
      gb.setAttribute('aria-pressed', quranView === 'grid' ? 'true' : 'false');
      lb.setAttribute('aria-pressed', quranView === 'list' ? 'true' : 'false');
      renderQuran(true);
    }

    function renderQuran(animateStage) {
      const stage = document.getElementById('quran-stage');
      if (!stage) return;

      const surahs = getSurahs();
      const bmList = loadBookmarks().quran;
      const liveTotal = surahs.filter(function(s) { return isSurahLive(s[0]); }).length;
      const bookmarkedTotal = surahs.filter(function(s) { return bmList.indexOf(s[0]) !== -1; }).length;
      const savedTotal = surahs.filter(function(s) { return hasSavedProgress('quran-' + s[0]); }).length;
      const meccanTotal = surahs.filter(function(s) { return s[5] === 'Meccan'; }).length;
      const medinanTotal = surahs.filter(function(s) { return s[5] === 'Medinan'; }).length;

      const liveTabBtn = document.getElementById('qtab-live');
      if (liveTabBtn) {
        if (liveTotal >= 114) {
          liveTabBtn.style.display = 'none';
          if (quranFilter === 'live') {
            quranFilter = 'all';
            document.getElementById('qtab-all').classList.add('active');
          }
        } else {
          liveTabBtn.style.display = 'inline-flex';
        }
      }

      document.getElementById('qcount-live').textContent = liveTotal;
      document.getElementById('qcount-bookmarked').textContent = bookmarkedTotal;
      document.getElementById('qcount-saved').textContent = savedTotal;
      document.getElementById('qcount-meccan').textContent = meccanTotal;
      document.getElementById('qcount-medinan').textContent = medinanTotal;
      document.getElementById('quran-live-meta').textContent = liveTotal >= 114
        ? 'All 114 Interactive Chapters Live · Free for Everyone'
        : liveTotal + ' of 114 Interactive Chapters Live · Free for Everyone';

      const query = (document.getElementById('quran-search').value || '').trim().toLowerCase();
      const normQuery = normalizeSearchText(query);

      const filtered = surahs.filter(function(s) {
        const num = s[0], name = s[1], arabic = s[2], meaning = s[3], type = s[5], summary = s[6] || '';
        const live = isSurahLive(num);

        if (quranFilter === 'bookmarked' && bmList.indexOf(num) === -1) return false;
        if (quranFilter === 'saved' && !hasSavedProgress('quran-' + num)) return false;
        if (quranFilter === 'live' && !live) return false;
        if (quranFilter === 'Meccan' && type !== 'Meccan') return false;
        if (quranFilter === 'Medinan' && type !== 'Medinan') return false;

        if (query) {
          const hay = (num + ' ' + name + ' ' + meaning + ' ' + arabic + ' ' + type + ' ' + summary).toLowerCase();
          const nameKey = num + ' ' + name + ' ' + meaning + ' ' + arabic;
          if (hay.indexOf(query) === -1 && (!normQuery || normalizeSearchText(nameKey).indexOf(normQuery) === -1)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        if (quranFilter === 'bookmarked' || quranFilter === 'saved') {
          const isBm = quranFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked Surahs yet' : 'No chapters in progress yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any Surah card or reader header to pin chapters here.' : 'Open any chapter and interact with a verse checklist or quiz—your progress appears here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setQuranFilter(\'all\')"><span>Browse All 114 Surahs</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No chapters match that search.</p>';
        }
        return;
      }

      if (quranView === 'list') {
        const rows = filtered.map(function(s, idx) {
          const num = s[0], name = s[1], arabic = s[2], meaning = s[3], verses = s[4], type = s[5], summary = s[6] || '';
          const live = isSurahLive(num);
          const tintCls = live ? ('tint-' + (idx % 4)) : '';
          const started = hasSavedProgress('quran-' + num);
          const bookmarked = bmList.indexOf(num) !== -1;

          return (
            '<tr class="' + (live ? 'clickable-row' : '') + '" ' + (live ? 'onclick="launchSurah(' + num + ')"' : '') + '>' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<span class="list-icon-dot ' + tintCls + '" style="' + (live ? '' : 'background:var(--surface-variant); color:var(--ink-muted);') + '">' + String(num).padStart(2, '0') + '</span>' +
                  '<div>' +
                    '<span class="list-title-main">Surah ' + name + ' <span style="font-weight:400; color:var(--ink-muted);">(' + meaning + ')</span></span>' +
                    '<span class="list-title-sub">' + (summary || (verses + ' verses · ' + type)) + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td><span class="nb-arabic-title" style="font-size:1.3rem;" lang="ar" dir="rtl">' + arabic + '</span></td>' +
              '<td style="white-space:nowrap;">' +
                (live
                  ? (started ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '<span style="color:var(--accent-green); font-size:0.82rem; font-weight:500;">Live Free</span>')
                  : '<span class="upcoming-badge">Upcoming</span>') +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark Surah ' + name + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'quran\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                (live
                  ? '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchSurah(' + num + ', this)"><span>Study</span></button>'
                  : '<span style="color:var(--ink-muted); font-size:0.8rem;">In production</span>') +
              '</td>' +
            '</tr>'
          );
        }).join('');

        stage.innerHTML =
          '<div class="notebook-list-wrap' + (animateStage ? ' mi-stage-in' : '') + '">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Surah</th><th>Arabic</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
        return;
      }

      const cards = filtered.map(function(s, idx) {
        const num = s[0], name = s[1], arabic = s[2], meaning = s[3], verses = s[4], type = s[5], summary = s[6] || '';
        const live = isSurahLive(num);
        const started = hasSavedProgress('quran-' + num);
        const bookmarked = bmList.indexOf(num) !== -1;

        const tintCls = 'tint-' + (idx % 4);
        return (
          '<article class="notebook-card ' + tintCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<span class="nb-icon-circle">' + String(num).padStart(2, '0') + '</span>' +
                '<div class="nb-top-right">' +
                  '<span class="nb-arabic-title" lang="ar" dir="rtl">' + arabic + '</span>' +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark Surah ' + name + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'quran\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><a href="/quran/' + num + '.html" class="nb-title-trigger" data-prefetch="quran/' + num + '.html" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();launchSurah(' + num + ');}">Surah ' + name + '</a></h3>' +
              '<p class="nb-meaning-line">' + meaning + '</p>' +
              '<p class="nb-desc">' + (summary || 'Interactive chapter study, structure, verses & mastery quiz.') + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>' + verses + ' verses &middot; ' + type + '</span>' +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              '<span class="nb-open-text" aria-hidden="true"><span>Read</span>' + SVG_ARROW + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      stage.innerHTML = '<div class="notebook-grid' + (animateStage ? ' mi-stage-in' : '') + '">' + cards + '</div>';
    }

    async function launchSurah(num, btnEl, skipHistoryPush) {
      const surah = getSurahs().find(function(s) { return s[0] === num; });
      if (!surah || !isSurahLive(num)) return;

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchChapterHtml('quran/' + num + '.html', launchId);
        if (!rawHtml || launchId !== activeReaderLaunchId) return;
        const desktopTitle = 'Chapter ' + num + ' · Surah ' + surah[1] + ' (' + surah[3] + ')';
        const mobileTitle = 'Ch. ' + num + ' · ' + surah[1];
        if (!skipHistoryPush && window.history) {
          const nextUrl = window.location.pathname + '?section=quran&surah=' + num;
          try {
            if (readerIsOpen && history.replaceState) history.replaceState({ section: 'quran', surah: num }, '', nextUrl);
            else if (history.pushState) history.pushState({ section: 'quran', surah: num }, '', nextUrl);
          } catch (e) {}
        }
        openInReader(rawHtml, 'quran-' + num, desktopTitle, mobileTitle, 'Free Public Study', num, {
          scope: 'quran',
          id: num,
          label: desktopTitle
        }, false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast(err && err.message ? err.message : 'Could not load Surah study guide');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- PUBLIC RIYAD AS-SALIHIN LIBRARY ENGINE ---------- */
    function isRiyadLive(num) {
      if (typeof num !== 'number' || Number.isNaN(num) || num < 0 || num > 19) return false;
      const maxLive = typeof window.RIYAD_LIVE_MAX === 'number' ? window.RIYAD_LIVE_MAX : -1;
      const extra = Array.isArray(window.RIYAD_EXTRA_LIVE) ? window.RIYAD_EXTRA_LIVE : [];
      return num <= maxLive || extra.indexOf(num) !== -1;
    }

    function getRiyadBooks() {
      return Array.isArray(window.RIYAD_BOOKS) ? window.RIYAD_BOOKS : [];
    }

    function setRiyadFilter(filter, skipAnimate) {
      riyadFilter = filter;
      const tabMap = [
        ['all', 'rtab-all'],
        ['Heart & Character', 'rtab-heart'],
        ['Daily Etiquette', 'rtab-etiquette'],
        ['Worship & Devotion', 'rtab-worship'],
        ['Guidance & Forgiveness', 'rtab-guidance'],
        ['bookmarked', 'rtab-bookmarked'],
        ['saved', 'rtab-saved']
      ];
      tabMap.forEach(function(pair) {
        const el = document.getElementById(pair[1]);
        if (el) {
          const act = pair[0] === filter;
          el.classList.toggle('active', act);
          el.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
      renderRiyad(!skipAnimate);
    }

    function setRiyadViewMode(mode) {
      riyadView = mode === 'list' ? 'list' : 'grid';
      const gb = document.getElementById('rview-grid-btn');
      const lb = document.getElementById('rview-list-btn');
      if (gb && lb) {
        gb.classList.toggle('active', riyadView === 'grid');
        lb.classList.toggle('active', riyadView === 'list');
        gb.setAttribute('aria-pressed', riyadView === 'grid' ? 'true' : 'false');
        lb.setAttribute('aria-pressed', riyadView === 'list' ? 'true' : 'false');
      }
      renderRiyad(true);
    }

    function renderRiyad(animateStage) {
      const stage = document.getElementById('riyad-stage');
      if (!stage) return;

      const books = getRiyadBooks();
      const bmList = loadBookmarks().riyad;
      const liveTotal = books.filter(function(b) { return isRiyadLive(b[0]); }).length;
      const bookmarkedTotal = books.filter(function(b) { return bmList.indexOf(b[0]) !== -1; }).length;
      const savedTotal = books.filter(function(b) { return hasSavedProgress('riyad-' + b[0]); }).length;
      const heartTotal = books.filter(function(b) { return b[6] === 'Heart & Character'; }).length;
      const etiqTotal = books.filter(function(b) { return b[6] === 'Daily Etiquette'; }).length;
      const worshipTotal = books.filter(function(b) { return b[6] === 'Worship & Devotion'; }).length;
      const guidanceTotal = books.filter(function(b) { return b[6] === 'Guidance & Forgiveness'; }).length;

      const setTxt = function(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setTxt('rcount-bookmarked', bookmarkedTotal);
      setTxt('rcount-saved', savedTotal);
      setTxt('rcount-heart', heartTotal);
      setTxt('rcount-etiquette', etiqTotal);
      setTxt('rcount-worship', worshipTotal);
      setTxt('rcount-guidance', guidanceTotal);
      setTxt('riyad-live-meta', liveTotal >= 20
        ? 'Hadith Library · Riyad as-Salihin (All 20 Books Live)'
        : 'Hadith Library · ' + liveTotal + ' of 20 Books Live');

      const searchEl = document.getElementById('riyad-search');
      const query = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
      const normQuery = normalizeSearchText(query);

      const filtered = books.filter(function(b) {
        const num = b[0], title = b[1], arabic = b[2], translit = b[3], chapters = b[4], hadiths = b[5], category = b[6], summary = b[7] || '';
        if (riyadFilter === 'bookmarked' && bmList.indexOf(num) === -1) return false;
        if (riyadFilter === 'saved' && !hasSavedProgress('riyad-' + num)) return false;
        if (riyadFilter !== 'all' && riyadFilter !== 'bookmarked' && riyadFilter !== 'saved' && category !== riyadFilter) return false;

        if (query) {
          const hay = ('book ' + num + ' ' + title + ' ' + arabic + ' ' + translit + ' ' + chapters + ' ' + hadiths + ' ' + category + ' ' + summary).toLowerCase();
          const nameKey = num + ' ' + title + ' ' + translit + ' ' + arabic + ' ' + category;
          if (hay.indexOf(query) === -1 && (!normQuery || normalizeSearchText(nameKey).indexOf(normQuery) === -1)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        if (riyadFilter === 'bookmarked' || riyadFilter === 'saved') {
          const isBm = riyadFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked books yet' : 'No books in progress yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any book card or reader header to pin books here.' : 'Open any book and interact with a hadith checklist or quiz—your progress appears here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setRiyadFilter(\'all\')"><span>Browse All 20 Books</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No books match that search.</p>';
        }
        return;
      }

      if (riyadView === 'list') {
        const rows = filtered.map(function(b, idx) {
          const num = b[0], title = b[1], arabic = b[2], translit = b[3], chapters = b[4], hadiths = b[5], summary = b[7] || '';
          const tintCls = 'tint-' + (idx % 4);
          const started = hasSavedProgress('riyad-' + num);
          const bookmarked = bmList.indexOf(num) !== -1;

          return (
            '<tr class="clickable-row" onclick="launchRiyadBook(' + num + ')">' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<span class="list-icon-dot ' + tintCls + '">' + String(num).padStart(2, '0') + '</span>' +
                  '<div>' +
                    '<span class="list-title-main">Book ' + num + ': ' + title + ' <span style="font-weight:400; color:var(--ink-muted);">(' + translit + ')</span></span>' +
                    '<span class="list-title-sub">' + (summary || (chapters + ' · ' + hadiths)) + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td><span class="nb-arabic-title" style="font-size:1.25rem;" lang="ar" dir="rtl">' + arabic + '</span></td>' +
              '<td style="white-space:nowrap;">' +
                (started
                  ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>'
                  : '<span style="color:var(--accent-green); font-size:0.82rem; font-weight:500;">Live Free</span>') +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark Book ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'riyad\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchRiyadBook(' + num + ', this)"><span>Study</span></button>' +
              '</td>' +
            '</tr>'
          );
        }).join('');

        stage.innerHTML =
          '<div class="notebook-list-wrap' + (animateStage ? ' mi-stage-in' : '') + '">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Book</th><th>Arabic</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
        return;
      }

      const cards = filtered.map(function(b, idx) {
        const num = b[0], title = b[1], arabic = b[2], translit = b[3], chapters = b[4], hadiths = b[5], summary = b[7] || '';
        const started = hasSavedProgress('riyad-' + num);
        const bookmarked = bmList.indexOf(num) !== -1;
        const tintCls = 'tint-' + (idx % 4);

        return (
          '<article class="notebook-card ' + tintCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<span class="nb-icon-circle">' + String(num).padStart(2, '0') + '</span>' +
                '<div class="nb-top-right">' +
                  '<span class="nb-arabic-title" style="font-size:1.3rem;" lang="ar" dir="rtl">' + arabic + '</span>' +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark Book ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'riyad\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><a href="/riyad/' + num + '.html" class="nb-title-trigger" data-prefetch="riyad/' + num + '.html" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();launchRiyadBook(' + num + ');}">' + title + '</a></h3>' +
              '<p class="nb-meaning-line">' + translit + '</p>' +
              '<p class="nb-desc">' + summary + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>' + chapters + ' &middot; ' + hadiths + '</span>' +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              '<span class="nb-open-text" aria-hidden="true"><span>Study</span>' + SVG_ARROW + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      stage.innerHTML = '<div class="notebook-grid' + (animateStage ? ' mi-stage-in' : '') + '">' + cards + '</div>';
    }

    async function launchRiyadBook(num, btnEl, skipHistoryPush) {
      const book = getRiyadBooks().find(function(b) { return b[0] === num; });
      if (!book || !isRiyadLive(num)) return;

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchChapterHtml('riyad/' + num + '.html', launchId);
        if (!rawHtml || launchId !== activeReaderLaunchId) return;
        const desktopTitle = 'Book ' + num + ' · ' + book[1] + ' (' + book[3] + ')';
        const mobileTitle = 'Book ' + num + ' · ' + book[1];
        if (!skipHistoryPush && window.history) {
          const nextUrl = window.location.pathname + '?section=hadith&book=' + num;
          try {
            if (readerIsOpen && history.replaceState) history.replaceState({ section: 'riyad', book: num }, '', nextUrl);
            else if (history.pushState) history.pushState({ section: 'riyad', book: num }, '', nextUrl);
          } catch (e) {}
        }
        openInReader(rawHtml, 'riyad-' + num, desktopTitle, mobileTitle, 'Free Hadith Study', num, {
          scope: 'riyad',
          id: num,
          label: desktopTitle
        }, false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast(err && err.message ? err.message : 'Could not load Riyad as-Salihin study guide');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- PUBLIC THE SEALED NECTAR (SEERAH) LIBRARY ENGINE ---------- */
    function isSeerahLive(num) {
      if (typeof num !== 'number' || Number.isNaN(num) || num < 1 || num > 44) return false;
      const maxLive = typeof window.SEERAH_LIVE_MAX === 'number' ? window.SEERAH_LIVE_MAX : 0;
      const extra = Array.isArray(window.SEERAH_EXTRA_LIVE) ? window.SEERAH_EXTRA_LIVE : [];
      return num <= maxLive || extra.indexOf(num) !== -1;
    }

    function getSeerahChapters() {
      return Array.isArray(window.SEERAH_CHAPTERS) ? window.SEERAH_CHAPTERS : [];
    }

    function setSeerahFilter(filter, skipAnimate) {
      seerahFilter = filter;
      const tabMap = [
        ['all', 'stab-all'],
        ['Pre-Islamic & Early Makkah', 'stab-makkah'],
        ['Madinan Foundations & Campaigns', 'stab-madinah'],
        ['Treaty to Conquest', 'stab-conquest'],
        ['Tabuk, Farewell & Character', 'stab-farewell'],
        ['bookmarked', 'stab-bookmarked'],
        ['saved', 'stab-saved']
      ];
      tabMap.forEach(function(pair) {
        const el = document.getElementById(pair[1]);
        if (el) {
          const act = pair[0] === filter;
          el.classList.toggle('active', act);
          el.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
      renderSeerah(!skipAnimate);
    }

    function setSeerahViewMode(mode) {
      seerahView = mode === 'list' ? 'list' : 'grid';
      const gb = document.getElementById('sview-grid-btn');
      const lb = document.getElementById('sview-list-btn');
      if (gb && lb) {
        gb.classList.toggle('active', seerahView === 'grid');
        lb.classList.toggle('active', seerahView === 'list');
        gb.setAttribute('aria-pressed', seerahView === 'grid' ? 'true' : 'false');
        lb.setAttribute('aria-pressed', seerahView === 'list' ? 'true' : 'false');
      }
      renderSeerah(true);
    }

    function renderSeerah(animateStage) {
      const stage = document.getElementById('seerah-stage');
      if (!stage) return;

      const chapters = getSeerahChapters();
      const bmList = loadBookmarks().seerah;
      const liveTotal = chapters.filter(function(c) { return isSeerahLive(c[0]); }).length;
      const bookmarkedTotal = chapters.filter(function(c) { return bmList.indexOf(c[0]) !== -1; }).length;
      const savedTotal = chapters.filter(function(c) { return hasSavedProgress('seerah-' + c[0]); }).length;
      const makkahTotal = chapters.filter(function(c) { return c[3] === 'Pre-Islamic & Early Makkah'; }).length;
      const madinahTotal = chapters.filter(function(c) { return c[3] === 'Madinan Foundations & Campaigns'; }).length;
      const conquestTotal = chapters.filter(function(c) { return c[3] === 'Treaty to Conquest'; }).length;
      const farewellTotal = chapters.filter(function(c) { return c[3] === 'Tabuk, Farewell & Character'; }).length;

      const setTxt = function(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setTxt('scount-bookmarked', bookmarkedTotal);
      setTxt('scount-saved', savedTotal);
      setTxt('scount-makkah', makkahTotal);
      setTxt('scount-madinah', madinahTotal);
      setTxt('scount-conquest', conquestTotal);
      setTxt('scount-farewell', farewellTotal);
      setTxt('seerah-live-meta', liveTotal >= 44
        ? 'Prophet’s Biography · The Sealed Nectar (All 44 Chapters Live)'
        : 'Prophet’s Biography · ' + liveTotal + ' of 44 Chapters Live');

      const searchEl = document.getElementById('seerah-search');
      const query = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
      const normQuery = normalizeSearchText(query);

      const filtered = chapters.filter(function(c) {
        const num = c[0], title = c[1], period = c[2], era = c[3], summary = c[4] || '';
        if (seerahFilter === 'bookmarked' && bmList.indexOf(num) === -1) return false;
        if (seerahFilter === 'saved' && !hasSavedProgress('seerah-' + num)) return false;
        if (seerahFilter !== 'all' && seerahFilter !== 'bookmarked' && seerahFilter !== 'saved' && era !== seerahFilter) return false;

        if (query) {
          const hay = ('chapter ' + num + ' ' + title + ' ' + period + ' ' + era + ' ' + summary).toLowerCase();
          const nameKey = num + ' ' + title + ' ' + period + ' ' + era;
          if (hay.indexOf(query) === -1 && (!normQuery || normalizeSearchText(nameKey).indexOf(normQuery) === -1)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        if (seerahFilter === 'bookmarked' || seerahFilter === 'saved') {
          const isBm = seerahFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked chapters yet' : 'No chapters in progress yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any chapter card or reader header to pin chapters here.' : 'Open any chapter and interact with a map, timeline, or mastery check—your progress appears here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setSeerahFilter(\'all\')"><span>Browse All 44 Chapters</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No Seerah chapters match that search.</p>';
        }
        return;
      }

      if (seerahView === 'list') {
        const rows = filtered.map(function(c, idx) {
          const num = c[0], title = c[1], period = c[2], era = c[3], summary = c[4] || '';
          const tintCls = 'tint-' + (idx % 4);
          const started = hasSavedProgress('seerah-' + num);
          const bookmarked = bmList.indexOf(num) !== -1;

          return (
            '<tr class="clickable-row" onclick="launchSeerahChapter(' + num + ')">' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<span class="list-icon-dot ' + tintCls + '">' + String(num).padStart(2, '0') + '</span>' +
                  '<div>' +
                    '<span class="list-title-main">Chapter ' + num + ': ' + title + '</span>' +
                    '<span class="list-title-sub">' + summary + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td style="white-space:nowrap; color:var(--ink-muted); font-size:0.84rem;">' + period + '</td>' +
              '<td style="white-space:nowrap;">' +
                (started
                  ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>'
                  : '<span style="color:var(--accent-green); font-size:0.82rem; font-weight:500;">Live Free</span>') +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark Chapter ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'seerah\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchSeerahChapter(' + num + ', this)"><span>Read</span></button>' +
              '</td>' +
            '</tr>'
          );
        }).join('');

        stage.innerHTML =
          '<div class="notebook-list-wrap' + (animateStage ? ' mi-stage-in' : '') + '">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Chapter</th><th>Period</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
        return;
      }

      const cards = filtered.map(function(c, idx) {
        const num = c[0], title = c[1], period = c[2], era = c[3], summary = c[4] || '';
        const started = hasSavedProgress('seerah-' + num);
        const bookmarked = bmList.indexOf(num) !== -1;
        const tintCls = 'tint-' + (idx % 4);

        return (
          '<article class="notebook-card ' + tintCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<span class="nb-icon-circle">' + String(num).padStart(2, '0') + '</span>' +
                '<div class="nb-top-right">' +
                  '<span class="nb-period-pill">' + period + '</span>' +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark Chapter ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'seerah\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><a href="/seerah/' + num + '.html" class="nb-title-trigger" data-prefetch="seerah/' + num + '.html" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();launchSeerahChapter(' + num + ');}">' + title + '</a></h3>' +
              '<p class="nb-meaning-line">' + era + '</p>' +
              '<p class="nb-desc">' + summary + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>Chapter ' + String(num).padStart(2, '0') + '</span>' +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              '<span class="nb-open-text" aria-hidden="true"><span>Read</span>' + SVG_ARROW + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      stage.innerHTML = '<div class="notebook-grid' + (animateStage ? ' mi-stage-in' : '') + '">' + cards + '</div>';
    }

    async function launchSeerahChapter(num, btnEl, skipHistoryPush) {
      const ch = getSeerahChapters().find(function(c) { return c[0] === num; });
      if (!ch || !isSeerahLive(num)) return;

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchChapterHtml('seerah/' + num + '.html', launchId);
        if (!rawHtml || launchId !== activeReaderLaunchId) return;
        const desktopTitle = 'Ch. ' + num + ' · ' + ch[1] + ' (The Sealed Nectar)';
        const mobileTitle = 'Ch. ' + num + ' · ' + ch[1];
        if (!skipHistoryPush && window.history) {
          const nextUrl = window.location.pathname + '?section=biography&chapter=' + num;
          try {
            if (readerIsOpen && history.replaceState) history.replaceState({ section: 'seerah', chapter: num }, '', nextUrl);
            else if (history.pushState) history.pushState({ section: 'seerah', chapter: num }, '', nextUrl);
          } catch (e) {}
        }
        openInReader(rawHtml, 'seerah-' + num, desktopTitle, mobileTitle, 'Free Seerah Study', num, {
          scope: 'seerah',
          id: num,
          label: desktopTitle
        }, false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast(err && err.message ? err.message : 'Could not load Sealed Nectar study guide');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- PUBLIC THE DIVINE REALITY LIBRARY ENGINE ---------- */
    function isDivineLive(num) {
      if (typeof num !== 'number' || Number.isNaN(num) || num < 1 || num > 16) return false;
      const maxLive = typeof window.DIVINE_LIVE_MAX === 'number' ? window.DIVINE_LIVE_MAX : 0;
      const extra = Array.isArray(window.DIVINE_EXTRA_LIVE) ? window.DIVINE_EXTRA_LIVE : [];
      return num <= maxLive || extra.indexOf(num) !== -1;
    }

    function getDivineChapters() {
      return Array.isArray(window.DIVINE_CHAPTERS) ? window.DIVINE_CHAPTERS : [];
    }

    function setDivineFilter(filter, skipAnimate) {
      divineFilter = filter;
      const tabMap = [
        ['all', 'dtab-all'],
        ['Atheism & Reason', 'dtab-atheism'],
        ['Proofs for God', 'dtab-proofs'],
        ['Evil & Science', 'dtab-science'],
        ['Revelation & Worship', 'dtab-revelation'],
        ['bookmarked', 'dtab-bookmarked'],
        ['saved', 'dtab-saved']
      ];
      tabMap.forEach(function(pair) {
        const el = document.getElementById(pair[1]);
        if (el) {
          const act = pair[0] === filter;
          el.classList.toggle('active', act);
          el.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
      renderDivine(!skipAnimate);
    }

    function setDivineViewMode(mode) {
      divineView = mode === 'list' ? 'list' : 'grid';
      const gb = document.getElementById('dview-grid-btn');
      const lb = document.getElementById('dview-list-btn');
      if (gb && lb) {
        gb.classList.toggle('active', divineView === 'grid');
        lb.classList.toggle('active', divineView === 'list');
        gb.setAttribute('aria-pressed', divineView === 'grid' ? 'true' : 'false');
        lb.setAttribute('aria-pressed', divineView === 'list' ? 'true' : 'false');
      }
      renderDivine(true);
    }

    function renderDivine(animateStage) {
      const stage = document.getElementById('divine-stage');
      if (!stage) return;

      const chapters = getDivineChapters();
      const bmList = loadBookmarks().divine;
      const liveTotal = chapters.filter(function(c) { return isDivineLive(c[0]); }).length;
      const bookmarkedTotal = chapters.filter(function(c) { return bmList.indexOf(c[0]) !== -1; }).length;
      const savedTotal = chapters.filter(function(c) { return hasSavedProgress('divine-' + c[0]); }).length;
      const atheismTotal = chapters.filter(function(c) { return c[3] === 'Atheism & Reason'; }).length;
      const proofsTotal = chapters.filter(function(c) { return c[3] === 'Proofs for God'; }).length;
      const scienceTotal = chapters.filter(function(c) { return c[3] === 'Evil & Science'; }).length;
      const revelationTotal = chapters.filter(function(c) { return c[3] === 'Revelation & Worship'; }).length;

      const setTxt = function(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setTxt('dcount-bookmarked', bookmarkedTotal);
      setTxt('dcount-saved', savedTotal);
      setTxt('dcount-atheism', atheismTotal);
      setTxt('dcount-proofs', proofsTotal);
      setTxt('dcount-science', scienceTotal);
      setTxt('dcount-revelation', revelationTotal);
      setTxt('divine-live-meta', liveTotal >= 16
        ? 'Books Library · The Divine Reality (All 16 Chapters Live)'
        : 'Books Library · ' + liveTotal + ' of 16 Chapters Live');

      const searchEl = document.getElementById('divine-search');
      const query = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
      const normQuery = normalizeSearchText(query);

      const filtered = chapters.filter(function(c) {
        const num = c[0], title = c[1], focus = c[2], theme = c[3], summary = c[4] || '';
        if (divineFilter === 'bookmarked' && bmList.indexOf(num) === -1) return false;
        if (divineFilter === 'saved' && !hasSavedProgress('divine-' + num)) return false;
        if (divineFilter !== 'all' && divineFilter !== 'bookmarked' && divineFilter !== 'saved' && theme !== divineFilter) return false;

        if (query) {
          const hay = ('chapter ' + num + ' ' + title + ' ' + focus + ' ' + theme + ' ' + summary).toLowerCase();
          const nameKey = num + ' ' + title + ' ' + focus + ' ' + theme;
          if (hay.indexOf(query) === -1 && (!normQuery || normalizeSearchText(nameKey).indexOf(normQuery) === -1)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        if (divineFilter === 'bookmarked' || divineFilter === 'saved') {
          const isBm = divineFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked chapters yet' : 'No chapters in progress yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any chapter card or reader header to pin chapters here.' : 'Open any chapter and interact with a thought experiment, argument lab, or mastery check—your progress appears here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setDivineFilter(\'all\')"><span>Browse All 16 Chapters</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No chapters match that search.</p>';
        }
        return;
      }

      if (divineView === 'list') {
        const rows = filtered.map(function(c, idx) {
          const num = c[0], title = c[1], focus = c[2], theme = c[3], summary = c[4] || '';
          const tintCls = 'tint-' + (idx % 4);
          const started = hasSavedProgress('divine-' + num);
          const bookmarked = bmList.indexOf(num) !== -1;

          return (
            '<tr class="clickable-row" onclick="launchDivineChapter(' + num + ')">' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<span class="list-icon-dot ' + tintCls + '">' + String(num).padStart(2, '0') + '</span>' +
                  '<div>' +
                    '<span class="list-title-main">Chapter ' + num + ': ' + title + '</span>' +
                    '<span class="list-title-sub">' + summary + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td style="white-space:nowrap; color:var(--ink-muted); font-size:0.84rem;">' + focus + '</td>' +
              '<td style="white-space:nowrap;">' +
                (started
                  ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>'
                  : '<span style="color:var(--accent-green); font-size:0.82rem; font-weight:500;">Live Free</span>') +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark Chapter ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'divine\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchDivineChapter(' + num + ', this)"><span>Read</span></button>' +
              '</td>' +
            '</tr>'
          );
        }).join('');

        stage.innerHTML =
          '<div class="notebook-list-wrap' + (animateStage ? ' mi-stage-in' : '') + '">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Chapter</th><th>Focus</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
        return;
      }

      const cards = filtered.map(function(c, idx) {
        const num = c[0], title = c[1], focus = c[2], theme = c[3], summary = c[4] || '';
        const started = hasSavedProgress('divine-' + num);
        const bookmarked = bmList.indexOf(num) !== -1;
        const tintCls = 'tint-' + (idx % 4);

        return (
          '<article class="notebook-card ' + tintCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<span class="nb-icon-circle">' + String(num).padStart(2, '0') + '</span>' +
                '<div class="nb-top-right">' +
                  '<span class="nb-period-pill">' + focus + '</span>' +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark Chapter ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'divine\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><a href="/divine/' + num + '.html" class="nb-title-trigger" data-prefetch="divine/' + num + '.html" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();launchDivineChapter(' + num + ');}">' + title + '</a></h3>' +
              '<p class="nb-meaning-line">' + theme + '</p>' +
              '<p class="nb-desc">' + summary + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>Chapter ' + String(num).padStart(2, '0') + '</span>' +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              '<span class="nb-open-text" aria-hidden="true"><span>Read</span>' + SVG_ARROW + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      stage.innerHTML = '<div class="notebook-grid' + (animateStage ? ' mi-stage-in' : '') + '">' + cards + '</div>';
    }

    async function launchDivineChapter(num, btnEl, skipHistoryPush) {
      const ch = getDivineChapters().find(function(c) { return c[0] === num; });
      if (!ch || !isDivineLive(num)) return;

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchChapterHtml('divine/' + num + '.html', launchId);
        if (!rawHtml || launchId !== activeReaderLaunchId) return;
        const desktopTitle = 'Ch. ' + num + ' · ' + ch[1] + ' (The Divine Reality)';
        const mobileTitle = 'Ch. ' + num + ' · ' + ch[1];
        if (!skipHistoryPush && window.history) {
          const nextUrl = window.location.pathname + '?section=books&dr=' + num;
          try {
            if (readerIsOpen && history.replaceState) history.replaceState({ section: 'divine', dr: num }, '', nextUrl);
            else if (history.pushState) history.pushState({ section: 'divine', dr: num }, '', nextUrl);
          } catch (e) {}
        }
        openInReader(rawHtml, 'divine-' + num, desktopTitle, mobileTitle, 'Free Book Study', num, {
          scope: 'divine',
          id: num,
          label: desktopTitle
        }, false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast(err && err.message ? err.message : 'Could not load The Divine Reality study guide');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- PUBLIC STORIES LIBRARY ENGINE (PROPHETS + QURAN) ---------- */
    function getStoryProphets() {
      return Array.isArray(window.STORIES_PROPHETS) ? window.STORIES_PROPHETS : [];
    }

    function getStoryQuran() {
      return Array.isArray(window.STORIES_QURAN) ? window.STORIES_QURAN : [];
    }

    function getAllStories() {
      return getStoryProphets().concat(getStoryQuran());
    }

    function findStoryById(id) {
      if (!id) return null;
      const key = String(id).toLowerCase();
      return getAllStories().find(function(s) { return s[0] === key; }) || null;
    }

    function getAdjacentStoryId(id, delta) {
      const cur = findStoryById(id);
      if (!cur) return null;
      const list = cur[2] === 'prophets' ? getStoryProphets() : getStoryQuran();
      const idx = list.findIndex(function(s) { return s[0] === cur[0]; });
      if (idx === -1) return null;
      const target = list[idx + delta];
      return target ? target[0] : null;
    }

    function resolveStoryIdFromParams(params) {
      if (!params) return null;
      const rawStory = (params.get('story') || '').trim().toLowerCase();
      if (rawStory && findStoryById(rawStory)) return rawStory;
      if (params.has('prophet')) {
        const pn = parseInt(params.get('prophet'), 10);
        if (!Number.isNaN(pn) && findStoryById('p' + pn)) return 'p' + pn;
      }
      if (params.has('qstory')) {
        const qn = parseInt(params.get('qstory'), 10);
        if (!Number.isNaN(qn) && findStoryById('q' + qn)) return 'q' + qn;
      }
      return null;
    }

    function setStoriesFilter(filter, skipAnimate) {
      storiesFilter = filter;
      const tabMap = [
        ['all', 'sttab-all'],
        ['prophets', 'sttab-prophets'],
        ['quran', 'sttab-quran'],
        ['bookmarked', 'sttab-bookmarked'],
        ['saved', 'sttab-saved']
      ];
      tabMap.forEach(function(pair) {
        const el = document.getElementById(pair[1]);
        if (el) {
          const act = pair[0] === filter;
          el.classList.toggle('active', act);
          el.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
      renderStories(!skipAnimate);
    }

    function setStoriesViewMode(mode) {
      storiesView = mode === 'list' ? 'list' : 'grid';
      const gb = document.getElementById('stview-grid-btn');
      const lb = document.getElementById('stview-list-btn');
      if (gb && lb) {
        gb.classList.toggle('active', storiesView === 'grid');
        lb.classList.toggle('active', storiesView === 'list');
        gb.setAttribute('aria-pressed', storiesView === 'grid' ? 'true' : 'false');
        lb.setAttribute('aria-pressed', storiesView === 'list' ? 'true' : 'false');
      }
      renderStories(true);
    }

    function renderStoriesCollectionMarkup(items, bmList) {
      if (storiesView === 'list') {
        const rows = items.map(function(s, idx) {
          const id = s[0], num = s[1], col = s[2], title = s[3], focus = s[4], sub = s[5], summary = s[6] || '';
          const tintCls = 'tint-' + (idx % 4);
          const started = hasSavedProgress('stories-' + id);
          const bookmarked = bmList.indexOf(id) !== -1;
          const numPrefix = col === 'prophets' ? 'Prophet ' + num : 'Story ' + num;

          return (
            '<tr class="clickable-row" onclick="launchStory(\'' + id + '\')">' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<span class="list-icon-dot ' + tintCls + '">' + String(num).padStart(2, '0') + '</span>' +
                  '<div>' +
                    '<span class="list-title-main">' + title + '</span>' +
                    '<span class="list-title-sub">' + sub + ' &middot; ' + summary + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td style="white-space:nowrap; color:var(--ink-muted); font-size:0.84rem;">' + focus + '</td>' +
              '<td style="white-space:nowrap;">' +
                (started
                  ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>'
                  : '<span style="color:var(--accent-green); font-size:0.82rem; font-weight:500;">Live Free</span>') +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark ' + numPrefix + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'stories\', \'' + id + '\', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchStory(\'' + id + '\', this)"><span>Read</span></button>' +
              '</td>' +
            '</tr>'
          );
        }).join('');

        return (
          '<div class="notebook-list-wrap">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Story</th><th>Focus</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>'
        );
      }

      const cards = items.map(function(s, idx) {
        const id = s[0], num = s[1], col = s[2], title = s[3], focus = s[4], sub = s[5], summary = s[6] || '';
        const started = hasSavedProgress('stories-' + id);
        const bookmarked = bmList.indexOf(id) !== -1;
        const tintCls = 'tint-' + (idx % 4);
        const footerLabel = col === 'prophets'
          ? 'Prophets &middot; #' + String(num).padStart(2, '0')
          : 'Quran Stories &middot; #' + String(num).padStart(2, '0');

        return (
          '<article class="notebook-card ' + tintCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<span class="nb-icon-circle">' + String(num).padStart(2, '0') + '</span>' +
                '<div class="nb-top-right">' +
                  '<span class="nb-period-pill">' + focus + '</span>' +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'stories\', \'' + id + '\', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><a href="/stories/' + col + '/' + num + '.html" class="nb-title-trigger" data-prefetch="stories/' + col + '/' + num + '.html" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();launchStory(\'' + id + '\');}">' + title + '</a></h3>' +
              '<p class="nb-meaning-line">' + sub + '</p>' +
              '<p class="nb-desc">' + summary + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>' + footerLabel + '</span>' +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              '<span class="nb-open-text" aria-hidden="true"><span>Read</span>' + SVG_ARROW + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      return '<div class="notebook-grid">' + cards + '</div>';
    }

    function renderStories(animateStage) {
      const stage = document.getElementById('stories-stage');
      if (!stage) return;

      const prophets = getStoryProphets();
      const quranStories = getStoryQuran();
      const allStories = prophets.concat(quranStories);
      const bmList = loadBookmarks().stories;

      const bookmarkedTotal = allStories.filter(function(s) { return bmList.indexOf(s[0]) !== -1; }).length;
      const savedTotal = allStories.filter(function(s) { return hasSavedProgress('stories-' + s[0]); }).length;

      const setTxt = function(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setTxt('stcount-all', allStories.length);
      setTxt('stcount-prophets', prophets.length);
      setTxt('stcount-quran', quranStories.length);
      setTxt('stcount-bookmarked', bookmarkedTotal);
      setTxt('stcount-saved', savedTotal);
      setTxt('stories-live-meta', 'All ' + allStories.length + ' Interactive Stories Live · Free for Everyone');

      const searchEl = document.getElementById('stories-search');
      const query = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
      const normQuery = normalizeSearchText(query);

      const matchesItem = function(s) {
        const id = s[0], num = s[1], col = s[2], title = s[3], focus = s[4], sub = s[5], summary = s[6] || '';
        if (storiesFilter === 'prophets' && col !== 'prophets') return false;
        if (storiesFilter === 'quran' && col !== 'quran') return false;
        if (storiesFilter === 'bookmarked' && bmList.indexOf(id) === -1) return false;
        if (storiesFilter === 'saved' && !hasSavedProgress('stories-' + id)) return false;

        if (query) {
          const colWords = col === 'prophets' ? 'prophets anbiya qasas prophet' : 'quran stories parables surah';
          const hay = (num + ' ' + title + ' ' + focus + ' ' + sub + ' ' + summary + ' ' + colWords).toLowerCase();
          const nameKey = num + ' ' + title + ' ' + focus + ' ' + sub;
          if (hay.indexOf(query) === -1 && (!normQuery || normalizeSearchText(nameKey).indexOf(normQuery) === -1)) return false;
        }
        return true;
      };

      const filteredProphets = prophets.filter(matchesItem);
      const filteredQuran = quranStories.filter(matchesItem);
      const totalMatched = filteredProphets.length + filteredQuran.length;

      if (totalMatched === 0) {
        if (storiesFilter === 'bookmarked' || storiesFilter === 'saved') {
          const isBm = storiesFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked stories yet' : 'No stories in progress yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any Prophet or Quran story card or reader header to pin stories here.' : 'Open any story and interact with a timeline, map, reflection, or mastery check—your progress appears here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setStoriesFilter(\'all\')"><span>Browse All ' + allStories.length + ' Stories</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No stories match that search.</p>';
        }
        return;
      }

      const groupsHtml = [];

      if (filteredProphets.length > 0) {
        const rightBtn = storiesFilter === 'prophets'
          ? '<button type="button" class="pill-btn pill-tonal" style="height:34px; font-size:0.8rem;" onclick="setStoriesFilter(\'quran\')"><span>Switch to Stories of the Quran (' + quranStories.length + ')</span>' + SVG_ARROW + '</button>'
          : (storiesFilter === 'all' && !query
            ? '<button type="button" class="pill-btn pill-tonal" style="height:34px; font-size:0.8rem;" onclick="setStoriesFilter(\'prophets\')"><span>Only Prophets (' + prophets.length + ')</span></button>'
            : '');
        groupsHtml.push(
          '<div class="stories-collection-group">' +
            '<div class="stories-group-head">' +
              '<div>' +
                '<div class="stories-group-kicker"><span class="sec-live-dot"></span><span>Collection I &middot; ' + filteredProphets.length + (filteredProphets.length === 1 ? ' Chapter' : ' Chapters') + '</span></div>' +
                '<h2 class="stories-group-title">Stories of the Prophets</h2>' +
                '<p class="stories-group-sub">Chronological interactive biographies from Prophet Adam (AS) to Prophet Muhammad (<span style="font-family:var(--font-arabic); font-size:1.1em;">ﷺ</span>)—with historical maps, timelines, and Qur’anic cross-references.</p>' +
              '</div>' +
              (rightBtn ? '<div class="stories-group-meta">' + rightBtn + '</div>' : '') +
            '</div>' +
            renderStoriesCollectionMarkup(filteredProphets, bmList) +
          '</div>'
        );
      }

      if (filteredQuran.length > 0) {
        const rightBtn = storiesFilter === 'quran'
          ? '<button type="button" class="pill-btn pill-tonal" style="height:34px; font-size:0.8rem;" onclick="setStoriesFilter(\'prophets\')"><span>Switch to Stories of the Prophets (' + prophets.length + ')</span>' + SVG_ARROW + '</button>'
          : (storiesFilter === 'all' && !query
            ? '<button type="button" class="pill-btn pill-tonal" style="height:34px; font-size:0.8rem;" onclick="setStoriesFilter(\'quran\')"><span>Only Quran Stories (' + quranStories.length + ')</span></button>'
            : '');
        groupsHtml.push(
          '<div class="stories-collection-group">' +
            '<div class="stories-group-head">' +
              '<div>' +
                '<div class="stories-group-kicker"><span class="sec-live-dot"></span><span>Collection II &middot; ' + filteredQuran.length + (filteredQuran.length === 1 ? ' Narrative' : ' Narratives') + '</span></div>' +
                '<h2 class="stories-group-title">Stories of the Quran</h2>' +
                '<p class="stories-group-sub">Timeless Qur’anic narratives, parables, and nations—from Habil &amp; Qabil and Musa &amp; Al-Khidr to the People of the Cave, Luqman’s Wisdom, and the Owners of the Elephant.</p>' +
              '</div>' +
              (rightBtn ? '<div class="stories-group-meta">' + rightBtn + '</div>' : '') +
            '</div>' +
            renderStoriesCollectionMarkup(filteredQuran, bmList) +
          '</div>'
        );
      }

      stage.innerHTML = '<div class="' + (animateStage ? 'mi-stage-in' : '') + '">' + groupsHtml.join('') + '</div>';
    }

    async function launchStory(id, btnEl, skipHistoryPush) {
      const st = findStoryById(id);
      if (!st) return;
      const storyId = st[0], num = st[1], col = st[2], title = st[3];
      const isProphet = col === 'prophets';
      const colLabel = isProphet ? 'Stories of the Prophets' : 'Stories of the Quran';

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchChapterHtml('stories/' + col + '/' + num + '.html', launchId);
        if (!rawHtml || launchId !== activeReaderLaunchId) return;
        const desktopTitle = '#' + num + ' · ' + title + ' (' + colLabel + ')';
        const mobileTitle = '#' + num + ' · ' + title;
        if (!skipHistoryPush && window.history) {
          const nextUrl = window.location.pathname + '?section=stories&story=' + storyId;
          try {
            if (readerIsOpen && history.replaceState) history.replaceState({ section: 'stories', story: storyId }, '', nextUrl);
            else if (history.pushState) history.pushState({ section: 'stories', story: storyId }, '', nextUrl);
          } catch (e) {}
        }
        openInReader(rawHtml, 'stories-' + storyId, desktopTitle, mobileTitle, colLabel, num, {
          scope: 'stories',
          id: storyId,
          label: desktopTitle
        }, false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast(err && err.message ? err.message : 'Could not load story companion');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- PUBLIC INTRODUCTION TO ISLAM COURSE ENGINE ---------- */
    function isIntroLive(num) {
      if (typeof num !== 'number' || Number.isNaN(num) || num < 1 || num > 5) return false;
      const maxLive = typeof window.INTRO_LIVE_MAX === 'number' ? window.INTRO_LIVE_MAX : 0;
      const extra = Array.isArray(window.INTRO_EXTRA_LIVE) ? window.INTRO_EXTRA_LIVE : [];
      return num <= maxLive || extra.indexOf(num) !== -1;
    }

    function getIntroChapters() {
      return Array.isArray(window.INTRO_CHAPTERS) ? window.INTRO_CHAPTERS : [];
    }

    function setIntroFilter(filter, skipAnimate) {
      introFilter = filter;
      const tabMap = [
        ['all', 'itab-all'],
        ['Core Beliefs', 'itab-beliefs'],
        ['Practice & Seerah', 'itab-practice'],
        ['bookmarked', 'itab-bookmarked'],
        ['saved', 'itab-saved']
      ];
      tabMap.forEach(function(pair) {
        const el = document.getElementById(pair[1]);
        if (el) {
          const act = pair[0] === filter;
          el.classList.toggle('active', act);
          el.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
      renderIntro(!skipAnimate);
    }

    function setIntroViewMode(mode) {
      introView = mode === 'list' ? 'list' : 'grid';
      const gb = document.getElementById('iview-grid-btn');
      const lb = document.getElementById('iview-list-btn');
      if (gb && lb) {
        gb.classList.toggle('active', introView === 'grid');
        lb.classList.toggle('active', introView === 'list');
        gb.setAttribute('aria-pressed', introView === 'grid' ? 'true' : 'false');
        lb.setAttribute('aria-pressed', introView === 'list' ? 'true' : 'false');
      }
      renderIntro(true);
    }

    function renderIntro(animateStage) {
      const stage = document.getElementById('intro-stage');
      if (!stage) return;

      const chapters = getIntroChapters();
      const bmList = loadBookmarks().intro;
      const liveTotal = chapters.filter(function(c) { return isIntroLive(c[0]); }).length;
      const bookmarkedTotal = chapters.filter(function(c) { return bmList.indexOf(c[0]) !== -1; }).length;
      const savedTotal = chapters.filter(function(c) { return hasSavedProgress('intro-' + c[0]); }).length;
      const beliefsTotal = chapters.filter(function(c) { return c[3] === 'Core Beliefs'; }).length;
      const practiceTotal = chapters.filter(function(c) { return c[3] === 'Practice & Seerah'; }).length;

      const setTxt = function(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setTxt('icount-bookmarked', bookmarkedTotal);
      setTxt('icount-saved', savedTotal);
      setTxt('icount-beliefs', beliefsTotal);
      setTxt('icount-practice', practiceTotal);
      setTxt('intro-live-meta', liveTotal >= 5
        ? 'All 5 Interactive Chapters Live · Free for Everyone'
        : liveTotal + ' of 5 Interactive Chapters Live · Free for Everyone');

      const searchEl = document.getElementById('intro-search');
      const query = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
      const normQuery = normalizeSearchText(query);

      const filtered = chapters.filter(function(c) {
        const num = c[0], title = c[1], focus = c[2], theme = c[3], summary = c[4] || '';
        if (introFilter === 'bookmarked' && bmList.indexOf(num) === -1) return false;
        if (introFilter === 'saved' && !hasSavedProgress('intro-' + num)) return false;
        if (introFilter !== 'all' && introFilter !== 'bookmarked' && introFilter !== 'saved' && theme !== introFilter) return false;

        if (query) {
          const hay = ('chapter ' + num + ' ' + title + ' ' + focus + ' ' + theme + ' ' + summary).toLowerCase();
          const nameKey = num + ' ' + title + ' ' + focus + ' ' + theme;
          if (hay.indexOf(query) === -1 && (!normQuery || normalizeSearchText(nameKey).indexOf(normQuery) === -1)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        if (introFilter === 'bookmarked' || introFilter === 'saved') {
          const isBm = introFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked chapters yet' : 'No chapters in progress yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any chapter card or reader header to pin chapters here.' : 'Open any chapter and interact with a study lab, flashcard deck, or mastery quiz—your progress appears here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setIntroFilter(\'all\')"><span>Browse All 5 Chapters</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No chapters match that search.</p>';
        }
        return;
      }

      if (introView === 'list') {
        const rows = filtered.map(function(c, idx) {
          const num = c[0], title = c[1], focus = c[2], theme = c[3], summary = c[4] || '';
          const tintCls = 'tint-' + (idx % 4);
          const started = hasSavedProgress('intro-' + num);
          const bookmarked = bmList.indexOf(num) !== -1;

          return (
            '<tr class="clickable-row" onclick="launchIntroChapter(' + num + ')">' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<span class="list-icon-dot ' + tintCls + '">' + String(num).padStart(2, '0') + '</span>' +
                  '<div>' +
                    '<span class="list-title-main">Chapter ' + num + ': ' + title + '</span>' +
                    '<span class="list-title-sub">' + summary + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td style="white-space:nowrap; color:var(--ink-muted); font-size:0.84rem;">' + focus + '</td>' +
              '<td style="white-space:nowrap;">' +
                (started
                  ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>'
                  : '<span style="color:var(--accent-green); font-size:0.82rem; font-weight:500;">Live Free</span>') +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark Chapter ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'intro\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchIntroChapter(' + num + ', this)"><span>Read</span></button>' +
              '</td>' +
            '</tr>'
          );
        }).join('');

        stage.innerHTML =
          '<div class="notebook-list-wrap' + (animateStage ? ' mi-stage-in' : '') + '">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Chapter</th><th>Focus</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
        return;
      }

      const cards = filtered.map(function(c, idx) {
        const num = c[0], title = c[1], focus = c[2], theme = c[3], summary = c[4] || '';
        const started = hasSavedProgress('intro-' + num);
        const bookmarked = bmList.indexOf(num) !== -1;
        const tintCls = 'tint-' + (idx % 4);

        return (
          '<article class="notebook-card ' + tintCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<span class="nb-icon-circle">' + String(num).padStart(2, '0') + '</span>' +
                '<div class="nb-top-right">' +
                  '<span class="nb-period-pill">' + focus + '</span>' +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark Chapter ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'intro\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><a href="/intro/' + num + '.html" class="nb-title-trigger" data-prefetch="intro/' + num + '.html" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();launchIntroChapter(' + num + ');}">' + title + '</a></h3>' +
              '<p class="nb-meaning-line">' + theme + '</p>' +
              '<p class="nb-desc">' + summary + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>Chapter ' + String(num).padStart(2, '0') + '</span>' +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              '<span class="nb-open-text" aria-hidden="true"><span>Read</span>' + SVG_ARROW + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      stage.innerHTML = '<div class="notebook-grid' + (animateStage ? ' mi-stage-in' : '') + '">' + cards + '</div>';
    }

    async function launchIntroChapter(num, btnEl, skipHistoryPush) {
      const ch = getIntroChapters().find(function(c) { return c[0] === num; });
      if (!ch || !isIntroLive(num)) return;

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchChapterHtml('intro/' + num + '.html', launchId);
        if (!rawHtml || launchId !== activeReaderLaunchId) return;
        const desktopTitle = 'Ch. ' + num + ' · ' + ch[1] + ' (Introduction to Islam)';
        const mobileTitle = 'Ch. ' + num + ' · ' + ch[1];
        if (!skipHistoryPush && window.history) {
          const nextUrl = window.location.pathname + '?section=intro&intro=' + num;
          try {
            if (readerIsOpen && history.replaceState) history.replaceState({ section: 'intro', intro: num }, '', nextUrl);
            else if (history.pushState) history.pushState({ section: 'intro', intro: num }, '', nextUrl);
          } catch (e) {}
        }
        openInReader(rawHtml, 'intro-' + num, desktopTitle, mobileTitle, 'Beginner Course', num, {
          scope: 'intro',
          id: num,
          label: desktopTitle
        }, false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast(err && err.message ? err.message : 'Could not load Introduction to Islam chapter');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- PUBLIC HISN AL-MUSLIM (FORTRESS OF THE MUSLIM) ENGINE ---------- */
    function isHisnLive(num) {
      if (typeof num !== 'number' || Number.isNaN(num) || num < 1 || num > 5) return false;
      const maxLive = typeof window.HISN_LIVE_MAX === 'number' ? window.HISN_LIVE_MAX : 0;
      const extra = Array.isArray(window.HISN_EXTRA_LIVE) ? window.HISN_EXTRA_LIVE : [];
      return num <= maxLive || extra.indexOf(num) !== -1;
    }

    function getHisnGuides() {
      return Array.isArray(window.HISN_GUIDES) ? window.HISN_GUIDES : [];
    }

    function setHisnFilter(filter, skipAnimate) {
      hisnFilter = filter;
      const tabMap = [
        ['all', 'htab-all'],
        ['Daily Adhkar', 'htab-adhkar'],
        ['Quranic Du‘as', 'htab-quranic'],
        ['bookmarked', 'htab-bookmarked'],
        ['saved', 'htab-saved']
      ];
      tabMap.forEach(function(pair) {
        const el = document.getElementById(pair[1]);
        if (el) {
          const act = pair[0] === filter;
          el.classList.toggle('active', act);
          el.setAttribute('aria-pressed', act ? 'true' : 'false');
        }
      });
      renderHisn(!skipAnimate);
    }

    function setHisnViewMode(mode) {
      hisnView = mode === 'list' ? 'list' : 'grid';
      const gb = document.getElementById('hview-grid-btn');
      const lb = document.getElementById('hview-list-btn');
      if (gb && lb) {
        gb.classList.toggle('active', hisnView === 'grid');
        lb.classList.toggle('active', hisnView === 'list');
        gb.setAttribute('aria-pressed', hisnView === 'grid' ? 'true' : 'false');
        lb.setAttribute('aria-pressed', hisnView === 'list' ? 'true' : 'false');
      }
      renderHisn(true);
    }

    function renderHisn(animateStage) {
      const stage = document.getElementById('hisn-stage');
      if (!stage) return;

      const guides = getHisnGuides();
      const bmList = loadBookmarks().hisn;
      const liveTotal = guides.filter(function(g) { return isHisnLive(g[0]); }).length;
      const totalDuas = guides.reduce(function(sum, g) { return sum + (Number(g[5]) || 0); }, 0);
      const bookmarkedTotal = guides.filter(function(g) { return bmList.indexOf(g[0]) !== -1; }).length;
      const savedTotal = guides.filter(function(g) { return hasSavedProgress('hisn-' + g[0]); }).length;
      const adhkarTotal = guides.filter(function(g) { return g[3] === 'Daily Adhkar'; }).length;
      const quranicTotal = guides.filter(function(g) { return g[3] === 'Quranic Du‘as'; }).length;

      const setTxt = function(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setTxt('hcount-bookmarked', bookmarkedTotal);
      setTxt('hcount-saved', savedTotal);
      setTxt('hcount-adhkar', adhkarTotal);
      setTxt('hcount-quranic', quranicTotal);
      setTxt('hisn-live-meta', liveTotal >= 5
        ? 'All 5 Interactive Guides Live · ' + totalDuas + ' Supplications · Free for Everyone'
        : liveTotal + ' of 5 Interactive Guides Live · Free for Everyone');

      const searchEl = document.getElementById('hisn-search');
      const query = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
      const normQuery = normalizeSearchText(query);

      const filtered = guides.filter(function(g) {
        const num = g[0], title = g[1], focus = g[2], theme = g[3], summary = g[4] || '';
        if (hisnFilter === 'bookmarked' && bmList.indexOf(num) === -1) return false;
        if (hisnFilter === 'saved' && !hasSavedProgress('hisn-' + num)) return false;
        if (hisnFilter !== 'all' && hisnFilter !== 'bookmarked' && hisnFilter !== 'saved' && theme !== hisnFilter) return false;

        if (query) {
          const hay = ('hisn guide ' + num + ' ' + title + ' ' + focus + ' ' + theme + ' ' + summary + ' adhkar dua duas supplication').toLowerCase();
          const nameKey = num + ' ' + title + ' ' + focus + ' ' + theme;
          if (hay.indexOf(query) === -1 && (!normQuery || normalizeSearchText(nameKey).indexOf(normQuery) === -1)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        if (hisnFilter === 'bookmarked' || hisnFilter === 'saved') {
          const isBm = hisnFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked guides yet' : 'No guides in progress yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any guide card or reader header to pin favorites here.' : 'Open any guide and track a recitation, counter, or favorite du‘a—your progress appears here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setHisnFilter(\'all\')"><span>Browse All 5 Guides</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No Hisn al-Muslim guides match that search.</p>';
        }
        return;
      }

      if (hisnView === 'list') {
        const rows = filtered.map(function(g, idx) {
          const num = g[0], title = g[1], focus = g[2], summary = g[4] || '';
          const tintCls = 'tint-' + (idx % 4);
          const started = hasSavedProgress('hisn-' + num);
          const bookmarked = bmList.indexOf(num) !== -1;

          return (
            '<tr class="clickable-row" onclick="launchHisnGuide(' + num + ')">' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<span class="list-icon-dot ' + tintCls + '">' + String(num).padStart(2, '0') + '</span>' +
                  '<div>' +
                    '<span class="list-title-main">Guide ' + num + ': ' + title + '</span>' +
                    '<span class="list-title-sub">' + summary + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td style="white-space:nowrap; color:var(--ink-muted); font-size:0.84rem;">' + focus + '</td>' +
              '<td style="white-space:nowrap;">' +
                (started
                  ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>'
                  : '<span style="color:var(--accent-green); font-size:0.82rem; font-weight:500;">Live Free</span>') +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark Guide ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'hisn\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchHisnGuide(' + num + ', this)"><span>Open</span></button>' +
              '</td>' +
            '</tr>'
          );
        }).join('');

        stage.innerHTML =
          '<div class="notebook-list-wrap' + (animateStage ? ' mi-stage-in' : '') + '">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Guide</th><th>Focus</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
        return;
      }

      const cards = filtered.map(function(g, idx) {
        const num = g[0], title = g[1], focus = g[2], theme = g[3], summary = g[4] || '';
        const started = hasSavedProgress('hisn-' + num);
        const bookmarked = bmList.indexOf(num) !== -1;
        const tintCls = 'tint-' + (idx % 4);

        return (
          '<article class="notebook-card ' + tintCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<span class="nb-icon-circle">' + String(num).padStart(2, '0') + '</span>' +
                '<div class="nb-top-right">' +
                  '<span class="nb-period-pill">' + focus + '</span>' +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark Guide ' + num + ': ' + title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'hisn\', ' + num + ', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><a href="/hisn/' + num + '.html" class="nb-title-trigger" data-prefetch="hisn/' + num + '.html" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();launchHisnGuide(' + num + ');}">' + title + '</a></h3>' +
              '<p class="nb-meaning-line">' + theme + '</p>' +
              '<p class="nb-desc">' + summary + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>Guide ' + String(num).padStart(2, '0') + '</span>' +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              '<span class="nb-open-text" aria-hidden="true"><span>Open</span>' + SVG_ARROW + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      stage.innerHTML = '<div class="notebook-grid' + (animateStage ? ' mi-stage-in' : '') + '">' + cards + '</div>';
    }

    async function launchHisnGuide(num, btnEl, skipHistoryPush) {
      const g = getHisnGuides().find(function(it) { return it[0] === num; });
      if (!g || !isHisnLive(num)) return;

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchChapterHtml('hisn/' + num + '.html', launchId);
        if (!rawHtml || launchId !== activeReaderLaunchId) return;
        const desktopTitle = 'Guide ' + num + ' · ' + g[1] + ' (Hisn al-Muslim)';
        const mobileTitle = g[1];
        if (!skipHistoryPush && window.history) {
          const nextUrl = window.location.pathname + '?section=hisn&hisn=' + num;
          try {
            if (readerIsOpen && history.replaceState) history.replaceState({ section: 'hisn', hisn: num }, '', nextUrl);
            else if (history.pushState) history.pushState({ section: 'hisn', hisn: num }, '', nextUrl);
          } catch (e) {}
        }
        openInReader(rawHtml, 'hisn-' + num, desktopTitle, mobileTitle, 'Hisn al-Muslim', num, {
          scope: 'hisn',
          id: num,
          label: desktopTitle
        }, false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast(err && err.message ? err.message : 'Could not load Hisn al-Muslim guide');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- ENCRYPTED INNER CIRCLE VAULT ENGINE ---------- */

    function getCatalog() {
      return Array.isArray(window.VAULT_CATALOG) ? window.VAULT_CATALOG : [];
    }

    function openVaultKeyDb() {
      return new Promise(function(resolve, reject) {
        if (!window.indexedDB) return reject(new Error('IDB_UNAVAILABLE'));
        let settled = false;
        const guard = setTimeout(function() {
          if (!settled) { settled = true; reject(new Error('IDB_TIMEOUT')); }
        }, 1500);
        const req = indexedDB.open(VAULT_IDB_NAME, 1);
        req.onupgradeneeded = function() {
          const db = req.result;
          if (!db.objectStoreNames.contains(VAULT_IDB_STORE)) {
            db.createObjectStore(VAULT_IDB_STORE);
          }
        };
        req.onsuccess = function() {
          if (!settled) { settled = true; clearTimeout(guard); resolve(req.result); }
        };
        req.onerror = function() {
          if (!settled) { settled = true; clearTimeout(guard); reject(req.error || new Error('IDB_OPEN_FAILED')); }
        };
        req.onblocked = function() {
          if (!settled) { settled = true; clearTimeout(guard); reject(new Error('IDB_BLOCKED')); }
        };
      });
    }

    function createTabSessionId() {
      try {
        const bytes = new Uint8Array(12);
        crypto.getRandomValues(bytes);
        return Array.from(bytes, function(b) { return b.toString(16).padStart(2, '0'); }).join('');
      } catch (e) {
        return String(Date.now()) + '-' + Math.random().toString(36).slice(2, 10);
      }
    }

    let lastTabSlideAt = 0;

    function clearIdleLockTimer() {
      if (idleLockTimer) {
        clearTimeout(idleLockTimer);
        idleLockTimer = null;
      }
    }

    function resetIdleLockTimer() {
      clearIdleLockTimer();
      if (vaultUnlocked && !vaultSessionPersistent) {
        const now = Date.now();
        if (now - lastTabSlideAt > 30000) {
          lastTabSlideAt = now;
          const nextExp = now + IDLE_LOCK_MS;
          try {
            const raw = sessionStorage.getItem(TAB_SESSION_KEY);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && parsed.mode === vaultMode) {
                parsed.expiresAt = nextExp;
                sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(parsed));
              }
            }
          } catch (e) {}
        }
        idleLockTimer = setTimeout(function() {
          if (vaultUnlocked && !vaultSessionPersistent) {
            lockVault('Session auto-locked after 30 minutes of inactivity');
          }
        }, IDLE_LOCK_MS);
      }
    }

    window.miNotifyChildActivity = function() {
      resetIdleLockTimer();
    };

    function stopVaultHeartbeat() {
      if (vaultHeartbeatTimer) {
        clearInterval(vaultHeartbeatTimer);
        vaultHeartbeatTimer = null;
      }
    }

    function startVaultHeartbeat() {
      stopVaultHeartbeat();
      vaultHeartbeatTimer = setInterval(function() {
        if (vaultUnlocked && vaultMode === 'full' && document.visibilityState === 'visible') {
          verifyActiveVaultSession(false);
        }
      }, VAULT_HEARTBEAT_MS);
    }

    function broadcastVaultLock(noticeMsg) {
      const payload = { type: 'lock', ts: Date.now(), notice: noticeMsg || '' };
      try {
        if (vaultChannel) vaultChannel.postMessage(payload);
      } catch (e) {}
      try {
        localStorage.setItem(VAULT_SYNC_KEY, JSON.stringify(payload));
      } catch (e) {}
    }

    function setupCrossTabVaultSync() {
      if (typeof window.BroadcastChannel === 'function') {
        try {
          vaultChannel = new BroadcastChannel('mi_vault_sync_v2');
          vaultChannel.onmessage = function(ev) {
            if (ev && ev.data && ev.data.type === 'lock' && vaultUnlocked) {
              lockVault(ev.data.notice ? 'Inner Circle session updated' : 'Signed out in another tab', {
                broadcast: false,
                skipRemoteLogout: true,
                lockNotice: ev.data.notice || ''
              });
            }
          };
        } catch (e) {}
      }
      window.addEventListener('storage', function(ev) {
        if (ev && ev.key === THEME_STORAGE_KEY && (ev.newValue === 'dark' || ev.newValue === 'light')) {
          applyTheme(ev.newValue, true);
          return;
        }
        if (ev && ev.key === DISCORD_MEMBER_SESSION_KEY && ev.newValue && !vaultUnlocked) {
          const synced = getStoredDiscordMemberSession();
          if (synced && synced.memberToken) {
            activeMemberSession = synced;
            vaultMode = 'full';
            vaultSessionPersistent = true;
            openHub(false, 'full');
          }
          return;
        }
        if (ev && ev.key === VAULT_SYNC_KEY && ev.newValue && vaultUnlocked) {
          try {
            const data = JSON.parse(ev.newValue);
            if (data && data.type === 'lock') {
              lockVault(data.notice ? 'Inner Circle session updated' : 'Signed out in another tab', {
                broadcast: false,
                skipRemoteLogout: true,
                lockNotice: data.notice || ''
              });
            }
          } catch (e) {}
        }
      });
    }

    function clearLockNotice() {
      const errBox = document.getElementById('lock-error');
      const txtEl = document.getElementById('lock-error-text');
      const actEl = document.getElementById('lock-error-actions');
      if (errBox) {
        errBox.style.display = 'none';
        errBox.classList.remove('is-info');
      }
      if (txtEl) txtEl.textContent = '';
      if (actEl) { actEl.textContent = ''; actEl.hidden = true; }
    }

    function showLockNotice(msg, isInfo, actions) {
      const errBox = document.getElementById('lock-error');
      const txtEl = document.getElementById('lock-error-text');
      const actEl = document.getElementById('lock-error-actions');
      if (!errBox) return;
      errBox.classList.toggle('is-info', Boolean(isInfo));
      if (txtEl) txtEl.textContent = msg;
      else errBox.textContent = msg;
      if (actEl) {
        actEl.textContent = '';
        if (Array.isArray(actions) && actions.length > 0) {
          actions.forEach(function(item) {
            if (!item || !item.label) return;
            if (item.href) {
              const a = document.createElement('a');
              a.href = item.href;
              a.target = '_blank';
              a.rel = 'noopener';
              a.className = 'pill-btn ' + (item.primary ? 'pill-primary' : 'pill-outline');
              a.style.height = '34px';
              a.style.padding = '0 0.9rem';
              a.style.fontSize = '0.8rem';
              a.textContent = item.label;
              actEl.appendChild(a);
            } else if (typeof item.onClick === 'function') {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'pill-btn ' + (item.primary ? 'pill-primary' : 'pill-outline');
              b.style.height = '34px';
              b.style.padding = '0 0.9rem';
              b.style.fontSize = '0.8rem';
              b.textContent = item.label;
              b.addEventListener('click', item.onClick);
              actEl.appendChild(b);
            }
          });
          actEl.hidden = false;
        } else {
          actEl.hidden = true;
        }
      }
      errBox.style.display = 'block';
      try { errBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    }

    function showDiscordAuthError(code, discordUser) {
      const tag = discordUser ? (' (@' + String(discordUser).replace(/^@+/, '') + ')') : '';
      if (code === 'NOT_IN_SERVER') {
        showLockNotice(
          'Your Discord account' + tag + ' is not in the Muslims Invite Discord server yet. Join our Discord, link it inside Buy Me a Coffee, then tap Continue with Discord.',
          false,
          [
            { label: 'Join Discord Server \u2197', href: 'https://discord.gg/XMEbxz9Apa', primary: true },
            { label: 'Switch Discord Account', onClick: function() { startDiscordSignIn(true); } }
          ]
        );
      } else if (code === 'NO_INNER_CIRCLE_ROLE') {
        const who = discordUser ? ('@' + String(discordUser).replace(/^@+/, '')) : 'your Discord account';
        showLockNotice(
          'Signed in as ' + who + ', but the Inner Circle role is not active yet. Already subscribed on Buy Me a Coffee? Connect your Discord account inside BMAC or switch to the Discord account you linked.',
          false,
          [
            { label: 'Join / Link on Buy Me a Coffee \u2197', href: 'https://buymeacoffee.com/muslims.invite/membership', primary: true },
            { label: 'Switch Discord Account', onClick: function() { startDiscordSignIn(true); } }
          ]
        );
      } else if (code === 'ROLE_REMOVED') {
        showLockNotice(
          'Your Inner Circle Discord role is no longer active. Renew your membership on Buy Me a Coffee to restore instant access to all ' + (getCatalog().length || 80) + ' playbooks.',
          true,
          [
            { label: 'Renew Inner Circle \u2197', href: 'https://buymeacoffee.com/muslims.invite/membership', primary: true },
            { label: 'Check Again with Discord', onClick: function() { startDiscordSignIn(false); } }
          ]
        );
      } else if (code === 'DEVICE_EVICTED') {
        showLockNotice(
          'You signed in on a newer device (3-device limit reached). Tap below to re-authorize this device instantly.',
          true,
          [{ label: 'Re-Authorize This Device', onClick: function() { startDiscordSignIn(false); }, primary: true }]
        );
      } else if (code === 'REVOKED') {
        showLockNotice('This account’s Vault access has been suspended. Contact an admin inside Discord if you believe this is a mistake.', false);
      } else if (code === 'CANCELLED') {
        showLockNotice('Discord sign-in was cancelled. Tap "Continue with Discord" whenever you are ready.', true);
      } else if (code === 'RATE_LIMITED') {
        showLockNotice('Too many Discord sign-in attempts in a short time. Please wait a few minutes and try again.', true);
      } else if (code === 'UNCONFIGURED') {
        showLockNotice('Discord Role OAuth is finishing setup on the server. Please try again in a moment.', true);
      } else {
        showLockNotice('Could not complete Discord sign-in right now (' + (code || 'retry') + '). Please try again.', false, [
          { label: 'Try Again', onClick: function() { startDiscordSignIn(false); }, primary: true }
        ]);
      }
    }

    function saveDiscordMemberSession(sessionObj, remember) {
      if (!sessionObj || !sessionObj.memberToken) return;
      activeMemberSession = sessionObj;
      vaultSessionPersistent = Boolean(remember);
      try {
        localStorage.removeItem(LEGACY_PASS_KEY);
        sessionStorage.removeItem(LEGACY_PASS_KEY);
        localStorage.removeItem(VAULT_PERSIST_KEY);
        localStorage.removeItem(TRIAL_SESSION_KEY);
        if (remember) {
          sessionStorage.removeItem(TAB_SESSION_KEY);
          localStorage.setItem(DISCORD_MEMBER_SESSION_KEY, JSON.stringify(sessionObj));
          localStorage.setItem(VAULT_BOOT_HINT_KEY, 'full');
        } else {
          localStorage.removeItem(DISCORD_MEMBER_SESSION_KEY);
          localStorage.removeItem(VAULT_BOOT_HINT_KEY);
          sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify({
            mode: 'full',
            memberToken: sessionObj.memberToken,
            expiresAt: Math.min(sessionObj.expiresAt || (Date.now() + IDLE_LOCK_MS), Date.now() + IDLE_LOCK_MS),
            user: sessionObj.user || null
          }));
        }
      } catch (e) {}
    }

    function getStoredDiscordMemberSession() {
      if (activeMemberSession && activeMemberSession.memberToken) return activeMemberSession;
      try {
        const raw = localStorage.getItem(DISCORD_MEMBER_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.memberToken && typeof parsed.expiresAt === 'number' && parsed.expiresAt > Date.now()) {
            return parsed;
          }
          localStorage.removeItem(DISCORD_MEMBER_SESSION_KEY);
          localStorage.removeItem(VAULT_BOOT_HINT_KEY);
        }
      } catch (e) {}
      try {
        const rawTab = sessionStorage.getItem(TAB_SESSION_KEY);
        if (rawTab) {
          const pTab = JSON.parse(rawTab);
          if (pTab && pTab.mode === 'full' && pTab.memberToken && typeof pTab.expiresAt === 'number' && pTab.expiresAt > Date.now()) {
            return { memberToken: pTab.memberToken, expiresAt: pTab.expiresAt, user: pTab.user || null, tabOnly: true };
          }
        }
      } catch (e) {}
      return null;
    }

    // =========================================================================
    // DAILY 7-MINUTE READING STREAK (Synced Across Devices via Worker v5.5)
    // =========================================================================
    function getClientTzOffsetMin() {
      return -new Date().getTimezoneOffset();
    }

    function formatLocalDayKey(ms) {
      const dt = new Date(ms);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + d;
    }

    function addDaysToLocalKey(dayKey, deltaDays) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ''));
      if (!m) return formatLocalDayKey(Date.now());
      const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + Number(deltaDays || 0));
      return formatLocalDayKey(dt.getTime());
    }

    function getActiveStreakDiscordId() {
      if (vaultMode !== 'full' || !activeMemberSession || !activeMemberSession.user || !activeMemberSession.user.id) return '';
      return String(activeMemberSession.user.id);
    }

    function createEmptyStreakSnapshot() {
      const todayKey = formatLocalDayKey(Date.now());
      const weekDays = [];
      for (let i = 6; i >= 0; i--) {
        weekDays.push({ day: addDaysToLocalKey(todayKey, -i), sec: 0, met: false, isToday: i === 0 });
      }
      return {
        goalSec: STREAK_GOAL_SEC,
        current: 0,
        longest: 0,
        todayKey: todayKey,
        todaySec: 0,
        todayGoalMet: false,
        lastCompletedDay: '',
        totalReadingSec: 0,
        totalDaysMet: 0,
        weekDays: weekDays,
        tzOffsetMin: getClientTzOffsetMin(),
        updatedAt: 0
      };
    }

    function loadStreakCacheForUser(discordId) {
      if (!discordId) return null;
      try {
        const raw = localStorage.getItem(STREAK_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && String(parsed.discordId || '') === String(discordId)) {
            return {
              discordId: String(discordId),
              server: (parsed.server && typeof parsed.server === 'object') ? parsed.server : createEmptyStreakSnapshot(),
              unsentByDay: (parsed.unsentByDay && typeof parsed.unsentByDay === 'object' && !Array.isArray(parsed.unsentByDay)) ? parsed.unsentByDay : {},
              lastSyncedAt: Number(parsed.lastSyncedAt) || 0
            };
          }
        }
      } catch (e) {}
      return {
        discordId: String(discordId),
        server: createEmptyStreakSnapshot(),
        unsentByDay: {},
        lastSyncedAt: 0
      };
    }

    function saveStreakCache() {
      if (!streakActiveState || !streakActiveState.discordId) return;
      try {
        localStorage.setItem(STREAK_CACHE_KEY, JSON.stringify({
          discordId: streakActiveState.discordId,
          server: streakActiveState.server,
          unsentByDay: streakActiveState.unsentByDay,
          lastSyncedAt: streakActiveState.lastSyncedAt || 0
        }));
      } catch (e) {}
    }

    function ensureStreakStateForCurrentUser() {
      const did = getActiveStreakDiscordId();
      if (!did) {
        streakActiveState = null;
        return null;
      }
      if (!streakActiveState || streakActiveState.discordId !== did) {
        streakActiveState = loadStreakCacheForUser(did);
      }
      return streakActiveState;
    }

    function getTotalUnsentStreakSecs(state) {
      const st = state || streakActiveState;
      if (!st || !st.unsentByDay) return 0;
      let total = 0;
      Object.keys(st.unsentByDay).forEach(function(k) {
        total += Math.max(0, Math.round(Number(st.unsentByDay[k]) || 0));
      });
      return total;
    }

    function computeDisplayStreak(state) {
      const todayKey = formatLocalDayKey(Date.now());
      const yesterdayKey = addDaysToLocalKey(todayKey, -1);
      const st = state || ensureStreakStateForCurrentUser();
      const srv = (st && st.server) ? st.server : createEmptyStreakSnapshot();
      const unsentMap = (st && st.unsentByDay) ? st.unsentByDay : {};
      const unsentToday = Math.max(0, Math.round(Number(unsentMap[todayKey]) || 0));

      const baseTodaySec = (srv.todayKey === todayKey) ? Math.max(0, Number(srv.todaySec) || 0) : 0;
      const todaySec = baseTodaySec + unsentToday;
      const todayGoalMet = todaySec >= STREAK_GOAL_SEC;

      let baseCurrent = 0;
      if (srv.lastCompletedDay === todayKey || srv.lastCompletedDay === yesterdayKey) {
        baseCurrent = Math.max(1, Number(srv.current) || 1);
      }
      let current = baseCurrent;
      if (todayGoalMet && srv.lastCompletedDay !== todayKey) {
        current = (srv.lastCompletedDay === yesterdayKey) ? (baseCurrent + 1) : 1;
      }
      const longest = Math.max(Number(srv.longest) || 0, current);
      const totalDaysMet = (Number(srv.totalDaysMet) || 0) + ((todayGoalMet && srv.lastCompletedDay !== todayKey) ? 1 : 0);
      const totalReadingSec = (Number(srv.totalReadingSec) || 0) + getTotalUnsentStreakSecs(st);

      const srvDayMap = {};
      if (Array.isArray(srv.weekDays)) {
        srv.weekDays.forEach(function(item) {
          if (item && item.day) srvDayMap[item.day] = Math.max(0, Number(item.sec) || 0);
        });
      }
      const weekDays = [];
      for (let i = 6; i >= 0; i--) {
        const dk = addDaysToLocalKey(todayKey, -i);
        const sec = (srvDayMap[dk] || 0) + Math.max(0, Math.round(Number(unsentMap[dk]) || 0));
        weekDays.push({
          day: dk,
          sec: sec,
          met: sec >= STREAK_GOAL_SEC,
          isToday: i === 0
        });
      }

      return {
        goalSec: STREAK_GOAL_SEC,
        current: current,
        longest: longest,
        todayKey: todayKey,
        todaySec: todaySec,
        todayGoalMet: todayGoalMet,
        totalDaysMet: totalDaysMet,
        totalReadingSec: totalReadingSec,
        weekDays: weekDays,
        lastSyncedAt: st ? (st.lastSyncedAt || 0) : 0
      };
    }

    function applyServerStreakSnapshot(serverStreak) {
      if (!serverStreak || typeof serverStreak !== 'object') return;
      const st = ensureStreakStateForCurrentUser();
      if (!st) return;
      st.server = serverStreak;
      st.lastSyncedAt = Date.now();
      saveStreakCache();
      updateStreakUi();
    }

    function formatMinSec(sec) {
      const s = Math.max(0, Math.round(Number(sec) || 0));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return m + ':' + String(rem).padStart(2, '0');
    }

    function formatTotalReadDuration(sec) {
      const s = Math.max(0, Math.round(Number(sec) || 0));
      if (s < 60) return s + 's';
      const mins = Math.floor(s / 60);
      if (mins < 60) return mins + 'm';
      const hrs = Math.floor(mins / 60);
      const remM = mins % 60;
      return remM > 0 ? (hrs + 'h ' + remM + 'm') : (hrs + 'h');
    }

    function markStreakInteraction() {
      streakLastInteractionAt = Date.now();
      const rChip = document.getElementById('reader-streak-chip');
      if (rChip) rChip.classList.remove('is-paused');
    }

    function updateStreakUi() {
      const navPill = document.getElementById('nav-streak-pill');
      const navCount = document.getElementById('nav-streak-count');
      const navRing = document.getElementById('nav-streak-ring');
      const rChip = document.getElementById('reader-streak-chip');
      const rText = document.getElementById('reader-streak-text');
      const rRing = document.getElementById('reader-streak-ring');

      const did = getActiveStreakDiscordId();
      if (!did || !vaultUnlocked) {
        if (navPill) navPill.style.display = 'none';
        if (rChip) rChip.style.display = 'none';
        return;
      }

      const d = computeDisplayStreak();
      const pct = Math.min(1, Math.max(0, d.todaySec / STREAK_GOAL_SEC));
      const navOffset = (STREAK_NAV_CIRCUMFERENCE * (1 - pct)).toFixed(2);
      const remainSec = Math.max(0, STREAK_GOAL_SEC - d.todaySec);

      if (navPill) {
        navPill.style.display = 'inline-flex';
        navPill.classList.toggle('is-met', d.todayGoalMet);
        const navTip = d.todayGoalMet
          ? (d.current + '-day reading streak — today’s 7-minute goal complete!')
          : (d.current + '-day streak — ' + formatMinSec(remainSec) + ' left today (' + formatMinSec(d.todaySec) + ' / 7:00)');
        navPill.setAttribute('title', navTip);
        navPill.setAttribute('aria-label', navTip);
      }
      if (navCount) navCount.textContent = String(d.current);
      if (navRing) navRing.setAttribute('stroke-dashoffset', navOffset);

      if (rChip) {
        rChip.style.display = readerIsOpen ? 'inline-flex' : 'none';
        rChip.classList.toggle('is-met', d.todayGoalMet);
        const isIdle = readerIsOpen && streakLastInteractionAt > 0 && (Date.now() - streakLastInteractionAt) >= STREAK_IDLE_PAUSE_MS;
        rChip.classList.toggle('is-paused', isIdle && !d.todayGoalMet);
      }
      if (rText) {
        if (d.todayGoalMet) {
          rText.textContent = window.innerWidth <= 420 ? (d.current + 'd ✓') : (d.current + 'd goal ✓');
        } else {
          rText.textContent = window.innerWidth <= 420 ? formatMinSec(d.todaySec) : (formatMinSec(d.todaySec) + ' / 7m');
        }
      }
      if (rRing) rRing.setAttribute('stroke-dashoffset', navOffset);

      const modal = document.getElementById('mi-streak-modal');
      if (modal && modal.style.display === 'flex') {
        renderStreakModal(d);
      }
    }

    function renderStreakModal(dOverride) {
      const d = dOverride || computeDisplayStreak();
      const hero = document.getElementById('streak-modal-hero');
      const ring = document.getElementById('streak-modal-ring');
      const countEl = document.getElementById('streak-modal-count');
      const kickerEl = document.getElementById('streak-modal-kicker');
      const headEl = document.getElementById('streak-modal-headline');
      const subEl = document.getElementById('streak-modal-sub');
      const todayEl = document.getElementById('streak-modal-today-time');
      const weekEl = document.getElementById('streak-modal-week');
      const bestEl = document.getElementById('streak-stat-best');
      const daysEl = document.getElementById('streak-stat-days');
      const totalEl = document.getElementById('streak-stat-total');
      const syncEl = document.getElementById('streak-modal-sync-status');

      const pct = Math.min(1, Math.max(0, d.todaySec / STREAK_GOAL_SEC));
      if (hero) hero.classList.toggle('is-met', d.todayGoalMet);
      if (ring) ring.setAttribute('stroke-dashoffset', (STREAK_MODAL_CIRCUMFERENCE * (1 - pct)).toFixed(2));
      if (countEl) countEl.textContent = String(d.current);
      if (kickerEl) kickerEl.textContent = d.todayGoalMet ? 'GOAL COMPLETE TODAY' : '7-MINUTE DAILY GOAL';

      const remainSec = Math.max(0, STREAK_GOAL_SEC - d.todaySec);
      if (headEl) {
        headEl.textContent = d.current > 0
          ? (d.current + '-day reading streak')
          : 'Start your streak today';
      }
      if (subEl) {
        if (d.todayGoalMet) {
          subEl.textContent = 'MashaAllah — today’s 7 minutes are locked in and synced to your account.';
        } else if (d.current > 0) {
          subEl.textContent = 'Read ' + formatMinSec(remainSec) + ' more today across any library or playbook to reach Day ' + (d.current + 1) + '.';
        } else {
          subEl.textContent = 'Read any Surah, Hadith book, story, guide, or playbook for 7 minutes a day. Time pauses if idle.';
        }
      }
      if (todayEl) todayEl.textContent = formatMinSec(d.todaySec);
      if (bestEl) bestEl.textContent = d.longest + (d.longest === 1 ? ' day' : ' days');
      if (daysEl) daysEl.textContent = String(d.totalDaysMet);
      if (totalEl) totalEl.textContent = formatTotalReadDuration(d.totalReadingSec);

      if (weekEl) {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        weekEl.textContent = '';
        d.weekDays.forEach(function(item) {
          const cell = document.createElement('div');
          cell.className = 'streak-day-cell' + (item.isToday ? ' is-today' : '') + (item.met ? ' is-met' : (item.sec > 0 ? ' is-partial' : ''));
          const lbl = document.createElement('span');
          lbl.className = 'streak-day-lbl';
          const parts = item.day.split('-');
          const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
          lbl.textContent = item.isToday ? 'Today' : dayNames[dt.getDay()];
          const dot = document.createElement('span');
          dot.className = 'streak-day-dot';
          dot.textContent = item.met ? '✓' : (item.sec >= 60 ? (Math.floor(item.sec / 60) + 'm') : '');
          dot.setAttribute('title', item.day + ': ' + formatMinSec(item.sec) + ' read');
          cell.appendChild(lbl);
          cell.appendChild(dot);
          weekEl.appendChild(cell);
        });
      }

      if (syncEl) {
        const span = syncEl.querySelector('span:last-child');
        const uname = activeMemberSession && activeMemberSession.user && activeMemberSession.user.username
          ? ('@' + activeMemberSession.user.username)
          : 'your account';
        if (span) {
          const unsent = getTotalUnsentStreakSecs();
          if (unsent >= 5) {
            span.textContent = 'Syncing ' + formatMinSec(unsent) + ' to ' + uname + '...';
          } else if (d.lastSyncedAt > 0) {
            span.textContent = 'Synced to ' + uname + ' across all devices';
          } else {
            span.textContent = 'Ready to sync across all devices';
          }
        }
      }
    }

    function openStreakModal() {
      if (!getActiveStreakDiscordId()) return;
      ensureStreakStateForCurrentUser();
      renderStreakModal();
      openModal('mi-streak-modal');
      flushStreakSync('modal_open', true);
    }

    async function manualSyncStreakNow() {
      const btn = document.getElementById('streak-sync-now-btn');
      if (btn) { btn.disabled = true; btn.textContent = 'Syncing...'; }
      try {
        await flushStreakSync('manual', true, true);
        renderStreakModal();
        showToast('Streak synced across devices');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Sync now'; }
      }
    }

    async function flushStreakSync(reason, allowSmallDelta, forceReadIfZero, tokenOverride) {
      const st = ensureStreakStateForCurrentUser();
      const token = tokenOverride || (activeMemberSession && activeMemberSession.memberToken) || '';
      if (!st || !token) return false;
      if (streakSyncInFlight && !tokenOverride) return false;

      // Pick oldest pending day first (so a midnight rollover drains yesterday cleanly!)
      const pendingKeys = Object.keys(st.unsentByDay || {})
        .filter(function(k) { return Math.round(Number(st.unsentByDay[k]) || 0) > 0; })
        .sort();
      const targetDay = pendingKeys.length ? pendingKeys[0] : formatLocalDayKey(Date.now());
      const sendDelta = pendingKeys.length ? Math.min(600, Math.round(Number(st.unsentByDay[targetDay]) || 0)) : 0;

      if (sendDelta === 0 && !forceReadIfZero) return false;
      if (sendDelta > 0 && sendDelta < (allowSmallDelta ? 1 : 10) && !forceReadIfZero) return false;

      const reqId = 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      const isUnload = reason === 'hidden' || reason === 'pagehide' || reason === 'logout';
      if (!tokenOverride) streakSyncInFlight = true;

      try {
        const deviceId = await getOrCreateTrialDeviceId();
        const res = await fetch(getLeadEndpointUrl(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token,
            'X-Device-Id': deviceId
          },
          body: JSON.stringify({
            action: 'streak_sync',
            dayKey: targetDay,
            deltaSec: sendDelta,
            tzOffsetMin: getClientTzOffsetMin(),
            reqId: reqId,
            deviceId: deviceId
          }),
          keepalive: isUnload,
          mode: 'cors'
        });
        const data = await res.json().catch(function() { return null; });
        if (res.ok && data && data.ok && data.streak) {
          if (streakActiveState && streakActiveState.discordId === st.discordId) {
            if (sendDelta > 0) {
              const cur = Math.max(0, Math.round(Number(streakActiveState.unsentByDay[targetDay]) || 0));
              const nextRem = Math.max(0, cur - sendDelta);
              if (nextRem > 0) streakActiveState.unsentByDay[targetDay] = nextRem;
              else delete streakActiveState.unsentByDay[targetDay];
            }
            streakActiveState.server = data.streak;
            streakActiveState.lastSyncedAt = Date.now();
            saveStreakCache();
            updateStreakUi();
          }
          return true;
        }
        return false;
      } catch (e) {
        return false;
      } finally {
        if (!tokenOverride) streakSyncInFlight = false;
      }
    }

    function stopStreakTracker() {
      if (streakTickTimer) {
        clearInterval(streakTickTimer);
        streakTickTimer = null;
      }
    }

    function startStreakTracker() {
      stopStreakTracker();
      ensureStreakStateForCurrentUser();
      streakLastTickDayKey = formatLocalDayKey(Date.now());
      updateStreakUi();
      streakTickTimer = setInterval(function() {
        if (!vaultUnlocked || vaultMode !== 'full' || !getActiveStreakDiscordId()) return;
        const st = ensureStreakStateForCurrentUser();
        if (!st) return;

        const nowMs = Date.now();
        const todayKey = formatLocalDayKey(nowMs);
        if (streakLastTickDayKey && streakLastTickDayKey !== todayKey) {
          streakLastTickDayKey = todayKey;
          flushStreakSync('midnight_roll', true);
          updateStreakUi();
        }

        if (!readerIsOpen || document.visibilityState !== 'visible') return;
        if (streakLastInteractionAt <= 0 || (nowMs - streakLastInteractionAt) >= STREAK_IDLE_PAUSE_MS) {
          updateStreakUi();
          return;
        }

        const before = computeDisplayStreak(st);
        const prevUnsent = Math.max(0, Math.round(Number(st.unsentByDay[todayKey]) || 0));
        st.unsentByDay[todayKey] = prevUnsent + 1;
        const after = computeDisplayStreak(st);

        // Persist locally every 15s so offline/abrupt closes never lose reading seconds
        if ((nowMs - streakLastLocalSaveAt) >= 15000) {
          streakLastLocalSaveAt = nowMs;
          saveStreakCache();
        }

        updateStreakUi();

        if (!before.todayGoalMet && after.todayGoalMet && streakCelebratedDayKey !== todayKey) {
          streakCelebratedDayKey = todayKey;
          saveStreakCache();
          showToast('Daily 7-minute goal complete! ' + after.current + '-day streak!');
          flushStreakSync('goal_met', true);
          return;
        }

        if (getTotalUnsentStreakSecs(st) >= STREAK_SYNC_INTERVAL_SEC) {
          saveStreakCache();
          flushStreakSync('interval', false);
        }
      }, 1000);
    }

    function updateNavMemberPill() {
      const pill = document.getElementById('nav-member-pill');
      const nameEl = document.getElementById('nav-member-name');
      if (!pill || !nameEl) return;
      if (vaultMode === 'full' && activeMemberSession && activeMemberSession.user) {
        const u = activeMemberSession.user;
        nameEl.textContent = u.username ? ('@' + u.username) : (u.displayName || 'Inner Circle');
        pill.style.display = 'inline-flex';
      } else {
        pill.style.display = 'none';
      }
    }

    async function startDiscordSignIn(switchAccount) {
      clearLockNotice();
      closeTrialLeadBar();
      const btn = document.getElementById('discord-signin-btn');
      const lbl = document.getElementById('discord-signin-label');
      const remEl = document.getElementById('remember-pass');
      const remember = remEl ? Boolean(remEl.checked) : true;
      if (btn) btn.disabled = true;
      if (lbl) lbl.textContent = 'Connecting to Discord...';
      try {
        const deviceId = await getOrCreateTrialDeviceId();
        const endpoint = getLeadEndpointUrl().replace(/\/+$/, '');
        const startUrl = endpoint + '/auth/discord/start?remember=' + (remember ? '1' : '0')
          + '&dev=' + encodeURIComponent(deviceId)
          + (switchAccount ? '&switch=1' : '');
        window.location.assign(startUrl);
      } catch (e) {
        if (btn) btn.disabled = false;
        if (lbl) lbl.textContent = 'Continue with Discord';
        showLockNotice('Could not connect to Discord right now. Please try again.', false);
      }
    }

    async function startFreeTrialFromHero() {
      clearLockNotice();
      const remEl = document.getElementById('remember-pass');
      const remember = remEl ? Boolean(remEl.checked) : true;
      const existingLock = await loadPersistentTrialLock();
      if (existingLock && existingLock.emailVerified && existingLock.expiresAt > 0) {
        if (Date.now() >= existingLock.expiresAt) {
          await showTrialExpiredScreen(existingLock.expiresAt);
          return;
        }
        recordTrialReturn();
        await completeTrialUnlock(remember, existingLock.expiresAt);
        checkTrialStatusWithServer();
        return;
      }
      openTrialLeadBar(remember);
    }

    async function handleDiscordOAuthHashCallback() {
      const rawHash = (window.location.hash || '').replace(/^#/, '');
      if (!rawHash || (rawHash.indexOf('discord_ticket=') === -1 && rawHash.indexOf('discord_err=') === -1)) {
        return false;
      }
      const hParams = new URLSearchParams(rawHash);
      const ticket = (hParams.get('discord_ticket') || '').trim();
      const errCode = (hParams.get('discord_err') || '').trim();
      const errUser = (hParams.get('du') || '').trim();

      // Immediately scrub single-use ticket/error from URL hash & browser history
      try {
        if (window.history && history.replaceState) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } catch (e) {}

      if (errCode) {
        showDiscordAuthError(errCode, errUser);
        return true;
      }
      if (!ticket) return false;

      const btn = document.getElementById('discord-signin-btn');
      const lbl = document.getElementById('discord-signin-label');
      if (btn) btn.disabled = true;
      if (lbl) lbl.textContent = 'Verifying Inner Circle role...';

      try {
        const deviceId = await getOrCreateTrialDeviceId();
        const res = await fetch(getLeadEndpointUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'discord_claim_ticket',
            ticket: ticket,
            deviceId: deviceId,
            tzOffsetMin: getClientTzOffsetMin()
          }),
          mode: 'cors'
        });
        const data = await res.json().catch(function() { return null; });
        if (!res.ok || !data || !data.ok || !data.memberToken) {
          showDiscordAuthError((data && data.code) || 'TICKET_EXPIRED', '');
          return true;
        }
        saveDiscordMemberSession({
          memberToken: data.memberToken,
          expiresAt: data.expiresAt || (Date.now() + 30 * 24 * 60 * 60 * 1000),
          user: data.user || null
        }, Boolean(data.remember));
        if (data.streak) applyServerStreakSnapshot(data.streak);

        openHub(true, 'full');
        if (!data.remember) resetIdleLockTimer();
        const greet = (data.user && (data.user.displayName || data.user.username))
          ? ('Welcome, ' + (data.user.displayName || ('@' + data.user.username)) + ' — all ' + (getCatalog().length || 80) + ' playbooks unlocked!')
          : ('Inner Circle unlocked — all ' + (getCatalog().length || 80) + ' playbooks ready!');
        showToast(greet);
        return true;
      } catch (e) {
        showDiscordAuthError('NETWORK_ERROR', '');
        return true;
      } finally {
        if (btn) btn.disabled = false;
        if (lbl) lbl.textContent = 'Continue with Discord';
      }
    }

    async function verifyActiveVaultSession(forceNow) {
      if (!vaultUnlocked || vaultMode !== 'full' || !activeMemberSession || !activeMemberSession.memberToken) return true;
      const now = Date.now();
      if (!forceNow && (now - lastVaultCheckAt) < VAULT_CHECK_MIN_INTERVAL_MS) return true;
      if (vaultCheckInFlight) return vaultCheckInFlight;

      vaultCheckInFlight = (async function() {
        try {
          const deviceId = await getOrCreateTrialDeviceId();
          const res = await fetch(getLeadEndpointUrl(), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + activeMemberSession.memberToken,
              'X-Device-Id': deviceId
            },
            body: JSON.stringify({
              action: 'discord_status',
              deviceId: deviceId,
              tzOffsetMin: getClientTzOffsetMin()
            }),
            mode: 'cors'
          });
          lastVaultCheckAt = Date.now();
          if (res.status === 503 || res.status >= 500) {
            // Transient Cloudflare/Discord outage — never falsely lock an active reading session
            return true;
          }
          const data = await res.json().catch(function() { return null; });
          if (res.ok && data && data.ok && data.status === 'active') {
            let changed = false;
            if (data.memberToken) {
              activeMemberSession.memberToken = data.memberToken;
              changed = true;
            }
            if (data.expiresAt) {
              activeMemberSession.expiresAt = data.expiresAt;
              changed = true;
            }
            if (data.user) {
              activeMemberSession.user = data.user;
              changed = true;
            }
            if (changed) saveDiscordMemberSession(activeMemberSession, vaultSessionPersistent);
            if (data.streak) applyServerStreakSnapshot(data.streak);
            updateNavMemberPill();
            if (getTotalUnsentStreakSecs() >= 10) flushStreakSync('reconnect', false);
            return true;
          }
          const failCode = (data && data.code) || 'SESSION_EXPIRED';
          const prevUser = activeMemberSession && activeMemberSession.user ? activeMemberSession.user.username : '';
          lockVault('Inner Circle session ended', { broadcast: true, skipRemoteLogout: true });
          showDiscordAuthError(failCode, prevUser);
          return false;
        } catch (e) {
          // Transient offline hiccup: keep current tab readable
          return true;
        } finally {
          vaultCheckInFlight = null;
        }
      })();
      return vaultCheckInFlight;
    }

    async function reportMemberActivity(eventType, detail) {
      try {
        if (vaultMode !== 'full') return;
        const sess = getStoredDiscordMemberSession();
        if (!sess || !sess.memberToken) return;
        const info = detail || {};
        const dedupKey = eventType + ':' + (info.guideId || info.section || '');
        if (memberActivitySentSet[dedupKey]) return;
        memberActivitySentSet[dedupKey] = Date.now();
        const deviceId = await getOrCreateTrialDeviceId();
        const endpoint = getLeadEndpointUrl().replace(/\/+$/, '');
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + sess.memberToken,
            'X-Device-Id': deviceId
          },
          body: JSON.stringify({
            action: 'member_activity',
            event: eventType,
            guideId: info.guideId || '',
            title: info.title || '',
            track: info.track || '',
            number: info.number || 0,
            section: info.section || '',
            deviceId: deviceId
          }),
          keepalive: true,
          mode: 'cors'
        }).catch(function() {});
      } catch (e) {}
    }

    async function fetchPaidGuideFromKv(guide) {
      if (decryptedCache[guide.id]) return decryptedCache[guide.id];
      const sess = getStoredDiscordMemberSession();
      if (!sess || !sess.memberToken) throw new Error('SESSION_EXPIRED');

      const deviceId = await getOrCreateTrialDeviceId();
      const endpoint = getLeadEndpointUrl().replace(/\/+$/, '');
      const titleParam = guide && guide.title ? ('?t=' + encodeURIComponent(String(guide.title).slice(0, 90))) : '';
      const res = await fetch(endpoint + '/api/playbook/' + encodeURIComponent(guide.id) + titleParam, {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer ' + sess.memberToken,
          'X-Device-Id': deviceId
        },
        cache: 'no-store',
        mode: 'cors'
      });

      if (res.status === 401 || res.status === 403) {
        const errData = await res.json().catch(function() { return {}; });
        const err = new Error((errData && errData.code) || 'SESSION_EXPIRED');
        err.authCode = (errData && errData.code) || 'SESSION_EXPIRED';
        throw err;
      }
      if (res.status === 429) {
        throw new Error('RATE_LIMITED');
      }
      if (res.status === 503) {
        throw new Error('PLAYBOOKS_UNCONFIGURED');
      }
      if (!res.ok) {
        throw new Error('Could not load playbook (' + res.status + ')');
      }

      const html = await res.text();
      if (!html || html.length < 100) {
        throw new Error('Empty playbook response');
      }
      if (Object.prototype.hasOwnProperty.call(decryptedCache, guide.id)) delete decryptedCache[guide.id];
      decryptedCache[guide.id] = html;
      const dKeys = Object.keys(decryptedCache);
      while (dKeys.length > 10) delete decryptedCache[dKeys.shift()];
      return html;
    }

    function openHub(shouldScrollTop, mode) {
      const targetMode = mode === 'trial' ? 'trial' : (mode === 'full' ? 'full' : (activeMemberSession ? 'full' : 'trial'));
      vaultMode = targetMode;
      vaultUnlocked = true;
      lastVaultCheckAt = Date.now();
      clearLockNotice();

      if (vaultMode === 'full') {
        startVaultHeartbeat();
        startStreakTracker();
        stopTrialCountdownTicker();
      } else {
        stopVaultHeartbeat();
        stopStreakTracker();
        startTrialCountdownTicker();
      }

      const lockScreen = document.getElementById('lock-screen');
      const vaultHub = document.getElementById('vault-hub');
      lockScreen.style.display = 'none';
      lockScreen.hidden = true;
      vaultHub.style.display = 'block';
      vaultHub.hidden = false;

      const joinBtn = document.getElementById('nav-join-btn');
      const lockBtn = document.getElementById('nav-lock-btn');
      const lockBtnLabel = lockBtn ? lockBtn.querySelector('span') : null;
      const trialBanner = document.getElementById('trial-hub-banner');
      const trialBottomBanner = document.getElementById('vault-trial-bottom-banner');
      const fullSupportBanner = document.getElementById('vault-full-support-banner');
      const hubSub = document.getElementById('vault-hub-subtitle');

      const catalog = getCatalog();
      const total = catalog.length || 80;
      const trialCount = getTrialUnlockedGuides().length || 2;
      const lockedTotal = Math.max(0, total - trialCount);

      const lockBtnIconLock = document.getElementById('nav-lock-icon-lock');
      const lockBtnIconExit = document.getElementById('nav-lock-icon-exit');

      if (vaultMode === 'trial') {
        if (joinBtn) joinBtn.style.display = 'inline-flex';
        if (lockBtn) {
          lockBtn.style.display = 'inline-flex';
          lockBtn.setAttribute('aria-label', 'Exit Trial Pass');
          lockBtn.setAttribute('title', 'Exit Trial Pass');
        }
        if (lockBtnIconLock) lockBtnIconLock.style.display = 'none';
        if (lockBtnIconExit) lockBtnIconExit.style.display = 'inline-block';
        if (lockBtnLabel) lockBtnLabel.textContent = 'Exit Trial';
        if (trialBanner) trialBanner.hidden = false;
        if (trialBottomBanner) trialBottomBanner.hidden = false;
        if (fullSupportBanner) fullSupportBanner.hidden = true;
        const unlockedLabels = formatTrialUnlockedLabels();
        const pill = document.getElementById('trial-banner-pill');
        if (pill) pill.textContent = 'Trial Pass Active \u00B7 ' + trialCount + ' of ' + total + ' Playbooks Unlocked';
        const bannerHead = document.getElementById('trial-banner-heading');
        if (bannerHead) bannerHead.textContent = unlockedLabels + ' are unlocked!';
        const bannerDesc = document.getElementById('trial-banner-desc');
        if (bannerDesc) bannerDesc.innerHTML = 'Test the interactive context X-ray and live dialogue simulator on <strong>' + unlockedLabels + '</strong>, then browse all ' + lockedTotal + ' remaining playbooks ready to unlock inside the Inner Circle + <code>#real-life-scenarios</code>.';
        const ctaLbl = document.getElementById('trial-banner-cta-label');
        if (ctaLbl) ctaLbl.textContent = 'Unlock All ' + total + ' Playbooks';
        const btmTitle = document.getElementById('vault-trial-bottom-title');
        if (btmTitle) btmTitle.innerHTML = 'Unlock All ' + total + ' Playbooks + <code>#real-life-scenarios</code>';
        const btmDesc = document.getElementById('vault-trial-bottom-desc');
        if (btmDesc) btmDesc.textContent = 'You just previewed ' + lockedTotal + ' locked Inner Circle playbooks. Upgrade from your Trial Pass to unlock every Muslims Invite & Muslims Refute playbook, all weekly drops, and private live scenario coaching in Discord.';
        const btmCta = document.getElementById('vault-trial-bottom-cta');
        if (btmCta) btmCta.textContent = 'Upgrade to Inner Circle (All ' + total + ')';
        if (hubSub) hubSub.textContent = 'Preview ' + unlockedLabels + ' unlocked now, and explore all ' + total + ' playbooks inside the Inner Circle Vault.';
      } else {
        if (joinBtn) joinBtn.style.display = 'none';
        if (lockBtn) {
          lockBtn.style.display = 'inline-flex';
          lockBtn.setAttribute('aria-label', 'Sign out of Inner Circle Vault');
          lockBtn.setAttribute('title', 'Sign out');
        }
        if (lockBtnIconLock) lockBtnIconLock.style.display = 'none';
        if (lockBtnIconExit) lockBtnIconExit.style.display = 'inline-block';
        if (lockBtnLabel) lockBtnLabel.textContent = 'Sign Out';
        if (trialBanner) trialBanner.hidden = true;
        if (trialBottomBanner) trialBottomBanner.hidden = true;
        if (fullSupportBanner) fullSupportBanner.hidden = false;
        if (hubSub) hubSub.textContent = 'Select a category below to launch private Inner Circle Dawah playbooks, practice live sparring simulators, and verify primary sources. Progress saves automatically on your device.';
      }
      updateNavMemberPill();
      updateStreakUi();
      document.documentElement.removeAttribute('data-vault-boot');

      document.getElementById('tab-lock-closed').style.display = 'none';
      document.getElementById('tab-lock-open').style.display = 'inline-block';

      document.getElementById('count-invite').textContent = catalog.filter(function(g) { return g.track === 'invite'; }).length;
      document.getElementById('count-refute').textContent = catalog.filter(function(g) { return g.track === 'refute'; }).length;

      if (shouldScrollTop) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
      renderGuides(Boolean(shouldScrollTop));
      initKineticReveals(vaultHub);
      updatePageTitle();
    }

    function lockVault(customToastMsg, opts) {
      const options = opts || {};
      const shouldBroadcast = options.broadcast !== false;
      const wasTrial = vaultMode === 'trial';
      const prevMemberToken = (activeMemberSession && activeMemberSession.memberToken) || '';

      if (!options.skipRemoteLogout && vaultMode === 'full' && prevMemberToken) {
        let logoutStreak = null;
        if (streakActiveState && streakActiveState.unsentByDay) {
          const lKeys = Object.keys(streakActiveState.unsentByDay).filter(function(k) { return Math.round(Number(streakActiveState.unsentByDay[k]) || 0) >= 5; }).sort();
          if (lKeys.length) {
            const dk = lKeys[lKeys.length - 1];
            const dSec = Math.min(600, Math.round(Number(streakActiveState.unsentByDay[dk]) || 0));
            logoutStreak = { dayKey: dk, deltaSec: dSec, tzOffsetMin: getClientTzOffsetMin(), reqId: 'lo_' + Date.now().toString(36) };
            delete streakActiveState.unsentByDay[dk];
            saveStreakCache();
          }
        }
        try {
          fetch(getLeadEndpointUrl(), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + prevMemberToken
            },
            body: JSON.stringify({ action: 'discord_logout', streak: logoutStreak || undefined }),
            keepalive: true,
            mode: 'cors'
          }).catch(function() {});
        } catch (e) {}
      }

      vaultUnlocked = false;
      vaultMode = 'locked';
      activeMemberSession = null;
      vaultSessionPersistent = false;
      vaultSubFilter = 'all';
      clearIdleLockTimer();
      stopVaultHeartbeat();
      stopStreakTracker();
      streakActiveState = null;
      streakCelebratedDayKey = '';
      stopTrialCountdownTicker();
      try {
        sessionStorage.removeItem(TAB_SESSION_KEY);
        localStorage.removeItem(LEGACY_PASS_KEY);
        sessionStorage.removeItem(LEGACY_PASS_KEY);
        localStorage.removeItem(TRIAL_SESSION_KEY);
        localStorage.removeItem(VAULT_BOOT_HINT_KEY);
        localStorage.removeItem(VAULT_PERSIST_KEY);
        localStorage.removeItem(DISCORD_MEMBER_SESSION_KEY);
      } catch (e) {}
      document.documentElement.removeAttribute('data-vault-boot');
      for (const k in decryptedCache) delete decryptedCache[k];

      if (shouldBroadcast) {
        broadcastVaultLock(options.lockNotice || '');
      }

      if (readerIsOpen) {
        closeReader(true);
      }

      const lockScreen = document.getElementById('lock-screen');
      const vaultHub = document.getElementById('vault-hub');
      const trialBanner = document.getElementById('trial-hub-banner');
      const trialBottomBanner = document.getElementById('vault-trial-bottom-banner');
      const fullSupportBanner = document.getElementById('vault-full-support-banner');
      if (trialBanner) trialBanner.hidden = true;
      if (trialBottomBanner) trialBottomBanner.hidden = true;
      if (fullSupportBanner) fullSupportBanner.hidden = false;
      const bmcFabReset = document.querySelector('#bmc-floating-fab span');
      if (bmcFabReset) bmcFabReset.textContent = 'Support';
      vaultHub.style.display = 'none';
      vaultHub.hidden = true;
      lockScreen.style.display = 'block';
      lockScreen.hidden = false;

      if (options.lockNotice) {
        showLockNotice(options.lockNotice, true);
      }

      closeModal('mi-streak-modal');
      updateNavMemberPill();
      updateStreakUi();
      const lockBtn = document.getElementById('nav-lock-btn');
      const lockBtnLabel = lockBtn ? lockBtn.querySelector('span') : null;
      if (lockBtnLabel) lockBtnLabel.textContent = 'Sign Out';
      document.getElementById('nav-join-btn').style.display = 'inline-flex';
      if (lockBtn) lockBtn.style.display = 'none';
      document.getElementById('tab-lock-closed').style.display = 'inline-block';
      document.getElementById('tab-lock-open').style.display = 'none';
      syncVaultSubFilterButtons();
      switchSection('home');
      showToast(customToastMsg || (wasTrial ? 'Trial session closed' : 'Signed out of Inner Circle'));
    }

    function syncVaultSubFilterButtons() {
      const bmBtn = document.getElementById('tab-vault-bookmarked');
      const prBtn = document.getElementById('tab-vault-progress');
      if (bmBtn) {
        const a = vaultSubFilter === 'bookmarked';
        bmBtn.classList.toggle('active', a);
        bmBtn.setAttribute('aria-pressed', a ? 'true' : 'false');
      }
      if (prBtn) {
        const b = vaultSubFilter === 'progress';
        prBtn.classList.toggle('active', b);
        prBtn.setAttribute('aria-pressed', b ? 'true' : 'false');
      }
    }

    function setTrackFilter(track) {
      activeTrack = track;
      vaultSubFilter = 'all'; // Never carry sticky empty sub-filter across tracks
      syncVaultSubFilterButtons();
      ['invite', 'refute'].forEach(function(t) {
        const b = document.getElementById('tab-' + t);
        if (b) {
          b.classList.toggle('active', t === track);
          b.setAttribute('aria-pressed', t === track ? 'true' : 'false');
        }
      });
      const heading = document.getElementById('active-track-heading');
      if (heading) {
        heading.textContent = track === 'invite' ? 'Muslims Invite Notebooks' : 'Muslims Refute Notebooks';
      }
      renderGuides(true);
    }

    function toggleVaultSubFilter(kind) {
      vaultSubFilter = vaultSubFilter === kind ? 'all' : kind;
      syncVaultSubFilterButtons();
      renderGuides(true);
    }

    function setViewMode(mode) {
      activeView = mode === 'list' ? 'list' : 'grid';
      try { localStorage.setItem(VIEW_STORAGE_KEY, activeView); } catch (e) {}
      const gb = document.getElementById('view-grid-btn');
      const lb = document.getElementById('view-list-btn');
      gb.classList.toggle('active', activeView === 'grid');
      lb.classList.toggle('active', activeView === 'list');
      gb.setAttribute('aria-pressed', activeView === 'grid' ? 'true' : 'false');
      lb.setAttribute('aria-pressed', activeView === 'list' ? 'true' : 'false');
      renderGuides(true);
    }

    function normalizeSearchText(str) {
      return String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, '');
    }

    function matchesQuery(g, query) {
      if (!query) return true;
      const hay = ((g.title || '') + ' ' + (g.subtitle || '') + ' ' + (g.topic || '')).toLowerCase();
      if (hay.indexOf(query) !== -1) return true;
      const nq = normalizeSearchText(query);
      return Boolean(nq && normalizeSearchText(hay).indexOf(nq) !== -1);
    }

    function toggleHubSort() {
      hubSortOrder = hubSortOrder === 'asc' ? 'desc' : 'asc';
      const lbl = document.getElementById('hub-sort-label');
      if (lbl) lbl.textContent = hubSortOrder === 'asc' ? 'Order: #01 \u2192 #99' : 'Newest first';
      renderGuides(true);
    }

    function isGuideInLatestBatch(guide) {
      if (!guide) return false;
      const catalog = getCatalog();
      const hasExplicit = catalog.some(function(g) { return Boolean(g && g.isNew); });
      if (hasExplicit) return Boolean(guide.isNew);
      const trackGuides = catalog.filter(function(g) { return g && g.track === guide.track; });
      const maxNum = trackGuides.reduce(function(acc, g) {
        const n = parseInt(g.number, 10) || 0;
        return n > acc ? n : acc;
      }, 0);
      return (parseInt(guide.number, 10) || 0) === maxNum && maxNum > 0;
    }

    function renderGuides(animateStage) {
      const stage = document.getElementById('guides-stage');
      if (!stage) return;
      const query = (document.getElementById('hub-search').value || '').trim().toLowerCase();
      const sortOrder = hubSortOrder;
      const catalog = getCatalog();
      const bmVault = loadBookmarks().vault;

      const trackBookmarkedCount = catalog.filter(function(g) {
        return g.track === activeTrack && bmVault.indexOf(g.id) !== -1;
      }).length;
      const trackProgressCount = catalog.filter(function(g) {
        return g.track === activeTrack && hasSavedProgress(g.id);
      }).length;

      document.getElementById('count-vault-bookmarked').textContent = trackBookmarkedCount;
      document.getElementById('count-vault-progress').textContent = trackProgressCount;

      const filtered = catalog.filter(function(g) {
        if (g.track !== activeTrack) return false;
        if (vaultSubFilter === 'bookmarked' && bmVault.indexOf(g.id) === -1) return false;
        if (vaultSubFilter === 'progress' && !hasSavedProgress(g.id)) return false;
        return matchesQuery(g, query);
      });

      filtered.sort(function(a, b) {
        if (vaultMode === 'trial') {
          const uA = isGuideUnlockedInCurrentMode(a) ? 0 : 1;
          const uB = isGuideUnlockedInCurrentMode(b) ? 0 : 1;
          if (uA !== uB) return uA - uB;
        }
        const numA = parseInt(a.number, 10) || 0;
        const numB = parseInt(b.number, 10) || 0;
        return sortOrder === 'desc' ? numB - numA : numA - numB;
      });

      if (filtered.length === 0) {
        if (vaultSubFilter !== 'all' && !query) {
          const isBm = vaultSubFilter === 'bookmarked';
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">' + (isBm ? 'No bookmarked guides in this category yet' : 'No guides in progress in this category yet') + '</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">' + (isBm ? 'Tap the bookmark icon on any guide card to pin it here.' : 'Open any notebook and start a drill or simulator—your progress will appear here automatically.') + '</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="toggleVaultSubFilter(\'' + vaultSubFilter + '\')"><span>Show All Guides</span>' + SVG_ARROW + '</button>' +
            '</div>';
          return;
        }

        const otherTrack = activeTrack === 'invite' ? 'refute' : 'invite';
        const otherLabel = otherTrack === 'invite' ? 'Muslims Invite' : 'Muslims Refute';
        const otherMatches = query
          ? catalog.filter(function(g) { return g.track === otherTrack && matchesQuery(g, query); }).length
          : 0;

        if (otherMatches > 0) {
          stage.innerHTML =
            '<div class="empty-search-box">' +
              '<div>' +
                '<strong style="display:block; margin-bottom:0.2rem;">No matches in this category</strong>' +
                '<span style="color:var(--ink-muted); font-size:0.9rem;">Found ' + otherMatches + ' matching notebook(s) inside <strong>' + otherLabel + '</strong>.</span>' +
              '</div>' +
              '<button type="button" class="pill-btn pill-primary" onclick="setTrackFilter(\'' + otherTrack + '\')"><span>View in ' + otherLabel + '</span>' + SVG_ARROW + '</button>' +
            '</div>';
        } else {
          stage.innerHTML = '<p style="color:var(--ink-muted); padding:2rem 0;">No notebooks match your search.</p>';
        }
        return;
      }

      if (activeView === 'list') {
        const rows = filtered.map(function(g, idx) {
          const tintCls = 'tint-' + (idx % 4);
          const paddedNum = String(g.number).padStart(2, '0');
          const started = hasSavedProgress(g.id);
          const bookmarked = bmVault.indexOf(g.id) !== -1;
          const unlocked = isGuideUnlockedInCurrentMode(g);
          const isTrialLocked = vaultMode === 'trial' && !unlocked;
          const isNewGuide = isGuideInLatestBatch(g);
          const topicLabel = g.topic || (g.track === 'refute' ? 'Dialogue Defense' : 'Dawah Framework');
          const readTimeLabel = g.readTime || '8 min';
          const rowAction = isTrialLocked ? ('openTrialUpgradeModal(\'' + g.id + '\')') : ('launchGuide(\'' + g.id + '\')');

          return (
            '<tr class="clickable-row' + (isTrialLocked ? ' is-trial-locked-row' : '') + '" onclick="' + rowAction + '">' +
              '<td>' +
                '<div class="list-title-cell">' +
                  '<div>' +
                    '<span class="list-title-main">' + g.title + (isNewGuide ? ' <span class="nb-new-badge" style="margin-left:0.35rem; vertical-align:middle;"><span class="sec-live-dot" aria-hidden="true"></span><span>New</span></span>' : '') + '</span>' +
                    '<span class="list-title-sub">' + g.subtitle + '</span>' +
                  '</div>' +
                '</div>' +
              '</td>' +
              '<td style="white-space:nowrap;">' +
                '<span class="nb-topic-pill">' + topicLabel + '</span>' +
                '<div style="display:flex; align-items:center; gap:0.4rem; margin-top:0.3rem; font-size:0.75rem; color:var(--ink-muted);">' +
                  '<span>Guide #' + paddedNum + '</span><span>&middot;</span><span class="nb-read-time">' + SVG_CLOCK + '<span>' + readTimeLabel + '</span></span>' +
                '</div>' +
              '</td>' +
              '<td style="white-space:nowrap;">' +
                (isTrialLocked
                  ? '<span class="trial-lock-pill">' + SVG_LOCK + '<span>Inner Circle</span></span>'
                  : (vaultMode === 'trial'
                      ? '<span class="trial-unlocked-badge">Trial Unlocked</span>'
                      : (started ? '<span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '<span style="color:var(--ink-muted); font-size:0.82rem;">Ready</span>'))) +
              '</td>' +
              '<td style="white-space:nowrap; text-align:right;">' +
                '<button type="button" class="nb-bookmark-btn" style="margin-right:0.45rem; vertical-align:middle;" aria-label="Bookmark ' + g.title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'vault\', \'' + g.id + '\', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                (g.reelUrl ? '<a href="' + g.reelUrl + '" target="_blank" rel="noopener" class="nb-reel-pill" data-guide-id="' + g.id + '" onclick="event.stopPropagation();" style="margin-right:0.5rem;"><span>Reel</span>' + SVG_EXT + '</a>' : '') +
                (isTrialLocked
                  ? '<button type="button" class="pill-btn pill-outline" style="height:38px; padding:0 0.9rem; font-size:0.82rem;" onclick="event.stopPropagation(); openTrialUpgradeModal(\'' + g.id + '\')">' + SVG_LOCK + '<span>Unlock</span></button>'
                  : '<button type="button" class="pill-btn pill-primary" style="height:38px; padding:0 0.95rem; font-size:0.82rem;" onclick="event.stopPropagation(); launchGuide(\'' + g.id + '\', this)"><span>Open</span></button>') +
              '</td>' +
            '</tr>'
          );
        }).join('');

        stage.innerHTML =
          '<div class="notebook-list-wrap' + (animateStage ? ' mi-stage-in' : '') + '">' +
            '<table class="notebook-table">' +
              '<thead><tr><th>Title</th><th>Topic &amp; Time</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>';
        return;
      }

      const cards = filtered.map(function(g, idx) {
        const tintCls = 'tint-' + (idx % 4);
        const paddedNum = String(g.number).padStart(2, '0');
        const started = hasSavedProgress(g.id);
        const bookmarked = bmVault.indexOf(g.id) !== -1;
        const unlocked = isGuideUnlockedInCurrentMode(g);
        const isTrialLocked = vaultMode === 'trial' && !unlocked;
        const isTrialUnlocked = vaultMode === 'trial' && unlocked;
        const isNewGuide = isGuideInLatestBatch(g);
        const topicLabel = g.topic || (g.track === 'refute' ? 'Dialogue Defense' : 'Dawah Framework');
        const readTimeLabel = g.readTime || '8 min';
        const cardCls = tintCls + (isTrialLocked ? ' is-trial-locked' : (isTrialUnlocked ? ' is-trial-unlocked' : ''));
        const cardAction = isTrialLocked ? ('openTrialUpgradeModal(\'' + g.id + '\')') : ('launchGuide(\'' + g.id + '\')');

        return (
          '<article class="notebook-card ' + cardCls + '">' +
            '<div>' +
              '<div class="nb-card-top">' +
                '<div class="nb-top-left">' +
                  '<span class="nb-topic-pill">' + topicLabel + '</span>' +
                  (isNewGuide ? '<span class="nb-new-badge"><span class="sec-live-dot" aria-hidden="true"></span><span>New</span></span>' : '') +
                '</div>' +
                '<div class="nb-top-right">' +
                  (g.reelUrl ? '<a href="' + g.reelUrl + '" target="_blank" rel="noopener" class="nb-reel-pill" data-guide-id="' + g.id + '" style="white-space:nowrap;" onclick="event.stopPropagation();"><span>Reel</span>' + SVG_EXT + '</a>' : '') +
                  '<button type="button" class="nb-bookmark-btn" aria-label="Bookmark ' + g.title.replace(/"/g, '&quot;') + '" aria-pressed="' + (bookmarked ? 'true' : 'false') + '" onclick="toggleBookmark(\'vault\', \'' + g.id + '\', event)">' + (bookmarked ? SVG_BM_ON : SVG_BM_OFF) + '</button>' +
                '</div>' +
              '</div>' +
              '<h3 class="nb-title"><button type="button" class="nb-title-trigger" onclick="' + cardAction + '">' + g.title + '</button></h3>' +
              '<p class="nb-desc">' + g.subtitle + '</p>' +
            '</div>' +
            '<div class="nb-footer">' +
              '<div class="nb-meta-left">' +
                '<span>Guide #' + paddedNum + '</span>' +
                '<span>&middot;</span>' +
                '<span class="nb-read-time">' + SVG_CLOCK + '<span>' + readTimeLabel + '</span></span>' +
                (isTrialUnlocked ? '<span>&middot;</span><span class="trial-unlocked-badge">Trial Unlocked</span>' : '') +
                (started ? '<span>&middot;</span><span class="nb-saved-pill">' + SVG_CHECK + '<span>In Progress</span></span>' : '') +
              '</div>' +
              (isTrialLocked
                ? '<span class="trial-lock-pill" aria-hidden="true">' + SVG_LOCK + '<span>Inner Circle</span></span>'
                : '<span class="nb-open-text" aria-hidden="true"><span>Open</span>' + SVG_ARROW + '</span>') +
            '</div>' +
          '</article>'
        );
      }).join('');

      stage.innerHTML = '<div class="notebook-grid' + (animateStage ? ' mi-stage-in' : '') + '">' + cards + '</div>';
    }

    function buildTrialEndCtaHtml(guide) {
      const catalog = getCatalog();
      const total = catalog.length || 80;
      const lockedTotal = Math.max(0, total - (getTrialUnlockedGuides().length || 2));
      const other = getTrialUnlockedGuides().find(function(g) { return g.id !== guide.id; });
      const otherTrackLabel = other ? (other.track === 'refute' ? 'Muslims Refute' : 'Muslims Invite') : '';
      const otherBtnHtml = other
        ? '<button type="button" class="mi-te-btn mi-te-btn-tonal" onclick="window.parent.postMessage({type:\'mi-open-other-trial\',guideId:\'' + other.id + '\'},\'*\')">Try Unlocked #' + other.number + ' (' + otherTrackLabel + ') &rarr;</button>'
        : '';
      return (
        '<style>' +
        '#mi-trial-end-cta{max-width:780px;margin:3rem auto 2.5rem;padding:1.75rem 1.85rem;border-radius:20px;background:#FAF5EC;border:1.5px solid #DFCEB4;color:#231F20;font-family:\'Plus Jakarta Sans\',-apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 12px 32px rgba(35,31,32,.07);}' +
        'html[data-theme="dark"] #mi-trial-end-cta,body.mi-dark #mi-trial-end-cta{background:#202D4F;border-color:#3A4D7A;color:#F5EFE6;box-shadow:0 14px 36px rgba(6,11,24,.45);}' +
        '.mi-te-pill{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase;padding:.24rem .72rem;border-radius:999px;background:#EFE4D5;color:#6E4B19;border:1px solid #DFCEB4;margin-bottom:.7rem;}' +
        'html[data-theme="dark"] .mi-te-pill,body.mi-dark .mi-te-pill{background:#2B3C66;color:#F0C165;border-color:#42568A;}' +
        '#mi-trial-end-cta h3{font-family:\'Cormorant Garamond\',Georgia,serif;font-size:1.72rem;font-weight:700;line-height:1.15;margin:0 0 .5rem;color:inherit;}' +
        '#mi-trial-end-cta p{font-size:.93rem;line-height:1.58;margin:0 0 1.2rem;color:#463E36;}' +
        'html[data-theme="dark"] #mi-trial-end-cta p,body.mi-dark #mi-trial-end-cta p{color:#D4D9E6;}' +
        '#mi-trial-end-cta code{font-family:\'Plus Jakarta Sans\',sans-serif;font-weight:700;font-size:.84em;padding:.08rem .42rem;border-radius:6px;background:#EFE4D5;color:#231F20;border:1px solid #C5B08F;white-space:nowrap;}' +
        'html[data-theme="dark"] #mi-trial-end-cta code,body.mi-dark #mi-trial-end-cta code{background:#27365C;color:#F5EFE6;border-color:#4C5E8C;}' +
        '.mi-te-actions{display:flex;flex-wrap:wrap;gap:.65rem;align-items:center;}' +
        '.mi-te-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:42px;padding:.55rem 1.15rem;border-radius:999px;font-family:\'Plus Jakarta Sans\',sans-serif;font-size:.85rem;font-weight:700;text-align:center;text-decoration:none;cursor:pointer;border:1px solid transparent;transition:transform 140ms ease,filter 140ms ease;}' +
        '.mi-te-btn:hover{transform:translateY(-1px);filter:brightness(1.04);}' +
        '.mi-te-btn-primary{background:#182642;color:#FAF5EC;}' +
        'html[data-theme="dark"] .mi-te-btn-primary,body.mi-dark .mi-te-btn-primary{background:#F0C165;color:#142038;}' +
        '.mi-te-btn-tonal{background:#EFE4D5;color:#231F20;border-color:#DFCEB4;}' +
        'html[data-theme="dark"] .mi-te-btn-tonal,body.mi-dark .mi-te-btn-tonal{background:#2A3B63;color:#F5EFE6;border-color:#44588A;}' +
        '.mi-te-btn-outline{background:transparent;color:#463E36;border-color:#C5B08F;}' +
        'html[data-theme="dark"] .mi-te-btn-outline,body.mi-dark .mi-te-btn-outline{color:#D4D9E6;border-color:#4C5E8C;}' +
        '@media(max-width:560px){#mi-trial-end-cta{margin:2rem 1rem 2rem;padding:1.35rem 1.2rem;}.mi-te-actions{flex-direction:column;align-items:stretch;}.mi-te-btn{width:100%;}}' +
        '</style>' +
        '<section id="mi-trial-end-cta" aria-label="Trial Pass Next Steps">' +
          '<span class="mi-te-pill">Trial Pass Active &middot; 2 of ' + total + ' Playbooks Unlocked</span>' +
          '<h3>Finished Playbook #' + guide.number + '? Keep Your Momentum.</h3>' +
          '<p>' + (other ? ('Test Playbook #' + other.number + ' on the <strong>' + otherTrackLabel + '</strong> track next&mdash;or ') : '') + 'upgrade to the Inner Circle to unlock all <strong>' + total + ' interactive Dawah playbooks</strong>, every weekly drop, and private live debate breakdowns inside <code>#real-life-scenarios</code> on Discord.</p>' +
          '<div class="mi-te-actions">' +
            '<a href="https://buymeacoffee.com/muslims.invite/membership" target="_blank" rel="noopener" class="mi-te-btn mi-te-btn-primary" onclick="window.parent.postMessage({type:\'mi-trial-upgrade-clicked\',source:\'End of Playbook (' + guide.id + ')\'},\'*\')">Unlock All ' + total + ' + #real-life-scenarios</a>' +
            otherBtnHtml +
            '<button type="button" class="mi-te-btn mi-te-btn-outline" onclick="window.parent.postMessage({type:\'mi-close-reader\'},\'*\')">Browse All ' + lockedTotal + ' Locked Titles</button>' +
          '</div>' +
        '</section>'
      );
    }

    async function launchGuide(guideId, btnEl) {
      const guide = getCatalog().find(function(g) { return g.id === guideId; });
      if (!guide) return;

      if (vaultMode === 'trial') {
        if (!isGuideUnlockedInCurrentMode(guide)) {
          openTrialUpgradeModal(guide.id);
          return;
        }
        const launchId = ++activeReaderLaunchId;
        const origHtml = btnEl ? btnEl.innerHTML : '';
        if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }
        recordTrialSampleOpen(guide);
        try {
          const rawHtml = await fetchChapterHtml(guide.sampleFile, launchId);
          if (!rawHtml || launchId !== activeReaderLaunchId) return;
          const trialEndHtml = buildTrialEndCtaHtml(guide);
          const trialDocHtml = /<\/body>/i.test(rawHtml)
            ? rawHtml.replace(/<\/body>/i, trialEndHtml + '</body>')
            : (rawHtml + trialEndHtml);
          const reelBtn = document.getElementById('btn-sample-reel');
          if (reelBtn && guide.reelUrl) {
            reelBtn.setAttribute('href', guide.reelUrl);
            reelBtn.setAttribute('data-guide-id', guide.id);
            reelBtn.setAttribute('aria-label', 'Watch ' + guide.title + ' Instagram Reel');
          }
          const total = getCatalog().length || 80;
          const tCount = getTrialUnlockedGuides().length || 2;
          const fullTitle = '#' + guide.number + ' \u00B7 ' + guide.title;
          const activeLead = getStoredTrialLead();
          const trialPillTxt = (activeLead && activeLead.expiresAt)
            ? ('Trial \u00B7 ' + formatTrialTimeRemaining(activeLead.expiresAt).shortText)
            : ('Trial Pass (' + tCount + '/' + total + ')');
          openInReader(
            trialDocHtml,
            guide.id,
            fullTitle + ' (Trial Pass)',
            fullTitle,
            trialPillTxt,
            null,
            { scope: 'vault', id: guide.id, label: fullTitle, reelUrl: guide.reelUrl || '' },
            true
          );
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          showToast(err && err.message ? err.message : 'Could not load trial playbook');
        } finally {
          if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
        }
        return;
      }

      const launchId = ++activeReaderLaunchId;
      const origHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening...'; }

      try {
        const rawHtml = await fetchPaidGuideFromKv(guide);
        if (launchId !== activeReaderLaunchId) return;
        const fullTitle = '#' + guide.number + ' \u00B7 ' + guide.title;
        openInReader(rawHtml, guide.id, fullTitle, fullTitle, 'Inner Circle \u00B7 Verified', null, {
          scope: 'vault',
          id: guide.id,
          label: fullTitle,
          reelUrl: guide.reelUrl || ''
        }, false);
      } catch (err) {
        if (launchId !== activeReaderLaunchId) return;
        const code = (err && (err.authCode || err.message)) || '';
        if (code === 'ROLE_REMOVED' || code === 'NOT_IN_SERVER' || code === 'DEVICE_EVICTED' || code === 'REVOKED' || code === 'SESSION_EXPIRED' || code === 'DEVICE_MISMATCH') {
          const prevUser = activeMemberSession && activeMemberSession.user ? activeMemberSession.user.username : '';
          lockVault('Inner Circle session ended', { broadcast: true, skipRemoteLogout: true });
          showDiscordAuthError(code, prevUser);
        } else if (code === 'RATE_LIMITED') {
          showToast('Opening playbooks too quickly — please pause a few minutes');
        } else if (code === 'PLAYBOOKS_UNCONFIGURED') {
          showToast('Playbook storage is finishing setup — please try again shortly');
        } else {
          showToast('Could not load this playbook — check your connection and try again');
        }
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origHtml; }
      }
    }

    /* ---------- INIT & URL ROUTING ---------- */
    window.addEventListener('DOMContentLoaded', async function() {
      const bootSavedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const bootPrefDark = !bootSavedTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(bootSavedTheme || (bootPrefDark ? 'dark' : 'light'));
      renderHomeResumeStrip();
      setupCrossTabVaultSync();

      // Scrub any legacy monthly passcode / client key storage from older versions immediately
      try {
        localStorage.removeItem(LEGACY_PASS_KEY);
        sessionStorage.removeItem(LEGACY_PASS_KEY);
        localStorage.removeItem(VAULT_PERSIST_KEY);
      } catch (e) {}

      ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function(ev) {
        window.addEventListener(ev, function() {
          resetIdleLockTimer();
          if (readerIsOpen) markStreakInteraction();
        }, { passive: true });
      });

      document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'hidden') {
          saveStreakCache();
          flushStreakSync('hidden', false);
        } else if (document.visibilityState === 'visible' && vaultUnlocked && vaultMode === 'full') {
          verifyActiveVaultSession(false);
          updateStreakUi();
        }
      });
      window.addEventListener('pagehide', function() {
        saveStreakCache();
        flushStreakSync('pagehide', false);
      });
      window.addEventListener('online', function() {
        if (vaultUnlocked && vaultMode === 'full' && getTotalUnsentStreakSecs() >= 1) {
          flushStreakSync('online', true);
        }
      });
      window.addEventListener('focus', function() {
        if (vaultUnlocked && vaultMode === 'full') verifyActiveVaultSession(false);
      });
      window.addEventListener('hashchange', function() {
        handleDiscordOAuthHashCallback();
      });
      // Reset Discord button if browser restores lock screen via Back-Forward Cache (BFCache)
      window.addEventListener('pageshow', function() {
        const dBtn = document.getElementById('discord-signin-btn');
        const dLbl = document.getElementById('discord-signin-label');
        if (dBtn) dBtn.disabled = false;
        if (dLbl) dLbl.textContent = 'Continue with Discord';
      });

      const ua = navigator.userAgent || '';
      const isInApp = /Instagram|FBAN|FBAV|TikTok|Snapchat|musical_ly|BytedanceWebview/i.test(ua);
      const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isInApp) {
        const wvTip = document.getElementById('discord-webview-tip');
        if (wvTip) wvTip.hidden = false;
      }
      if (!isAlreadyStandalone() && !isInstallDismissed() && (isIOS || isInApp)) {
        const installBtn = document.getElementById('btn-install-app');
        if (installBtn) installBtn.style.display = 'inline-flex';
      }

      const savedView = localStorage.getItem(VIEW_STORAGE_KEY) || 'grid';
      activeView = savedView === 'list' ? 'list' : 'grid';
      document.getElementById('view-grid-btn').classList.toggle('active', activeView === 'grid');
      document.getElementById('view-list-btn').classList.toggle('active', activeView === 'list');
      document.getElementById('view-grid-btn').setAttribute('aria-pressed', activeView === 'grid' ? 'true' : 'false');
      document.getElementById('view-list-btn').setAttribute('aria-pressed', activeView === 'list' ? 'true' : 'false');

      const catalog = getCatalog();
      if (catalog.length > 0) {
        const lockBadge = document.getElementById('lock-guide-count');
        if (lockBadge) lockBadge.textContent = catalog.length + ' Interactive Playbooks \u00B7 Invite & Refute';
        const heroCtaLabel = document.getElementById('hero-cta-playbook-count');
        if (heroCtaLabel) heroCtaLabel.textContent = 'Join Inner Circle (All ' + catalog.length + ' Playbooks)';
        const sampleUnlockLabel = document.getElementById('btn-sample-unlock-label');
        if (sampleUnlockLabel) sampleUnlockLabel.textContent = 'Unlock All ' + catalog.length;
        const invCnt = catalog.filter(function(g) { return g.track === 'invite'; }).length;
        const refCnt = catalog.filter(function(g) { return g.track === 'refute'; }).length;
        document.querySelectorAll('[data-mi-total-playbooks]').forEach(function(el) { el.textContent = String(catalog.length); });
        const featInv = document.getElementById('ic-feature-invite-count');
        if (featInv) featInv.textContent = invCnt + ' Muslims Invite';
        const featRef = document.getElementById('ic-feature-refute-count');
        if (featRef) featRef.textContent = refCnt + ' Muslims Refute';
        const omniTotal = getIntroChapters().length + getSurahs().length + getRiyadBooks().length + getAllStories().length + getSeerahChapters().length + getDivineChapters().length + getHisnGuides().length;
        const omniBtn = document.getElementById('btn-omnibox-open');
        if (omniBtn) omniBtn.setAttribute('aria-label', 'Search all ' + omniTotal + ' chapters and ' + catalog.length + ' playbooks');
        const omniLbl = document.getElementById('omnibox-label');
        if (omniLbl) omniLbl.textContent = 'Search all ' + omniTotal + ' chapters and ' + catalog.length + ' playbooks';
        const omniInp = document.getElementById('mi-omnibox-input');
        if (omniInp) omniInp.setAttribute('placeholder', 'Search all ' + omniTotal + ' free chapters & ' + catalog.length + ' playbooks (e.g. Kahf, Fitrah, Badr, Trinity)...');
      }

      // Lazy DOM rendering: set initial Quran filter state without building ~5,000 hidden cards at boot
      const liveSurahs = getSurahs().filter(function(s) { return isSurahLive(s[0]); }).length;
      quranFilter = liveSurahs >= 114 ? 'all' : 'live';
      const navRail = document.querySelector('.section-nav-bar');
      if (navRail) {
        navRail.addEventListener('scroll', syncNavRailFade, { passive: true });
      }
      window.addEventListener('resize', syncNavRailFade, { passive: true });
      window.addEventListener('load', syncNavRailFade);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncNavRailFade).catch(function() {});
      }
      syncNavRailFade();

      // 1. Handle Discord OAuth2 callback (#discord_ticket=... or #discord_err=...) FIRST
      const handledDiscordCallback = await handleDiscordOAuthHashCallback();

      // 2. Otherwise restore persistent Discord member session, same-tab session, or active 7-day Trial session
      if (!handledDiscordCallback && catalog.length > 0) {
        const storedMember = getStoredDiscordMemberSession();
        if (storedMember && storedMember.memberToken) {
          activeMemberSession = storedMember;
          vaultMode = 'full';
          vaultSessionPersistent = !storedMember.tabOnly;
          openHub(false, 'full');
          if (storedMember.tabOnly) resetIdleLockTimer();
          verifyActiveVaultSession(true);
        } else {
          try {
            localStorage.removeItem(VAULT_BOOT_HINT_KEY);
          } catch (err) {}

          let tabSess = null;
          try {
            const rawTab = sessionStorage.getItem(TAB_SESSION_KEY);
            if (rawTab) tabSess = JSON.parse(rawTab);
          } catch (e) {}

          if (tabSess && tabSess.mode === 'trial') {
            const trialLock = await loadPersistentTrialLock();
            const effExp = (trialLock && trialLock.expiresAt) ? Math.min(tabSess.expiresAt || trialLock.expiresAt, trialLock.expiresAt) : (tabSess.expiresAt || 0);
            if (trialLock && trialLock.emailVerified && effExp > Date.now()) {
              vaultMode = 'trial';
              vaultSessionPersistent = false;
              openHub(false, 'trial');
              resetIdleLockTimer();
              checkTrialStatusWithServer();
            } else {
              try { sessionStorage.removeItem(TAB_SESSION_KEY); } catch (e) {}
              if (trialLock && trialLock.expiresAt && trialLock.expiresAt <= Date.now()) {
                await showTrialExpiredScreen(trialLock.expiresAt);
              }
            }
          } else {
            try { sessionStorage.removeItem(TAB_SESSION_KEY); } catch (e) {}
            try {
              const rawTrial = localStorage.getItem(TRIAL_SESSION_KEY);
              if (rawTrial) {
                const parsedTrial = JSON.parse(rawTrial);
                const trialLock = await loadPersistentTrialLock();
                const effExp = (trialLock && trialLock.expiresAt) ? Math.min(parsedTrial.expiresAt || trialLock.expiresAt, trialLock.expiresAt) : (parsedTrial && parsedTrial.expiresAt ? parsedTrial.expiresAt : 0);
                if (parsedTrial && parsedTrial.mode === 'trial' && trialLock && trialLock.emailVerified && effExp > Date.now()) {
                  vaultMode = 'trial';
                  vaultSessionPersistent = true;
                  openHub(false, 'trial');
                  checkTrialStatusWithServer();
                } else {
                  localStorage.removeItem(TRIAL_SESSION_KEY);
                  if (trialLock && trialLock.expiresAt && trialLock.expiresAt <= Date.now()) {
                    await showTrialExpiredScreen(trialLock.expiresAt);
                  }
                }
              }
            } catch (e) {}
          }
        }
      }
      document.documentElement.removeAttribute('data-vault-boot');

      initKineticReveals(document);

      const params = new URLSearchParams(window.location.search);
      const urlSection = params.get('section');
      const urlSurah = parseInt(params.get('surah'), 10);
      const hasUrlBook = params.has('book');
      const urlBook = hasUrlBook ? parseInt(params.get('book'), 10) : NaN;
      const hasUrlDr = params.has('dr');
      const urlDr = hasUrlDr ? parseInt(params.get('dr'), 10) : NaN;
      const hasUrlIntro = params.has('intro');
      const urlIntro = hasUrlIntro ? parseInt(params.get('intro'), 10) : NaN;
      const hasUrlHisn = params.has('hisn');
      const urlHisn = hasUrlHisn ? parseInt(params.get('hisn'), 10) : NaN;
      const hasUrlChapter = params.has('chapter');
      const urlChapter = hasUrlChapter ? parseInt(params.get('chapter'), 10) : NaN;
      const urlStoryParam = resolveStoryIdFromParams(params);
      const urlCollection = params.get('collection');
      const urlSample = params.get('sample');
      const urlReport = params.get('report');
      const urlTrial = params.get('trial');
      const urlInvite = (params.get('invite') || params.get('dm') || '').trim();
      const urlPass = (params.get('pass') || '').trim().toUpperCase();
      const urlIgPre = params.get('ig') || params.get('instagram') || '';

      let initialSec = 'home';
      if (urlSurah && isSurahLive(urlSurah)) {
        initialSec = 'quran';
        switchSection('quran', true);
        launchSurah(urlSurah, null, true);
      } else if (!Number.isNaN(urlBook) && isRiyadLive(urlBook)) {
        initialSec = 'riyad';
        switchSection('riyad', true);
        launchRiyadBook(urlBook, null, true);
      } else if (!Number.isNaN(urlDr) && isDivineLive(urlDr)) {
        initialSec = 'divine';
        switchSection('divine', true);
        launchDivineChapter(urlDr, null, true);
      } else if (urlSection && normalizeSection(urlSection) === 'divine' && !Number.isNaN(urlChapter) && isDivineLive(urlChapter)) {
        initialSec = 'divine';
        switchSection('divine', true);
        launchDivineChapter(urlChapter, null, true);
      } else if (!Number.isNaN(urlIntro) && isIntroLive(urlIntro)) {
        initialSec = 'intro';
        switchSection('intro', true);
        launchIntroChapter(urlIntro, null, true);
      } else if (urlSection && normalizeSection(urlSection) === 'intro' && !Number.isNaN(urlChapter) && isIntroLive(urlChapter)) {
        initialSec = 'intro';
        switchSection('intro', true);
        launchIntroChapter(urlChapter, null, true);
      } else if (!Number.isNaN(urlHisn) && isHisnLive(urlHisn)) {
        initialSec = 'hisn';
        switchSection('hisn', true);
        launchHisnGuide(urlHisn, null, true);
      } else if (urlSection && normalizeSection(urlSection) === 'hisn' && !Number.isNaN(urlChapter) && isHisnLive(urlChapter)) {
        initialSec = 'hisn';
        switchSection('hisn', true);
        launchHisnGuide(urlChapter, null, true);
      } else if (urlStoryParam) {
        initialSec = 'stories';
        switchSection('stories', true);
        launchStory(urlStoryParam, null, true);
      } else if (!Number.isNaN(urlChapter) && isSeerahLive(urlChapter)) {
        initialSec = 'seerah';
        switchSection('seerah', true);
        launchSeerahChapter(urlChapter, null, true);
      } else if (urlSample === '1') {
        initialSec = 'home';
        switchSection('home', true);
        if (vaultMode === 'trial' || vaultMode === 'full') {
          launchGuide('invite-01');
        } else {
          showLockNotice('Activate your free 7-day Trial Pass below to unlock Playbook #01 & Refute #02 instantly, or sign in with Discord.', true);
          const vipCode = urlInvite || (urlIgPre ? 'TRUTH' : (urlTrial === '1' ? 'DM' : ''));
          openTrialLeadBar(true, urlIgPre, vipCode);
        }
      } else if (urlSection) {
        initialSec = normalizeSection(urlSection);
        if (initialSec === 'stories' && (urlCollection === 'prophets' || urlCollection === 'quran')) {
          setStoriesFilter(urlCollection, true);
        }
        switchSection(urlSection, true);
      }

      if (urlReport) {
        openReportModal(urlReport);
      }

      // ManyChat 1-Tap Trial Pre-Fill: https://muslimsinvite.com/?trial=1&ig={{username}}
      if ((urlInvite || urlTrial === '1' || urlPass === TRIAL_PASSCODE) && urlSample !== '1' && vaultMode === 'locked') {
        const mcLock = await loadPersistentTrialLock();
        if (mcLock && mcLock.emailVerified && mcLock.expiresAt > 0) {
          if (Date.now() >= mcLock.expiresAt) {
            await showTrialExpiredScreen(mcLock.expiresAt);
          } else {
            recordTrialReturn();
            await completeTrialUnlock(true, mcLock.expiresAt);
            checkTrialStatusWithServer();
          }
        } else {
          const vipCode = urlInvite || (urlIgPre ? 'TRUTH' : (urlTrial === '1' ? 'DM' : ''));
          openTrialLeadBar(true, urlIgPre, vipCode);
        }
      }

      let paramsMutated = false;
      ['source', 'trial', 'invite', 'dm', 'pass', 'ig', 'instagram', 'sample', 'report'].forEach(function(k) {
        if (params.has(k)) { params.delete(k); paramsMutated = true; }
      });
      ['surah', 'book', 'chapter', 'dr', 'intro', 'hisn', 'story'].forEach(function(k) {
        if (params.has(k) && !String(params.get(k) || '').trim()) {
          params.delete(k);
          paramsMutated = true;
        }
      });
      if (paramsMutated && window.history && history.replaceState) {
        const cleanQuery = params.toString();
        const cleanUrl = window.location.pathname + (cleanQuery ? '?' + cleanQuery : '') + window.location.hash;
        try { history.replaceState({ section: initialSec }, '', cleanUrl); } catch (e) {}
      } else if (window.history && history.replaceState) {
        try { history.replaceState({ section: initialSec }, '', window.location.href); } catch (e) {}
      }
    });

    /* ---------- SPRINT 3 & 4: BMC ARIA TABS, MOBILE NAV COLLAPSE, SPECULATIVE PREFETCH, RESUME STRIP, READER STUDIO & CMD+K OMNIBOX ---------- */
    function handleBmcTabKey(e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const isSup = document.activeElement && document.activeElement.id === 'bmc-tab-support';
        const nextMode = isSup ? 'membership' : 'support';
        switchBmcTab(nextMode);
        const nextBtn = document.getElementById(nextMode === 'membership' ? 'bmc-tab-membership' : 'bmc-tab-support');
        if (nextBtn) nextBtn.focus();
      }
    }

    // Auto-collapse mobile secondary nav rail on downward scroll (reclaims ~48px on small screens)
    (function initMobileScrollNavCollapse() {
      let lastY = window.scrollY || 0;
      window.addEventListener('scroll', function() {
        const hdr = document.getElementById('site-header');
        if (!hdr) return;
        const y = window.scrollY || 0;
        if (window.innerWidth > 640 || y < 80) {
          hdr.classList.remove('is-nav-hidden');
          lastY = y;
          return;
        }
        if (y - lastY > 14) {
          hdr.classList.add('is-nav-hidden');
          lastY = y;
        } else if (lastY - y > 10) {
          hdr.classList.remove('is-nav-hidden');
          lastY = y;
        }
      }, { passive: true });
    })();

    // Speculative Hover/Focus Prefetching (80ms intent delay) + Idle Next-Chapter Pre-Warm
    let prefetchTimer = null;
    function prefetchChapterPath(filePath) {
      if (!filePath || getCachedPublicHtml(filePath)) return;
      if (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''))) return;
      fetch(filePath + '?v=' + APP_ASSET_VER, { priority: 'low' })
        .then(function(r) { return r.ok ? r.text() : ''; })
        .then(function(txt) { if (txt && txt.length > 200) setCachedPublicHtml(filePath, txt); })
        .catch(function() {});
    }
    document.addEventListener('pointerenter', function(e) {
      const a = e.target && e.target.closest ? e.target.closest('a[data-prefetch]') : null;
      if (!a) return;
      const p = a.getAttribute('data-prefetch');
      clearTimeout(prefetchTimer);
      prefetchTimer = setTimeout(function() { prefetchChapterPath(p); }, 80);
    }, true);
    document.addEventListener('focusin', function(e) {
      const a = e.target && e.target.closest ? e.target.closest('a[data-prefetch]') : null;
      if (a) prefetchChapterPath(a.getAttribute('data-prefetch'));
    }, true);

    function scheduleNextChapterPrefetch(ctx) {
      if (!ctx || !ctx.scope) return;
      let nextPath = '';
      if (ctx.scope === 'quran' && isSurahLive(ctx.id + 1)) nextPath = 'quran/' + (ctx.id + 1) + '.html';
      else if (ctx.scope === 'riyad' && isRiyadLive(ctx.id + 1)) nextPath = 'riyad/' + (ctx.id + 1) + '.html';
      else if (ctx.scope === 'seerah' && isSeerahLive(ctx.id + 1)) nextPath = 'seerah/' + (ctx.id + 1) + '.html';
      else if (ctx.scope === 'divine' && isDivineLive(ctx.id + 1)) nextPath = 'divine/' + (ctx.id + 1) + '.html';
      else if (ctx.scope === 'intro' && isIntroLive(ctx.id + 1)) nextPath = 'intro/' + (ctx.id + 1) + '.html';
      else if (ctx.scope === 'hisn' && isHisnLive(ctx.id + 1)) nextPath = 'hisn/' + (ctx.id + 1) + '.html';
      else if (ctx.scope === 'stories') {
        const nextId = getAdjacentStoryId(ctx.id, 1);
        const st = nextId ? findStoryById(nextId) : null;
        if (st) nextPath = 'stories/' + st[2] + '/' + st[1] + '.html';
      }
      if (nextPath) setTimeout(function() { prefetchChapterPath(nextPath); }, 1200);
    }

    // Unified Last-Read Tracking + Continue Studying Resume Strip
    function recordHubLastRead(ctx, storageKeyId, title) {
      if (!ctx || !ctx.scope || ctx.scope === 'vault') return;
      let url = '/';
      if (ctx.scope === 'quran') url = '/quran/' + ctx.id + '.html';
      else if (ctx.scope === 'riyad') url = '/riyad/' + ctx.id + '.html';
      else if (ctx.scope === 'seerah') url = '/seerah/' + ctx.id + '.html';
      else if (ctx.scope === 'divine') url = '/divine/' + ctx.id + '.html';
      else if (ctx.scope === 'intro') url = '/intro/' + ctx.id + '.html';
      else if (ctx.scope === 'hisn') url = '/hisn/' + ctx.id + '.html';
      else if (ctx.scope === 'stories') {
        const st = findStoryById(ctx.id);
        if (st) url = '/stories/' + st[2] + '/' + st[1] + '.html';
      }
      try {
        localStorage.setItem('mi_last_read_v1', JSON.stringify({
          key: storageKeyId,
          section: ctx.scope,
          id: ctx.id,
          url: url,
          title: String(title || '').slice(0, 96),
          ts: Date.now()
        }));
      } catch (e) {}
    }

    function countSavedByPrefix(prefix) {
      let c = 0;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.indexOf('mi_vault_state_' + prefix) === 0) {
            const v = localStorage.getItem(k);
            if (v && v !== 'null' && v !== '{}') c++;
          }
        }
      } catch (e) {}
      return c;
    }

    function launchFromLastRead(last) {
      if (!last) return;
      const m = String(last.url || '').match(/^\/(quran|riyad|seerah|divine|intro|hisn)\/(\d+)\.html$/i);
      if (m) {
        const sc = m[1].toLowerCase(), n = Number(m[2]);
        switchSection(sc);
        if (sc === 'quran') launchSurah(n);
        else if (sc === 'riyad') launchRiyadBook(n);
        else if (sc === 'seerah') launchSeerahChapter(n);
        else if (sc === 'divine') launchDivineChapter(n);
        else if (sc === 'intro') launchIntroChapter(n);
        else if (sc === 'hisn') launchHisnGuide(n);
        return;
      }
      const sm = String(last.url || '').match(/^\/stories\/(prophets|quran)\/(\d+)\.html$/i);
      if (sm) {
        switchSection('stories');
        launchStory((sm[1] === 'prophets' ? 'p' : 'q') + sm[2]);
        return;
      }
      switchSection('libraries');
    }

    function renderHomeResumeStrip() {
      const strip = document.getElementById('home-resume-strip');
      if (!strip) return;
      let last = null;
      try {
        const raw = localStorage.getItem('mi_last_read_v1');
        if (raw) last = JSON.parse(raw);
      } catch (e) {}
      const counts = [
        { sec: 'intro', label: 'Intro', done: countSavedByPrefix('intro-'), total: 5 },
        { sec: 'quran', label: 'Quran', done: countSavedByPrefix('quran-'), total: 114 },
        { sec: 'riyad', label: 'Hadith', done: countSavedByPrefix('riyad-'), total: 20 },
        { sec: 'stories', label: 'Stories', done: countSavedByPrefix('stories-'), total: 47 },
        { sec: 'seerah', label: 'Seerah', done: countSavedByPrefix('seerah-'), total: 44 },
        { sec: 'divine', label: 'Books', done: countSavedByPrefix('divine-'), total: 16 },
        { sec: 'hisn', label: 'Hisn', done: countSavedByPrefix('hisn-'), total: 5 }
      ];
      const totalSaved = counts.reduce(function(a, x) { return a + x.done; }, 0);
      if (!last && totalSaved === 0) {
        strip.hidden = true;
        return;
      }
      const titleEl = document.getElementById('home-resume-title');
      const btnEl = document.getElementById('home-resume-btn');
      const pillsEl = document.getElementById('home-mastery-pills');
      if (titleEl) {
        titleEl.textContent = (last && last.title) ? last.title : (totalSaved + ' chapters in progress on this device');
      }
      if (btnEl) {
        btnEl.textContent = last ? 'Resume Chapter →' : 'View Libraries →';
        btnEl.onclick = function() { launchFromLastRead(last); };
      }
      if (pillsEl) {
        pillsEl.textContent = '';
        counts.forEach(function(item) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'mastery-ring-pill';
          b.innerHTML = '<span>' + item.label + '</span><strong>' + item.done + '/' + item.total + '</strong>';
          b.addEventListener('click', function() { switchSection(item.sec); });
          pillsEl.appendChild(b);
        });
      }
      strip.hidden = false;
    }

    // Reader Studio Controls: Font Scaler (A-/A+) & Chapter Outline TOC Drawer
    function adjustReaderFontScale(delta) {
      let cur = 100;
      try { cur = Number(localStorage.getItem('mi_font_scale_v1')) || 100; } catch (e) {}
      const next = Math.min(125, Math.max(90, cur + delta));
      try { localStorage.setItem('mi_font_scale_v1', String(next)); } catch (e) {}
      const openFrame = document.querySelector('#reader-mount iframe');
      if (openFrame && openFrame.contentWindow) {
        try { openFrame.contentWindow.postMessage({ type: 'mi-font-scale', scale: next }, '*'); } catch (e) {}
      }
      showToast('Text size ' + next + '%');
    }

    function syncReaderTocFromHtml(rawHtml) {
      const btn = document.getElementById('btn-reader-toc');
      const list = document.getElementById('reader-toc-list');
      const pop = document.getElementById('reader-toc-popover');
      if (!btn || !list || !pop) return;
      pop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      list.textContent = '';
      const items = [];
      try {
        const doc = new DOMParser().parseFromString(String(rawHtml || ''), 'text/html');
        const sections = doc.querySelectorAll('section[id], [id] > h2, h2[id]');
        const seenIds = new Set();
        sections.forEach(function(node) {
          let targetId = node.id || (node.parentElement && node.parentElement.id) || '';
          const h2 = node.tagName === 'H2' ? node : node.querySelector('h2');
          const txt = h2 ? (h2.textContent || '').replace(/\s+/g, ' ').trim() : '';
          if (targetId && txt && !seenIds.has(targetId) && items.length < 18) {
            seenIds.add(targetId);
            items.push({ id: targetId, label: txt.slice(0, 68) });
          }
        });
      } catch (e) {}
      if (items.length < 2) {
        btn.style.display = 'none';
        return;
      }
      items.forEach(function(it) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'reader-toc-btn';
        b.textContent = it.label;
        b.addEventListener('click', function() {
          const f = document.querySelector('#reader-mount iframe');
          if (f && f.contentWindow) {
            try { f.contentWindow.postMessage({ type: 'mi-scroll-to-id', id: it.id }, '*'); } catch (e) {}
          }
          pop.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
        });
        list.appendChild(b);
      });
      btn.style.display = 'inline-flex';
    }

    function toggleReaderToc() {
      const pop = document.getElementById('reader-toc-popover');
      const btn = document.getElementById('btn-reader-toc');
      if (!pop || !btn) return;
      const open = pop.hidden;
      pop.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    // Global Cmd+K Omnibox Search across all free chapters + dynamic Inner Circle playbooks
    let omniboxIndexCache = null;
    let omniboxFiltered = [];
    let omniboxSelectedIdx = 0;

    function buildOmniboxIndex() {
      if (omniboxIndexCache) return omniboxIndexCache;
      const items = [];
      getIntroChapters().forEach(function(c) {
        items.push({ scope: 'intro', id: c[0], tag: 'Intro', title: 'Ch. ' + c[0] + ' · ' + c[1], sub: c[2] + ' · ' + (c[4] || ''), hay: (c[0] + ' ' + c[1] + ' ' + c[2] + ' ' + c[3] + ' ' + (c[4] || '')).toLowerCase() });
      });
      getSurahs().forEach(function(s) {
        items.push({ scope: 'quran', id: s[0], tag: 'Quran', title: 'Surah ' + s[0] + ' · ' + s[1] + ' (' + s[3] + ')', sub: s[2] + ' · ' + s[4] + ' verses · ' + s[5], hay: (s[0] + ' surah ' + s[1] + ' ' + s[2] + ' ' + s[3] + ' ' + s[5] + ' ' + (s[6] || '')).toLowerCase() });
      });
      getRiyadBooks().forEach(function(b) {
        items.push({ scope: 'riyad', id: b[0], tag: 'Hadith', title: 'Book ' + b[0] + ' · ' + b[1], sub: b[3] + ' · ' + b[5], hay: (b[0] + ' hadith riyad ' + b[1] + ' ' + b[2] + ' ' + b[3] + ' ' + b[6] + ' ' + (b[7] || '')).toLowerCase() });
      });
      getAllStories().forEach(function(st) {
        const colTag = st[2] === 'prophets' ? 'Prophets' : 'Quran Story';
        items.push({ scope: 'stories', id: st[0], tag: colTag, title: st[3] + ' — ' + st[4], sub: st[5] + ' · ' + (st[6] || ''), hay: (st[0] + ' ' + st[3] + ' ' + st[4] + ' ' + st[5] + ' ' + (st[6] || '')).toLowerCase() });
      });
      getSeerahChapters().forEach(function(ch) {
        items.push({ scope: 'seerah', id: ch[0], tag: 'Seerah', title: 'Seerah Ch. ' + ch[0] + ' · ' + ch[1], sub: ch[2] + ' · ' + ch[3], hay: (ch[0] + ' seerah ' + ch[1] + ' ' + ch[2] + ' ' + ch[3] + ' ' + (ch[4] || '')).toLowerCase() });
      });
      getDivineChapters().forEach(function(d) {
        items.push({ scope: 'divine', id: d[0], tag: 'Divine Reality', title: 'Ch. ' + d[0] + ' · ' + d[1], sub: d[2] + ' · ' + d[3], hay: (d[0] + ' divine reality ' + d[1] + ' ' + d[2] + ' ' + d[3] + ' ' + (d[4] || '')).toLowerCase() });
      });
      getHisnGuides().forEach(function(h) {
        items.push({ scope: 'hisn', id: h[0], tag: 'Hisn al-Muslim', title: 'Guide ' + h[0] + ' · ' + h[1], sub: h[2] + ' · ' + (h[4] || ''), hay: (h[0] + ' hisn muslim fortress adhkar dua duas supplication ' + h[1] + ' ' + h[2] + ' ' + h[3] + ' ' + (h[4] || '')).toLowerCase() });
      });
      getCatalog().forEach(function(g) {
        items.push({ scope: 'vault', id: g.id, tag: g.track === 'refute' ? 'Refute Vault' : 'Invite Vault', title: '#' + g.number + ' · ' + g.title, sub: (g.topic || '') + ' · ' + (g.subtitle || ''), hay: (g.number + ' ' + g.track + ' ' + g.title + ' ' + (g.topic || '') + ' ' + (g.subtitle || '')).toLowerCase() });
      });
      omniboxIndexCache = items.map(function(it) {
        it.hay = (it.title + ' ' + it.tag + ' ' + it.hay).toLowerCase();
        it.normHay = normalizeSearchText(it.hay);
        return it;
      });
      return omniboxIndexCache;
    }

    function openOmnibox() {
      openModal('mi-omnibox-modal');
      const inp = document.getElementById('mi-omnibox-input');
      if (inp) {
        inp.value = '';
        setTimeout(function() { try { inp.focus(); } catch (e) {} }, 25);
      }
      renderOmniboxResults();
    }

    function launchOmniboxItem(item) {
      if (!item) return;
      closeModal('mi-omnibox-modal');
      if (item.scope === 'intro') { switchSection('intro'); launchIntroChapter(item.id); }
      else if (item.scope === 'quran') { switchSection('quran'); launchSurah(item.id); }
      else if (item.scope === 'riyad') { switchSection('riyad'); launchRiyadBook(item.id); }
      else if (item.scope === 'stories') { switchSection('stories'); launchStory(item.id); }
      else if (item.scope === 'seerah') { switchSection('seerah'); launchSeerahChapter(item.id); }
      else if (item.scope === 'divine') { switchSection('divine'); launchDivineChapter(item.id); }
      else if (item.scope === 'hisn') { switchSection('hisn'); launchHisnGuide(item.id); }
      else if (item.scope === 'vault') {
        switchSection('home');
        if (vaultUnlocked) {
          launchGuide(item.id);
        } else {
          showLockNotice('Sign in with Discord or activate your free 7-day Trial Pass to open Inner Circle Playbook #' + item.title.slice(1, 3) + '.', true);
          openTrialLeadBar(true);
        }
      }
    }

    function renderOmniboxResults() {
      const inp = document.getElementById('mi-omnibox-input');
      const list = document.getElementById('mi-omnibox-results');
      const cnt = document.getElementById('mi-omnibox-count');
      if (!list) return;
      const q = (inp ? inp.value : '').trim().toLowerCase();
      const nq = normalizeSearchText(q);
      const all = buildOmniboxIndex();
      let matches;
      if (!q) {
        // Curated quick-start suggestions across libraries
        matches = [
          all.find(function(x) { return x.scope === 'intro' && x.id === 1; }),
          all.find(function(x) { return x.scope === 'quran' && x.id === 1; }),
          all.find(function(x) { return x.scope === 'quran' && x.id === 18; }),
          all.find(function(x) { return x.scope === 'riyad' && x.id === 0; }),
          all.find(function(x) { return x.scope === 'stories' && x.id === 'p1'; }),
          all.find(function(x) { return x.scope === 'seerah' && x.id === 1; }),
          all.find(function(x) { return x.scope === 'divine' && x.id === 5; }),
          all.find(function(x) { return x.scope === 'hisn' && x.id === 1; }),
          all.find(function(x) { return x.scope === 'vault' && x.id === 'invite-01'; })
        ].filter(Boolean);
      } else {
        const tokens = q.split(/\s+/).filter(Boolean);
        const normTokens = nq ? nq.split(/\s+/).filter(Boolean) : [];
        matches = all.filter(function(it) {
          if (it.hay.indexOf(q) !== -1 || (nq && it.normHay.indexOf(nq) !== -1)) return true;
          if (tokens.length > 1 && tokens.every(function(tok) { return it.hay.indexOf(tok) !== -1; })) return true;
          if (normTokens.length > 1 && normTokens.every(function(tok) { return it.normHay.indexOf(tok) !== -1; })) return true;
          return false;
        }).slice(0, 30);
      }
      omniboxFiltered = matches;
      omniboxSelectedIdx = 0;
      list.textContent = '';
      if (!matches.length) {
        const p = document.createElement('p');
        p.style.cssText = 'color:var(--ink-muted); padding:1.25rem; text-align:center; margin:0; font-size:0.9rem;';
        p.textContent = 'No matching chapters or playbooks found.';
        list.appendChild(p);
      } else {
        matches.forEach(function(it, i) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'omnibox-item' + (i === 0 ? ' is-selected' : '');
          b.setAttribute('role', 'option');
          b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
          const main = document.createElement('span');
          main.className = 'omnibox-item-main';
          const tEl = document.createElement('span');
          tEl.className = 'omnibox-item-title';
          tEl.textContent = it.title;
          const sEl = document.createElement('span');
          sEl.className = 'omnibox-item-sub';
          sEl.textContent = it.sub;
          main.appendChild(tEl);
          main.appendChild(sEl);
          const tag = document.createElement('span');
          tag.className = 'omnibox-item-tag';
          tag.textContent = it.tag;
          b.appendChild(main);
          b.appendChild(tag);
          b.addEventListener('click', function() { launchOmniboxItem(it); });
          list.appendChild(b);
        });
      }
      if (cnt) {
        cnt.textContent = q ? (matches.length + ' match' + (matches.length === 1 ? '' : 'es') + ' across ' + all.length + ' items') : (all.length + ' interactive items indexed · Quick jumps');
      }
    }

    function handleOmniboxKey(e) {
      if (!omniboxFiltered.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        omniboxSelectedIdx = e.key === 'ArrowDown'
          ? (omniboxSelectedIdx + 1) % omniboxFiltered.length
          : (omniboxSelectedIdx - 1 + omniboxFiltered.length) % omniboxFiltered.length;
        const btns = document.querySelectorAll('#mi-omnibox-results .omnibox-item');
        btns.forEach(function(b, i) {
          const sel = i === omniboxSelectedIdx;
          b.classList.toggle('is-selected', sel);
          b.setAttribute('aria-selected', sel ? 'true' : 'false');
          if (sel && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        launchOmniboxItem(omniboxFiltered[omniboxSelectedIdx]);
      }
    }

    // Global Cmd+K / Ctrl+K shortcut + Reader keyboard shortcuts ([ ] prev/next, b bookmark, d theme)
    window.addEventListener('keydown', function(e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (document.getElementById('mi-omnibox-modal').style.display === 'flex') {
          closeModal('mi-omnibox-modal');
        } else {
          openOmnibox();
        }
        return;
      }
      if (readerIsOpen && !getOpenModal() && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === '[') stepReaderItem(-1);
        else if (e.key === ']') stepReaderItem(1);
        else if (e.key === 'b' || e.key === 'B') toggleActiveReaderBookmark();
        else if (e.key === 'd' || e.key === 'D') toggleTheme();
      }
    });
