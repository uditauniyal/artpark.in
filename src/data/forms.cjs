// The Contact and Partnerships forms. The pages draw their fields from here, and api/contact.js accepts only
// these categories and fields, labelled as they are here, when it emails a submission.

// Contact: the "I am a" choice.
const CONTACT_ROLES = ['Researcher', 'Startup', 'Builder', 'Industry partner', 'Media'];
const CONTACT_FIELDS = [
  { name: 'name', label: 'Name', kind: 'input', type: 'text', req: true },
  { name: 'email', label: 'Work email', kind: 'input', type: 'email', req: true },
  { name: 'message', label: 'Message', kind: 'area' },
];

// Partnerships: one form per partner type (Partnerships.dc.html).
const T = (name, label, opts = {}) => ({ name, label, kind: 'input', type: 'text', ...opts });
const TYPES = [
  { key: 'industry', label: 'Industry', who: 'Companies with a real problem, a real environment or a product line to extend', title: 'Bring us a problem from your operations.',
    offers: ['Co-develop technology with ARTPARK teams and startups', 'Pilot unfinished technology in your plants, fleets or networks', 'Sponsor applied research and access IISc expertise'],
    fields: [T('org', 'Company *', { req: true }), T('name', 'Your name *', { req: true }), T('role', 'Role / designation'), T('email', 'Work email *', { type: 'email', req: true }),
      { name: 'sector', label: 'Sector', kind: 'select', options: ['Manufacturing', 'Automotive & mobility', 'Healthcare & medtech', 'Agriculture & food', 'Telecom & electronics', 'Energy & infrastructure', 'Other'] },
      { name: 'interest', label: 'How would you like to work with us', kind: 'chips', options: ['Co-develop', 'Pilot / test', 'Sponsor research', 'Invest', 'Hire talent'] },
      { name: 'problem', label: 'The problem you want solved', kind: 'area', ph: 'What are you trying to do, and what has stopped it working so far?', span: true }] },
  { key: 'government', label: 'Government & public sector', who: 'Ministries, state departments, municipal bodies and PSUs', title: 'Turn a public challenge into a deployable system.',
    offers: ['Mission-mode projects on problems specific to India', 'Field pilots with measurable outcomes before scale-up', 'Open datasets and public digital infrastructure'],
    fields: [T('org', 'Department / agency *', { req: true }), { name: 'level', label: 'Level', kind: 'select', options: ['Central', 'State', 'District / municipal', 'PSU', 'Other'] },
      T('name', 'Name *', { req: true }), T('role', 'Designation'), T('email', 'Official email *', { type: 'email', req: true }), T('location', 'Proposed pilot location'),
      { name: 'area', label: 'Area', kind: 'chips', options: ['Health', 'Agriculture', 'Mobility', 'Infrastructure', 'Language & digital', 'Education'] },
      { name: 'problem', label: 'The challenge', kind: 'area', ph: 'Who is affected, what exists today, and what a good outcome would look like.', span: true }] },
  { key: 'academic', label: 'Academic & research', who: 'Faculty, labs and research institutions with a promising result', title: 'Take a lab result into the field.',
    offers: ['Engineering support to build the second and third prototype', 'Test facilities and realistic validation environments', 'Pathways to industry partners, licensing or a venture'],
    fields: [T('org', 'Institution *', { req: true }), T('lab', 'Department / lab'), T('name', 'Principal investigator *', { req: true }), T('email', 'Email *', { type: 'email', req: true }),
      { name: 'trl', label: 'Technology readiness', kind: 'select', options: ['TRL 1–2 · concept', 'TRL 3 · lab-validated', 'TRL 4–5 · prototype', 'TRL 6+ · field-tested', 'Not sure'] },
      T('field', 'Research area'),
      { name: 'need', label: 'What you need', kind: 'chips', options: ['Engineering', 'Test facilities', 'Industry partner', 'Funding', 'Translation advice'] },
      { name: 'problem', label: 'Your result, in plain words', kind: 'area', ph: 'What works today, how you know, and what it could be used for.', span: true }] },
  { key: 'philanthropy', label: 'Philanthropy & CSR', who: 'Foundations, CSR programmes and multilateral funders', title: 'Fund the work between research and impact.',
    offers: ['Programmes with clear milestones and public reporting', 'Open datasets and shared resources others can build on', 'Fellowships for innovators in residence', 'ARTPARK is eligible for CSR contributions (CSR00017521) and Section 80G deductions'],
    fields: [T('org', 'Organisation *', { req: true }), { name: 'orgType', label: 'Type', kind: 'select', options: ['Foundation', 'CSR programme', 'Multilateral / bilateral', 'Individual philanthropist', 'Other'] },
      T('name', 'Name *', { req: true }), T('email', 'Email *', { type: 'email', req: true }),
      { name: 'focus', label: 'Focus areas', kind: 'chips', options: ['Health', 'Agriculture', 'Language & inclusion', 'Climate', 'Education', 'Livelihoods'] },
      { name: 'support', label: 'Intended support', kind: 'select', options: ['Programme grant', 'Fellowships', 'Open data & public goods', 'Infrastructure', 'To discuss'] },
      { name: 'problem', label: 'Anything we should know', kind: 'area', ph: 'Priorities, geography, timelines.', span: true }] },
  { key: 'investors', label: 'Investors & ecosystem', who: 'VCs, angels, accelerators and other incubators', title: 'Back deep-tech teams early and patiently.',
    offers: ['Access to ARTPARK portfolio companies and VC & Corporate Open Days', 'Co-investment alongside ARTPARK', 'Mentoring and technical diligence with IISc experts'],
    fields: [T('org', 'Fund / organisation *', { req: true }), T('name', 'Name *', { req: true }), T('email', 'Email *', { type: 'email', req: true }), T('cheque', 'Typical cheque size'),
      { name: 'stage', label: 'Stage focus', kind: 'chips', options: ['Pre-seed', 'Seed', 'Series A', 'Growth'] },
      { name: 'interest', label: 'Interest', kind: 'chips', options: ['Co-invest', 'Deal flow', 'Mentor', 'Demo days'] },
      { name: 'problem', label: 'Thesis or sectors of interest', kind: 'area', ph: 'What you look for in a deep-tech team.', span: true }] },
];

module.exports = { CONTACT_ROLES, CONTACT_FIELDS, PARTNER_TYPES: TYPES };
