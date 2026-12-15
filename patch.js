/* Sukat27 patch v1.1 — taruh satu folder dengan index.html */
(function () {
  'use strict';

  // ISI/UBAH DI SINI
  var CFG = {
    youtube: 'https://www.youtube.com/@Luckay27',
    instagram: 'https://www.instagram.com/luckay27_orzora',
    lynk: 'https://lynk.id/luckay27',
    whatsapp: '',    // contoh: 'https://wa.me/628xxxxxxxxxx'
    donasi: '',      // contoh: link Saweria / Trakteer
    goatcounter: ''  // contoh: 'https://KODEKAMU.goatcounter.com/count'
  };

  var g = function (id) { return document.getElementById(id); };
  var dbReady = function () { return typeof db !== 'undefined' && db; };

  function link(label, url, cls) {
    var e = document.createElement('a');
    e.href = url; e.target = '_blank'; e.rel = 'noopener';
    e.textContent = label; e.className = cls === undefined ? 'btn btn-ghost' : cls;
    return e;
  }
  function btn(label, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-ghost'; b.textContent = label; b.onclick = fn;
    return b;
  }
  function clean(d) {
    var o = {};
    SONG.forEach(function (i) { o[i] = i === 'minor' ? !!d[i] : (d[i] == null ? '' : String(d[i])); });
    o.id = typeof d.id === 'string' ? d.id : '';
    return o;
  }
  function download(name, obj) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- Backup setlist (tanpa PDF) ---------- */
  function exportSetlists() {
    if (!dbReady()) return;
    var req = db.transaction('setlists', 'readonly').objectStore('setlists').getAll();
    req.onsuccess = function () {
      var list = (req.result || []).map(function (s) {
        return { id: s.id, name: s.name, songs: (s.songs || []).filter(function (x) { return x.type === 'nns'; }) };
      });
      download('setlist-sukat27.json', { app: 'sukat27-setlists', v: 1, setlists: list });
    };
  }
  function importSetlists(file) {
    var r = new FileReader();
    r.onload = function () {
      var o, L, n = 0;
      try { o = JSON.parse(r.result); } catch (e) { alert('File bukan JSON yang valid.'); return; }
      L = o && o.setlists;
      if (!dbReady() || !Array.isArray(L)) { alert('Tidak ada setlist valid.'); return; }
      var tx = db.transaction('setlists', 'readwrite'), st = tx.objectStore('setlists');
      L.forEach(function (s) {
        if (!s || typeof s.name !== 'string' || !Array.isArray(s.songs)) return;
        var songs = s.songs.filter(function (x) {
          return x && x.type === 'nns' && x.snapshot && typeof x.snapshot.src === 'string';
        }).map(function (x) {
          return {
            id: 'nns_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            type: 'nns', nnsId: String(x.nnsId || ''), name: String(x.name || ''), snapshot: clean(x.snapshot)
          };
        });
        st.put({ id: 'imp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), name: s.name.slice(0, 80), songs: songs });
        n++;
      });
      tx.oncomplete = function () { renderHomeSetlists(); alert(n + ' setlist diimpor.'); };
    };
    r.readAsText(file);
  }

  /* ---------- Link berbagi per lagu ---------- */
  function enc(o) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function dec(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return JSON.parse(decodeURIComponent(escape(atob(s))));
  }
  function shareSong() {
    var s = pick(SONG), url = location.origin + location.pathname + '#s=' + enc(s);
    var ok = function () { msg('Link disalin. Bagikan chart tanpa lirik.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok).catch(function () { prompt('Salin link ini:', url); });
    else prompt('Salin link ini:', url);
  }
  function loadShared() {
    var m = location.hash.match(/^#s=([A-Za-z0-9_-]+)$/);
    if (!m || m[1].length > 30000) return;
    try {
      setSong(clean(dec(m[1])));
      g('lib').value = '';
      g('nav-editor').click();
      g('sub-view').click();
      renderEditorSheet();
      msg('Chart dari link dimuat. Klik "Simpan Baru" untuk menyimpannya.');
      history.replaceState(null, '', location.pathname);
    } catch (e) { msg('Link chart tidak valid.'); }
  }

  /* ---------- Panel Tentang + footer ---------- */
  function buildAbout() {
    var ov = document.createElement('div'); ov.className = 's27-ov';
    var box = document.createElement('div'); box.className = 's27-box';
    var close = function () { ov.classList.remove('open'); };
    box.innerHTML = '<h3>Sukat27 v1.1</h3><p>Chart NNS dan setlist panggung gratis. Dibuat oleh Luckay, bassist.</p>';
    box.appendChild(link('▶ YouTube Luckay27', CFG.youtube, 'btn'));
    box.appendChild(link('📷 Instagram', CFG.instagram));
    if (CFG.lynk) box.appendChild(link('🔗 Link lainnya', CFG.lynk));
    if (CFG.whatsapp) box.appendChild(link('🎸 Pesan chart custom / rekam bass', CFG.whatsapp));
    if (CFG.donasi) box.appendChild(link('☕ Dukung Sukat27', CFG.donasi));
    var p = document.createElement('p'); p.style.margin = '14px 0 4px'; p.textContent = 'Backup setlist (file PDF tidak ikut):';
    box.appendChild(p);
    var fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.json,application/json'; fi.hidden = true;
    fi.onchange = function () { if (fi.files[0]) importSetlists(fi.files[0]); fi.value = ''; };
    box.appendChild(fi);
    box.appendChild(btn('Export Setlist', exportSetlists));
    box.appendChild(btn('Import Setlist', function () { fi.click(); }));
    box.appendChild(btn('Tutup', close));
    ov.onclick = function (e) { if (e.target === ov) close(); };
    ov.appendChild(box); document.body.appendChild(ov);
    return ov;
  }

  /* ---------- Bersih-bersih PDF yatim di IndexedDB ---------- */
  function cleanPdfs() {
    var tries = 0, t = setInterval(function () {
      if (!dbReady() && ++tries < 20) return;
      clearInterval(t);
      if (!dbReady()) return;
      var r0 = db.transaction('setlists', 'readonly').objectStore('setlists').getAll();
      r0.onsuccess = function () {
        var used = {};
        (r0.result || []).forEach(function (s) { (s.songs || []).forEach(function (x) { if (x.type === 'pdf') used[x.id] = 1; }); });
        var st = db.transaction('pdfs', 'readwrite').objectStore('pdfs'), kr = st.getAllKeys();
        kr.onsuccess = function () { (kr.result || []).forEach(function (k) { if (!used[k]) st.delete(k); }); };
      };
    }, 500);
  }

  /* ---------- Perbaikan: PDF tercampur saat pindah lagu cepat ---------- */
  if (typeof renderStageSong === 'function') {
    var origRender = renderStageSong;
    window.renderStageSong = function (i) {
      var old = g('stage-viewport');
      if (old && old.parentNode) {
        var fresh = old.cloneNode(false);
        old.parentNode.replaceChild(fresh, old);
      }
      return origRender(i);
    };
  }

  /* ---------- Perbaikan: wake lock diminta ulang ---------- */
  document.addEventListener('visibilitychange', function () {
    var st = g('stage-mode');
    if (document.visibilityState === 'visible' && st && st.classList.contains('active')) requestWakeLock();
  });

  function init() {
    var css = document.createElement('style');
    css.textContent =
      '.s27-ov{position:fixed;inset:0;z-index:300;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:16px}' +
      '.s27-ov.open{display:flex}' +
      '.s27-box{background:var(--sheet);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:20px;max-width:420px;width:100%;max-height:90vh;overflow:auto}' +
      '.s27-box h3{font-family:"Space Grotesk",sans-serif;margin-bottom:6px}' +
      '.s27-box p{color:var(--mute);font-size:.85rem;margin-bottom:12px}' +
      '.s27-box a,.s27-box .btn{display:block;width:100%;text-align:center;text-decoration:none;margin:6px 0}' +
      '.s27-foot{text-align:center;font-size:.78rem;color:var(--mute);padding:18px 0 4px}' +
      '.s27-foot a{color:var(--acc);text-decoration:none;margin:0 6px}' +
      '@media(max-width:640px){' +
      '.topbar{flex-wrap:wrap;gap:8px;padding-left:10px;padding-right:10px}' +
      '.brand span{display:none}' +
      '.brand h1{font-size:1rem}' +
      '.top-actions{margin-left:auto}' +
      '.nav-pills{order:3;width:100%}' +
      '.nav-pills button{flex:1;padding:8px 6px}' +
      '.icon-btn{padding:7px 9px}' +
      '}';
    document.head.appendChild(css);

    var ov = buildAbout();
    var ab = document.createElement('button');
    ab.type = 'button'; ab.className = 'icon-btn'; ab.textContent = 'ℹ️'; ab.title = 'Tentang Sukat27';
    ab.onclick = function () { ov.classList.add('open'); };
    document.querySelector('.top-actions').appendChild(ab);

    var foot = document.createElement('div'); foot.className = 's27-foot';
    foot.appendChild(document.createTextNode('Sukat27 · Crafted by Luckay'));
    foot.appendChild(link('YouTube', CFG.youtube, ''));
    foot.appendChild(link('Instagram', CFG.instagram, ''));
    g('view-setlist').appendChild(foot);

    var acts = g('print') && g('print').parentElement;
    if (acts) acts.appendChild(btn('🔗 Salin Link', shareSong));

    loadShared();
    cleanPdfs();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

    if (CFG.goatcounter) {
      var s = document.createElement('script');
      s.async = true; s.dataset.goatcounter = CFG.goatcounter; s.src = 'https://gc.zgo.at/count.js';
      document.head.appendChild(s);
    }
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();

/* ===== UX patch v1.2 ===== */
(function () {
  'use strict';
  var g = function (id) { return document.getElementById(id); };

  // 1) Kolom grid diatur CSS: 4 bar per baris (2 di HP), sisanya turun
  if (typeof buildChartHTML === 'function') {
    var origBuild = buildChartHTML;
    window.buildChartHTML = function () {
      return origBuild.apply(this, arguments).replace(/ style="grid-template-columns:repeat\(\d+,1fr\)"/g, '');
    };
  }

  // 2) Render editor ditunda 100 ms agar mengetik di HP tidak patah-patah
  if (typeof renderEditorSheet === 'function') {
    var origEd = renderEditorSheet, tm;
    window.renderEditorSheet = function () { clearTimeout(tm); tm = setTimeout(origEd, 100); };
  }

  // 3) Tap tepi layar lewat klik biasa, jadi swipe/scroll di tepi tetap jalan
  document.addEventListener('click', function (e) {
    var st = g('stage-mode');
    if (!st || !st.classList.contains('active') || !e.target.closest('#stage-viewport')) return;
    if (e.target.closest('a,button,input,select,textarea')) return;
    var x = e.clientX / window.innerWidth;
    if (x > 0.87) stageNext(); else if (x < 0.13) stagePrev();
  });

  function init() {
    // 4) Toolbar sisip cepat untuk simbol yang susah diketik di HP
    var src = g('src');
    if (src) {
      var T = [['|', '| '], ['.', '.'], ['%', '% '], ['x2', ' x2'], ['^', '^'], ['< >', '<>', 1], ['!', '!'],
        ['/', '/'], ['( )', '()', 1], ['m', 'm'], ['[Intro]', '[Intro]\n'], ['[Verse]', '[Verse]\n'],
        ['[Chorus]', '[Chorus]\n'], ['[Bridge]', '[Bridge]\n'], ['//', '// '], ['@+1', '@+1\n']];
      var bar = document.createElement('div'); bar.className = 's27-qi';
      T.forEach(function (t) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = t[0];
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () {
          var s = src.selectionStart;
          src.setRangeText(t[1], s, src.selectionEnd, 'end');
          if (t[2]) src.selectionStart = src.selectionEnd = s + 1;
          src.focus();
          src.dispatchEvent(new Event('input', { bubbles: true }));
        });
        bar.appendChild(b);
      });
      src.parentNode.insertBefore(bar, src);
    }

    // 5) Ukuran teks mode panggung (A− / A+)
    var ctl = g('stage-nns-controls');
    if (ctl) {
      var sc = +(ls('sukat27Scale') || 1);
      var apply = function () {
        document.documentElement.style.setProperty('--ss', sc);
        ls('sukat27Scale', sc);
        var vp = g('stage-viewport'); if (vp) fitChords(vp);
      };
      [['A−', -0.1], ['A+', 0.1]].forEach(function (d) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'hud-btn'; b.textContent = d[0];
        b.onclick = function () { sc = Math.min(1.8, Math.max(0.7, +(sc + d[1]).toFixed(2))); apply(); };
        ctl.appendChild(b);
      });
      apply();
    }

    // 6) Sembunyikan tombol layar penuh jika tidak didukung (iPhone) atau sudah mode aplikasi
    var el = document.documentElement;
    var fsOk = el.requestFullscreen || el.webkitRequestFullscreen;
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    if (!fsOk || standalone) ['btn-global-fs', 'st-fs'].forEach(function (id) { var b = g(id); if (b) b.style.display = 'none'; });
  }
  document.addEventListener('DOMContentLoaded', init);
})();

/* ===== UX patch v1.3 ===== */
(function () {
  'use strict';
  // Bar sederhana (1 chord per bar) diberi kelas g4 agar muat 4 per baris di HP
  if (typeof fitChords === 'function') {
    var origFit = fitChords;
    window.fitChords = function (c) {
      if (c && c.querySelectorAll) c.querySelectorAll('.grid').forEach(function (gr) {
        var simple = Array.prototype.every.call(gr.children, function (cell) {
          return cell.querySelectorAll('.seg').length <= 1;
        });
        gr.classList.toggle('g4', simple);
      });
      return origFit(c);
    };
  }
  // Tinggi HUD panggung (bisa 1 atau 2 baris) dipakai laci setlist
  document.addEventListener('DOMContentLoaded', function () {
    var hud = document.querySelector('.stage-hud');
    if (!hud || !window.ResizeObserver) return;
    new ResizeObserver(function () {
      document.documentElement.style.setProperty('--hud-h', hud.offsetHeight + 'px');
    }).observe(hud);
  });
})();
