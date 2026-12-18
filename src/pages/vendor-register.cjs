// Vendor registration for the tender portal (2026-12-18): email, a 6-digit code, then the company's details, documents
// and a password, sent to the apply API by public/js/tenders-register.js. Approved vendors sign in at apply.artpark.in
// and bid there. The fields follow the API's vendor registration (VendorIn).
const { esc, page, pageIntro, R } = require('../lib.cjs');

const CATEGORIES = ['Equipment', 'IT hardware', 'Software & cloud', 'Lab consumables', 'Robotics & automation', 'Electronics & components', 'Fabrication & manufacturing', 'Civil & interior works', 'Facility services', 'Professional & consulting services', 'Events & marketing', 'Travel & logistics', 'Other'];
const ENTITY_TYPES = [['sole_proprietor', 'Sole proprietorship'], ['partnership', 'Partnership firm'], ['llp', 'Limited liability partnership (LLP)'], ['private_limited', 'Private limited company'], ['public_limited', 'Public limited company'], ['not_for_profit', 'Section 8 company, trust or society'], ['government', 'Government body or PSU'], ['other', 'Other']];
// Public Procurement (Preference to Make in India) Order: supplier classes by local content.
const MII = [['', 'Not declared'], ['class1', 'Class-I local supplier (local content 50% or more)'], ['class2', 'Class-II local supplier (more than 20%, under 50%)'], ['non_local', 'Non-local supplier (20% or less)']];
const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
// When each document is needed is decided in the script from the answers (the same rules as the API).
const DOCS = [
  ['pan_card', 'PAN card', 'Needed from every vendor.'],
  ['gst_certificate', 'GST registration certificate', 'Needed if you give a GSTIN.'],
  ['incorporation_certificate', 'Certificate of incorporation or registration', 'Needed unless you are a sole proprietorship or a partnership firm.'],
  ['udyam_certificate', 'Udyam registration certificate', 'Needed if you give a Udyam number.'],
  ['dpiit_certificate', 'DPIIT recognition certificate', 'Needed if you give a DPIIT number.'],
  ['cancelled_cheque', 'Cancelled cheque', 'Needed if you give a bank account.'],
];
const DECLARATIONS = [
  ['decl_not_debarred', 'We are not blacklisted or debarred by any government department, public sector undertaking or other public body.'],
  ['decl_no_conflict', 'We have no conflict of interest with ARTPARK, its directors or its staff.'],
  ['decl_truthful', 'The details and documents in this registration are true and complete.'],
];
const PASSWORD_RULES = [['length', 'At least 8 characters'], ['upper', 'An uppercase letter'], ['lower', 'A lowercase letter'], ['number', 'A number'], ['symbol', 'A symbol, such as ! or #']];

const FLOAT = [
  { kind: 'doc', tag: 'PDF', text: 'PAN card', sub: 'Needed from every vendor', x: 4, y: 4, w: 48, d: 1.2, r: -3, t: 8 },
  { kind: 'doc', tag: 'PDF', text: 'GST certificate', sub: 'With your GSTIN', x: 52, y: 14, w: 42, d: 0.8, r: 3, t: 9 },
  { kind: 'doc', tag: 'JPG', text: 'Cancelled cheque', sub: 'For payments', x: 16, y: 52, w: 50, d: 1.9, r: -1, t: 7 },
  { kind: 'stat', n: '3', l: 'steps: email, code, company details', x: 70, y: 58, w: 30, d: 2.6, r: 3, t: 6 },
];

// A labelled field with its hint and error line; `ctl` is the control's markup.
const field = (name, label, ctl, { req, wide, hint } = {}) => `          <div class="vr-field${wide ? ' is-wide' : ''}">
            <label class="eyebrow" for="vr-${name}">${esc(label)}${req ? ' *' : ''}</label>
            ${ctl}${hint ? `<small class="vr-hint">${hint}</small>` : ''}<small class="vr-err" id="vr-err-${name}" data-err-for="${name}"></small>
          </div>`;
const attrs = (name, o) => `id="vr-${name}" name="${name}" aria-describedby="vr-err-${name}"${o.ac ? ` autocomplete="${o.ac}"` : ''}${o.im ? ` inputmode="${o.im}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.list ? ` list="${o.list}"` : ''}${o.value ? ` value="${esc(o.value)}"` : ''}${o.upper ? ' data-upper' : ''}`;
const input = (name, label, o = {}) => field(name, label, `<input class="field" type="${o.type || 'text'}" ${attrs(name, o)}>`, o);
const textarea = (name, label, o = {}) => field(name, label, `<textarea class="field" rows="${o.rows || 3}" ${attrs(name, o)}></textarea>`, o);
const select = (name, label, options, o = {}) => field(name, label, `<select class="field" ${attrs(name, o)}>${options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select>`, o);
const group = (n, legend, intro, fields) => `        <fieldset class="vr-group">
          <legend><span>${n}</span>${esc(legend)}</legend>${intro ? `
          <p class="vr-intro">${intro}</p>` : ''}
          <div class="vr-grid">
${fields.join('\n')}
          </div>
        </fieldset>`;

const formSteps = `
      <form data-step="email" novalidate>
        <span class="eyebrow vr-kicker">Step 1 of 3</span>
        <h2>Start with your email.</h2>
        <p class="vr-lede">We'll send a 6-digit code to confirm it. This email becomes your sign-in for the vendor portal.</p>
        <div class="vr-row">
          <div class="vr-field">
            <label class="eyebrow" for="vr-email">Work email</label>
            <input class="field" id="vr-email" name="email" type="email" autocomplete="email" required>
          </div>
        </div>
        <div class="vr-actions"><button type="submit" class="btn btn-primary">Send the code <span class="arrow">→</span></button><span data-msg role="status"></span></div>
      </form>

      <form data-step="code" hidden novalidate>
        <span class="eyebrow vr-kicker">Step 2 of 3</span>
        <h2>Enter the code.</h2>
        <p class="vr-lede" data-code-note>We sent a 6-digit code to <b data-email></b>. It can take a minute to arrive; check your spam folder too.</p>
        <div class="vr-row">
          <div class="vr-field">
            <label class="eyebrow" for="vr-code">6-digit code</label>
            <input class="field vr-code" id="vr-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required>
          </div>
        </div>
        <div class="vr-actions"><button type="submit" class="btn btn-primary">Confirm <span class="arrow">→</span></button><span data-msg role="status"></span></div>
        <p class="vr-links"><button type="button" class="vr-link" data-resend>Send a new code</button><button type="button" class="vr-link" data-change-email>Use a different email</button></p>
      </form>

      <form data-step="form" hidden novalidate>
        <span class="eyebrow vr-kicker">Step 3 of 3</span>
        <h2>Tell us about your company.</h2>
        <p class="vr-lede">Signed in as <b data-email></b>. Fields marked * are required. Each document uploads as soon as you choose it.</p>
${group('01', 'Company', '', [
  input('legal_name', 'Legal name', { req: true, ac: 'organization', max: 200, wide: true }),
  input('trade_name', 'Trade name, if different', { max: 200 }),
  select('entity_type', 'Type of entity', [['', 'Choose one'], ...ENTITY_TYPES], { req: true }),
  input('year_incorporated', 'Year of incorporation', { im: 'numeric', max: 4, ph: 'e.g. 2015' }),
  input('cin', 'CIN or LLPIN', { max: 21, upper: true, hint: 'For companies and LLPs.' }),
  input('website', 'Website', { type: 'url', ac: 'url', max: 200, ph: 'https://', wide: true }),
])}
${group('02', 'Tax and address', '', [
  input('gstin', 'GSTIN', { max: 15, upper: true, ph: '29ABCDE1234F1Z5', hint: 'Leave it empty if you are not registered for GST.' }),
  input('pan', 'PAN', { req: true, max: 10, upper: true, ph: 'ABCDE1234F' }),
  textarea('address_line', 'Registered address', { req: true, ac: 'street-address', max: 500, rows: 2, wide: true }),
  input('city', 'City', { req: true, ac: 'address-level2', max: 100 }),
  input('state', 'State', { req: true, ac: 'address-level1', max: 100, list: 'vr-states' }),
  input('pincode', 'PIN code', { req: true, ac: 'postal-code', im: 'numeric', max: 10 }),
  input('country', 'Country', { req: true, ac: 'country-name', max: 100, value: 'India' }),
])}
${group('03', 'What you supply', '', [
  `          <div class="vr-field is-wide">
            <span class="eyebrow" id="vr-categories-label">Categories *</span>
            <div class="vr-chips" role="group" aria-labelledby="vr-categories-label" aria-describedby="vr-err-categories" data-chips="categories">${CATEGORIES.map((c) => `<button type="button" data-chip="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>
            <small class="vr-hint">Choose every category you can supply.</small><small class="vr-err" id="vr-err-categories" data-err-for="categories"></small>
          </div>`,
  textarea('capabilities', 'Products, services and capabilities', { max: 2000, rows: 4, wide: true, hint: 'Brands you carry, what you make, certifications, past work for research labs or institutions.' }),
])}
${group('04', 'Size', '', [
  `          <div class="vr-field is-wide">
            <span class="eyebrow" id="vr-turnover-label">Annual turnover in rupees, last three financial years</span>
            <div class="vr-turnover" role="group" aria-labelledby="vr-turnover-label" aria-describedby="vr-err-turnover">${[0, 1, 2].map((i) => `<label><span data-fy-label="${i}">FY</span><input class="field" name="turnover_${i}" inputmode="decimal" maxlength="20" placeholder="e.g. 25000000"></label>`).join('')}</div>
            <small class="vr-hint">Optional. In rupees, as in your audited accounts.</small><small class="vr-err" id="vr-err-turnover" data-err-for="turnover"></small>
          </div>`,
  input('employees', 'Number of employees', { im: 'numeric', max: 7 }),
])}
${group('05', 'Status', 'For the purchase preferences under public procurement rules. Leave empty what does not apply.', [
  input('msme_udyam', 'Udyam registration number (micro or small enterprise)', { max: 30, upper: true, ph: 'UDYAM-KR-03-0012345' }),
  input('dpiit_number', 'DPIIT recognition number (startup)', { max: 30, upper: true, ph: 'DIPP12345' }),
  select('mii_class', 'Make in India supplier class', MII, { wide: true }),
])}
${group('06', 'Contacts', '', [
  input('contact_name', 'Contact name', { req: true, ac: 'name', max: 120 }),
  input('contact_designation', 'Designation', { ac: 'organization-title', max: 120 }),
  input('contact_email', 'Contact email', { req: true, type: 'email', ac: 'email', max: 200 }),
  input('contact_phone', 'Contact phone', { req: true, type: 'tel', ac: 'tel', max: 30 }),
  input('alt_contact_name', 'Second contact name', { max: 120 }),
  input('alt_contact_email', 'Second contact email', { type: 'email', max: 200 }),
  input('alt_contact_phone', 'Second contact phone', { type: 'tel', max: 30 }),
])}
${group('07', 'Bank account', 'For payments against purchase orders. You can add it later, before your first order.', [
  input('bank_account_name', 'Account holder name', { max: 200 }),
  input('bank_account_number', 'Account number', { im: 'numeric', max: 30 }),
  input('bank_ifsc', 'IFSC', { max: 11, upper: true, ph: 'SBIN0001234' }),
  input('bank_name', 'Bank and branch', { max: 200 }),
])}
        <fieldset class="vr-group">
          <legend><span>08</span>Documents</legend>
          <p class="vr-intro">PDF, JPG or PNG, up to 10 MB each. Which ones are needed follows your answers above.</p>
          <div class="vr-docs">
${DOCS.map(([k, label, rule]) => `            <div class="vr-doc" data-doc="${k}">
              <div class="vr-doc-head"><b>${esc(label)}</b><span class="vr-need" data-need hidden>Needed</span></div>
              <small class="vr-hint">${esc(rule)}</small>
              <label class="vr-file"><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-file="${k}" aria-describedby="vr-err-documents.${k}"><span data-file-label>Choose a file</span><span class="vr-sr"> for the ${esc(label.toLowerCase())}</span></label>
              <small class="vr-doc-status" data-doc-status></small><small class="vr-err" id="vr-err-documents.${k}" data-err-for="documents.${k}"></small>
            </div>`).join('\n')}
          </div>
        </fieldset>
        <fieldset class="vr-group">
          <legend><span>09</span>Declarations</legend>
          <div class="vr-decls">
${DECLARATIONS.map(([k, text]) => `            <div><label class="vr-check"><input type="checkbox" name="${k}" aria-describedby="vr-err-${k}"><span>${esc(text)}</span></label><small class="vr-err" id="vr-err-${k}" data-err-for="${k}"></small></div>`).join('\n')}
          </div>
        </fieldset>
${group('10', 'Password', 'You will sign in at apply.artpark.in with your email and this password. If this email already has an ARTPARK password, this one replaces it.', [
  input('password', 'Password', { req: true, type: 'password', ac: 'new-password', max: 128 }),
  input('password2', 'Confirm password', { req: true, type: 'password', ac: 'new-password', max: 128 }),
  `          <ul class="vr-rules is-wide" data-pw-rules>${PASSWORD_RULES.map(([k, l]) => `<li data-rule="${k}">${esc(l)}</li>`).join('')}</ul>`,
])}
        <div class="vr-actions vr-submit"><button type="submit" class="btn btn-primary">Submit registration <span class="arrow">→</span></button><span data-msg role="status"></span></div>
      </form>

      <div data-step="exists" hidden>
        <span class="eyebrow vr-kicker">Already registered</span>
        <h2>This email is already registered.</h2>
        <p class="vr-lede" data-exists-text></p>
        <div class="vr-actions"><a class="btn btn-primary" href="${R.applySignIn}">Vendor sign in <span class="arrow">→</span></a><a class="vr-back" href="${R.tenders}">Back to tenders</a></div>
      </div>

      <div data-step="done" hidden>
        <span class="eyebrow vr-kicker">Done</span>
        <h2>Registration submitted.</h2>
        <p class="vr-lede">We'll email you when it's approved. Then sign in at <a href="${R.applySignIn}">apply.artpark.in</a> with this email and password.</p>
        <p class="vr-lede">Your sign-in email: <b data-email></b></p>
        <div class="vr-actions"><a class="btn btn-primary" href="${R.applySignIn}">Vendor sign in <span class="arrow">→</span></a><a class="vr-back" href="${R.tenders}">Back to tenders</a></div>
      </div>`;

module.exports = {
  route: R.tendersRegister,
  html: () => page({
    title: 'Register as a vendor — ARTPARK Tenders', active: 'outreach', sub: 'tenders',
    description: 'Register your company as an ARTPARK vendor to bid on tenders online.',
    scripts: ['/js/tenders-register.js'],
    body: pageIntro({ eyebrow: 'Tenders', h1: 'Register as a vendor.', lede: 'Register your company once to bid on ARTPARK tenders. We check each registration and email you when it is approved; then you bid online in the vendor portal.', float: FLOAT }) + `
  <section class="vr" data-vendor-register data-api="${esc(R.api)}">
    <div class="vr-layout">
      <aside class="vr-aside">
        <ol class="vr-steps" aria-label="Registration steps">
          <li data-step-mark aria-current="step"><b>01</b><span>Your email</span></li>
          <li data-step-mark><b>02</b><span>The 6-digit code</span></li>
          <li data-step-mark><b>03</b><span>Company details</span></li>
        </ol>
        <div class="vr-need-list">
          <span class="eyebrow">Keep these ready</span>
          <ul>
            <li>PAN, and GSTIN if you have one</li>
            <li>Registered address and contact details</li>
            <li>PAN card and the certificates that apply: GST, incorporation, Udyam, DPIIT</li>
            <li>Bank account details and a cancelled cheque</li>
          </ul>
        </div>
        <p class="vr-aside-note">Already registered? <a href="${R.applySignIn}">Vendor sign in</a><br>Questions: <a href="mailto:connect@artpark.in">connect@artpark.in</a></p>
      </aside>
      <div class="vr-card">${formSteps}
      </div>
    </div>
    <datalist id="vr-states">${STATES.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
  </section>`,
  }),
};
