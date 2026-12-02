/*
  Raghavendra Printers – admin login and on-page editor.
  Visitors: loads the latest saved version of this page.
  Admin: open the website address with #admin at the end (for example raghavendraprinters.netlify.app/#admin)
  -> email + password -> edit text, photos, videos, links -> Save. Customers never see any admin link.
  Saving and uploads go to the shop's free Supabase project (see SETUP.md).
*/
(function () {
  var C = window.RP_CONFIG || {};
  var READY = !!(C.supabaseUrl && C.anonKey);
  var BASE = (C.supabaseUrl || '').replace(/\/+$/, '');
  var BUCKET = C.bucket || 'site';
  var PAGE = 'v2-' + (document.body.getAttribute('data-page') || 'home');
  var site = document.getElementById('site');
  var SKEY = 'rp_admin_session';
  var original = site ? site.innerHTML : '';
  var dirty = false;

  function $(t, a, h) { var e = document.createElement(t); if (a) for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; }
  function reveal() { document.documentElement.classList.remove('rp-wait'); }
  function store(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }

  // keep saved content safe: no scripts or inline event handlers
  function clean(root) {
    root.querySelectorAll('script,iframe,object,embed').forEach(function (n) { n.remove(); });
    root.querySelectorAll('*').forEach(function (n) {
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        if (/^on/i.test(a.name)) n.removeAttribute(a.name);
        if ((a.name === 'href' || a.name === 'src') && /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
      });
    });
  }

  // ---------- load the saved page for everyone ----------
  function loadSaved() {
    if (!READY || !site) { reveal(); return Promise.resolve(); }
    var CK = 'rp_page_' + PAGE, done = false;
    function apply(html) {
      if (!html) return;
      var box = document.createElement('div'); box.innerHTML = html; clean(box);
      site.innerHTML = box.innerHTML;
    }
    function cached() { try { return localStorage.getItem(CK); } catch (e) { return null; } }
    function remember(html) { try { localStorage.setItem(CK, html || ''); } catch (e) {} }
    var net = fetch(BASE + '/rest/v1/pages?slug=eq.' + encodeURIComponent(PAGE) + '&select=html', {
      headers: { apikey: C.anonKey, Authorization: 'Bearer ' + C.anonKey }
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
      if (!rows) { if (!done) apply(cached()); return; }   // error: use the last saved copy
      var html = rows[0] && rows[0].html ? rows[0].html : '';
      remember(html);                          // next visit starts with this at once
      if (!done) apply(html);                  // arrived in time: show it now
    }).catch(function () { if (!done) apply(cached()); });
    // never keep visitors waiting: after 0.7 s start with the last saved copy (or the built-in page)
    var wait = new Promise(function (res) { setTimeout(function () {
      if (!done) { var c = cached(); if (c) apply(c); }
      res();
    }, 700); });
    return Promise.race([net, wait]).then(function () { done = true; reveal(); addEditButton(); });
  }

  // ---------- edit button: only shown to a logged-in admin, never to customers ----------
  function addEditButton() {
    if (!PUBLIC_EDITOR || !site || !session() || document.getElementById('rp-admin-link') || document.body.classList.contains('rp-editing')) return;
    var a = $('button', { id: 'rp-admin-link', type: 'button', class: 'rp-ui rp-btn rp-primary' }, 'Edit this page');
    a.addEventListener('click', function () { startEditing(); });
    document.body.appendChild(a);
  }

  // ---------- login ----------
  function session() {
    var s = load(SKEY);
    return s && s.access_token ? s : null;
  }
  function authFetch(path, opts) {
    var s = session();
    opts = opts || {}; opts.headers = opts.headers || {};
    opts.headers.apikey = C.anonKey;
    opts.headers.Authorization = 'Bearer ' + (s ? s.access_token : C.anonKey);
    return fetch(BASE + path, opts).then(function (r) {
      if (r.status !== 401 || !s || !s.refresh_token || opts._retried) return r;
      return refresh().then(function (ok) { if (!ok) return r; opts._retried = true; return authFetch(path, opts); });
    });
  }
  function refresh() {
    var s = session(); if (!s) return Promise.resolve(false);
    return fetch(BASE + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: C.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.access_token) { store(SKEY, null); return false; }
      store(SKEY, { access_token: d.access_token, refresh_token: d.refresh_token, email: s.email }); return true;
    }).catch(function () { return false; });
  }

  function modal(inner) {
    closeModal();
    var wrap = $('div', { id: 'rp-modal', class: 'rp-ui', role: 'dialog', 'aria-modal': 'true' });
    wrap.innerHTML = '<div class="rp-card">' + inner + '</div>';
    wrap.addEventListener('click', function (e) { if (e.target === wrap) closeModal(); });
    document.body.appendChild(wrap);
    return wrap;
  }
  function closeModal() { var m = document.getElementById('rp-modal'); if (m) m.remove(); }

  function showLogin() {
    if (!READY) {
      modal('<h2>Admin login is not set up yet</h2><p>Add your Supabase address and key to <b>config.js</b> (see SETUP.md, step 3), then upload the website again.</p><div class="rp-row"><button type="button" class="rp-btn" data-x>Close</button></div>')
        .querySelector('[data-x]').onclick = closeModal;
      return;
    }
    var m = modal('<h2>Admin login</h2><p>Only for the shop. Log in to change photos and text.</p>' +
      '<form id="rp-login" novalidate><label>Email<input type="email" name="email" autocomplete="username" required></label>' +
      '<label>Password<input type="password" name="password" autocomplete="current-password" required></label>' +
      '<p class="rp-err" hidden></p><div class="rp-row"><button type="button" class="rp-btn" data-x>Cancel</button><button class="rp-btn rp-primary" type="submit">Log in</button></div></form>');
    m.querySelector('[data-x]').onclick = closeModal;
    var f = m.querySelector('form'), err = m.querySelector('.rp-err');
    f.email.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.email.value.trim(), pw = f.password.value;
      if (!email || !pw) { err.textContent = 'Enter your email and password.'; err.hidden = false; return; }
      var b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Logging in…';
      fetch(BASE + '/auth/v1/token?grant_type=password', {
        method: 'POST', headers: { apikey: C.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: pw })
      }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); }).then(function (res) {
        if (!res.ok || !res.d.access_token) throw new Error('bad');
        store(SKEY, { access_token: res.d.access_token, refresh_token: res.d.refresh_token, email: email });
        closeModal(); var l = document.getElementById('rp-admin-link'); if (l) l.remove();
        startEditing();
      }).catch(function () {
        err.textContent = 'That email or password is not right. Try again.'; err.hidden = false;
        b.disabled = false; b.textContent = 'Log in';
      });
    });
  }

  // ---------- editing ----------
  var bar, linkBtn, activeLink = null;
  var TEXT_TAGS = /^(H1|H2|H3|H4|P|B|STRONG|SPAN|SMALL|A|LI|FIGCAPTION|LABEL|EM|I|BUTTON|TD|TH|DIV)$/;

  function hasOwnText(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    }
    return false;
  }

  function startEditing() {
    if (document.body.classList.contains('rp-editing')) return;
    document.body.classList.add('rp-editing');
    var eb = document.getElementById('rp-admin-link'); if (eb) eb.remove();
    // show plain words while editing (undo the scroll colour effect)
    site.querySelectorAll('[data-reveal]').forEach(function (el) { el.textContent = el.textContent; });
    site.querySelectorAll('[data-clone]').forEach(function (n) { n.remove(); });
    site.querySelectorAll('video').forEach(function (v) { try { v.pause(); } catch (e) {} });

    // text
    site.querySelectorAll('*').forEach(function (el) {
      if (!TEXT_TAGS.test(el.tagName) || el.closest('svg,[aria-hidden="true"],select,option,textarea,.rp-ui')) return;
      if (!hasOwnText(el)) return;
      el.setAttribute('contenteditable', 'true'); el.setAttribute('data-rp-ce', '1');
      el.addEventListener('input', markDirty);
    });
    // photos and videos
    site.querySelectorAll('img,video').forEach(function (m) {
      if (m.closest('svg')) return;
      m.classList.add('rp-media');
    });
    // galleries
    site.querySelectorAll('[data-rp-list]').forEach(function (list) {
      Array.prototype.forEach.call(list.children, addDeleteBtn);
      var add = $('button', { type: 'button', class: 'rp-ui rp-add' }, '+ Add photo or video here');
      add.addEventListener('click', function () { addItem(list); });
      list.parentNode.insertBefore(add, list.nextSibling);
    });

    bar = $('div', { id: 'rp-bar', class: 'rp-ui' },
      '<span class="rp-title">Editing: tap text to type, tap a photo or video to replace it</span>' +
      '<div class="rp-actions"><button type="button" class="rp-btn rp-primary" data-save>Save</button>' +
      '<button type="button" class="rp-btn" data-cancel>Discard</button>' +
      '<button type="button" class="rp-btn" data-more>More</button></div>' +
      '<span class="rp-status" aria-live="polite"></span>');
    document.body.appendChild(bar);
    bar.querySelector('[data-save]').onclick = save;
    bar.querySelector('[data-cancel]').onclick = function () {
      if (dirty && !confirmBox('Discard your changes on this page?')) return;
      dirty = false; location.reload();
    };
    bar.querySelector('[data-more]').onclick = moreMenu;

    linkBtn = $('button', { type: 'button', id: 'rp-linkbtn', class: 'rp-ui rp-btn' }, 'Change link');
    linkBtn.hidden = true;
    linkBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    linkBtn.onclick = editLink;
    document.body.appendChild(linkBtn);

    site.addEventListener('click', onEditClick, true);
    document.addEventListener('focusin', onFocus);
    window.addEventListener('beforeunload', warn);
  }

  function confirmBox(msg) { return window.confirm(msg); }
  function warn(e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } }
  function markDirty() { dirty = true; status('Unsaved changes'); }
  function status(t) { var s = bar && bar.querySelector('.rp-status'); if (s) s.textContent = t; }

  function onFocus(e) {
    var a = e.target.closest && e.target.closest('#site a');
    if (a) { activeLink = a; var r = a.getBoundingClientRect(); linkBtn.hidden = false;
      linkBtn.style.top = Math.max(60, r.top + window.scrollY - 40) + 'px'; linkBtn.style.left = Math.max(8, r.left + window.scrollX) + 'px'; }
    else if (!(e.target.closest && e.target.closest('#rp-linkbtn'))) { linkBtn.hidden = true; }
  }
  function editLink() {
    if (!activeLink) return;
    var v = window.prompt('Where should this button or link go?\nExamples: tel:+918500006130, https://wa.me/918500006130, https://…', activeLink.getAttribute('href') || '');
    if (v == null) return;
    v = v.trim();
    if (/^\s*javascript:/i.test(v)) return;
    activeLink.setAttribute('href', v); markDirty();
  }

  function onEditClick(e) {
    if (e.target.closest('.rp-ui')) return;
    var a = e.target.closest('a'); if (a) e.preventDefault();
    var m = e.target.closest('.rp-media');
    if (m) { e.preventDefault(); e.stopPropagation(); pickFile(m); }
  }

  function addDeleteBtn(item) {
    if (item.classList.contains('rp-ui')) return;
    var holder = item;
    if (item.classList.contains('rp-wrap')) { holder = item; }
    else if (item.tagName === 'IMG' || item.tagName === 'VIDEO') {
      // wrap bare photos so a delete button can sit on them
      holder = $('span', { class: 'rp-wrap rp-ui-wrap' });
      item.parentNode.insertBefore(holder, item); holder.appendChild(item);
    }
    holder.classList.add('rp-item');
    var x = $('button', { type: 'button', class: 'rp-ui rp-del', 'aria-label': 'Remove this item' }, '&times;');
    x.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!confirmBox('Remove this item from the page?')) return;
      holder.remove(); markDirty();
    });
    holder.appendChild(x);
  }

  function addItem(list) {
    var items = Array.prototype.filter.call(list.children, function (n) { return !n.classList.contains('rp-ui'); });
    if (!items.length) return;
    var copy = items[items.length - 1].cloneNode(true);
    copy.querySelectorAll('.rp-del').forEach(function (n) { n.remove(); });
    list.appendChild(copy);
    copy.querySelectorAll('[data-rp-ce]').forEach(function (el) { el.addEventListener('input', markDirty); });
    addDeleteBtn(copy);
    var media = copy.querySelector('img,video') || (/^(IMG|VIDEO)$/.test(copy.tagName) ? copy : null);
    markDirty();
    if (media) pickFile(media, true);
    copy.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- photo and video upload ----------
  function pickFile(media, isNew) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = isNew ? 'image/*,video/*' : (media.tagName === 'VIDEO' ? 'video/*,image/*' : 'image/*,video/*');
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var isVid = /^video\//.test(f.type);
      if (isVid && f.size > 25 * 1024 * 1024) { alertBox('That video is too big (over 25 MB). Please choose a shorter clip.'); return; }
      status('Uploading…');
      prepare(f).then(function (blob) { return upload(blob, isVid ? (f.name.split('.').pop() || 'mp4') : blob.type === 'image/jpeg' ? 'jpg' : (f.name.split('.').pop() || 'png'), blob.type || f.type); })
        .then(function (url) { media = swapMedia(media, url, isVid); markDirty(); status('Photo ready. Press Save to publish.'); })
        .catch(function () { status(''); alertBox('Upload did not work. Check the internet connection and try again.'); });
    };
    inp.click();
  }
  function alertBox(t) { window.alert(t); }

  function swapMedia(media, url, isVid) {
    var want = isVid ? 'VIDEO' : 'IMG';
    if (media.tagName === want) {
      media.setAttribute('src', url);
      if (isVid) { media.removeAttribute('poster'); media.load && media.load(); }
      else { media.removeAttribute('srcset'); }
      return media;
    }
    var n = document.createElement(isVid ? 'video' : 'img');
    Array.prototype.forEach.call(media.attributes, function (a) {
      if (!/^(src|poster|alt|muted|autoplay|loop|playsinline|preload|aria-label)$/.test(a.name)) n.setAttribute(a.name, a.value);
    });
    n.setAttribute('src', url);
    if (isVid) { ['muted', 'autoplay', 'loop', 'playsinline'].forEach(function (k) { n.setAttribute(k, ''); }); n.setAttribute('preload', 'auto'); }
    else n.setAttribute('alt', media.getAttribute('alt') || media.getAttribute('aria-label') || '');
    media.parentNode.replaceChild(n, media);
    return n;
  }

  function prepare(f) {
    // shrink big phone photos so the site stays fast; keep GIF/WebP animations as they are
    if (!/^image\/(jpeg|png|heic|heif)$/.test(f.type) || f.size < 400 * 1024) return Promise.resolve(f);
    return new Promise(function (res) {
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () {
        var max = 1600, w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(u); res(b || f); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { res(f); };
      img.src = u;
    });
  }
  function upload(blob, ext, type) {
    var path = PAGE + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + String(ext).toLowerCase().replace(/[^a-z0-9]/g, '');
    return authFetch('/storage/v1/object/' + BUCKET + '/' + path, {
      method: 'POST', headers: { 'Content-Type': type || 'application/octet-stream', 'x-upsert': 'false' }, body: blob
    }).then(function (r) {
      if (!r.ok) throw new Error('upload');
      return BASE + '/storage/v1/object/public/' + BUCKET + '/' + path;
    });
  }

  // ---------- save ----------
  function snapshot() {
    var box = site.cloneNode(true);
    box.querySelectorAll('.rp-ui,[data-clone]').forEach(function (n) { n.remove(); });
    box.querySelectorAll('.rp-wrap').forEach(function (w) { while (w.firstChild) w.parentNode.insertBefore(w.firstChild, w); w.remove(); });
    box.querySelectorAll('[data-rp-ce]').forEach(function (n) { n.removeAttribute('contenteditable'); n.removeAttribute('data-rp-ce'); });
    box.querySelectorAll('.rp-item,.rp-media').forEach(function (n) { n.classList.remove('rp-item', 'rp-media'); if (!n.className) n.removeAttribute('class'); });
    // undo things the page's own scripts add while it runs
    box.querySelectorAll('[data-reveal]').forEach(function (n) { n.textContent = n.textContent; });
    box.querySelectorAll('.dots').forEach(function (n) { n.innerHTML = ''; });
    box.querySelectorAll('.chips a.on,.filters button').forEach(function (n) { n.classList.remove('on'); });
    var fb = box.querySelector('.filters button'); if (fb) fb.classList.add('on');
    box.querySelectorAll('#mas figure').forEach(function (n) { n.style.removeProperty('display'); });
    box.querySelectorAll('.flip.on').forEach(function (n) { n.classList.remove('on'); });
    box.querySelectorAll('.fcard,.hcard,.sc,#under,#cue,#cue2,#heroMsg,#heroScrim,.under > *').forEach(function (n) {
      ['transform', 'opacity', 'filter', 'top', 'pointer-events'].forEach(function (p) { n.style.removeProperty(p); });
    });
    box.querySelectorAll('[style]').forEach(function (n) { if (!n.getAttribute('style').trim()) n.removeAttribute('style'); });
    box.querySelectorAll('video').forEach(function (v) { v.setAttribute('autoplay', ''); v.setAttribute('muted', ''); v.setAttribute('loop', ''); v.setAttribute('playsinline', ''); });
    clean(box);
    return box.innerHTML;
  }
  function save() {
    var b = bar.querySelector('[data-save]'); b.disabled = true; status('Saving…');
    authFetch('/rest/v1/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ slug: PAGE, html: snapshot(), updated_at: new Date().toISOString() })
    }).then(function (r) {
      b.disabled = false;
      if (r.status === 401 || r.status === 403) { status(''); alertBox('Your login has expired. Please log in again.'); store(SKEY, null); showLogin(); return; }
      if (!r.ok) throw new Error('save');
      dirty = false; status('Saved. Customers now see this version.');
    }).catch(function () { b.disabled = false; status(''); alertBox('Saving did not work. Check the internet connection and try again.'); });
  }

  function moreMenu() {
    var m = modal('<h2>More</h2><div class="rp-col">' +
      '<button type="button" class="rp-btn" data-reset>Reset this page to the original design</button>' +
      '<button type="button" class="rp-btn" data-out>Log out</button>' +
      '<button type="button" class="rp-btn" data-x>Close</button></div>');
    m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('[data-out]').onclick = function () {
      if (dirty && !confirmBox('You have unsaved changes. Log out anyway?')) return;
      authFetch('/auth/v1/logout', { method: 'POST' }).catch(function () {});
      store(SKEY, null); dirty = false; location.reload();
    };
    m.querySelector('[data-reset]').onclick = function () {
      if (!confirmBox('This removes all saved changes on this page and brings back the original design. Continue?')) return;
      authFetch('/rest/v1/pages?slug=eq.' + encodeURIComponent(PAGE), { method: 'DELETE' }).then(function (r) {
        if (!r.ok) throw new Error('reset'); dirty = false; location.reload();
      }).catch(function () { alertBox('That did not work. Try again.'); });
    };
  }

  var PUBLIC_EDITOR = !!(window.RP_CONFIG && window.RP_CONFIG.publicEditor);
  function openAdmin() { if (!PUBLIC_EDITOR) return; if (location.hash === '#admin') setTimeout(function () { session() ? startEditing() : showLogin(); }, 300); }
  window.addEventListener('hashchange', openAdmin);
  // the page's own scripts wait for this, so they run on the saved version
  window.RPready = loadSaved().then(function () { openAdmin(); });
})();
