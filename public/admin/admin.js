// Website Admin: sign in, then add, edit and delete events and news through /api/content. Tenders are issued in the
// apply portal's Tender Admin since 2026-12-18. An event photo is sent as base64 and referenced as 'upload:N'.
(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var PAGE = { events: '/events', news: '/news' };
  var TITLE = { events: 'Events', news: 'News' };
  var NOUN = { events: 'event', news: 'news item' };
  var state = { data: null, tab: 'events', current: null, opener: null, dirty: false, pending: null };
  var today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  var MB3 = 3 * 1024 * 1024;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Same rule as src/outreach/model.cjs isUpcoming.
  function isUpcoming(e) { return e.placement === 'upcoming' ? true : e.placement === 'past' ? false : (e.end || e.start) >= today; }

  function api(method, body) {
    return fetch('/api/' + (body && body.path || 'content'), {
      method: method, credentials: 'same-origin',
      headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Admin': '1' },
      body: method === 'GET' ? undefined : JSON.stringify(body.payload),
    }).then(function (r) {
      if (r.status === 401 && !(body && body.path === 'login')) { showLogin(); throw new Error('Please sign in again.'); }
      if (r.status === 204) return {};
      return r.json().catch(function () {
        return { error: r.status === 413 ? 'The files are too large to send. Each file can be at most 3 MB; upload them in separate saves.' : 'The server did not answer properly (' + r.status + '). Try again in a minute.' };
      }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Something went wrong.'); e.fields = j.fields; throw e; } return j; });
    });
  }

  var toastTimer;
  function status(kind, html) {
    var s = $('#status');
    clearTimeout(toastTimer);
    s.setAttribute('data-state', kind); s.innerHTML = html;
    if (kind === 'ok') toastTimer = setTimeout(function () { s.innerHTML = ''; s.removeAttribute('data-state'); }, 9000);
  }

  // ---------- sign in ----------
  function showLogin() { $('#login').hidden = false; $('#app').hidden = true; closePanel(); }
  function showApp(email) {
    $('#login').hidden = true; $('#app').hidden = false;
    $('#who').textContent = email; $('#who').title = email;
    load().then(function () { selectTab(state.tab); });
  }
  $('#login-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    $('#login-error').textContent = '';
    $('#login-submit').disabled = true;
    api('POST', { path: 'login', payload: { email: $('#login-email').value, password: $('#login-password').value } })
      .then(function () { $('#login-password').value = ''; return fetch('/api/login', { credentials: 'same-origin' }).then(function (r) { return r.json(); }); })
      .then(function (me) { showApp(me.email); })
      .catch(function (e) { $('#login-error').textContent = e.message; })
      .then(function () { $('#login-submit').disabled = false; });
  });
  $('#logout').addEventListener('click', function () { api('POST', { path: 'logout', payload: {} }).then(showLogin, showLogin); });

  // ---------- lists ----------
  function load() { return api('GET').then(function (d) { state.data = d; renderCounts(); }); }
  function renderCounts() {
    $$('[data-tab]').forEach(function (b) { b.querySelector('[data-count]').textContent = state.data[b.getAttribute('data-tab')].length; });
  }
  function sorted(tab) {
    var list = state.data[tab].slice();
    if (tab === 'events') list.sort(function (a, b) { var u = isUpcoming(b) - isUpcoming(a); return u || (isUpcoming(a) ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start)); });
    if (tab === 'news') list.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    return list;
  }
  function fmt(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    return +p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + p[0];
  }
  function rowParts(tab, x) {
    if (tab === 'events') {
      var up = isUpcoming(x);
      return { thumb: true, meta: fmt(x.start) + (x.venue ? ', ' + x.venue : ''), pill: up ? ['is-up', 'Upcoming'] : ['is-past', 'Past'] };
    }
    return { meta: (x.date ? fmt(x.date) + ', ' : '') + x.outlet, pill: null };
  }
  function summary(tab) {
    var list = state.data[tab];
    if (tab === 'events') { var u = list.filter(isUpcoming).length; return u + ' upcoming · ' + (list.length - u) + ' past'; }
    return list.length + (list.length === 1 ? ' story' : ' stories') + ' in the press';
  }
  function renderList() {
    var tab = state.tab;
    $('#section-title').textContent = TITLE[tab];
    $('#section-summary').textContent = summary(tab);
    $('#add-new').textContent = 'New ' + NOUN[tab];
    $('#list').innerHTML = sorted(tab).map(function (x) {
      var r = rowParts(tab, x);
      var current = state.current && state.current.id === x.id;
      return '<li data-row="' + esc(x.id) + '"' + (current ? ' class="is-current"' : '') + '>' +
        (r.thumb ? '<span class="a-thumb' + (x.image ? '" style="background-image:url(\'' + esc(x.image) + '\')"' : ' is-blank"') + '></span>' : '<span></span>') +
        '<span class="a-row-text"><span class="a-row-title">' + esc(x.title) + '</span><span class="a-row-meta">' + esc(r.meta) + '</span></span>' +
        (r.pill ? '<span class="pill ' + r.pill[0] + '">' + r.pill[1] + '</span>' : '<span></span>') +
        '<span class="a-actions"><button type="button" class="a-btn a-ghost a-small" data-edit>Edit</button><button type="button" class="a-btn a-danger a-small" data-delete>Delete</button></span></li>';
    }).join('');
    applySearch();
  }
  function applySearch() {
    var q = $('#search').value.trim().toLowerCase(), shown = 0;
    $$('#list [data-row]').forEach(function (li) {
      var ok = !q || li.querySelector('.a-row-title').textContent.toLowerCase().indexOf(q) > -1;
      li.hidden = !ok; if (ok) shown++;
    });
    $('#list-empty').hidden = shown > 0 || !q;
  }
  $('#search').addEventListener('input', applySearch);

  $('#list').addEventListener('click', function (ev) {
    var li = ev.target.closest('[data-row]'); if (!li) return;
    var id = li.getAttribute('data-row');
    var item = state.data[state.tab].filter(function (x) { return x.id === id; })[0];
    var actions = li.querySelector('.a-actions');
    if (ev.target.closest('[data-delete]')) {
      actions.classList.add('is-confirm');
      actions.innerHTML = '<span class="a-muted">Delete?</span><button type="button" class="a-btn a-danger a-small" data-confirm-delete>Yes, delete</button><button type="button" class="a-btn a-ghost a-small" data-cancel>Keep</button>';
      return;
    }
    if (ev.target.closest('[data-cancel]')) { renderList(); return; }
    if (ev.target.closest('[data-confirm-delete]')) {
      status('busy', 'Deleting…');
      api('POST', { payload: { kind: state.tab, action: 'delete', id: id } }).then(function () {
        if (state.current && state.current.id === id) closePanel();
        return load().then(function () { renderList(); status('ok', 'Deleted. The page updates in about 1–2 minutes.'); });
      }).catch(function (e) { status('error', esc(e.message)); renderList(); });
      return;
    }
    if (ev.target.closest('.a-actions') && !ev.target.closest('[data-edit]')) return;
    if (state.current && state.current.id === id && !$('#panel').hidden) return;
    guard(function () { openForm(item, li); });
  });

  function selectTab(tab) {
    state.tab = tab;
    $$('[data-tab]').forEach(function (b) { if (b.getAttribute('data-tab') === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('#search').value = '';
    closePanel(); renderList();
  }
  $$('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { guard(function () { selectTab(b.getAttribute('data-tab')); }); }); });
  $('#add-new').addEventListener('click', function (ev) { var btn = ev.currentTarget; guard(function () { openForm(null, btn); }); });
  function saved(r) { status('ok', 'Saved. Live on the site in about 1–2 minutes. <a href="' + PAGE[state.tab] + '" target="_blank" rel="noopener">View the page</a>'); }

  // ---------- panel ----------
  function closePanel() {
    state.current = null;
    $('#panel').hidden = true; $('#scrim').hidden = true;
    $('#app').classList.remove('has-panel');
    $('#item-form').removeAttribute('data-id');
    if (state.opener && document.contains(state.opener)) state.opener.focus();
    state.opener = null;
  }
  // Unsaved edits are never dropped silently: leaving the form asks first (inline, no browser dialog).
  function guard(fn) {
    if ($('#panel').hidden || !state.dirty) return fn();
    state.pending = fn;
    $('#unsaved').hidden = false;
    $('[data-keep]').focus();
  }
  var closeAndList = function () { closePanel(); renderList(); };
  $('#scrim').addEventListener('click', function () { guard(closeAndList); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || $('#panel').hidden || $('#item-form').contains(e.target)) return;
    guard(closeAndList);
  });
  $('#item-form').addEventListener('input', function () { state.dirty = true; });
  $('#item-form').addEventListener('change', function () { state.dirty = true; });
  $('#item-form').addEventListener('click', function (e) {
    if (e.target.closest('[data-keep]')) { $('#unsaved').hidden = true; state.pending = null; }
    if (e.target.closest('[data-discard]')) { var fn = state.pending; state.dirty = false; state.pending = null; if (fn) fn(); }
  });

  function field(name, label, value, opts) {
    opts = opts || {};
    var input = opts.type === 'textarea'
      ? '<textarea name="' + name + '"' + (opts.rows ? ' rows="' + opts.rows + '"' : '') + '>' + esc(value) + '</textarea>'
      : opts.type === 'select'
        ? '<select name="' + name + '">' + opts.options.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === value ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
        : '<input name="' + name + '" type="' + (opts.type || 'text') + '" value="' + esc(value) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + '>';
    return '<label>' + label + (opts.hint ? ' <span class="a-hint">' + opts.hint + '</span>' : '') + input + '<span class="a-field-err" data-error-for="' + (opts.errorFor || name) + '"></span></label>';
  }
  var group = function (title, html) { return '<div class="a-group"><h3>' + title + '</h3>' + html + '</div>'; };

  function openForm(item, opener) {
    state.current = item;
    state.dirty = false; state.pending = null;
    state.opener = opener || null;
    var f = $('#item-form'), x = item || {}, body = '';
    if (state.tab === 'events') {
      var placement = x.placement || 'auto';
      body = group('Basics', field('title', 'Title', x.title) +
          field('blurb', 'Short description', x.blurb, { type: 'textarea', rows: 3, hint: 'Shown on the event card.' }) +
          field('body', 'Full write-up', (x.body || []).join('\n\n'), { type: 'textarea', rows: 6, hint: 'Optional, for the event page. Leave a blank line between paragraphs.' })) +
        group('Show on site as', '<div class="a-seg" role="radiogroup" aria-label="Show on site as">' +
          [['auto', 'Auto'], ['upcoming', 'Upcoming'], ['past', 'Past']].map(function (o) { return '<label><input type="radio" name="placement" value="' + o[0] + '"' + (placement === o[0] ? ' checked' : '') + '>' + o[1] + '</label>'; }).join('') +
          '</div><p class="a-hint" id="placement-hint"></p><span class="a-field-err" data-error-for="placement"></span>') +
        group('When and where', '<div class="a-row2">' + field('start', 'Date', x.start, { type: 'date' }) + field('end', 'End date', x.end, { type: 'date', hint: 'If more than one day.' }) + '</div>' +
          '<div class="a-row2">' + field('time', 'Time', x.time, { ph: '10:30 AM to 1 PM' }) + field('venue', 'Venue', x.venue) + '</div>') +
        group('Photo', '<label class="a-drop" id="drop"><input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp">' +
          '<img id="photo-preview" alt=""' + (x.image ? ' src="' + esc(x.image) + '"' : ' hidden') + '><span id="drop-text">' + (x.image ? 'Drop a new photo here or click to replace it' : 'Drop a photo here or click to choose') + '<br><span class="a-hint">JPG, PNG or WebP, up to 3 MB. <b id="photo-need"></b></span></span></label>' +
          '<span class="a-field-err" data-error-for="image"></span>' +
          field('imageAlt', 'Photo description', x.imageAlt, { hint: 'For screen readers.' })) +
        group('Links', field('register', 'Registration link', x.register, { ph: 'https://' }) + field('recap', 'Recap link', x.recap, { ph: 'https://', hint: 'If the recap lives elsewhere, such as LinkedIn.' }) +
          (item && !x.recap ? '<p class="a-readonly">Event page: /events/' + esc(x.id) + '</p>' : ''));
    } else {
      body = group('Article', field('title', 'Headline', x.title) +
        '<div class="a-row2">' + field('outlet', 'Outlet', x.outlet, { ph: 'The Economic Times' }) + field('date', 'Date', x.date, { type: 'date' }) + '</div>' +
        field('url', 'Article link', x.url, { ph: 'https://' }));
    }
    f.innerHTML = '<div class="a-panel-head"><h2>' + (item ? 'Edit ' : 'New ') + NOUN[state.tab] + '</h2><button type="button" class="a-close" id="close" aria-label="Close">×</button></div>' +
      '<div class="a-panel-body">' + body + '</div>' +
      '<div class="a-unsaved" id="unsaved" role="alert" hidden><span>You have unsaved changes.</span><button type="button" class="a-btn a-danger a-small" data-discard>Discard changes</button><button type="button" class="a-btn a-small" data-keep>Keep editing</button></div>' +
      '<div class="a-panel-foot"><button type="submit" class="a-btn" id="save">' + (item ? 'Save changes' : 'Add ' + NOUN[state.tab]) + '</button><button type="button" class="a-btn a-ghost" id="cancel">Cancel</button></div>';
    if (item) f.setAttribute('data-id', item.id); else f.removeAttribute('data-id');
    $('#panel').hidden = false; $('#scrim').hidden = false;
    $('#app').classList.add('has-panel');
    $('#panel').scrollTop = 0;

    if (state.tab === 'events') wireEvent(f);
    $('#cancel').addEventListener('click', function () { closePanel(); renderList(); });
    $('#close').addEventListener('click', function () { closePanel(); renderList(); });
    renderList();
    f.title.focus({ preventScroll: true });
  }

  function wireEvent(f) {
    var hint = function () {
      var v = (f.querySelector('[name=placement]:checked') || {}).value;
      var e = { placement: v, start: f.start.value, end: f.end.value };
      var up = e.start ? isUpcoming(e) : v === 'upcoming';
      $('#placement-hint').textContent = v === 'auto' ? 'Shows as upcoming until the date has passed, then moves to past.' : v === 'upcoming' ? 'Always shows as upcoming, whatever the date.' : 'Always shows under past events.';
      $('#photo-need').textContent = up ? 'Required: this event shows as upcoming.' : '';
    };
    $$('[name=placement]', f).forEach(function (r) { r.addEventListener('change', hint); });
    f.start.addEventListener('input', hint); f.end.addEventListener('input', hint);
    hint();
    var drop = $('#drop'), input = f.imageFile;
    var show = function () {
      var file = input.files[0]; if (!file) return;
      var img = $('#photo-preview'); img.src = URL.createObjectURL(file); img.hidden = false;
      $('#drop-text').firstChild.textContent = file.name;
    };
    input.addEventListener('change', show);
    ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      if (e.dataTransfer.files[0]) { var dt = new DataTransfer(); dt.items.add(e.dataTransfer.files[0]); input.files = dt.files; show(); }
    });
  }

  function readFile(file) {
    return new Promise(function (ok, bad) {
      var fr = new FileReader();
      fr.onload = function () { ok({ name: file.name, data: String(fr.result).split(',')[1] }); };
      fr.onerror = function () { bad(new Error('Could not read ' + file.name)); };
      fr.readAsDataURL(file);
    });
  }

  $('#item-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = ev.target, x = state.current || {}, uploads = [], jobs = [], tooBig = null;
    var val = function (n) { return f[n] && f[n].value != null ? String(f[n].value).trim() : ''; };
    var upload = function (file) { if (file.size > MB3) tooBig = file.name; var n = uploads.length; uploads.push(null); jobs.push(readFile(file).then(function (u) { uploads[n] = u; })); return 'upload:' + n; };
    var item = { id: x.id || '' };
    if (state.tab === 'events') {
      ['title', 'start', 'end', 'time', 'venue', 'blurb', 'imageAlt', 'register', 'recap'].forEach(function (n) { item[n] = val(n); });
      item.placement = (f.querySelector('[name=placement]:checked') || {}).value || 'auto';
      item.body = val('body') ? val('body').split(/\n\s*\n/).map(function (p) { return p.replace(/\s*\n\s*/g, ' ').trim(); }).filter(Boolean) : [];
      item.image = f.imageFile.files[0] ? upload(f.imageFile.files[0]) : (x.image || '');
      item.source = x.source || '';
    } else {
      ['title', 'outlet', 'date', 'url'].forEach(function (n) { item[n] = val(n); });
      item.dateLabel = x.date === item.date ? (x.dateLabel || '') : '';
    }
    $$('[data-error-for]').forEach(function (e) { e.textContent = ''; });
    // Vercel accepts about 4.5 MB per request, and files grow by a third when sent.
    if (tooBig) return status('error', esc('"' + tooBig + '" is larger than 3 MB. Compress it and choose it again.'));
    status('busy', 'Saving…');
    $('#save').disabled = true;
    Promise.all(jobs).then(function () {
      return api('POST', { payload: { kind: state.tab, action: 'save', item: item, uploads: uploads } });
    }).then(function (r) {
      return load().then(function () {
        var fresh = state.data[state.tab].filter(function (y) { return y.id === r.id; })[0];
        if (fresh) openForm(fresh); else { closePanel(); renderList(); }
        saved(r);
      });
    }).catch(function (e) {
      status('error', esc(e.message));
      Object.keys(e.fields || {}).forEach(function (k) { var el = $('[data-error-for="' + k + '"]'); if (el) el.textContent = e.fields[k]; });
      var first = $('.a-field-err:not(:empty)'); if (first) first.scrollIntoView({ block: 'center' });
    }).then(function () { if ($('#save')) $('#save').disabled = false; });
  });

  fetch('/api/login', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (me) { if (me) showApp(me.email); else showLogin(); }, showLogin);
})();
