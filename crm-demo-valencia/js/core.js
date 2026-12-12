/* Valencia Construction Pros: project app.
   Core: saved state, formatting, job math, the activity feed, shared UI and the app frame.
   Plain scripts that share one global scope: core.js, team.js, portal.js, main.js. */
'use strict';
const STORE = 'valencia-ops-v2';
const VD = window.VDATA;
const COMPANY = VD.COMPANY;
const runtimeMedia = {};
let S = null;

function loadState(){
  try { S = JSON.parse(localStorage.getItem(STORE)); } catch(e){ S = null; }
  /* Sample data is dated from today, so a new day starts fresh instead of showing yesterday as today. */
  if (!S || S.v !== 2 || S.day !== today()) { S = VD.seed(); S.day = today(); saveState(); }
}
function saveState(){
  try { localStorage.setItem(STORE, JSON.stringify(S)); }
  catch(e){ toast('Storage is full', 'Large photos stay on screen but will not survive a reload.'); }
}
function resetAll(){
  try { localStorage.removeItem(STORE); localStorage.removeItem('valencia-ops-demo-v1'); } catch(e){}
  location.hash = '#/'; location.reload();
}

/* ---------- Formatting ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function money(n, cents){ const v = Math.abs(n || 0); return (n < 0 ? '-$' : '$') + v.toLocaleString('en-US', {minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0}); }
const money2 = n => money(n, true);
function kmoney(n){ const v = Math.abs(n), s = n < 0 ? '-' : ''; if (v >= 1e6) return s + '$' + (v/1e6).toFixed(2).replace(/\.?0+$/, '') + 'M'; if (v >= 1e4) return s + '$' + Math.round(v/1000) + 'K'; if (v >= 1000) return s + '$' + (v/1000).toFixed(1).replace(/\.0$/, '') + 'K'; return money(n); }
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
const uid = () => Math.random().toString(36).slice(2, 9);
const initials = n => String(n).replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();

const iso = VD.iso;
const today = () => iso(0);
const nowIso = () => new Date().toISOString();
function dParse(s){ const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); }
function localIso(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const dayDiff = (a, b) => Math.round((dParse(b) - dParse(a)) / 86400000);
const addDays = (s, n) => localIso(new Date(dParse(s).getFullYear(), dParse(s).getMonth(), dParse(s).getDate() + n));
/* Working days: schedules run Monday to Friday. */
const HOLS = {};
function holidaysOf(y){
  const nth = (m, dow, n) => new Date(y, m, 1 + (dow - new Date(y, m, 1).getDay() + 7) % 7 + (n - 1) * 7);
  const last = (m, dow) => { const e = new Date(y, m + 1, 0); return new Date(y, m, e.getDate() - (e.getDay() - dow + 7) % 7); };
  const tg = nth(10, 4, 4);
  return [new Date(y, 0, 1), last(4, 1), new Date(y, 6, 4), nth(8, 1, 1), tg, new Date(y, 10, tg.getDate() + 1), new Date(y, 11, 24), new Date(y, 11, 25), new Date(y, 11, 31)].map(localIso);
}
const isHoliday = s => { const y = +String(s).slice(0, 4); return (HOLS[y] = HOLS[y] || holidaysOf(y)).includes(String(s).slice(0, 10)); };
const isWeekend = s => { const n = dParse(s).getDay(); return n === 0 || n === 6 || isHoliday(s); };
function addWork(s, n){ let x = s, k = Math.abs(n); const st = n < 0 ? -1 : 1; while (k > 0) { x = addDays(x, st); if (!isWeekend(x)) k--; } return x; }
const onWork = s => isWeekend(s) ? addWork(s, 1) : s;
function workBetween(a, b){ let n = 0; for (let x = a; x <= b; x = addDays(x, 1)) if (!isWeekend(x)) n++; return n; }
function fmtD(s, style){
  if (!s) return '';
  const d = dParse(s);
  if (style === 'long') return d.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'});
  if (style === 'full') return d.toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'});
  if (style === 'y') return d.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
  return d.toLocaleDateString('en-US', {month:'short', day:'numeric'});
}
function relD(s){
  const n = dayDiff(today(), s);
  if (n === 0) return 'today'; if (n === 1) return 'tomorrow'; if (n === -1) return 'yesterday';
  if (n > 1 && n < 7) return dParse(s).toLocaleDateString('en-US', {weekday:'long'});
  return fmtD(s);
}
function dayName(s){
  const n = dayDiff(today(), s);
  if (n === 0) return 'Today'; if (n === -1) return 'Yesterday'; if (n === 1) return 'Tomorrow';
  return dParse(s).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
}
const fmtTime = t => new Date(t).toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
function fmtWhen(t){
  const s = localIso(new Date(t)), n = dayDiff(today(), s);
  if (n === 0) return 'Today, ' + fmtTime(t);
  if (n === -1) return 'Yesterday, ' + fmtTime(t);
  return fmtD(s) + ', ' + fmtTime(t);
}
function ago(t){
  const m = Math.round((Date.now() - new Date(t)) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return m + ' min ago';
  if (localIso(new Date(t)) === today()) return Math.round(m / 60) + ' hr ago';
  return fmtWhen(t);
}
const lcRel = s => String(s).replace(/^(Today|Yesterday|Tomorrow)/, w => w.toLowerCase());
function dateAt(s, h, m){ const d = dParse(s); d.setHours(h, m || 0, 0, 0); return d.toISOString(); }
const minutesNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
function clockToMin(s){ const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(s || ''); if (!m) return null; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2]; }

/* ---------- Jobs ---------- */
const jobById = id => S.jobs.find(j => j.id === id);
const dealById = id => S.deals.find(d => d.id === id);
const cname = c => c.first + ' ' + c.last;
const clientName = j => cname(j.client);
const jobLabel = j => '#' + j.no + ' ' + j.client.last;
const activeIdx = j => j.phases.findIndex(p => p.status === 'active');
const activePhase = j => j.phases.find(p => p.status === 'active') || null;
const isComplete = j => j.phases[j.phases.length - 1].status === 'done';
const phaseEnd = p => p.days ? addWork(onWork(p.start), p.days - 1) : p.start;
const spanDays = p => p.days ? dayDiff(p.start, phaseEnd(p)) + 1 : 0;
const phaseRange = p => !p.days || phaseEnd(p) === p.start ? fmtD(p.start) : fmtD(p.start) + ' to ' + fmtD(phaseEnd(p));
const jobStart = j => j.phases[0].start;
const jobFinish = j => j.phases[j.phases.length - 1].start;
const fullAddress = c => `${c.address}, ${c.town}, CA ${c.zip || ''}`.trim();
function progressPct(j){
  if (isComplete(j)) return 100;
  let tot = 0, done = 0;
  j.phases.forEach(p => {
    tot += p.days;
    if (p.status === 'done') done += p.days;
    else if (p.status === 'active') done += 0.9 * Math.min(p.days, workBetween(p.start, today()));
  });
  return tot ? Math.min(99, Math.round(100 * done / tot)) : 0;
}
function phaseText(j){
  if (isComplete(j)) return 'Complete';
  const p = activePhase(j); if (!p) return '';
  return p.name;
}
function jobState(j){
  if (isComplete(j)) return {label:'Complete', cls:'mute'};
  if (j.invoices.some(isOverdue)) return {label:'Payment overdue', cls:'bad'};
  const p = activePhase(j);
  if (p && p.days && phaseEnd(p) < today()) return {label:'Behind schedule', cls:'bad'};
  if (j.cos.some(c => c.status === 'sent')) return {label:'Waiting on customer', cls:'warn'};
  const i = activeIdx(j);
  if (i >= 0 && i <= 2) return {label:'Pre-construction', cls:'info'};
  return {label:'On schedule', cls:'ok'};
}
const coApproved = j => j.cos.filter(c => c.status === 'approved').reduce((a, c) => a + c.amount, 0);
const coWaiting = j => j.cos.filter(c => c.status === 'sent');
const contractTotal = j => j.base + coApproved(j);
const sumInv = (j, f) => j.invoices.filter(f).reduce((a, i) => a + i.amount, 0);
const paidTotal = j => sumInv(j, i => i.status === 'paid');
const invoicedTotal = j => sumInv(j, i => i.status !== 'scheduled');
const openTotal = j => sumInv(j, i => i.status === 'due');
const isOverdue = i => i.status === 'due' && i.due < today();
const allItems = j => j.budget.reduce((a, g) => a.concat(g.items), []);
const itemExt = it => it.qty * it.unitCost;
const itemActual = it => (it.actual || 0) + (it.rec || 0);
const estCost = j => allItems(j).reduce((a, it) => a + itemExt(it), 0);
const actualCost = j => allItems(j).reduce((a, it) => a + itemActual(it), 0);
function projCost(j){
  return j.budget.reduce((a, g) => {
    const st = g.phase < 0 ? 'co' : (j.phases[g.phase] || {}).status;
    return a + g.items.reduce((b, it) => b + (st === 'done' ? itemActual(it) : Math.max(itemActual(it), itemExt(it))), 0);
  }, 0);
}
const projProfit = j => contractTotal(j) - projCost(j);
const crewPhone = n => { const u = (S.users || []).find(x => x.name === n); return u && u.phone ? u.phone : COMPANY.phone; };
function invStatus(i){
  if (i.status === 'paid') return {label:'Paid ' + fmtD(i.paidOn), cls:'ok'};
  if (i.status === 'due') return isOverdue(i) ? {label:'Overdue', cls:'bad'} : {label:'Due ' + relD(i.due), cls:'warn'};
  return {label:'Scheduled', cls:'mute'};
}
function coStatus(c, portal){
  if (c.status === 'approved') return {label:'Approved ' + fmtD(c.approvedOn), cls:'ok'};
  if (c.status === 'sent') return {label: portal ? 'Needs your signature' : 'Waiting on customer', cls:'warn'};
  return {label:'Draft', cls:'mute'};
}
function nextNum(j){ j.seq = j.seq || 1; return j.no + '-' + (j.seq++); }
function logEvent(j, e){ (j.events = j.events || []).push(Object.assign({t:nowIso(), by:'Brian'}, e)); }

/* ---------- Activity feed ---------- */
function jobEvents(j){
  const who = j.client.first, pm = j.pm || 'Brian', ev = [];
  ev.push({t:j.createdAt || dateAt(jobStart(j), 9, 0), sys:true, kind:'sys', title: j.fromDeal ? 'Job created from the GoHighLevel deal' : 'Job created', text:`Sold by ${j.rep}. Lead source: ${j.source || 'Website'}.`, shared:false});
  j.phases.forEach((p, i) => { if (i > 0 && p.status === 'done' && (p.days || p.doneAt)) ev.push({t: p.doneAt || dateAt(phaseEnd(p), 16, 30), kind:'phase', by:pm, title:`marked ${p.name} complete`, shared:true}); });
  j.log.forEach(l => ev.push({t:l.t, kind:'log', by:l.by, title:'posted a daily log', text:l.text, photos:l.photos, videos:l.videos, meta:[l.weather, l.crew && l.crew.length ? 'On site: ' + l.crew.join(', ') : ''].filter(Boolean).join(' · '), shared:l.shared}));
  j.invoices.forEach(i => {
    if (i.issued) ev.push({t: i.issuedAt || dateAt(i.issued, 9, 5), sys:true, kind:'inv', title:`Invoice ${i.num} sent to ${who}`, text:`${i.name} · ${money2(i.amount)}`, shared:true});
    if (i.status === 'paid') ev.push({t: i.paidAt || dateAt(i.paidOn, 14, 10 + Math.floor(VD.hash(j.id + i.id) * 40)), kind:'pay', by:who, client:true, title:`paid invoice ${i.num}`, text:`${money2(i.amount)} by ${(i.method || 'card').toLowerCase()}`, shared:true});
  });
  j.cos.forEach(c => {
    if (c.status !== 'draft') ev.push({t: c.sentAt || dateAt(c.date, 11, 0), kind:'co', by:pm, title:`sent change order ${c.num} to ${who}`, text:`${c.title} · ${money2(c.amount)}`, shared:true});
    if (c.status === 'approved') ev.push({t: c.approvedAt || dateAt(c.approvedOn, 19, 12), kind:'co', by:who, client:true, title:`approved and signed change order ${c.num}`, text:`${c.title} · ${money2(c.amount)}`, shared:true});
  });
  j.msgs.forEach(m => { if (m.from === 'client') ev.push({t:m.t, kind:'msg', by:who, client:true, title:'sent a text', text:m.text, shared:true}); });
  (j.events || []).forEach(e => ev.push(e));
  ev.forEach(e => { e.job = j.id; });
  const now = nowIso();
  return ev.filter(e => e.t <= now).sort((a, b) => b.t.localeCompare(a.t));
}
function allEvents(){ return S.jobs.reduce((a, j) => a.concat(jobEvents(j)), []).sort((a, b) => b.t.localeCompare(a.t)); }
function evMark(e){
  if (e.sys) return `<span class="mark m-sys" title="Valencia"><img src="img/logo.png" alt=""></span>`;
  if (e.kind === 'pay') return `<span class="mark m-pay">${ic('dollar')}</span>`;
  if (e.client) return `<span class="avatar sm gd">${esc(initials(e.by))}</span>`;
  return `<span class="avatar sm dk">${esc(initials(e.by))}</span>`;
}
function feedHTML(events, opts){
  opts = opts || {};
  if (!events.length) return `<div class="empty">${esc(opts.empty || 'Nothing here yet.')}</div>`;
  let day = '', out = '';
  events.slice(0, opts.limit || 200).forEach(e => {
    const d = localIso(new Date(e.t));
    if (d !== day && !opts.noDays) { day = d; out += `<div class="day">${esc(dayName(d))}</div>`; }
    const j = opts.showJob ? jobById(e.job) : null;
    const head = e.sys ? esc(e.title) : `<b>${esc(e.by)}</b> ${esc(e.title)}`;
    const photos = (e.photos || []).map(src => `<button data-act="view" data-src="${esc(src)}" data-cap="${esc((e.text || '').slice(0, 60))}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')
      + (e.videos || []).map(ref => runtimeMedia[ref] ? `<button data-act="view" data-video="${esc(ref)}"><video src="${runtimeMedia[ref]}" muted playsinline></video></button>` : '').join('');
    const vis = opts.portal ? '' : (e.shared === false ? 'Internal' : (e.kind === 'log' || e.kind === 'post' ? 'Shared with customer' : ''));
    const meta = [e.meta, vis, j ? `<a class="link" href="#/team/job/${j.id}">${esc(jobLabel(j))}</a>` : ''].filter(Boolean).join(' · ');
    out += `<div class="ev">${evMark(e)}<div class="body"><div class="hd"><span>${head}</span><time>${opts.noDays ? esc(fmtWhen(e.t)) : esc(fmtTime(e.t))}</time></div>${e.text ? `<p>${esc(e.text)}</p>` : ''}${photos ? `<div class="thumbs">${photos}</div>` : ''}${meta ? `<div class="meta">${meta}</div>` : ''}</div></div>`;
  });
  return out;
}

/* ---------- Icons ---------- */
const ICONS = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  jobs:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  calendar:'<path d="M8 2v4M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  chart:'<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  settings:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  more:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  chev:'<path d="m9 18 6-6-6-6"/>',
  back:'<path d="m15 18-6-6 6-6"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  msg:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  truck:'<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  send:'<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  home:'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  sync:'<path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  printer:'<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/>',
  folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  dollar:'<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  receipt:'<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  external:'<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  pencil:'<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
};
const ic = (n, cls) => `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const st = (o, extra) => `<span class="st ${o.cls || ''}">${esc(o.label)}</span>${extra || ''}`;
const prog = p => `<span class="prog"><span class="track"><i style="width:${p}%"></i></span><span>${p}%</span></span>`;
const avatar = (name, cls) => `<span class="avatar ${cls || ''}">${esc(initials(name))}</span>`;

/* ---------- Toasts, modals, menus ---------- */
function toast(title, body){
  const box = $('#toasts'); if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = `<b>${esc(title)}</b>${body ? `<span>${esc(body)}</span>` : ''}`;
  box.appendChild(el); setTimeout(() => el.remove(), 4600);
  while (box.children.length > 2) box.firstElementChild.remove();
}
function modal(o){
  closeModal(); closeMenus();
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal ${o.wide ? 'wide' : ''} ${o.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}">
    <div class="modal-h"><h2>${esc(o.title)}</h2><button class="icon-btn" data-act="close" aria-label="Close">${ic('x')}</button></div>
    ${o.form ? `<form data-form="${o.form}" ${o.attrs || ''}>` : ''}
    <div class="modal-b ${o.flush ? 'flush' : ''}">${o.body}</div>
    ${o.foot ? `<div class="modal-f">${o.foot}</div>` : ''}
    ${o.form ? '</form>' : ''}
  </div>`;
  bg.addEventListener('click', e => { if (e.target === bg) closeModal(); });
  document.body.appendChild(bg);
  document.body.style.overflow = 'hidden';
  const f = bg.querySelector('[autofocus]'); if (f && window.innerWidth > 900) setTimeout(() => f.focus(), 30);
}
function closeModal(){ const m = $('#modal'); if (m) m.remove(); document.body.style.overflow = ''; }
function closeMenus(except){ $$('.menu, .dropdown, .search-res').forEach(m => { if (m !== except) { if (m.classList.contains('search-res')) m.classList.add('hide'); else m.remove(); } }); }
function popMenu(anchor, html, cls){
  const wrap = anchor.closest('.rel'); if (!wrap) return;
  const open = wrap.querySelector('.' + (cls || 'menu'));
  closeMenus();
  if (open) return;
  const el = document.createElement('div'); el.className = cls || 'menu'; el.innerHTML = html;
  wrap.appendChild(el);
}

/* ---------- Photos and video picked on this device ---------- */
function readMedia(file){
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (file.type.startsWith('video/')) {
      const id = 'v' + uid(); runtimeMedia[id] = URL.createObjectURL(file);
      return resolve({type:'video', ref:id, name:file.name});
    }
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1000, sc = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve({type:'image', src:c.toDataURL('image/jpeg', .74)});
      };
      img.onerror = reject; img.src = fr.result;
    };
    fr.onerror = reject; fr.readAsDataURL(file);
  });
}
const pickedMedia = form => { const inp = form && form.querySelector('input[type=file]'); return inp && inp._media ? inp._media : []; };
function photoBox(name, label){
  return `<label class="file-pick">${ic('camera')}<span>${esc(label || 'Add photos or a video')}</span><input type="file" name="${name}" accept="image/*,video/*" multiple data-preview="${name}-pv"></label><div class="preview" id="${name}-pv"></div>`;
}

/* ---------- App frame ---------- */
const TEAM_NAV = [
  ['dashboard', 'Dashboard', 'grid'],
  ['jobs', 'Jobs', 'jobs'],
  ['schedule', 'Schedule', 'calendar'],
  ['customers', 'Customers', 'users'],
  ['sold', 'Sold deals', 'inbox'],
  ['crew', 'Crew & time', 'clock'],
  ['reports', 'Reports', 'chart']
];
function teamFrame(cur, title, body){
  const waiting = S.deals.filter(d => !d.jobId).length;
  const nav = TEAM_NAV.map(([k, l, i]) => `<a href="#/team/${k}" class="${cur === k ? 'on' : ''}">${ic(i)}<span>${l}</span>${k === 'sold' && waiting ? `<span class="cnt">${waiting}</span>` : ''}</a>`).join('');
  const tab = (k, l, i, n) => `<a href="#/team/${k}" class="${cur === k ? 'on' : ''}">${ic(i)}<span>${l}</span>${n ? `<span class="cnt">${n}</span>` : ''}</a>`;
  return `<div class="app">
  <aside class="side">
    <a class="side-logo" href="#/team/dashboard"><img src="img/logo.png" alt=""><span><b>Valencia</b><small>Construction Pros</small></span></a>
    <nav>${nav}</nav>
    <div class="sep"></div>
    <nav><a href="#/team/settings" class="${cur === 'settings' ? 'on' : ''}">${ic('settings')}<span>Settings</span></a></nav>
    <div class="side-foot"><span class="avatar">BR</span><span class="who"><b>Brian</b><small>Owner</small></span><a href="#/" title="Sign out">Sign out</a></div>
  </aside>
  <div class="main">
    <header class="top">
      <div class="ttl-m"><img src="img/logo.png" alt=""><span>${esc(title)}</span></div>
      <div class="search">${ic('search')}<input id="q" type="search" placeholder="Search jobs, customers and documents" autocomplete="off" aria-label="Search"><div class="search-res hide" id="qres"></div></div>
      <div class="top-actions">
        <div class="rel hide-m"><button class="btn primary" data-act="new-menu">${ic('plus')}New</button></div>
        <button class="icon-btn m-search" data-act="m-search" aria-label="Search">${ic('search')}</button>
        <div class="rel"><button class="icon-btn" data-act="notif" aria-label="Notifications">${ic('bell')}${S.notesSeen ? '' : '<span class="dot"></span>'}</button></div>
        <span class="avatar" title="Brian">BR</span>
      </div>
    </header>
    <main class="page">${body}</main>
  </div>
  <nav class="tabbar">${tab('dashboard', 'Dashboard', 'grid')}${tab('jobs', 'Jobs', 'jobs')}${tab('schedule', 'Schedule', 'calendar')}${tab('sold', 'Sold', 'inbox', waiting)}<button data-act="more" class="${['customers', 'crew', 'reports', 'settings'].includes(cur) ? 'on' : ''}">${ic('menu')}<span>More</span></button></nav>
</div>`;
}
function pageHead(title, sub, btns, crumbs){
  return `${crumbs ? `<div class="crumbs">${crumbs}</div>` : ''}<div class="page-head"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${btns ? `<div class="btns">${btns}</div>` : ''}</div>`;
}
function newMenuHTML(jobId){
  const d = jobId ? ` data-job="${jobId}"` : '';
  return `${jobId ? '' : `<button data-act="new-job">${ic('jobs')}Job</button>`}
    <button data-act="new-log"${d}>${ic('pencil')}Daily log</button>
    <button data-act="new-co"${d}>${ic('doc')}Change order</button>
    <button data-act="new-inv"${d}>${ic('dollar')}Invoice</button>
    ${jobId ? `<button data-act="new-photo"${d}>${ic('camera')}Photos</button><button data-act="new-task"${d}>${ic('check')}To-do</button>` : ''}`;
}

/* ---------- Search ---------- */
function searchIndex(){
  const out = [];
  S.jobs.forEach(j => {
    out.push({g:'Jobs', t:`#${j.no} ${j.title}`, s:`${clientName(j)} · ${j.client.town}`, h:`#/team/job/${j.id}`, k:`${j.no} ${j.title} ${clientName(j)} ${j.client.town} ${j.client.address} ${j.service}`});
    out.push({g:'Customers', t:clientName(j), s:`${j.client.phone} · ${j.client.town}`, h:`#/team/job/${j.id}`, k:`${clientName(j)} ${j.client.phone} ${j.client.email}`});
    out.push({g:'Documents', t:`Proposal ${j.proposalNum}`, s:clientName(j), h:`#/team/job/${j.id}/documents/${j.proposalNum}`, k:`proposal ${j.proposalNum} ${clientName(j)}`});
    j.cos.forEach(c => out.push({g:'Documents', t:`Change order ${c.num}`, s:c.title, h:`#/team/job/${j.id}/documents/${c.num}`, k:`change order ${c.num} ${c.title} ${clientName(j)}`}));
    j.invoices.forEach(i => { if (i.num) out.push({g:'Documents', t:`Invoice ${i.num}`, s:`${i.name} · ${money(i.amount)}`, h:`#/team/job/${j.id}/documents/${i.num}`, k:`invoice ${i.num} ${i.name} ${clientName(j)}`}); });
  });
  S.deals.filter(d => !d.jobId).forEach(d => out.push({g:'Sold deals', t:`${d.first} ${d.last}`, s:`${d.service} · ${money(d.amount)}`, h:'#/team/sold', k:`${d.first} ${d.last} ${d.town} ${d.service} ${d.phone}`}));
  return out;
}
function searchHTML(q){
  q = q.trim().toLowerCase();
  if (!q) return '';
  const words = q.split(/\s+/);
  const hits = searchIndex().filter(r => words.every(w => r.k.toLowerCase().includes(w)));
  if (!hits.length) return `<div class="none">No results for "${esc(q)}"</div>`;
  const groups = {};
  hits.forEach(r => { (groups[r.g] = groups[r.g] || []).push(r); });
  return Object.keys(groups).map(g => `<h6>${esc(g)}</h6>${groups[g].slice(0, 5).map(r => `<a href="${r.h}"><span>${esc(r.t)}</span><span>${esc(r.s)}</span></a>`).join('')}`).join('');
}
