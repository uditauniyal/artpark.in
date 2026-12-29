// Applications: "Apply" opens this page, built from his inner-page intro and button components. Each button opens
// that programme's application wizard on the apply portal (apply.artpark.in); RDI is a step inside VIP.
const { page, pageIntro, R } = require('../lib.cjs');

module.exports = {
  route: '/apply',
  html: () => page({
    title: 'Applications — ARTPARK',
    description: 'Apply to ARTPARK’s Technology Innovator in Residence (TIR) or Venture Incubation Programme (VIP), including the RDI Scheme.',
    body: pageIntro({
      eyebrow: 'Applications',
      h1: 'Apply to <span class="tt">ARTPARK.</span>',
      lede: 'Innovators with lab-proven technology and no company yet apply to TIR. Incorporated startups apply to VIP, and can ask to be considered for the RDI Scheme inside the same application. You can apply to TIR and VIP at the same time; each programme accepts one application from you every 4 months.',
    }) + `
  <div style="max-width:1180px;margin:0 auto;padding:40px 24px 112px">
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      <a class="btn btn-primary" href="https://apply.artpark.in/apply">Apply for TIR <span class="arrow">→</span></a>
      <a class="btn btn-primary" href="https://apply.artpark.in/apply-sip">Apply for VIP <span class="arrow">→</span></a>
      <a class="btn btn-ghost" href="https://apply.artpark.in/apply-sip?start=1&amp;rdi=1">Apply for RDI (through VIP)</a>
      <a class="btn btn-ghost" href="${R.applySignIn}">View my applications</a>
    </div>
  </div>`,
  }),
};
