/* =========================================================================
   MUSLIMS INVITE — SHARED CHAPTER RUNTIME (v43)
   Provides: Anti-FOUC dual theme, standalone notebookAppApi localStorage
   sync, cross-tab theme sync, non-destructive Chart.js theming, font-scale
   & outline studio controls, and 1-tap citation copy.
   ========================================================================= */
(function() {
  'use strict';

  var THEME_KEY = 'mi_vault_theme_v1';
  var FONT_SCALE_KEY = 'mi_font_scale_v1';
  var LAST_READ_KEY = 'mi_last_read_v1';
  var DARK_THEME_COLOR = '#182442';
  var LIGHT_THEME_COLOR = '#F6EFE4';

  // Suppress benign ResizeObserver loop notifications from Scrollama/Leaflet/Chart
  window.addEventListener('error', function(e) {
    if (e && e.message && e.message.indexOf('ResizeObserver loop') !== -1) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);

  function deriveChapterMeta() {
    var p = String((window.location && window.location.pathname) || '').replace(/\/+$/, '');
    var m;
    if ((m = p.match(/\/quran\/(\d+)\.html$/i))) return { key: 'quran-' + m[1], section: 'quran', url: '/quran/' + m[1] + '.html' };
    if ((m = p.match(/\/riyad\/(\d+)\.html$/i))) return { key: 'riyad-' + m[1], section: 'riyad', url: '/riyad/' + m[1] + '.html' };
    if ((m = p.match(/\/seerah\/(\d+)\.html$/i))) return { key: 'seerah-' + m[1], section: 'seerah', url: '/seerah/' + m[1] + '.html' };
    if ((m = p.match(/\/divine\/(\d+)\.html$/i))) return { key: 'divine-' + m[1], section: 'divine', url: '/divine/' + m[1] + '.html' };
    if ((m = p.match(/\/intro\/(\d+)\.html$/i))) return { key: 'intro-' + m[1], section: 'intro', url: '/intro/' + m[1] + '.html' };
    if ((m = p.match(/\/hisn\/(\d+)\.html$/i))) return { key: 'hisn-' + m[1], section: 'hisn', url: '/hisn/' + m[1] + '.html' };
    if ((m = p.match(/\/stories\/prophets\/(\d+)\.html$/i))) return { key: 'stories-p' + m[1], section: 'stories', url: '/stories/prophets/' + m[1] + '.html' };
    if ((m = p.match(/\/stories\/quran\/(\d+)\.html$/i))) return { key: 'stories-q' + m[1], section: 'stories', url: '/stories/quran/' + m[1] + '.html' };
    if ((m = p.match(/\/guides\/sample-([a-z0-9-]+)\.html$/i))) return { key: m[1].toLowerCase(), section: 'vault', url: '/guides/sample-' + m[1].toLowerCase() + '.html' };
    var slug = p.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || 'chapter';
    return { key: slug.slice(0, 60), section: 'home', url: p || '/' };
  }

  var CHAPTER_META = deriveChapterMeta();
  var STORAGE_KEY = 'mi_vault_state_' + CHAPTER_META.key;
  var isInIframe = false;
  try { isInIframe = window.self !== window.top; } catch (e) { isInIframe = true; }
  if (isInIframe) {
    document.documentElement.classList.add('in-iframe');
  }

  function resolveInitialTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function applyMiTheme(t, suppressFlash) {
    var nt = t === 'dark' ? 'dark' : 'light';
    if (suppressFlash) document.documentElement.classList.add('mi-theme-switching');
    document.documentElement.setAttribute('data-theme', nt);
    document.documentElement.setAttribute('data-mi-theme', nt);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', nt === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
    if (suppressFlash) {
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          document.documentElement.classList.remove('mi-theme-switching');
        });
      });
    }
  }

  function applyFontScale(pct) {
    var clamped = Math.min(125, Math.max(90, Math.round(Number(pct) || 100)));
    document.documentElement.style.setProperty('--mi-font-scale-num', String(clamped / 100));
    try { localStorage.setItem(FONT_SCALE_KEY, String(clamped)); } catch (e) {}
    var lbl = document.getElementById('mi-sb-scale-val');
    if (lbl) lbl.textContent = clamped + '%';
    return clamped;
  }

  // Apply theme & saved font scale synchronously before first paint
  applyMiTheme(resolveInitialTheme(), false);
  try {
    var savedScale = localStorage.getItem(FONT_SCALE_KEY);
    if (savedScale) {
      var nScale = Math.min(125, Math.max(90, Number(savedScale) || 100));
      document.documentElement.style.setProperty('--mi-font-scale-num', String(nScale / 100));
    }
  } catch (e) {}

  // Standalone notebookAppApi polyfill (only when not provided by index.html reader shim)
  if (!window.notebookAppApi) {
    var userInteracted = false;
    var lastReadRecorded = false;

    function recordLastRead() {
      if (isInIframe || lastReadRecorded) return;
      lastReadRecorded = true;
      try {
        var cleanTitle = (document.title || '').replace(/\s*[—–|-]\s*(?:Muslims Invite|Interactive Study.*|Study & Mastery Guide)$/i, '').trim() || CHAPTER_META.key;
        var entry = {
          key: CHAPTER_META.key,
          section: CHAPTER_META.section,
          url: CHAPTER_META.url,
          title: cleanTitle.slice(0, 96),
          ts: Date.now()
        };
        localStorage.setItem(LAST_READ_KEY, JSON.stringify(entry));
      } catch (e) {}
    }

    function markInteracted() {
      userInteracted = true;
      recordLastRead();
    }
    ['pointerdown', 'keydown', 'input', 'change', 'click'].forEach(function(ev) {
      document.addEventListener(ev, markInteracted, true);
    });
    window.addEventListener('scroll', function() {
      if (!lastReadRecorded && (window.scrollY || 0) > 260) recordLastRead();
    }, { passive: true });

    window.notebookAppApi = {
      getAppState: function() {
        try {
          var raw = localStorage.getItem(STORAGE_KEY);
          return Promise.resolve(raw ? JSON.parse(raw) : null);
        } catch (e) {
          return Promise.resolve(null);
        }
      },
      setAppState: function(state) {
        if (!userInteracted) return Promise.resolve();
        try {
          var serialized = JSON.stringify(state);
          if (serialized && serialized.length <= 131072) {
            localStorage.setItem(STORAGE_KEY, serialized);
            recordLastRead();
          }
        } catch (e) {}
        return Promise.resolve();
      },
      triggerFileDownload: function(opts) {
        try {
          var o = opts || {};
          var content = Array.isArray(o.content) ? o.content.join('\n') : String(o.content || '');
          var type = (typeof o.contentType === 'string' && /^text\/|^application\/json/i.test(o.contentType))
            ? o.contentType : 'text/plain;charset=utf-8';
          var name = String(o.filename || 'muslims-invite-notes.txt').replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 80) || 'muslims-invite-notes.txt';
          var blob = new Blob([content], { type: type });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = name;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          setTimeout(function() {
            URL.revokeObjectURL(url);
            if (a.parentNode) a.parentNode.removeChild(a);
          }, 1200);
        } catch (e) {}
      },
      notifyAppReady: function() {}
    };
  }

  // Non-destructive Chart.js theme sync (preserves semantic green/red dataset colors)
  function syncStandaloneCharts() {
    try {
      if (!window.Chart || !window.Chart.instances) return;
      var cs = getComputedStyle(document.documentElement);
      var cText = (cs.getPropertyValue('--on-surface') || '#231F20').trim();
      var cMuted = (cs.getPropertyValue('--on-surface-variant') || cText).trim();
      var cGrid = (cs.getPropertyValue('--outline-variant') || '#DFCEB4').trim();
      var insts = Array.isArray(window.Chart.instances) ? window.Chart.instances : Object.values(window.Chart.instances);
      insts.forEach(function(ch) {
        if (!ch || !ch.options) return;
        if (ch.options.scales) {
          Object.keys(ch.options.scales).forEach(function(k) {
            var sc = ch.options.scales[k];
            if (sc && sc.ticks) sc.ticks.color = cText;
            if (sc && sc.grid && sc.grid.display !== false) sc.grid.color = cGrid;
            if (sc && sc.title) sc.title.color = cMuted;
          });
        }
        if (ch.options.plugins && ch.options.plugins.legend && ch.options.plugins.legend.labels) {
          ch.options.plugins.legend.labels.color = cText;
        }
        if (ch.options.plugins && ch.options.plugins.title) {
          ch.options.plugins.title.color = cText;
        }
        ch.update('none');
      });
    } catch (e) {}
  }

  window.miToggleStandaloneTheme = function() {
    var cur = document.documentElement.getAttribute('data-mi-theme') === 'dark' ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    applyMiTheme(next, true);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    requestAnimationFrame(syncStandaloneCharts);
  };

  // Hardened cross-window message listener (validates origin strictly)
  window.addEventListener('message', function(e) {
    if (!e || !e.data) return;
    var validStandalone = (window.self === window.top && e.origin === window.location.origin);
    var validFramed = (e.source === window.parent && (e.origin === window.location.origin || window.location.origin === 'null'));
    if (!validStandalone && !validFramed) return;
    if (e.data.type === 'mi-theme') {
      applyMiTheme(e.data.theme, true);
      requestAnimationFrame(syncStandaloneCharts);
    } else if (e.data.type === 'mi-font-scale') {
      applyFontScale(e.data.scale);
    }
  });

  // Cross-tab live theme synchronization
  window.addEventListener('storage', function(ev) {
    if (ev && ev.key === THEME_KEY && (ev.newValue === 'dark' || ev.newValue === 'light')) {
      applyMiTheme(ev.newValue, true);
      requestAnimationFrame(syncStandaloneCharts);
    }
  });

  // Enhance standalone bar with skip-link, font scaler (A-/A+), TOC outline, keyboard nav, and copy-with-citation
  function enhanceStandaloneChapter() {
    // Guarantee deferred Lucide icons initialize cleanly
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try { window.lucide.createIcons(); } catch (e) {}
    }

    // Bind standalone theme button without relying solely on inline onclick
    var bar = document.querySelector('.mi-standalone-bar');
    if (bar && !isInIframe) {
      // Inject skip-to-content link as first body child if missing
      if (!document.querySelector('.mi-skip-link')) {
        var mainTarget = document.querySelector('main') || document.querySelector('h1');
        if (mainTarget) {
          if (!mainTarget.id) mainTarget.id = 'mi-main-content';
          var skip = document.createElement('a');
          skip.href = '#' + mainTarget.id;
          skip.className = 'mi-skip-link';
          skip.textContent = 'Skip to chapter content';
          document.body.insertBefore(skip, document.body.firstChild);
        }
      }

      // Add compact A-/A+ font scaler & TOC outline button to standalone bar right group
      var rightBox = bar.querySelector('.mi-sb-right');
      if (rightBox && !document.getElementById('mi-sb-scale-dec')) {
        var curScale = 100;
        try { curScale = Math.min(125, Math.max(90, Number(localStorage.getItem(FONT_SCALE_KEY)) || 100)); } catch (e) {}
        var scaleWrap = document.createElement('div');
        scaleWrap.className = 'mi-sb-scale-group';
        scaleWrap.setAttribute('role', 'group');
        scaleWrap.setAttribute('aria-label', 'Text size');

        var decBtn = document.createElement('button');
        decBtn.type = 'button';
        decBtn.id = 'mi-sb-scale-dec';
        decBtn.className = 'mi-sb-btn mi-sb-scale-btn';
        decBtn.textContent = 'A−';
        decBtn.title = 'Decrease text size';
        decBtn.setAttribute('aria-label', 'Decrease text size');
        decBtn.addEventListener('click', function() { curScale = applyFontScale(curScale - 5); });

        var incBtn = document.createElement('button');
        incBtn.type = 'button';
        incBtn.id = 'mi-sb-scale-inc';
        incBtn.className = 'mi-sb-btn mi-sb-scale-btn';
        incBtn.textContent = 'A+';
        incBtn.title = 'Increase text size';
        incBtn.setAttribute('aria-label', 'Increase text size');
        incBtn.addEventListener('click', function() { curScale = applyFontScale(curScale + 5); });

        scaleWrap.appendChild(decBtn);
        scaleWrap.appendChild(incBtn);
        rightBox.insertBefore(scaleWrap, rightBox.firstChild);
      }

      // Keyboard shortcuts: [ prev chapter, ] next chapter, d toggle theme
      document.addEventListener('keydown', function(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable)) return;
        if (e.key === 'd' || e.key === 'D') {
          window.miToggleStandaloneTheme();
        } else if (e.key === '[') {
          var prev = bar.querySelector('a[title^="Previous"]');
          if (prev) window.location.href = prev.getAttribute('href');
        } else if (e.key === ']') {
          var next = bar.querySelector('a[title^="Next"]');
          if (next) window.location.href = next.getAttribute('href');
        }
      });
    }

    // 1-tap Copy with Citation on Quranic / Hadith Arabic passage cards (supports static & JS-rendered cards)
    function injectCitationButtons() {
      var arCards = document.querySelectorAll('.verse-card, .ayah-card, .hadith-card, .verse-box, .verse-callout, .verse-quote-box, .verse-spotlight');
      if (arCards.length === 0 || arCards.length > 50) return;
      var citeSource = (document.title || 'Muslims Invite').replace(/\s*[—–|-]\s*(?:Muslims Invite|Interactive Study.*|Study & Mastery Guide)$/i, '').trim();
      arCards.forEach(function(card) {
        if (card.querySelector('.mi-cite-btn')) return;
        var arEl = card.querySelector('[lang="ar"], .arabic-verse, .arabic-text, .arabic-script, .verse-arabic, .arabic');
        if (!arEl) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mi-cite-btn';
        btn.textContent = 'Copy Citation';
        btn.setAttribute('aria-label', 'Copy passage with citation');
        btn.addEventListener('click', function(ev) {
          ev.stopPropagation();
          var arTxt = (arEl.textContent || '').trim();
          var trEl = card.querySelector('.translation, .verse-translation, .verse-english, .ayah-translation, .english-text, blockquote');
          var trTxt = trEl ? (trEl.textContent || '').trim() : '';
          var refEl = card.querySelector('.verse-ref, .verse-ref-pill, .verse-ref-chip, .ayah-ref, .verse-num, .verse-num-badge, .verse-number-pill, .coord-label, .hadith-num');
          var refTxt = refEl ? (refEl.textContent || '').trim() : '';
          var parts = [arTxt];
          if (trTxt) parts.push('"' + trTxt + '"');
          parts.push('— ' + citeSource + (refTxt ? ' (' + refTxt + ')' : '') + ' | muslimsinvite.com');
          var out = parts.join('\n');
          function done() {
            btn.textContent = 'Copied ✓';
            setTimeout(function() { btn.textContent = 'Copy Citation'; }, 1600);
          }
          function fallbackCopy() {
            try {
              var ta = document.createElement('textarea');
              ta.value = out;
              ta.setAttribute('readonly', '');
              ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
              document.body.appendChild(ta);
              ta.select();
              document.execCommand('copy');
              document.body.removeChild(ta);
              done();
            } catch (e) {}
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(out).then(done).catch(fallbackCopy);
          } else {
            fallbackCopy();
          }
        });
        card.appendChild(btn);
      });
    }

    injectCitationButtons();
    if (window.MutationObserver && document.body) {
      var citeRaf = 0;
      var citeObs = new MutationObserver(function(muts) {
        for (var i = 0; i < muts.length; i++) {
          if (muts[i].addedNodes && muts[i].addedNodes.length) {
            if (!citeRaf) {
              citeRaf = requestAnimationFrame(function() {
                citeRaf = 0;
                injectCitationButtons();
              });
            }
            break;
          }
        }
      });
      citeObs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceStandaloneChapter);
  } else {
    enhanceStandaloneChapter();
  }
  window.addEventListener('load', function() {
    if (document.documentElement.getAttribute('data-mi-theme') === 'dark') {
      requestAnimationFrame(syncStandaloneCharts);
    }
  });
})();
