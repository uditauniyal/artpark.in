// Vendor registration (/tenders/register, src/pages/vendor-register.cjs), in three steps against the apply API:
// 1. email -> POST /auth/request-otp {app: 'vendor'}; 2. the 6-digit code -> POST /auth/verify-otp, whose access token
// stays in this script's memory only; 3. the company's details -> POST /vendor/register. Each document goes straight to
// storage as it is picked: POST /vendor/me/files/upload-url, PUT the file to the signed URL, POST /vendor/me/files/confirm.
(function () {
  'use strict';
  var root = document.querySelector('[data-vendor-register]');
  if (!root) return;

  var API = root.getAttribute('data-api');
  var MB10 = 10 * 1024 * 1024;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // The same checks as the API's vendor registration.
  var GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  var PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
  var IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
  var PIN_RE = /^[0-9]{6}$/;
  var AMOUNT_RE = /^\d+(\.\d{1,2})?$/;
  var RULES = { length: /^[\s\S]{8,}$/, upper: /[A-Z]/, lower: /[a-z]/, number: /[0-9]/, symbol: /[^A-Za-z0-9]/ };
  var MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
  var DECLS = ['decl_not_debarred', 'decl_no_conflict', 'decl_truthful'];
  var EXISTS = {
    pending: 'Your registration is with us and waiting for approval. We\'ll email you when it\'s approved.',
    approved: 'Your registration is approved. Sign in to see the open tenders and bid.',
    rejected: 'Your registration needs changes. Sign in to see why, update it and send it again.',
    suspended: 'Your vendor account is suspended. Write to connect@artpark.in to find out more.',
  };

  var $ = function (s, el) { return (el || root).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); };
  var steps = { email: $('[data-step="email"]'), code: $('[data-step="code"]'), form: $('[data-step="form"]'), exists: $('[data-step="exists"]'), done: $('[data-step="done"]') };
  var emailForm = steps.email, codeForm = steps.code, form = steps.form;
  var msg = function (f) { return f.querySelector('[data-msg]'); };

  // The session lives here only: never in storage or cookies.
  var session = { email: '', token: '', refresh: '', resume: false };
  var docs = {};      // document kind -> the object /vendor/me/files/confirm returned
  var uploading = {}; // document kind -> number of the upload in flight
  var uploads = 0, dirty = false, sent = false;

  var setMsg = function (el, text, err) { el.textContent = text; el.style.color = err ? 'var(--accent-coral)' : 'var(--ink-dim)'; el.style.fontWeight = err ? '600' : '400'; };
  var busy = function (f, on) { var b = f.querySelector('button[type="submit"]'); b.disabled = on; b.style.opacity = on ? '0.6' : ''; };

  // Shows one step, marks the step list, and moves focus to the step's first control (or its heading).
  function show(name, focusEl) {
    Object.keys(steps).forEach(function (k) { steps[k].hidden = k !== name; });
    var at = { email: 0, code: 1, form: 2 }[name];
    $$('[data-step-mark]').forEach(function (li, i) {
      li.classList.toggle('is-done', at === undefined || i < at);
      if (i === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    var target = focusEl || steps[name].querySelector('h2');
    if (!focusEl) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    var top = steps[name].getBoundingClientRect().top;
    if (top < 80 || top > window.innerHeight * 0.6) window.scrollTo({ top: window.scrollY + top - 140, behavior: 'smooth' });
  }

  // ---------- API ----------
  // Error text: {detail: {message}}, {detail: '…'}, {detail: [{loc, msg}]} (FastAPI validation), {error: {message}} or {message}.
  function apiMessage(b, status) {
    var d = b && b.detail;
    if (d && d.message) return d.message;
    if (typeof d === 'string') return d;
    if (Array.isArray(d) && d.length) return 'Please check the highlighted fields.';
    if (b && b.error && b.error.message) return b.error.message;
    if (b && b.message) return b.message;
    if (status === 429) return 'Too many tries. Wait a few minutes and try again.';
    return 'Something went wrong (' + status + '). Try again in a minute, or write to connect@artpark.in.';
  }
  function call(method, path, body, auth) {
    var headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (auth) headers.Authorization = 'Bearer ' + session.token;
    return fetch(API + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
      .catch(function () { throw new Error('We could not reach the server. Check your connection and try again.'); })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (b) {
          if (r.ok) return b;
          var e = new Error(apiMessage(b, r.status));
          e.status = r.status; e.body = b;
          throw e;
        });
      });
  }
  // Signed-in call. Access tokens last about an hour, and the form can take longer: on a 401 the refresh token buys a
  // new one once; if that fails too, the visitor confirms the email again (resume) and keeps everything entered so far.
  function authed(method, path, body) {
    return call(method, path, body, true).catch(function (e) {
      if (e.status !== 401) throw e;
      return call('POST', '/auth/refresh', { refresh_token: session.refresh })
        .then(function (t) { session.token = t.access_token; session.refresh = t.refresh_token; }, function () { throw e; })
        .then(function () { return call(method, path, body, true); })
        .catch(function (e2) { if (e2.status === 401) e2.expired = true; throw e2; });
    });
  }

  // ---------- Step 1: email ----------
  emailForm.addEventListener('input', function () { setMsg(msg(emailForm), '', false); });
  emailForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = emailForm.elements.email.value.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return setMsg(msg(emailForm), 'Please enter a valid email.', true);
    busy(emailForm, true);
    setMsg(msg(emailForm), 'Sending the code…', false);
    call('POST', '/auth/request-otp', { email: email, app: 'vendor' }).then(function () {
      session.email = email;
      $$('[data-email]').forEach(function (el) { el.textContent = email; });
      setMsg(msg(emailForm), '', false);
      setMsg(msg(codeForm), '', false);
      codeForm.elements.code.value = '';
      show('code', codeForm.elements.code);
    }, function (err) { setMsg(msg(emailForm), err.message, true); }).then(function () { busy(emailForm, false); });
  });

  // ---------- Step 2: the code ----------
  var resendBtn = $('[data-resend]');
  // After a code goes out, "Send a new code" rests for 30 seconds (the API allows a few per quarter hour).
  function sendCodeAgain(note) {
    resendBtn.disabled = true;
    setMsg(msg(codeForm), 'Sending a new code…', false);
    return call('POST', '/auth/request-otp', { email: session.email, app: 'vendor' }).then(function () {
      setMsg(msg(codeForm), note || 'A new code is on its way to ' + session.email + '.', false);
      setTimeout(function () { resendBtn.disabled = false; }, 30000);
    }, function (err) {
      setMsg(msg(codeForm), err.message, true);
      resendBtn.disabled = false;
    });
  }
  resendBtn.addEventListener('click', function () { sendCodeAgain(); });
  $('[data-change-email]').addEventListener('click', function () { show('email', emailForm.elements.email); });
  codeForm.addEventListener('input', function () { setMsg(msg(codeForm), '', false); });
  codeForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var code = codeForm.elements.code.value.replace(/\D/g, '');
    if (code.length !== 6) return setMsg(msg(codeForm), 'Enter the 6-digit code from the email.', true);
    busy(codeForm, true);
    setMsg(msg(codeForm), 'Checking the code…', false);
    call('POST', '/auth/verify-otp', { email: session.email, token: code }).then(function (t) {
      session.token = t.access_token;
      session.refresh = t.refresh_token;
      setMsg(msg(codeForm), '', false);
      if (session.resume) {
        session.resume = false;
        show('form', form.querySelector('button[type="submit"]'));
        return setMsg(msg(form), 'Email confirmed again. If a document did not upload, choose it again, then submit.', false);
      }
      // An email that already has a vendor registration goes to its status, not a second form.
      return authed('GET', '/vendor/me').then(function (me) { return me && me.vendor; }, function () { return null; }).then(function (vendor) {
        if (vendor) {
          $('[data-exists-text]').textContent = EXISTS[vendor.status] || EXISTS.pending;
          return show('exists');
        }
        var ce = form.elements.contact_email;
        if (!ce.value) ce.value = session.email;
        show('form');
      });
    }, function (err) { setMsg(msg(codeForm), err.message, true); }).then(function () { busy(codeForm, false); });
  });

  // The session ran out mid-form: a new code to the same email, then back to the form with everything kept.
  function resume() {
    session.resume = true;
    session.token = session.refresh = '';
    $('[data-change-email]').hidden = true;
    codeForm.elements.code.value = '';
    show('code', codeForm.elements.code);
    sendCodeAgain('Your session timed out, so we sent a new code to ' + session.email + '. Enter it to carry on; your answers are kept.');
  }

  // ---------- Step 3: the company's details ----------
  var el = form.elements;
  var val = function (n) { return el[n].value.trim(); };
  var isIndia = function () { return /^(india|bharat)$/i.test(val('country') || 'India'); };
  var thisYear = new Date(Date.now() + 5.5 * 3600e3).getUTCFullYear();

  // Turnover rows: the last three completed financial years (April to March, India time).
  var now = new Date(Date.now() + 5.5 * 3600e3);
  var lastFY = now.getUTCMonth() >= 3 ? now.getUTCFullYear() - 1 : now.getUTCFullYear() - 2;
  var FY = [0, 1, 2].map(function (i) { var y = lastFY - i; return y + '-' + String(y + 1).slice(2); });
  $$('[data-fy-label]').forEach(function (s) { s.textContent = 'FY ' + FY[+s.getAttribute('data-fy-label')]; });

  // Category chips (Partnerships chip style).
  var chips = $$('[data-chips="categories"] [data-chip]');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      setError('categories', '');
      dirty = true;
    });
  });

  // Which documents are needed follows the answers (the API applies the same rules).
  function neededDocs() {
    var need = ['pan_card'], type = el.entity_type.value;
    if (val('gstin')) need.push('gst_certificate');
    if (type && type !== 'sole_proprietor' && type !== 'partnership') need.push('incorporation_certificate');
    if (val('msme_udyam')) need.push('udyam_certificate');
    if (val('dpiit_number')) need.push('dpiit_certificate');
    if (val('bank_account_number')) need.push('cancelled_cheque');
    return need;
  }
  function markNeeded() {
    var need = neededDocs();
    $$('[data-doc]').forEach(function (box) { box.querySelector('[data-need]').hidden = need.indexOf(box.getAttribute('data-doc')) === -1; });
    var pin = $('label[for="vr-pincode"]');
    pin.textContent = (isIndia() ? 'PIN code' : 'Postal code') + ' *';
  }

  function setError(key, text) {
    var box = root.querySelector('[data-err-for="' + CSS.escape(key) + '"]');
    if (!box) return false;
    box.textContent = text;
    var ctl = el[key] && el[key].nodeType ? el[key] : null;
    if (ctl) { if (text) ctl.setAttribute('aria-invalid', 'true'); else ctl.removeAttribute('aria-invalid'); }
    return true;
  }
  function clearErrors() { $$('[data-err-for]', form).forEach(function (b) { setError(b.getAttribute('data-err-for'), ''); }); }

  form.addEventListener('input', function (e) {
    dirty = true;
    var n = e.target.name;
    if (!n) return;
    setError(/^turnover_/.test(n) ? 'turnover' : n, '');
    if (n === 'password' || n === 'password2') { paintRules(); setError('password2', ''); }
    if (/^(gstin|msme_udyam|dpiit_number|bank_account_number|country)$/.test(n)) markNeeded();
    setMsg(msg(form), '', false);
  });
  form.addEventListener('change', function (e) {
    if (e.target.name === 'entity_type') { markNeeded(); setError('documents.incorporation_certificate', ''); }
    if (DECLS.indexOf(e.target.name) > -1) setError(e.target.name, '');
  });
  // Identity numbers are written in capitals.
  $$('[data-upper]', form).forEach(function (i) { i.addEventListener('blur', function () { i.value = i.value.toUpperCase().replace(/\s+/g, ''); }); });

  function paintRules() {
    var pw = el.password.value;
    $$('[data-rule]', form).forEach(function (li) { li.classList.toggle('is-ok', RULES[li.getAttribute('data-rule')].test(pw)); });
  }

  // ---------- Documents: straight to storage as each one is picked ----------
  var fmtSize = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };
  $$('[data-file]', form).forEach(function (input) {
    input.addEventListener('change', function () {
      var file = input.files[0];
      if (file) upload(input.getAttribute('data-file'), file, input.closest('[data-doc]'));
      input.value = ''; // picking the same file again still uploads it
    });
  });
  function upload(kind, file, box) {
    var status = box.querySelector('[data-doc-status]');
    var label = box.querySelector('[data-file-label]');
    var paint = function (text, state) { status.textContent = text; status.setAttribute('data-state', state); };
    var kept = function () { return docs[kind] ? ' The earlier file, ' + docs[kind].name + ', stays.' : ''; }; // a failed replacement keeps it
    var ext = (file.name.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
    var mime = MIME[ext] || (/^(application\/pdf|image\/jpeg|image\/png)$/.test(file.type) ? file.type : '');
    dirty = true;
    setError('documents.' + kind, '');
    if (!mime) return paint('"' + file.name + '" is not a PDF, JPG or PNG file.' + kept(), 'error');
    if (file.size > MB10) return paint('"' + file.name + '" is larger than 10 MB. Compress it and choose it again.' + kept(), 'error');
    var mine = ++uploads;
    uploading[kind] = mine;
    paint('Uploading ' + file.name + '…', 'busy');
    authed('POST', '/vendor/me/files/upload-url', { kind: kind, name: file.name, mime: mime })
      .then(function (u) {
        return fetch(u.signed_url, { method: 'PUT', body: file, headers: { 'content-type': mime } })
          .catch(function () { throw new Error('The upload did not go through. Check your connection and choose the file again.'); })
          .then(function (r) { if (!r.ok) throw new Error('The upload did not go through (' + r.status + '). Choose the file again.'); return u; });
      })
      .then(function (u) { return authed('POST', '/vendor/me/files/confirm', { kind: kind, path: u.path, name: file.name, mime: mime }); })
      .then(function (d) {
        if (uploading[kind] !== mine) return;
        docs[kind] = d;
        label.textContent = 'Replace the file';
        paint('Uploaded: ' + d.name + ' · ' + fmtSize(d.size), 'ok');
      }, function (err) {
        if (uploading[kind] !== mine) return;
        paint((err.expired ? 'Not uploaded: your session timed out. Choose the file again after you confirm your email.' : err.message) + kept(), 'error');
        if (err.expired && !session.resume) resume();
      })
      .then(function () { if (uploading[kind] === mine) delete uploading[kind]; });
  }

  // ---------- Submit ----------
  function collect() {
    var opt = function (n) { return val(n) || null; };
    var up = function (n) { return val(n).toUpperCase().replace(/\s+/g, '') || null; };
    var int = function (n) { return val(n) === '' ? null : /^\d+$/.test(val(n)) ? Number(val(n)) : NaN; };
    return {
      legal_name: val('legal_name'), trade_name: opt('trade_name'), entity_type: el.entity_type.value, year_incorporated: int('year_incorporated'), cin: up('cin'), website: opt('website'),
      gstin: up('gstin'), pan: up('pan') || '', address_line: val('address_line'), city: val('city'), state: val('state'), pincode: val('pincode').replace(/\s+/g, ''), country: val('country') || 'India',
      categories: chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).map(function (c) { return c.getAttribute('data-chip'); }),
      capabilities: opt('capabilities'),
      turnover: FY.map(function (fy, i) { return { fy: fy, raw: val('turnover_' + i).replace(/[,\s₹]/g, '') }; }).filter(function (r) { return r.raw; }).map(function (r) { return { fy: r.fy, amount_inr: AMOUNT_RE.test(r.raw) ? Number(r.raw) : NaN }; }),
      employees: int('employees'),
      msme_udyam: up('msme_udyam'), dpiit_number: up('dpiit_number'), mii_class: el.mii_class.value || null,
      contact_name: val('contact_name'), contact_designation: opt('contact_designation'), contact_email: val('contact_email').toLowerCase(), contact_phone: val('contact_phone'),
      alt_contact_name: opt('alt_contact_name'), alt_contact_email: val('alt_contact_email').toLowerCase() || null, alt_contact_phone: opt('alt_contact_phone'),
      bank_account_name: opt('bank_account_name'), bank_account_number: val('bank_account_number').replace(/\s+/g, '') || null, bank_ifsc: up('bank_ifsc'), bank_name: opt('bank_name'),
      documents: docs,
      decl_not_debarred: el.decl_not_debarred.checked, decl_no_conflict: el.decl_no_conflict.checked, decl_truthful: el.decl_truthful.checked,
      password: el.password.value,
    };
  }
  function check(b) {
    var e = {};
    var need = function (k) { if (!b[k]) e[k] = 'Required.'; };
    need('legal_name');
    if (!b.entity_type) e.entity_type = 'Choose one.';
    if (b.year_incorporated !== null && !(b.year_incorporated >= 1800 && b.year_incorporated <= thisYear)) e.year_incorporated = 'A year from 1800 to ' + thisYear + '.';
    if (b.gstin && !GSTIN_RE.test(b.gstin)) e.gstin = 'A GSTIN has 15 characters, like 29ABCDE1234F1Z5.';
    if (!b.pan) e.pan = 'Required.'; else if (!PAN_RE.test(b.pan)) e.pan = 'A PAN has 10 characters, like ABCDE1234F.';
    need('address_line'); need('city'); need('state');
    if (!b.pincode) e.pincode = 'Required.'; else if (isIndia() && !PIN_RE.test(b.pincode)) e.pincode = 'A PIN code has 6 digits.';
    if (!b.categories.length) e.categories = 'Choose at least one.';
    if (b.turnover.some(function (r) { return isNaN(r.amount_inr); })) e.turnover = 'Amounts in rupees, in digits, like 25000000.';
    if (b.employees !== null && isNaN(b.employees)) e.employees = 'A whole number.';
    need('contact_name');
    if (!b.contact_email) e.contact_email = 'Required.'; else if (!EMAIL_RE.test(b.contact_email)) e.contact_email = 'Please enter a valid email.';
    need('contact_phone');
    if (b.alt_contact_email && !EMAIL_RE.test(b.alt_contact_email)) e.alt_contact_email = 'Please enter a valid email.';
    if (b.bank_ifsc && !IFSC_RE.test(b.bank_ifsc)) e.bank_ifsc = 'An IFSC has 11 characters, like SBIN0001234.';
    neededDocs().forEach(function (k) { if (!docs[k]) e['documents.' + k] = 'Upload this document.'; });
    DECLS.forEach(function (k) { if (!b[k]) e[k] = 'Please confirm this.'; });
    if (!Object.keys(RULES).every(function (k) { return RULES[k].test(b.password); })) e.password = 'Use at least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.';
    if (el.password2.value !== b.password) e.password2 = 'The passwords do not match.';
    return e;
  }
  // Shows field errors (ours, or the API's {field: message}); returns the messages that have no field on the page.
  function showErrors(map) {
    var loose = [];
    Object.keys(map).forEach(function (k) { if (!setError(k, map[k])) loose.push(map[k]); });
    var first = $$('[data-err-for]', form).filter(function (b) { return b.textContent; })[0];
    if (first) {
      var box = first.closest('.vr-field, .vr-doc, .vr-decls > div');
      var ctl = box && box.querySelector('input:not([type="hidden"]), select, textarea, button');
      if (ctl) ctl.focus({ preventScroll: true });
      first.closest('.vr-field, .vr-doc, .vr-decls > div').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    return loose;
  }
  // FastAPI validation errors: loc ['body', 'turnover', 0, 'amount_inr'] -> 'turnover'; documents -> 'documents.<kind>'.
  function validationFields(list) {
    var out = {};
    list.forEach(function (x) {
      var p = (x.loc || []).filter(function (s) { return s !== 'body'; });
      var k = p[0] === 'documents' && p[1] ? 'documents.' + p[1] : /^turnover/.test(p[0]) ? 'turnover' : String(p[0]);
      if (!out[k]) out[k] = x.msg;
    });
    return out;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErrors();
    if (Object.keys(uploading).length) return setMsg(msg(form), 'Wait for the documents to finish uploading, then submit.', true);
    var body = collect(), errs = check(body);
    if (Object.keys(errs).length) {
      showErrors(errs);
      return setMsg(msg(form), 'Please fix the highlighted fields.', true);
    }
    busy(form, true);
    setMsg(msg(form), 'Submitting your registration…', false);
    authed('POST', '/vendor/register', body).then(function () {
      sent = true;
      session.token = session.refresh = '';
      show('done');
    }, function (err) {
      if (err.expired) return resume();
      var d = err.body && err.body.detail;
      var loose = d && d.fields ? showErrors(d.fields) : Array.isArray(d) ? showErrors(validationFields(d)) : [];
      setMsg(msg(form), [err.message].concat(loose.filter(function (m) { return m !== err.message; })).join(' '), true);
    }).then(function () { busy(form, false); });
  });

  // A long form: leaving it half filled asks first.
  window.addEventListener('beforeunload', function (e) {
    if (dirty && !sent) { e.preventDefault(); e.returnValue = ''; }
  });

  markNeeded();
  paintRules();
})();
