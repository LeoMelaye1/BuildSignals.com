/* Valencia Construction Pros: project app and homeowner portal.
   Plain JS, hash routing, state kept in localStorage. No backend. */
(function(){
'use strict';
const KEY = 'valencia-ops-demo-v1';
const {seed, PHASES, iso} = window.VDATA;
const OFFICE = '(209) 448-8209';
const OFFICE_TEL = '+12094488209';
const runtimeMedia = {}; // video object URLs live only for this visit

/* ---------- State ---------- */
let S;
function load(){
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch(e){ S = null; }
  if (!S || S.v !== 1) { S = seed(); save(); }
}
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch(e){ toast('Storage is full', 'Large photos stay on screen but will not survive a reload.'); }
}
function resetDemo(){ try { localStorage.removeItem(KEY); } catch(e){} location.hash = '#/'; location.reload(); }
function signOut(){ location.hash = '#/'; }

/* ---------- Helpers ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const kmoney = n => n >= 1000 ? '$' + (n/1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/,'') + 'K' : money(n);
const today = () => iso(0);
function dParse(s){ const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); }
function fmtD(s, long){ if (!s) return ''; const d = dParse(s); return d.toLocaleDateString('en-US', long ? {weekday:'short', month:'short', day:'numeric'} : {month:'short', day:'numeric'}); }
function relD(s){
  const diff = Math.round((dParse(s) - dParse(today())) / 86400000);
  if (diff === 0) return 'Today'; if (diff === 1) return 'Tomorrow'; if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff < 7) return dParse(s).toLocaleDateString('en-US', {weekday:'long'});
  return fmtD(s);
}
function fmtT(isoStr){ const d = new Date(isoStr); return d.toLocaleDateString('en-US',{month:'short',day:'numeric'}) + ', ' + d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}); }
function nowTime(){ return new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}); }
const job = id => S.jobs.find(j => j.id === id);
const deal = id => S.deals.find(d => d.id === id);
const initials = n => n.split(/\s+/).map(w => w[0]).join('').slice(0,2).toUpperCase();
const clientName = j => j.client.first + ' ' + j.client.last;
const activePhase = j => j.phases.find(p => p.status === 'active') || j.phases[j.phases.length-1];
const isComplete = j => j.phases[j.phases.length-1].status === 'done';
const progress = j => Math.round(100 * j.phases.filter(p => p.status === 'done').length / j.phases.length);
const uid = () => Math.random().toString(36).slice(2, 9);
function paidTotal(j){ return j.invoices.filter(i => i.status === 'paid').reduce((a,i) => a + i.amount, 0); }
function contractTotal(j){ return j.invoices.reduce((a,i) => a + i.amount, 0); }

const ICONS = {
  today:'<path d="M8 2v4M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/>',
  inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  jobs:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  crew:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  chart:'<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  back:'<path d="m15 18-6-6 6-6"/>',
  chev:'<path d="m9 18 6-6-6-6"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  msg:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  truck:'<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  send:'<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  home:'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  spark:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  sync:'<path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/>'
};
const ic = (n, cls) => `<svg class="icon ${cls||''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

function statusOfInvoice(i){
  if (i.status === 'paid') return `<span class="st ok">Paid ${fmtD(i.paidOn)}</span>`;
  if (i.status === 'due') return i.due < today() ? `<span class="st bad">Overdue since ${fmtD(i.due)}</span>` : `<span class="st warn">Due ${relD(i.due)}</span>`;
  return `<span class="st">Billed when phase is done</span>`;
}
function coStatus(c){
  if (c.status === 'approved') return '<span class="st ok">Approved</span>';
  if (c.status === 'sent') return '<span class="st warn">Waiting on homeowner</span>';
  return '<span class="st">Draft</span>';
}

/* ---------- Toast and modal ---------- */
function toast(title, body){
  const box = $('#toasts'); const el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = `<b>${esc(title)}</b>${esc(body || '')}`;
  box.appendChild(el); setTimeout(() => el.remove(), 4200);
}
function modal(title, html){
  closeModal();
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>${esc(title)}</h2><button class="x" data-act="close" aria-label="Close">${ic('x')}</button></div>${html}</div>`;
  bg.addEventListener('click', e => { if (e.target === bg) closeModal(); });
  document.body.appendChild(bg);
}
function closeModal(){ const m = $('#modal'); if (m) m.remove(); }

/* ---------- Image picking: shrink photos so they fit in localStorage ---------- */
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
        const c = document.createElement('canvas'); c.width = Math.round(img.width*sc); c.height = Math.round(img.height*sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve({type:'image', src:c.toDataURL('image/jpeg', .72)});
      };
      img.onerror = reject; img.src = fr.result;
    };
    fr.onerror = reject; fr.readAsDataURL(file);
  });
}
function mediaHTML(m, cls){
  if (!m) return '';
  if (m.type === 'video') {
    const u = runtimeMedia[m.ref];
    return u ? `<video class="${cls||''}" src="${u}" controls playsinline></video>` : `<div class="placeholder-img">Video</div>`;
  }
  return `<img class="${cls||''}" src="${esc(m.src)}" alt="${esc(m.cap || '')}" loading="lazy">`;
}
function filePicker(name){
  return `<label class="file-pick">${ic('camera')} <span>Add photo or video</span><input type="file" name="${name}" accept="image/*,video/*" data-preview="${name}-pv"></label><div class="preview" id="${name}-pv"></div>`;
}

/* ---------- Shared bits ---------- */
function foot(){ return `<footer class="foot">© 2026 Valencia Construction Pros · Manteca, CA</footer>`; }
const brand = (sub, href) => `<a class="brand" href="${href || '#/team/today'}"><img src="img/logo.png" alt=""><span><b>Valencia Construction Pros</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></a>`;

/* ---------- Router ---------- */
function route(){
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const app = $('#app');
  closeModal();
  let html;
  if (parts[0] === 'reset') { resetDemo(); return; }
  if (!parts.length) html = viewLogin();
  else if (parts[0] === 'homeowner') html = viewPortalLogin();
  else if (parts[0] === 'team') html = teamShell(parts);
  else if (parts[0] === 'portal') html = portalShell(parts);
  else if (parts[0] === 'sold') html = teamShell(['team','sold', parts[1]]);
  else html = viewLogin();
  app.innerHTML = html;
  window.scrollTo(0, 0);
  afterRender(parts);
}

/* ---------- Sign in ---------- */
function viewLogin(){
  return `<div class="login"><div class="login-card">
    <img class="login-logo" src="img/logo.png" alt="Valencia Construction Pros">
    <h1>Sign in</h1><p class="muted">Valencia Construction Pros team app</p>
    <form data-form="login" class="login-form">
      <label class="f"><span>Email</span><input class="inp" type="email" name="email" value="brian@valenciaconstructionpros.com" autocomplete="username"></label>
      <label class="f"><span>Password</span><input class="inp" type="password" name="pw" value="valencia2026" autocomplete="current-password"></label>
      <button class="btn block gold" style="margin-top:16px">Sign in</button>
    </form>
    <p class="login-alt"><a href="#/homeowner">Homeowner? Sign in to your project</a></p>
  </div>${foot()}</div>`;
}
function viewPortalLogin(){
  const j = job(S.portalJob) || S.jobs[0];
  return `<div class="login"><div class="login-card">
    <img class="login-logo" src="img/logo.png" alt="Valencia Construction Pros">
    <h1>Your project</h1><p class="muted">Enter the phone number on your contract. We'll text you a sign-in code.</p>
    <form data-form="plogin" data-job="${j.id}" class="login-form">
      <label class="f"><span>Mobile number</span><input class="inp" type="tel" name="phone" value="${esc(j.client.phone)}"></label>
      <label class="f" id="code-row" style="display:none"><span>6-digit code</span><input class="inp" inputmode="numeric" name="code" value="482913"></label>
      <button class="btn block gold" style="margin-top:16px" id="plogin-btn">Text me a code</button>
    </form>
    <p class="login-alt"><a href="#/">Team sign in</a></p>
  </div>${foot()}</div>`;
}

/* ---------- Home ---------- */
function viewHome(){
  return `<div class="home">
  <div class="home-top"><div class="home-in">
    ${brand('Project and client portal preview')}
    <h1>Everything after the sale, on your phone.</h1>
    <p class="intro">A look at how jobs, crews, payments and homeowner updates would run for Valencia. Tap around: everything works with sample data.</p>
  </div></div>
  <div class="home-body"><div class="home-in">
    <a class="entry" href="#/team/today"><span class="ic">${ic('jobs')}</span><span><b>Team app</b><span>For Brian, Ricardo and the crew</span></span>${ic('chev','chev')}</a>
    <a class="entry" href="#/portal"><span class="ic">${ic('home')}</span><span><b>Homeowner portal</b><span>What your customer sees after they sign</span></span>${ic('chev','chev')}</a>
    <a class="entry" href="#/sold"><span class="ic">${ic('spark')}</span><span><b>What happens when a deal is sold</b><span>Everything that runs on its own after one tap</span></span>${ic('chev','chev')}</a>
    <div class="how">
      <h2>How it fits with your CRM</h2>
      <ol>
        <li>GoHighLevel keeps doing what it does now: leads, follow up, estimates, up to Sold.</li>
        <li>When a deal is marked Sold, it shows up here with the rep's estimate notes.</li>
        <li>One tap starts the project: welcome text, portal invite, deposit invoice, schedule.</li>
        <li>From there this app runs the job until the final payment and the review request.</li>
      </ol>
    </div>
  </div></div>
  ${foot()}
</div>`;
}

/* ---------- Team shell ---------- */
function teamShell(parts){
  const sec = parts[1] || 'today';
  let title = '', back = '', body = '';
  switch (sec) {
    case 'handoff': title = 'Sales hand-off'; body = viewHandoff(); break;
    case 'jobs': title = 'Jobs'; body = viewJobs(parts[2]); break;
    case 'job': { const j = job(parts[2]); if (!j) { body = '<p>Job not found.</p>'; break; } title = `#${j.no} ${clientName(j)}`; back = '#/team/jobs'; body = viewJob(j, parts[3] || 'overview'); break; }
    case 'crew': title = 'Crew'; body = viewCrew(); break;
    case 'owner': title = 'Owner dashboard'; body = viewOwner(); break;
    case 'sold': title = 'Deal sold'; back = '#/team/handoff'; body = viewSold(parts[2]); break;
    default: title = 'Today'; body = viewToday();
  }
  const waiting = S.deals.filter(d => !d.jobId).length;
  const nav = [
    ['today','Today','today'],
    ['handoff','Hand-off','inbox', waiting],
    ['jobs','Jobs','jobs'],
    ['crew','Crew','crew'],
    ['owner','Owner','chart']
  ];
  const cur = sec === 'job' ? 'jobs' : (sec === 'sold' ? 'handoff' : sec);
  const navHTML = nav.map(([k,l,i,n]) => `<a href="#/team/${k}" class="${cur===k?'on':''}">${ic(i)}<span>${l}</span>${n ? `<span class="dot-n">${n}</span>` : ''}</a>`).join('');
  return `<div class="team">
  <aside class="side">${brand('Team app')}<nav>${navHTML}</nav>
    <div class="side-foot"><p>Signed in as Brian</p><p style="margin-top:6px"><a href="#/">Sign out</a></p></div></aside>
  <div class="main">
    <header class="topbar">${back ? `<a class="back" href="${back}" aria-label="Back">${ic('back')}</a>` : `<a class="brand" href="#/team/today"><img src="img/logo.png" alt="Valencia Construction Pros"></a>`}
      <div class="ttl">${esc(title)}</div><div class="who"><span class="avatar">BR</span></div></header>
    <main class="content">${body}</main>
    ${foot()}
  </div>
  <nav class="tabbar">${navHTML}</nav>
</div>`;
}

/* ---------- Today ---------- */
function viewToday(){
  const d = new Date();
  const hour = d.getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const waiting = S.deals.filter(x => !x.jobId);
  const live = S.jobs.filter(j => !isComplete(j));

  const appts = S.appts.map(a => `<${a.job ? `a href="#/team/job/${a.job}"` : 'div'} class="li"><span class="time">${a.time}</span><span class="grow"><span class="t">${esc(a.type)}: ${esc(a.who)}</span><br><span class="s">${esc(a.town)} · ${esc(a.what)} · ${esc(a.by)}${a.src ? ' · from ' + esc(a.src) : ''}</span></span>${a.job ? ic('chev','chev') : ''}</${a.job ? 'a' : 'div'}>`).join('');

  const t = today(), wk = iso(7);
  const starting = [];
  live.forEach(j => j.phases.forEach(p => { if (p.status === 'todo' && p.start >= t && p.start <= wk && p.days > 0) starting.push({j, p}); }));
  starting.sort((a,b) => a.p.start.localeCompare(b.p.start));
  const startHTML = starting.length ? starting.slice(0,5).map(({j,p}) => `<a class="li" href="#/team/job/${j.id}"><span class="grow"><span class="t">${esc(p.name)} starts ${relD(p.start)}</span><br><span class="s">${esc(j.client.town)} · ${esc(j.service)} · ${esc(clientName(j))}</span></span>${ic('chev','chev')}</a>`).join('') : '<div class="empty">Nothing new starting in the next 7 days.</div>';

  const attention = [];
  S.jobs.forEach(j => {
    j.invoices.forEach(i => { if (i.status === 'due' && i.due < t) attention.push(`<a class="li" href="#/team/job/${j.id}/billing"><span class="grow"><span class="t">${esc(clientName(j))} owes ${money(i.amount)}</span><br><span class="s">${esc(i.name)} · due ${fmtD(i.due)}</span></span><span class="st bad">Overdue</span></a>`); });
    j.tasks.forEach(k => { if (!k.done && k.due <= t) attention.push(`<div class="li"><button class="check" data-act="task" data-job="${j.id}" data-id="${k.id}" aria-label="Mark done"></button><span class="grow"><span class="t">${esc(k.text)}</span><br><span class="s">${esc(j.client.town)} · ${esc(clientName(j))} · was due ${fmtD(k.due)}</span></span><span class="st bad">Late</span></div>`); });
    j.cos.forEach(c => { if (c.status === 'sent') attention.push(`<a class="li" href="#/team/job/${j.id}/changes"><span class="grow"><span class="t">Change order waiting: ${esc(c.title)}</span><br><span class="s">${esc(clientName(j))} · sent ${fmtD(c.date)} · ${money(c.amount)}</span></span><span class="st warn">Waiting</span></a>`); });
  });

  const dueList = [];
  S.jobs.forEach(j => j.invoices.forEach(i => { if (i.status === 'due') dueList.push({j, i}); }));
  dueList.sort((a,b) => a.i.due.localeCompare(b.i.due));
  const dueTotal = dueList.reduce((a,x) => a + x.i.amount, 0);
  const dueHTML = dueList.length ? dueList.map(({j,i}) => `<a class="li" href="#/team/job/${j.id}/billing"><span class="grow"><span class="t">${esc(clientName(j))}</span><br><span class="s">${esc(i.name)}</span></span><span class="right"><span class="amt">${money(i.amount)}</span><br>${i.due < t ? '<span class="s over">Overdue</span>' : `<span class="s">${relD(i.due)}</span>`}</span></a>`).join('') : '<div class="empty">Nothing due right now.</div>';

  return `<div class="hello"><h1>${greet}, Brian</h1><p>${d.toLocaleDateString('en-US',{weekday:'long', month:'long', day:'numeric'})} · ${live.length} jobs running</p></div>
  ${waiting.length ? `<a class="callout" href="#/team/handoff">${ic('inbox')}<span class="grow"><b>${waiting.length} sold ${waiting.length === 1 ? 'deal' : 'deals'} waiting to start</b><span>From GoHighLevel, ${money(waiting.reduce((a,x)=>a+x.amount,0))} in contracts</span></span>${ic('chev')}</a>` : ''}
  <div class="section"><div class="sec-head"><h2>Visits and estimates</h2><span class="muted small">${S.appts.length} today</span></div><div class="list">${appts}</div></div>
  <div class="section"><div class="sec-head"><h2>Needs attention</h2></div><div class="list">${attention.join('') || '<div class="empty">All clear.</div>'}</div></div>
  <div class="section"><div class="sec-head"><h2>Starting this week</h2></div><div class="list">${startHTML}</div></div>
  <div class="section"><div class="sec-head"><h2>Money due</h2><span class="amt">${money(dueTotal)}</span></div><div class="list">${dueHTML}</div></div>`;
}

/* ---------- Hand-off ---------- */
function viewHandoff(){
  const waiting = S.deals.filter(d => !d.jobId), started = S.deals.filter(d => d.jobId);
  const card = d => `<div class="card deal">
    <div class="top"><div><h3>${esc(d.first)} ${esc(d.last)}</h3><div class="meta"><span>${esc(d.town)}</span><span>${esc(d.service)}</span></div></div><div class="amt">${money(d.amount)}</div></div>
    <div class="meta"><span>Sold by ${esc(d.rep)}</span><span>Estimate ${fmtD(d.estimateOn)}</span><span>Lead from ${esc(d.source)}</span></div>
    <div class="notes"><div class="h">${ic('sync')} Estimate notes, synced from GoHighLevel</div><ul>${d.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>
    <a class="btn gold block" href="#/sold/${d.id}">Mark Sold / Start project</a>
  </div>`;
  return `<p class="muted" style="margin-bottom:14px">Deals land here the moment a rep moves them to Sold in GoHighLevel. Nothing to retype.</p>
  <div class="stack">${waiting.map(card).join('') || '<div class="card empty">No deals waiting. New ones show up here when a rep marks a deal Sold.</div>'}</div>
  ${started.length ? `<div class="section"><div class="sec-head"><h2>Started from hand-off</h2></div><div class="list">${started.map(d => `<a class="li" href="#/team/job/${d.jobId}"><span class="grow"><span class="t">${esc(d.first)} ${esc(d.last)}</span><br><span class="s">${esc(d.service)} · started ${fmtD(d.soldOn)}</span></span><span class="amt">${money(d.amount)}</span>${ic('chev','chev')}</a>`).join('')}</div></div>` : ''}`;
}

/* ---------- Jobs ---------- */
function viewJobs(filter){
  filter = filter || 'active';
  const svc = {bath:'Bathroom remodel', kitchen:'Kitchen remodel', concrete:'Driveway & concrete', adu:'ADU'};
  let list = S.jobs.slice();
  if (filter === 'active') list = list.filter(j => !isComplete(j));
  else if (filter === 'done') list = list.filter(isComplete);
  else if (svc[filter]) list = list.filter(j => j.service === svc[filter]);
  list.sort((a,b) => b.no.localeCompare(a.no));
  const chips = [['active','In progress'],['all','All'],['bath','Bathrooms'],['kitchen','Kitchens'],['concrete','Concrete'],['adu','ADUs'],['done','Complete']]
    .map(([k,l]) => `<a class="chip ${filter===k?'on':''}" href="#/team/jobs/${k}">${l}</a>`).join('');
  const rows = list.map(j => {
    const ph = activePhase(j);
    const thumb = j.cover ? `<img class="thumb" src="${j.cover}" alt="">` : `<span class="thumb ph-thumb">${ic(j.service === 'ADU' ? 'home' : 'jobs')}</span>`;
    return `<a class="li job-row" href="#/team/job/${j.id}">${thumb}<span class="grow"><span class="t">${esc(clientName(j))}</span> <span class="s">#${j.no}</span><br><span class="s">${esc(j.client.town)} · ${esc(j.service)} · ${isComplete(j) ? 'Complete' : esc(ph.name)}</span><span class="bar"><i style="width:${progress(j)}%"></i></span></span><span class="amt">${kmoney(contractTotal(j))}</span></a>`;
  }).join('');
  return `<div class="filters">${chips}</div><div class="list">${rows || '<div class="empty">No jobs here.</div>'}</div>`;
}

function viewJob(j, tab){
  const tabs = [['overview','Schedule'],['log','Daily log'],['photos','Photos'],['changes','Change orders'],['costs','Job costing'],['billing','Payments'],['messages','Messages']];
  const ph = activePhase(j);
  const cover = j.cover ? `<div class="cover" style="background-image:url('${j.cover}')"></div>` : '';
  const head = `<div class="job-head">${cover}<div class="in">
    <div class="muted small">#${j.no} · ${esc(j.service)}</div>
    <h1>${esc(j.title)}</h1>
    <div class="meta"><span>${esc(clientName(j))}</span><span>${esc(j.client.address)}, ${esc(j.client.town)}</span></div>
    <div class="kv"><div>Now<b>${isComplete(j) ? 'Complete' : esc(ph.name)}</b></div><div>Contract<b>${money(contractTotal(j))}</b></div><div>Crew<b>${esc(j.crew.join(', '))}</b></div><div>Paid so far<b>${money(paidTotal(j))}</b></div></div>
    <div class="row-btns"><button class="btn" data-act="post-update" data-job="${j.id}">${ic('send')} Post update to homeowner</button>
      <button class="btn ghost" data-act="otw" data-job="${j.id}">${ic('truck')} Crew on the way</button>
      <a class="btn ghost" href="#/portal/${j.id}/home">${ic('home')} See their portal</a></div>
  </div></div>`;
  const tabsHTML = `<nav class="tabs">${tabs.map(([k,l]) => `<a href="#/team/job/${j.id}/${k}" class="${tab===k?'on':''}">${l}</a>`).join('')}</nav>`;
  let body = '';
  if (tab === 'overview') {
    body = `<div class="list phases">${j.phases.map((p,i) => `<div class="phase ${p.status}"><span class="dot">${p.status==='done'?ic('check'):''}</span><span class="grow"><span class="t">${esc(p.name)}</span><br><span class="s muted small">${p.status==='done' ? 'Done' : p.status==='active' ? 'In progress' : 'Planned'} · ${p.days ? fmtD(p.start) + ' to ' + fmtD(iso(Math.round((dParse(p.start)-dParse(today()))/86400000) + p.days - 1)) : fmtD(p.start)}</span></span>${p.status==='active' ? `<button class="btn sm" data-act="phase-done" data-job="${j.id}" data-i="${i}">Mark done</button>` : ''}</div>`).join('')}</div>
    <p class="muted small" style="margin-top:10px">Marking a phase done updates the homeowner's timeline and sends the next progress invoice if one is tied to it.</p>
    ${j.tasks.length ? `<div class="section"><div class="sec-head"><h2>To do</h2></div><div class="list">${j.tasks.map(k => `<div class="li"><button class="check ${k.done?'on':''}" data-act="task" data-job="${j.id}" data-id="${k.id}" aria-label="Toggle done">${k.done?ic('check'):''}</button><span class="grow"><span class="t">${esc(k.text)}</span><br><span class="s">Due ${fmtD(k.due)}</span></span></div>`).join('')}</div></div>` : ''}`;
  } else if (tab === 'log') {
    body = `<form class="card" data-form="log" data-job="${j.id}"><b>Add to today's log</b>
      <label class="f"><span>What got done</span><textarea class="inp" name="text" required placeholder="Tile set on the shower walls. Inspector coming Thursday."></textarea></label>
      <label class="f"><span>Photo or video</span></label>${filePicker('logmedia')}
      <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" name="share" checked> Also show it in the homeowner's portal</label>
      <button class="btn block" style="margin-top:14px">Save log entry</button></form>
      <div class="list" style="margin-top:14px">${j.log.map(l => `<div class="log"><div class="h"><b>${esc(l.by)}</b><span>${relD(l.date)}</span></div><p>${esc(l.text)}</p>${l.media ? mediaHTML(l.media) : (l.photo ? `<img src="${esc(l.photo)}" alt="" loading="lazy">` : '')}</div>`).join('') || '<div class="empty">No entries yet.</div>'}</div>`;
  } else if (tab === 'photos') {
    body = `<form class="card" data-form="photo" data-job="${j.id}">${filePicker('photomedia')}
      <label class="f"><span>Caption</span><input class="inp" name="cap" placeholder="Vanity installed"></label>
      <button class="btn block" style="margin-top:12px">Upload and share with homeowner</button></form>
      <div class="gallery" style="margin-top:14px">${galleryItems(j)}</div>`;
  } else if (tab === 'changes') {
    body = `<div class="list">${j.cos.map(c => `<div class="li"><span class="grow"><span class="t">${esc(c.id)}: ${esc(c.title)}</span><br><span class="s">${esc(c.desc || '')}</span><br><span class="s">${fmtD(c.date)} · ${money(c.amount)}</span></span><span class="right">${coStatus(c)}${c.status==='draft' ? `<br><button class="btn sm" style="margin-top:8px" data-act="co-send" data-job="${j.id}" data-id="${c.id}">Send for approval</button>` : ''}</span></div>`).join('') || '<div class="empty">No change orders yet.</div>'}</div>
      <form class="card" style="margin-top:14px" data-form="co" data-job="${j.id}"><b>New change order</b>
      <label class="f"><span>What is changing</span><input class="inp" name="title" required placeholder="Upgrade to quartz vanity top"></label>
      <label class="f"><span>Details for the homeowner</span><textarea class="inp" name="desc" placeholder="Replaces the cultured marble top in the contract."></textarea></label>
      <label class="f"><span>Price</span><input class="inp" name="amount" type="number" min="0" step="10" required placeholder="850"></label>
      <div class="row-btns" style="margin-top:14px"><button class="btn ghost" name="mode" value="draft">Save draft</button><button class="btn" name="mode" value="send">Send for approval</button></div></form>`;
  } else if (tab === 'costs') {
    const tb = j.budget.reduce((a,b) => a + b.budget, 0), ta = j.budget.reduce((a,b) => a + b.actual, 0);
    const c = contractTotal(j), profit = c - tb, profitNow = c - ta;
    body = `<div class="stats"><div class="stat"><div class="k">Contract</div><div class="v">${kmoney(c)}</div></div><div class="stat"><div class="k">Planned profit</div><div class="v">${kmoney(profit)}</div><div class="d">${Math.round(100*profit/c)}% margin</div></div></div>
      <div class="card" style="margin-top:12px"><div class="muted small">Spent so far vs budget</div><div style="font-weight:600;margin-top:2px">${money(ta)} of ${money(tb)}</div><div class="money-bar"><i style="width:${Math.min(100, 100*ta/tb)}%;background:${ta>tb?'var(--bad)':'var(--forest)'}"></i></div></div>
      <div class="list" style="margin-top:12px"><table class="t"><thead><tr><th>Cost</th><th>Budget</th><th>Actual</th><th>Left</th></tr></thead><tbody>
      ${j.budget.map(b => { const left = b.budget - b.actual; return `<tr><td>${esc(b.cat)}</td><td>${money(b.budget)}</td><td>${money(b.actual)}</td><td class="${left<0?'over':''}">${left<0?'-':''}${money(Math.abs(left))}</td></tr>`; }).join('')}
      <tr class="tot"><td>Total</td><td>${money(tb)}</td><td>${money(ta)}</td><td class="${tb-ta<0?'over':''}">${money(tb-ta)}</td></tr></tbody></table></div>
      <p class="muted small" style="margin-top:10px">Actuals come in from QuickBooks bills and crew time clock hours. Profit if nothing else changes: ${money(profitNow - (tb - ta))}.</p>`;
  } else if (tab === 'billing') {
    const paid = paidTotal(j), tot = contractTotal(j);
    body = `<div class="card"><div class="muted small">Paid ${money(paid)} of ${money(tot)}</div><div class="money-bar"><i style="width:${100*paid/tot}%;background:var(--ok)"></i></div></div>
      <div class="list" style="margin-top:12px">${j.invoices.map(i => `<div class="li"><span class="grow"><span class="t">${esc(i.name)}</span><br><span class="s">${esc(i.id)} · in QuickBooks</span></span><span class="right"><span class="amt">${money(i.amount)}</span><br>${statusOfInvoice(i)}${i.status==='due' ? `<br><button class="btn sm ghost" style="margin-top:6px" data-act="remind" data-job="${j.id}" data-id="${i.id}">Send reminder</button>` : ''}</span></div>`).join('')}</div>
      <p class="muted small" style="margin-top:10px">Deposit follows California's rule: $1,000 or 10%, whichever is less. Homeowners pay from their portal by card or bank.</p>`;
  } else if (tab === 'messages') {
    body = threadHTML(j, 'team') + `<form class="composer" data-form="msg" data-job="${j.id}" data-who="brian"><input class="inp" name="text" placeholder="Text ${esc(j.client.first)}" autocomplete="off" required><button class="btn" aria-label="Send">${ic('send')}</button></form>`;
  }
  return head + tabsHTML + body;
}

function galleryItems(j, portal){
  const items = j.photos.filter(p => !portal || p.shared);
  if (!items.length) return `<div class="muted" style="grid-column:1/-1">No photos yet.${portal ? ' Your crew posts them here as the work goes.' : ''}</div>`;
  return items.map(p => `<figure><button data-act="view" data-job="${j.id}" data-id="${p.id}">${p.type==='video' ? mediaHTML(p) : `<img src="${esc(p.src)}" alt="${esc(p.cap)}" loading="lazy">`}${p.type==='video' ? '<span class="vid-badge">Video</span>' : ''}<figcaption>${esc(p.cap || '')} · ${fmtD(p.date)}</figcaption></button></figure>`).join('');
}

function threadHTML(j, side){
  const mine = side === 'team' ? 'brian' : 'client';
  const label = m => m.from === 'brian' ? 'Brian' : m.from === 'client' ? j.client.first : 'Automatic text';
  return `<div class="thread">${j.msgs.map(m => `<div class="bub ${m.from==='auto' ? 'auto' : (m.from===mine ? 'me' : 'them')}">${esc(m.text)}<span class="m">${esc(label(m))} · ${fmtT(m.t)}</span></div>`).join('') || '<p class="muted">No messages yet.</p>'}</div>`;
}

/* ---------- Crew ---------- */
const TOWNS = {Lodi:[38.13,-121.27], Stockton:[37.96,-121.29], Tracy:[37.74,-121.43], Manteca:[37.80,-121.22], Ripon:[37.74,-121.12], Escalon:[37.80,-120.99], Modesto:[37.64,-121.00], Oakdale:[37.77,-120.85], Turlock:[37.49,-120.85], 'Mountain House':[37.78,-121.54], Lathrop:[37.82,-121.28], Ceres:[37.59,-120.96], Riverbank:[37.74,-120.94]};
const XY = ([lat, lon]) => [Math.round((lon + 121.62) * 500), Math.round((38.2 - lat) * 600)];
function viewCrew(){
  const on = S.crew.filter(c => c.status !== 'out');
  const roads = [['Lodi','Stockton','Manteca','Ripon','Modesto','Ceres','Turlock'], ['Lodi','Stockton','Lathrop','Tracy'], ['Mountain House','Tracy']];
  const roadSVG = roads.map(r => `<polyline points="${r.map(t => XY(TOWNS[t]).join(',')).join(' ')}" fill="none" stroke="#DCD6C8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const byTown = {};
  on.forEach(c => { (byTown[c.town] = byTown[c.town] || []).push(c); });
  const towns = Object.keys(TOWNS).map(t => { const [x,y] = XY(TOWNS[t]); const pinned = !!byTown[t]; return `<circle cx="${x}" cy="${y}" r="3" fill="#B9B2A2"/><text x="${x + (pinned ? 20 : 7)}" y="${y+4}" font-size="12" fill="${pinned ? '#18211F' : '#6E7875'}" font-weight="${pinned ? 600 : 400}" font-family="Inter">${t}</text>`; }).join('');
  const pins = Object.keys(byTown).map(t => { const [x,y] = XY(TOWNS[t]); const drive = byTown[t].some(c => c.status === 'drive'); return `<g><circle cx="${x}" cy="${y}" r="15" fill="${drive ? '#F4B638' : '#1E3432'}" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="12" font-weight="700" fill="${drive ? '#162725' : '#F6F4EF'}" font-family="Inter">${byTown[t].length}</text></g>`; }).join('');
  const rows = S.crew.map(c => { const j = job(c.job); return `<div class="li crew-row"><span class="avatar ${c.status==='in'?'in':c.status==='drive'?'drive':''}">${initials(c.name)}</span><span class="grow"><span class="t">${esc(c.name)}</span><br><span class="s">${esc(c.role)}. ${c.status==='in' ? `Clocked in ${c.since} at ${esc(j ? j.client.town + ', ' + clientName(j) : c.town)}` : c.status==='drive' ? `Driving since ${c.since}, near ${esc(c.town)}` : 'Not clocked in today'}</span></span>${j && c.status !== 'out' ? `<button class="btn sm ghost" data-act="otw" data-job="${j.id}" data-crew="${esc(c.name)}">${ic('truck')} On the way</button>` : ''}</div>`; }).join('');
  return `<div class="stats"><div class="stat"><div class="k">On the clock</div><div class="v">${S.crew.filter(c=>c.status==='in').length}</div><div class="d">of ${S.crew.length} crew</div></div><div class="stat"><div class="k">Driving</div><div class="v">${S.crew.filter(c=>c.status==='drive').length}</div><div class="d">GPS from their phones</div></div></div>
  <div class="map" style="margin-top:12px"><svg viewBox="0 0 470 450" role="img" aria-label="Map of crew locations"><rect width="470" height="450" fill="#FBFAF7"/>${roadSVG}${towns}${pins}</svg></div>
  <div class="legend"><span><i style="background:#1E3432"></i>On site</span><span><i style="background:#F4B638"></i>Driving</span></div>
  <div class="section"><div class="sec-head"><h2>Time clock</h2><span class="muted small">Today</span></div><div class="list">${rows}</div></div>
  <p class="muted small" style="margin-top:10px">"On the way" texts the homeowner and shows a banner in their portal.</p>`;
}

/* ---------- Owner dashboard ---------- */
function viewOwner(){
  const leads = [['Facebook',71],['Website',46],['Google',38],['Calls',22],['Referrals',14]];
  const totalLeads = leads.reduce((a,l) => a + l[1], 0), maxL = Math.max(...leads.map(l => l[1]));
  const estimates = 58, sold = 17 + S.demoSold, close = Math.round(100 * sold / estimates);
  const salesMonth = 128400 + S.demoSales;
  const live = S.jobs.filter(j => !isComplete(j));
  const cashIn = 118600 + S.demoCash, expected = 196000;
  let recv = 0, over = 0;
  S.jobs.forEach(j => j.invoices.forEach(i => { if (i.status === 'due') { recv += i.amount; if (i.due < today()) over += i.amount; } }));
  const months = [];
  const md = new Date(); md.setDate(1);
  const vals = [148000,156000,171000,183000,196000,salesMonth];
  for (let k = 5; k >= 0; k--) { const d = new Date(md.getFullYear(), md.getMonth() - k, 1); months.push(d.toLocaleDateString('en-US',{month:'short'})); }
  const maxV = 220000, W = 320, H = 150, bw = 34, gap = (W - bw*6) / 6;
  const bars = vals.map((v,i) => { const h = Math.round(H * v / maxV), x = Math.round(gap/2 + i*(bw+gap)); return `<rect x="${x}" y="${H-h}" width="${bw}" height="${h}" rx="4" fill="${i===5 ? '#F4B638' : '#1E3432'}"/><text x="${x+bw/2}" y="${H-h-6}" text-anchor="middle" font-size="11" fill="#47524F" font-family="Inter">${kmoney(v)}</text><text x="${x+bw/2}" y="${H+16}" text-anchor="middle" font-size="11.5" fill="#6E7875" font-family="Inter">${months[i]}</text>`; }).join('');
  return `<div class="stats">
    <div class="stat"><div class="k">Sales this month</div><div class="v">${kmoney(salesMonth)}</div><div class="d">${sold} jobs sold</div></div>
    <div class="stat"><div class="k">Close rate</div><div class="v">${close}%</div><div class="d">${sold} of ${estimates} estimates</div></div>
    <div class="stat"><div class="k">Leads this month</div><div class="v">${totalLeads}</div><div class="d">Synced from GoHighLevel</div></div>
    <div class="stat"><div class="k">Jobs in progress</div><div class="v">${live.length}</div><div class="d">${money(live.reduce((a,j)=>a+contractTotal(j),0))} in contracts</div></div>
  </div>
  <div class="section"><div class="sec-head"><h2>Leads by source</h2><span class="muted small">This month</span></div>
    <div class="card">${leads.map(([n,v]) => `<div class="hbar"><span>${n}</span><span class="track"><i style="width:${100*v/maxL}%"></i></span><span class="n">${v}</span></div>`).join('')}</div></div>
  <div class="section"><div class="sec-head"><h2>Sales by month</h2><span class="muted small">Signed contracts</span></div>
    <div class="card chart"><svg viewBox="0 -14 ${W} ${H+34}" role="img" aria-label="Sales by month">${bars}</svg></div></div>
  <div class="section"><div class="sec-head"><h2>Cash this month</h2></div>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="muted small">Collected</div><div class="pay-big">${money(cashIn)}</div></div><div class="right"><div class="muted small">Expected</div><div style="font-weight:600">${money(expected)}</div></div></div>
    <div class="money-bar"><i style="width:${Math.min(100,100*cashIn/expected)}%;background:var(--ok)"></i></div>
    <div class="legend"><span><i style="background:var(--ok)"></i>Collected ${Math.round(100*cashIn/expected)}%</span><span><i style="background:#ECE9E1"></i>Still to come</span></div></div>
    <div class="stats" style="margin-top:10px"><div class="stat"><div class="k">Receivables</div><div class="v">${kmoney(recv)}</div><div class="d">Invoices sent, not paid</div></div><div class="stat"><div class="k">Overdue</div><div class="v" style="color:${over?'var(--bad)':'inherit'}">${kmoney(over)}</div><div class="d">Past the due date</div></div></div></div>
  <p class="muted small" style="margin-top:14px">Pace check: next year's $10M goal is about $833K in sales a month.</p>`;
}

/* ---------- Sold flow ---------- */
function soldSteps(d, j){
  const portal = `buildsignals.com/crm-demo-valencia/#/portal/${j.id}`;
  const dep = j.invoices[0];
  const startPh = j.phases.find(p => p.days > 0 && j.phases.indexOf(p) >= 3) || j.phases[1];
  const mid = iso(Math.round((dParse(startPh.start) - dParse(today()))/86400000) + 10);
  const end = j.phases[j.phases.length-1].start;
  const sms = `Hi ${d.first}, thank you for choosing Valencia Construction for your ${d.project} project! Here's your client portal, where you'll see photos, videos, your schedule and progress updates: ${portal}. Brian will be your direct contact from here on: ${OFFICE}.`;
  return [
    ['Welcome text and email sent to ' + d.first, `<div class="sms-to">Text to ${esc(d.phone)}</div><div class="sms">${esc(sms).replace(esc(portal), `<a class="link" href="#/portal/${j.id}/home">${esc(portal)}</a>`)}</div><p class="mini">Email to ${esc(d.email)}: "Welcome to Valencia, ${esc(d.first)}" with the same link and Brian's contact card.</p>`],
    ['Project created with phases', `<ul class="mini">${j.phases.map(p => `<li>${esc(p.name)} · ${fmtD(p.start)}</li>`).join('')}</ul>`],
    ['Portal invite sent', `<p>${esc(d.first)} logs in with a one-time code texted to ${esc(d.phone)}. No password to forget.</p>`],
    ['Deposit invoice created and synced to QuickBooks', `<p>${esc(dep.id)} · ${money(dep.amount)} deposit, due today. The rest of the ${money(d.amount)} is billed as each phase is done.</p><p class="qb">${ic('sync')} QuickBooks: customer and invoice created</p>`],
    ['Brian and Ricardo notified', `<div class="sms-to">Text to Brian and Ricardo</div><div class="sms">New job sold: ${esc(d.first)} ${esc(d.last)}, ${esc(d.town)}. ${esc(d.service)}, ${money(d.amount)}. Sold by ${esc(d.rep)}. Job #${esc(j.no)} is ready.</div>`],
    ['Reminders scheduled', `<ul class="mini"><li>Start-date reminder to ${esc(d.first)}: ${fmtD(iso(Math.round((dParse(startPh.start) - dParse(today()))/86400000) - 2), true)}, 2 days before ${esc(startPh.name.toLowerCase())}</li><li>Mid-project check-in call from Brian: ${fmtD(mid, true)}</li></ul>`],
    ['Review and referral request scheduled', `<p>Goes out 2 days after the job is marked Complete (around ${fmtD(end)}): Google review link first, then a referral ask a week later.</p>`]
  ];
}

function startDeal(d){
  if (d.jobId) return job(d.jobId);
  const no = String(S.nextNo++);
  const P = PHASES[d.service];
  let off = 1;
  const phases = P.names.map((name, i) => { const ph = {name, start: iso(i === 0 ? 0 : off), days:P.days[i], status: i === 0 ? 'done' : i === 1 ? 'active' : 'todo'}; if (i > 0) off += P.days[i]; return ph; });
  const a = d.amount, dep = 1000;
  const rest = a - dep;
  const lastI = P.names.length - 1;
  const schedule = d.service === 'ADU' ? [[3,.2],[4,.25],[5,.2],[6,.2],[lastI,.15]] : [[3,.3],[4,.3],[lastI,.4]];
  let used = 0;
  const invoices = [{id:'INV-' + (S.nextInv++), name:'Deposit', amount:dep, phase:0, status:'due', due:today()}];
  schedule.forEach(([ph, pct], k) => {
    const amt = k === schedule.length - 1 ? rest - used : Math.round(rest * pct / 100) * 100;
    used += amt;
    invoices.push({id:'INV-' + (S.nextInv++), name: ph === lastI ? 'Final payment' : `Progress ${k+1}: ${P.names[ph].toLowerCase()} complete`, amount:amt, phase:ph, status:'scheduled'});
  });
  const r = (p) => Math.round(a * p / 10) * 10;
  const j = {
    id:'j' + no, no, service:d.service, title: d.service === 'Kitchen remodel' ? 'Kitchen remodel' : d.service === 'Driveway & concrete' ? 'Driveway and walkway' : d.service === 'ADU' ? 'ADU' : 'Bathroom remodel',
    client:{first:d.first, last:d.last, phone:d.phone, email:d.email, address:d.address, town:d.town},
    contract:a, rep:d.rep, crew:['To be assigned'], cover:null, phases,
    log:[{id:uid(), date:today(), by:'System', text:`Project started from GoHighLevel. Sold by ${d.rep}. Estimate notes copied below.\n` + d.notes.join(' ')}],
    photos:[], cos:[],
    budget:[{cat:'Materials', budget:r(.28), actual:0},{cat:'Labor', budget:r(.32), actual:0},{cat:'Subcontractors', budget:r(.12), actual:0},{cat:'Permits', budget:r(.02), actual:0},{cat:'Dumpster and haul-off', budget:r(.02), actual:0}],
    invoices,
    msgs:[{from:'auto', text:`Hi ${d.first}, thank you for choosing Valencia Construction for your ${d.project} project! Here's your client portal, where you'll see photos, videos, your schedule and progress updates. Brian will be your direct contact from here on: ${OFFICE}.`, t:new Date().toISOString()}],
    tasks:[{id:uid(), text:'Assign crew and confirm start date', due:iso(2), done:false}], onTheWay:null
  };
  S.jobs.unshift(j);
  d.jobId = j.id; d.soldOn = today();
  S.demoSales += a; S.demoSold += 1;
  save();
  return j;
}

let flowTimer = null;
function viewSold(id){
  if (!id) {
    const waiting = S.deals.filter(d => !d.jobId);
    return `<div class="flow-head"><h1>What happens when a deal is sold</h1><p>Today this is texts, emails, QuickBooks entries and calendar notes done by hand. Here it is one tap. Pick a deal to watch it run.</p></div>
    <div class="list" style="margin-top:14px">${waiting.map(d => `<a class="li" href="#/sold/${d.id}"><span class="grow"><span class="t">${esc(d.first)} ${esc(d.last)}</span><br><span class="s">${esc(d.town)} · ${esc(d.service)}</span></span><span class="amt">${money(d.amount)}</span>${ic('chev','chev')}</a>`).join('') || `<div class="empty">No sold deals waiting. New ones show up here when a rep marks a deal Sold in GoHighLevel.</div>`}</div>`;
  }
  const d = deal(id);
  if (!d) return '<p>Deal not found.</p>';
  const fresh = !d.jobId;
  const j = startDeal(d);
  const steps = soldSteps(d, j);
  return `<div class="flow-head"><p style="margin-top:0">${esc(d.service)} · ${esc(d.town)}</p><h1>${esc(d.first)} ${esc(d.last)} is sold</h1><div class="amt">${money(d.amount)}</div></div>
  <div class="list steps" id="steps" data-fresh="${fresh ? 1 : 0}">${steps.map(([t, det], i) => `<div class="step ${fresh ? '' : 'done'}" data-i="${i}"><span class="ind">${ic('check')}</span><span class="grow"><span class="t">${esc(t)}</span><div class="detail">${det}</div></span></div>`).join('')}</div>
  <div id="flow-done" class="${fresh ? 'hide' : ''}" style="margin-top:14px">
    <p class="muted small" style="margin-bottom:10px">All of this ran on its own. Nobody typed anything.</p>
    <div class="row-btns"><a class="btn" href="#/team/job/${j.id}">Open job #${esc(j.no)}</a><a class="btn gold" href="#/portal/${j.id}/home">See ${esc(d.first)}'s portal</a></div>
  </div>`;
}
function runFlow(){
  const box = $('#steps'); if (!box || box.dataset.fresh !== '1') return;
  const steps = [...box.querySelectorAll('.step')];
  let i = 0;
  clearTimeout(flowTimer);
  const tick = () => {
    if (!document.body.contains(box)) return;
    if (i > 0) { steps[i-1].classList.remove('run'); steps[i-1].classList.add('done'); }
    if (i >= steps.length) { $('#flow-done').classList.remove('hide'); return; }
    steps[i].classList.add('run'); i++;
    flowTimer = setTimeout(tick, 900);
  };
  flowTimer = setTimeout(tick, 300);
}

/* ---------- Portal ---------- */
function portalShell(parts){
  const id = parts[1] || S.portalJob;
  const j = job(id) || job(S.portalJob) || S.jobs[0];
  if (S.portalJob !== j.id) { S.portalJob = j.id; save(); }
  const tab = parts[2] || 'home';
  const nav = [['home','Home','home'],['photos','Photos','image'],['docs','Documents','doc'],['pay','Payments','card'],['messages','Messages','msg']];
  const coWaiting = j.cos.filter(c => c.status === 'sent').length;
  const due = j.invoices.filter(i => i.status === 'due').length;
  const navHTML = nav.map(([k,l,i]) => `<a href="#/portal/${j.id}/${k}" class="${tab===k?'on':''}">${ic(i)}<span>${l}</span>${k==='docs' && coWaiting ? `<span class="dot-n">${coWaiting}</span>` : ''}${k==='pay' && due ? `<span class="dot-n">${due}</span>` : ''}</a>`).join('');
  let body;
  if (tab === 'photos') body = `<div class="sec-head"><h2>Photos and videos</h2></div><div class="gallery">${galleryItems(j, true)}</div>`;
  else if (tab === 'docs') body = portalDocs(j);
  else if (tab === 'pay') body = portalPay(j);
  else if (tab === 'messages') body = `<div class="sec-head"><h2>Messages with Brian</h2></div>${threadHTML(j, 'portal')}<form class="composer" data-form="msg" data-job="${j.id}" data-who="client"><input class="inp" name="text" placeholder="Message Brian" autocomplete="off" required><button class="btn" aria-label="Send">${ic('send')}</button></form>`;
  else body = portalHome(j);
  return `<div class="portal">
  <div class="p-top"><div class="bar1">${brand('Your project', '#/portal/' + j.id + '/home')}<a class="switch" href="#/homeowner">Sign out</a></div>
    <h1>Hi ${esc(j.client.first)}</h1><p>${esc(j.title)} · ${esc(j.client.address)}, ${esc(j.client.town)}</p></div>
  <div class="p-body">${body}</div>
  ${foot()}
  <nav class="tabbar">${navHTML}</nav>
</div>`;
}
function otwBanner(j){
  if (!j.onTheWay) return '';
  if (Date.now() - j.onTheWay.at > 3 * 3600000) return '';
  return `<div class="otw">${ic('truck')}<div><b>Your crew is on the way</b><span>${esc(j.onTheWay.crew)} left at ${esc(j.onTheWay.time)}. Arriving in about ${j.onTheWay.eta} minutes.</span></div></div>`;
}
function portalHome(j){
  const ph = activePhase(j);
  const next = j.phases.filter(p => p.status === 'todo' && p.days > 0).slice(0, 3);
  const latest = j.photos.filter(p => p.shared).slice(0, 2);
  const coWaiting = j.cos.filter(c => c.status === 'sent');
  const dueInv = j.invoices.filter(i => i.status === 'due');
  return `${otwBanner(j)}
  ${coWaiting.length ? `<a class="callout" style="margin:0 0 12px" href="#/portal/${j.id}/docs">${ic('doc')}<span class="grow"><b>${coWaiting.length} change ${coWaiting.length===1?'order needs':'orders need'} your OK</b><span>${esc(coWaiting[0].title)}</span></span>${ic('chev')}</a>` : ''}
  ${dueInv.length ? `<a class="callout light" style="margin:0 0 12px" href="#/portal/${j.id}/pay">${ic('card')}<span class="grow"><b>${money(dueInv[0].amount)} payment due</b><span>${esc(dueInv[0].name)}</span></span>${ic('chev')}</a>` : ''}
  <div class="card welcome"><span class="avatar lg dk" title="Photo of Brian goes here">BR</span><div><b>Brian, your project contact</b><p>Thanks for trusting us with your home, ${esc(j.client.first)}. Anything you need, call or text me directly. I answer my own phone.</p>
    <div class="row-btns"><a class="btn sm" href="tel:${OFFICE_TEL}">${ic('phone')} ${OFFICE}</a><a class="btn sm ghost" href="#/portal/${j.id}/messages">${ic('msg')} Message</a></div></div></div>
  <div class="section"><div class="sec-head"><h2>Where things stand</h2><span class="muted small">${progress(j)}% done</span></div>
    <div class="card" style="padding:0"><ol class="tl">${j.phases.map(p => `<li class="${p.status}"><span class="dot">${p.status==='done'?ic('check'):''}</span><span><span class="t">${esc(p.name)}</span><br><span class="s">${p.status==='done' ? 'Done' : p.status==='active' ? 'Happening now' : 'Starts ' + fmtD(p.start)}</span></span></li>`).join('')}</ol></div></div>
  ${next.length ? `<div class="section"><div class="sec-head"><h2>Coming up</h2></div><div class="list">${next.map(p => `<div class="li"><span class="time">${fmtD(p.start)}</span><span class="grow"><span class="t">${esc(p.name)}</span><br><span class="s">About ${p.days} ${p.days===1?'day':'days'}</span></span></div>`).join('')}</div></div>` : ''}
  ${latest.length ? `<div class="section"><div class="sec-head"><h2>Latest photos</h2><a class="link" href="#/portal/${j.id}/photos">See all</a></div><div class="gallery">${latest.map(p => `<figure><button data-act="view" data-job="${j.id}" data-id="${p.id}">${p.type==='video' ? mediaHTML(p) : `<img src="${esc(p.src)}" alt="">`}<figcaption>${esc(p.cap||'')}</figcaption></button></figure>`).join('')}</div></div>` : ''}
  <p class="muted small" style="margin-top:14px">Now: ${esc(isComplete(j) ? 'Complete' : ph.name)}. Crew: ${esc(j.crew.join(', '))}.</p>`;
}
function portalDocs(j){
  const signed = j.phases[0].start;
  const permitDone = j.phases.find(p => p.name === 'Permits' && p.status === 'done');
  const docs = [['Signed contract', 'Signed ' + fmtD(signed)], ['Scope of work and selections', 'Updated ' + fmtD(signed)], ...(permitDone ? [['City permit', 'Issued ' + fmtD(iso(Math.round((dParse(permitDone.start)-dParse(today()))/86400000) + permitDone.days - 1))]] : []), ['Warranty', 'Starts when the job is complete']];
  return `<div class="sec-head"><h2>Change orders</h2></div>
  <div class="stack">${j.cos.map(c => `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px"><b>${esc(c.title)}</b><span class="amt">+${money(c.amount)}</span></div><p class="muted small" style="margin-top:4px">${esc(c.desc||'')}</p><div style="margin-top:10px">${c.status==='sent' ? `<div class="row-btns"><button class="btn" data-act="co-approve" data-job="${j.id}" data-id="${c.id}">Approve and sign</button><a class="btn ghost" href="#/portal/${j.id}/messages">Ask Brian</a></div>` : c.status==='approved' ? '<span class="st ok">Approved and signed</span>' : ''}</div></div>`).join('') || '<div class="card muted">No change orders.</div>'}</div>
  <div class="section"><div class="sec-head"><h2>Documents</h2></div><div class="list">${docs.map(([t,s]) => `<button class="li" data-act="doc" data-t="${esc(t)}"><span class="doc-ic">${ic('doc')}</span><span class="grow"><span class="t">${esc(t)}</span><br><span class="s">${esc(s)}</span></span>${ic('chev','chev')}</button>`).join('')}</div></div>`;
}
function portalPay(j){
  const paid = paidTotal(j), tot = contractTotal(j);
  return `<div class="card"><div class="muted small">Paid so far</div><div class="pay-big">${money(paid)}</div><div class="muted small">of ${money(tot)} total</div><div class="money-bar"><i style="width:${100*paid/tot}%;background:var(--ok)"></i></div></div>
  <div class="section"><div class="sec-head"><h2>Payment schedule</h2></div><div class="list">${j.invoices.map(i => `<div class="li"><span class="grow"><span class="t">${esc(i.name)}</span><br>${statusOfInvoice(i)}</span><span class="right"><span class="amt">${money(i.amount)}</span>${i.status==='due' ? `<br><button class="btn sm gold" style="margin-top:6px" data-act="pay" data-job="${j.id}" data-id="${i.id}">Pay</button>` : ''}</span></div>`).join('')}</div></div>
  <p class="muted small" style="margin-top:10px">You only pay as each part of the work is finished. Pay by card or bank transfer.</p>`;
}

/* ---------- After render ---------- */
function afterRender(parts){
  if (parts[0] === 'sold' && parts[1]) runFlow();
  document.querySelectorAll('input[type=file][data-preview]').forEach(inp => inp.addEventListener('change', async () => {
    const pv = document.getElementById(inp.dataset.preview);
    const m = await readMedia(inp.files[0]);
    inp._media = m;
    pv.innerHTML = m ? mediaHTML(m) : '';
    const lbl = inp.closest('.file-pick').querySelector('span'); if (lbl) lbl.textContent = m ? 'Change photo or video' : 'Add photo or video';
  }));
  const th = $('.thread'); if (th) th.lastElementChild && th.lastElementChild.scrollIntoView({block:'nearest'});
}

/* ---------- Actions ---------- */
function completePhase(j, i){
  const p = j.phases[i]; if (!p || p.status !== 'active') return;
  p.status = 'done';
  const next = j.phases[i+1];
  if (next) { next.status = 'active'; next.start = today(); if (i+1 === j.phases.length - 1) next.status = 'done'; }
  j.log.unshift({id:uid(), date:today(), by:'Brian', text:`${p.name} marked done.${next ? ' Next: ' + next.name + '.' : ''}`});
  const billed = [];
  j.invoices.forEach(inv => { if (inv.status === 'scheduled' && (inv.phase === i || (next && next.status === 'done' && inv.phase === i+1))) { inv.status = 'due'; inv.due = iso(7); billed.push(inv); } });
  save(); route();
  toast(`${p.name} done`, `${j.client.first}'s portal timeline is updated.`);
  billed.forEach(inv => setTimeout(() => toast('Invoice sent', `${inv.name}, ${money(inv.amount)}, texted to ${j.client.first} and synced to QuickBooks.`), 600));
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, j = el.dataset.job ? job(el.dataset.job) : null;
  if (a === 'close') return closeModal();
  if (a === 'reset') { let ok = true; try { ok = window.confirm('Reset the demo to its starting sample data?'); } catch(e){ ok = true; } if (ok !== false) resetDemo(); return; }
  if (a === 'phase-done') return completePhase(j, +el.dataset.i);
  if (a === 'task') { const k = j.tasks.find(t => t.id === el.dataset.id); k.done = !k.done; save(); route(); return; }
  if (a === 'otw') {
    const crew = el.dataset.crew || j.crew.join(' and ');
    modal('Crew on the way', `<p class="muted">This texts ${esc(j.client.first)} and puts a banner in their portal.</p>
      <label class="f"><span>Arriving in</span><select class="inp" id="otw-eta"><option value="15">15 minutes</option><option value="25" selected>25 minutes</option><option value="40">40 minutes</option><option value="60">1 hour</option></select></label>
      <div class="sms-to" style="margin-top:14px">Text to ${esc(j.client.phone)}</div><div class="sms" id="otw-prev"></div>
      <div class="actions"><button class="btn ghost" data-act="close">Cancel</button><button class="btn gold" data-act="otw-send" data-job="${j.id}" data-crew="${esc(crew)}">Send</button></div>`);
    const upd = () => { $('#otw-prev').textContent = `Hi ${j.client.first}, ${crew} from Valencia ${crew.includes(' and ') ? 'are' : 'is'} on the way and should be there in about ${$('#otw-eta').value} minutes. Questions? Call Brian at ${OFFICE}.`; };
    $('#otw-eta').addEventListener('change', upd); upd();
    return;
  }
  if (a === 'otw-send') {
    const eta = +$('#otw-eta').value, crew = el.dataset.crew;
    j.onTheWay = {crew, eta, time:nowTime(), at:Date.now()};
    j.msgs.push({from:'auto', text:$('#otw-prev').textContent, t:new Date().toISOString()});
    save(); closeModal(); route();
    toast('Text sent', `${j.client.first} now sees "Your crew is on the way" in the portal.`);
    return;
  }
  if (a === 'post-update') {
    modal('Post update to homeowner', `<form data-form="update" data-job="${j.id}"><p class="muted">${esc(j.client.first)} gets a text with a link, and it shows in their portal.</p>
      <label class="f"><span>Update</span><textarea class="inp" name="text" required>Quick update: ${esc(activePhase(j).name.toLowerCase())} is moving along well today. Photos below.</textarea></label>
      <label class="f"><span>Photo or video</span></label>${filePicker('updmedia')}
      <div class="actions"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Post update</button></div></form>`);
    afterRender([]);
    return;
  }
  if (a === 'co-send') { const c = j.cos.find(x => x.id === el.dataset.id); c.status = 'sent'; c.date = today(); save(); route(); toast('Sent for approval', `${j.client.first} can approve and sign it in the portal.`); return; }
  if (a === 'co-approve') {
    const c = j.cos.find(x => x.id === el.dataset.id);
    modal('Approve change order', `<p><b>${esc(c.title)}</b></p><p class="muted" style="margin-top:4px">${esc(c.desc||'')}</p><p style="margin-top:10px">Adds <b>${money(c.amount)}</b> to your project. You will see it on your payment schedule.</p>
      <label class="f"><span>Type your full name to sign</span><input class="inp" id="sig" value="${esc(clientName(j))}"></label>
      <div class="actions"><button class="btn ghost" data-act="close">Not yet</button><button class="btn" data-act="co-approve-go" data-job="${j.id}" data-id="${c.id}">Approve and sign</button></div>`);
    return;
  }
  if (a === 'co-approve-go') {
    const c = j.cos.find(x => x.id === el.dataset.id);
    c.status = 'approved'; c.approvedOn = today();
    j.contract += c.amount;
    j.invoices.splice(j.invoices.length - 1, 0, {id:'INV-' + (S.nextInv++), name:`Change order ${c.id}`, amount:c.amount, phase:-1, status:'due', due:iso(7)});
    j.budget.push({cat:`Change order ${c.id}`, budget:Math.round(c.amount*.65), actual:0});
    j.msgs.push({from:'auto', text:`${j.client.first} approved and signed ${c.id}: ${c.title} (${money(c.amount)}).`, t:new Date().toISOString()});
    save(); closeModal(); route();
    toast('Change order approved', `Brian and Ricardo were notified. Invoice added and synced to QuickBooks.`);
    return;
  }
  if (a === 'pay') {
    const inv = j.invoices.find(x => x.id === el.dataset.id);
    modal('Make a payment', `<div class="card"><div class="muted small">${esc(inv.name)}</div><div class="pay-big">${money(inv.amount)}</div></div>
      <label class="f"><span>Pay with</span><select class="inp"><option>Bank transfer (no fee)</option><option>Card</option></select></label>
      <p class="muted small" style="margin-top:10px">Bank transfers clear in 1 to 2 business days. Card payments post today.</p>
      <div class="actions"><button class="btn ghost" data-act="close">Cancel</button><button class="btn gold" data-act="pay-go" data-job="${j.id}" data-id="${inv.id}">Pay ${money(inv.amount)}</button></div>`);
    return;
  }
  if (a === 'pay-go') {
    const inv = j.invoices.find(x => x.id === el.dataset.id);
    inv.status = 'paid'; inv.paidOn = today(); S.demoCash += inv.amount;
    j.msgs.push({from:'auto', text:`Payment received: ${money(inv.amount)} for ${inv.name}. Thank you!`, t:new Date().toISOString()});
    save(); closeModal(); route();
    toast('Payment received', `${money(inv.amount)} marked paid in QuickBooks. Brian was notified.`);
    return;
  }
  if (a === 'remind') { const inv = j.invoices.find(x => x.id === el.dataset.id); toast('Reminder sent', `Text and email to ${j.client.first} with a link to pay ${money(inv.amount)}.`); return; }
  if (a === 'view') {
    const p = j.photos.find(x => x.id === el.dataset.id);
    modal(p.cap || 'Photo', `<div class="lightbox">${mediaHTML(p)}</div><p class="muted small" style="margin-top:8px">${fmtD(p.date, true)}</p>`);
    return;
  }
  if (a === 'doc') { modal(el.dataset.t, `<div class="card" style="min-height:220px;display:grid;place-items:center;text-align:center"><div>${ic('doc')}<p class="muted" style="margin-top:8px">Signed PDF on file.<br>Tap Download to save a copy.</p></div></div>`); return; }
  if (a === 'switch-home') {
    modal('View the portal as', `<div class="list">${S.jobs.map(x => `<a class="li" href="#/portal/${x.id}/home"><span class="grow"><span class="t">${esc(clientName(x))}</span><br><span class="s">${esc(x.client.town)} · ${esc(x.title)}</span></span>${ic('chev','chev')}</a>`).join('')}</div>`);
    return;
  }
});

document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  const type = f.dataset.form, j = job(f.dataset.job);
  const fd = new FormData(f);
  const fileInp = f.querySelector('input[type=file]');
  const media = fileInp ? fileInp._media : null;
  if (type === 'login') { const btn = f.querySelector('button'); btn.textContent = 'Signing in...'; btn.disabled = true; setTimeout(() => { location.hash = '#/team/today'; }, 700); return; }
  if (type === 'plogin') {
    const row = f.querySelector('#code-row'), btn = f.querySelector('#plogin-btn');
    if (row.style.display === 'none') { btn.textContent = 'Sending...'; btn.disabled = true; setTimeout(() => { row.style.display = ''; btn.disabled = false; btn.textContent = 'Sign in'; toast('Code sent', 'Check your texts for a 6-digit code.'); }, 800); return; }
    btn.textContent = 'Signing in...'; btn.disabled = true; setTimeout(() => { location.hash = '#/portal/' + f.dataset.job + '/home'; }, 600); return;
  }
  if (type === 'msg') {
    const text = fd.get('text').trim(); if (!text) return;
    j.msgs.push({from:f.dataset.who, text, t:new Date().toISOString()});
    save(); route();
    toast(f.dataset.who === 'brian' ? 'Text sent' : 'Message sent', f.dataset.who === 'brian' ? `Delivered to ${j.client.first} by text and in the portal.` : 'Brian gets it as a text right away.');
    return;
  }
  if (type === 'log') {
    const share = fd.get('share') === 'on';
    const entry = {id:uid(), date:today(), by:'Brian', text:fd.get('text').trim()};
    if (media) { entry.media = media; j.photos.unshift(Object.assign({id:uid(), cap:entry.text.slice(0,40), date:today(), shared:share}, media)); }
    j.log.unshift(entry); save(); route();
    toast('Log saved', media && share ? `Photo is now in ${j.client.first}'s portal.` : 'Saved to the job.');
    return;
  }
  if (type === 'photo') {
    if (!media) { toast('Pick a photo or video first', ''); return; }
    j.photos.unshift(Object.assign({id:uid(), cap:fd.get('cap') || 'Progress', date:today(), shared:true}, media));
    save(); route();
    toast('Uploaded', `${j.client.first} can see it in the portal now.`);
    return;
  }
  if (type === 'update') {
    const text = fd.get('text').trim();
    j.msgs.push({from:'brian', text, t:new Date().toISOString()});
    j.log.unshift({id:uid(), date:today(), by:'Brian', text:'Update posted to homeowner: ' + text, media});
    if (media) j.photos.unshift(Object.assign({id:uid(), cap:'Update from Brian', date:today(), shared:true}, media));
    save(); closeModal(); route();
    toast('Update posted', `${j.client.first} got a text and sees it in the portal.`);
    return;
  }
  if (type === 'co') {
    const mode = e.submitter ? e.submitter.value : 'send';
    const n = j.cos.length + 1;
    j.cos.push({id:'CO-' + n, title:fd.get('title').trim(), desc:fd.get('desc').trim(), amount:+fd.get('amount') || 0, status: mode === 'draft' ? 'draft' : 'sent', date:today()});
    save(); route();
    toast(mode === 'draft' ? 'Draft saved' : 'Sent for approval', mode === 'draft' ? '' : `${j.client.first} can approve and sign it in the portal.`);
  }
});

window.addEventListener('hashchange', route);
load();
const tb = document.createElement('div'); tb.id = 'toasts'; tb.className = 'toasts'; document.body.appendChild(tb);
route();
})();
