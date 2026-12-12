/* Valencia Construction Pros: routes, actions, forms and start-up. */
'use strict';

/* ---------- Router ---------- */
function parseHash(){
  const raw = location.hash.replace(/^#\/?/, '');
  const qi = raw.indexOf('?');
  const path = qi < 0 ? raw : raw.slice(0, qi), qs = qi < 0 ? '' : raw.slice(qi + 1);
  const parts = path.split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch(e){ return s; } });
  const q = {};
  qs.split('&').filter(Boolean).forEach(kv => { const i = kv.indexOf('='); const k = i < 0 ? kv : kv.slice(0, i), v = i < 0 ? '' : kv.slice(i + 1); try { q[decodeURIComponent(k)] = decodeURIComponent(v); } catch(e){ q[k] = v; } });
  return {parts, q};
}
let lastRoute = null;
function route(){
  const {parts, q} = parseHash();
  closeModal(); closeMenus(); hideTip();
  const p0 = parts[0] || '';
  let html, title = '', after = null;
  if (p0 === 'reset') { resetAll(); return; }
  if (p0 === 'sold') { location.replace('#/team/sold/' + (parts[1] || '')); return; }
  if (!p0) { html = viewLogin(); title = 'Sign in'; }
  else if (p0 === 'homeowner') { html = viewPortalLogin(); title = 'Customer portal'; }
  else if (p0 === 'portal') {
    const j = jobById(parts[1]) || jobById(S.portalJob) || S.jobs[0];
    if (S.portalJob !== j.id) { S.portalJob = j.id; saveState(); }
    let tab = parts[2] || 'overview';
    tab = {home:'overview', docs:'documents', pay:'payments'}[tab] || tab;
    if (!PORTAL_TABS.some(t => t[0] === tab)) tab = 'overview';
    html = viewPortal(j, tab); title = j.title;
    if (tab === 'documents' && parts[3]) after = () => openDoc(j, parts[3], true);
  }
  else if (p0 === 'team') {
    let sec = parts[1] || 'dashboard';
    sec = {today:'dashboard', handoff:'sold', owner:'reports'}[sec] || sec;
    let cur = sec, body;
    switch (sec) {
      case 'jobs': title = 'Jobs'; body = viewJobs(q); break;
      case 'job': {
        const j = jobById(parts[2]); cur = 'jobs';
        if (!j) { title = 'Job not found'; body = pageHead('Job not found', 'It may have been removed.', `<a class="btn secondary" href="#/team/jobs">All jobs</a>`); break; }
        let tab = parts[3] || 'dashboard';
        tab = {overview:'dashboard', log:'logs', photos:'files', changes:'documents', costs:'budget', billing:'documents'}[tab] || tab;
        if (!JOB_TABS.some(t => t[0] === tab)) tab = 'dashboard';
        title = `#${j.no} ${j.client.last}`; body = viewJob(j, tab, parts[4], q);
        if (tab === 'documents' && parts[4]) after = () => openDoc(j, parts[4], false);
        break;
      }
      case 'schedule': title = 'Schedule'; body = viewSchedule(q); break;
      case 'customers': title = 'Customers'; body = viewCustomers(); break;
      case 'sold': if (parts[2]) { title = 'Start job'; body = viewSoldFlow(parts[2]); } else { title = 'Sold deals'; body = viewSold(); } break;
      case 'crew': title = 'Crew & time'; body = viewCrew(); break;
      case 'reports': title = 'Reports'; body = viewReports(); break;
      case 'settings': title = 'Settings'; body = viewSettings(parts[2]); break;
      default: cur = 'dashboard'; title = 'Dashboard'; body = viewDashboard();
    }
    html = teamFrame(cur, title, body);
  }
  else { html = viewLogin(); title = 'Sign in'; }
  $('#app').innerHTML = html;
  document.title = (title ? title + ' · ' : '') + COMPANY.name;
  const key = parts.slice(0, 4).join('/') + '?' + JSON.stringify(q);
  if (key !== lastRoute) window.scrollTo(0, 0);
  lastRoute = key;
  afterRender();
  if (after) after();
}
function rerender(){ const y = window.scrollY; route(); window.scrollTo(0, y); }
function go(hash){ if (location.hash === hash) rerender(); else location.hash = hash; }

let flowTimer = null;
function afterRender(){
  const box = $('#steps');
  if (box && box.dataset.fresh === '1') {
    box.dataset.fresh = '0';
    const steps = $$('.step', box); let i = 0;
    clearTimeout(flowTimer);
    const tick = () => {
      if (!document.body.contains(box)) return;
      if (i > 0) { steps[i - 1].classList.remove('run'); steps[i - 1].classList.add('done'); }
      if (i >= steps.length) { const d = $('#flow-done'); if (d) d.classList.remove('hide'); const r = box.closest('.panel').querySelector('.panel-h .r'); if (r) r.textContent = 'Finished ' + lcRel(fmtWhen(nowIso())); return; }
      steps[i].classList.add('run'); i++;
      flowTimer = setTimeout(tick, 850);
    };
    flowTimer = setTimeout(tick, 350);
  }
  $$('.g-right[data-today]').forEach(g => { const tx = +g.dataset.today; if (tx > g.clientWidth - 80) g.scrollLeft = Math.max(0, tx - g.clientWidth * 0.55); });
  const th = $('.thread'); if (th) th.scrollTop = th.scrollHeight;
}

/* ---------- Creating jobs ---------- */
const PROJECT_WORD = {'Bathroom remodel':'bathroom', 'Kitchen remodel':'kitchen remodel', 'Hardscape & concrete':'hardscape', 'ADU':'ADU'};
const TITLE_WORD = {'Bathroom remodel':'Bathroom remodel', 'Kitchen remodel':'Kitchen remodel', 'Hardscape & concrete':'Driveway and walkway', 'ADU':'Detached ADU'};
const BILLING = {'Bathroom remodel':[[3, .32], [4, .33]], 'Kitchen remodel':[[3, .28], [4, .27], [5, .25]], 'Hardscape & concrete':[[4, .45], [5, .35]], 'ADU':[[3, .2], [4, .23], [5, .22], [6, .19]]};
const portalLink = j => `${location.host}${location.pathname.replace(/index\.html$/, '')}#/portal/${j.id}`;
const welcomeText = j => `Hi ${j.client.first}, thank you for choosing Valencia Construction for your ${j.project} project! Here's your client portal, where you'll see photos, videos, your schedule and progress updates: ${portalLink(j)}. Brian will be your direct contact from here on: ${COMPANY.phone}.`;
function createJob(o){
  const no = String(S.nextNo++), svc = VD.SERVICES[o.service], start = today();
  let d = onWork(start);
  const phases = svc.phases.map(([name, days], i) => { const p = {name, start: i === 0 ? start : d, days, status: i === 0 ? 'done' : i === 1 ? 'active' : 'todo'}; if (i > 0) d = addWork(d, days); return p; });
  const j = {id:'j' + no, no, createdAt:nowIso(), service:o.service, title:TITLE_WORD[o.service], project:o.project || PROJECT_WORD[o.service], base:o.amount, margin:0.27,
    client:{first:o.first, last:o.last, phone:o.phone, email:o.email || '', address:o.address, town:o.town, zip:o.zip || ''},
    rep:o.rep, pm:'Brian', crew:[], cover:null, source:o.source, fromDeal:!!o.fromDeal, notes:o.notes || [],
    phases, log:[], photos:[], cos:[], invoices:[], msgs:[], events:[], over:null,
    tasks:[{id:uid(), text:'Assign the crew and confirm the start date', due:addDays(start, 2), who:'Brian', done:false}]};
  j.budget = VD.buildBudget(j, 0.27);
  VD.applyActuals(j, null);
  const dep = Math.min(1000, Math.round(o.amount * 0.1)), rest = o.amount - dep;
  j.invoices.push({id:'i1', name:'Deposit', amount:dep, phase:0, status:'due', issued:start, issuedAt:nowIso(), due:start});
  let used = 0;
  BILLING[o.service].forEach(([ph, share], k) => { const amt = Math.round(rest * share / 100) * 100; used += amt; j.invoices.push({id:'i' + (k + 2), name:`Progress ${k + 1}: ${svc.phases[ph][0].toLowerCase()} complete`, amount:amt, phase:ph, status:'scheduled'}); });
  j.invoices.push({id:'i' + (j.invoices.length + 1), name:'Final payment', amount:rest - used, phase:svc.phases.length - 1, status:'scheduled'});
  j.seq = 1; j.proposalNum = nextNum(j); j.invoices[0].num = nextNum(j);
  if (o.welcome !== false) j.msgs.push({from:'auto', text:welcomeText(j), t:nowIso()});
  S.jobs.unshift(j);
  saveState();
  return j;
}
function createJobFromDeal(d){
  const j = createJob({first:d.first, last:d.last, phone:d.phone, email:d.email, address:d.address, town:d.town, zip:d.zip, service:d.service, amount:d.amount, rep:d.rep, source:d.source, notes:d.notes, fromDeal:true, project:d.project});
  d.jobId = j.id; d.startedAt = nowIso();
  saveState();
  return j;
}

/* ---------- Phases ---------- */
function phaseBills(j, i){
  const next = j.phases[i + 1], lastNext = next && i + 1 === j.phases.length - 1;
  return j.invoices.filter(inv => inv.status === 'scheduled' && (inv.phase === i || (lastNext && inv.phase === i + 1)));
}
function phaseDoneModal(j, i){
  const p = j.phases[i], next = j.phases[i + 1];
  if (!p || p.status !== 'active') return;
  const bills = phaseBills(j, i);
  modal({title:`Mark ${p.name} complete`, body:`<p>This will:</p><ul class="bul">
      <li>Update ${esc(j.client.first)}'s schedule in the customer portal${next ? (next.days ? ` and start ${esc(next.name)} ${esc(relD(addWork(today(), 1)))}` : ' and mark the job complete') : ''}</li>
      ${bills.map(b => `<li>Send ${esc(b.name.toLowerCase())}, <b>${money2(b.amount)}</b>, by text and email, and add it to QuickBooks</li>`).join('')}
      <li>Text ${esc(j.client.first)} a short progress update</li></ul>`,
    foot:`<button class="btn secondary" data-act="close">Cancel</button><button class="btn primary" data-act="phase-done-go" data-job="${j.id}" data-i="${i}">Mark complete</button>`});
}
function completePhase(j, i){
  const p = j.phases[i]; if (!p || p.status !== 'active') return;
  const t = today(), next = j.phases[i + 1], bills = phaseBills(j, i);
  p.status = 'done'; p.doneAt = nowIso();
  if (next) {
    let d = next.days ? addWork(t, 1) : t;
    j.phases.slice(i + 1).forEach(x => { x.start = d; d = x.days ? addWork(d, x.days) : d; });
    next.status = 'active';
    if (i + 1 === j.phases.length - 1) { next.status = 'done'; next.doneAt = nowIso(); }
  }
  bills.forEach(inv => { inv.status = 'due'; inv.issued = t; inv.issuedAt = nowIso(); inv.due = addDays(t, 3); inv.num = nextNum(j); });
  VD.applyActuals(j, j.over);
  const done = isComplete(j);
  j.msgs.push({from:'auto', t:nowIso(), text:`Update from Valencia: ${p.name} is complete on your ${j.project || PROJECT_WORD[j.service]} project. ${done ? 'Your project is complete. Thank you for trusting us with your home!' : 'Next up: ' + next.name + ', starting ' + fmtD(next.start, 'long') + '.'}${bills.length ? ' Invoice ' + bills.map(b => b.num).join(' and ') + ' is in your portal.' : ''}`});
  saveState(); rerender();
  toast(`${p.name} complete`, `${j.client.first}'s schedule is updated in the customer portal.`);
  bills.forEach((inv, k) => setTimeout(() => toast(`Invoice ${inv.num} sent`, `${money2(inv.amount)} to ${j.client.first} by text and email. Added to QuickBooks.`), 800 * (k + 1)));
}

/* ---------- Documents and media ---------- */
function openDoc(j, num, portal){
  const d = findDoc(j, num); if (!d) return;
  const b = [`<button class="btn secondary l" data-act="print">${ic('printer')}Print or save PDF</button>`];
  if (portal) {
    if (d.type === 'inv' && d.i.status === 'due') b.push(`<button class="btn primary" data-act="pay" data-job="${j.id}" data-id="${d.i.id}">Pay ${money2(d.i.amount)}</button>`);
    if (d.type === 'co' && d.c.status === 'sent') b.push(`<button class="btn primary" data-act="co-sign" data-job="${j.id}" data-id="${d.c.id}">Review and sign</button>`);
  } else {
    if (d.type === 'inv' && d.i.status === 'due') b.push(`<button class="btn secondary" data-act="remind" data-job="${j.id}" data-id="${d.i.id}">Send reminder</button>`);
    if (d.type === 'co' && d.c.status === 'sent') b.push(`<button class="btn secondary" data-act="co-resend" data-job="${j.id}" data-id="${d.c.id}">Resend</button>`);
  }
  b.push(`<button class="btn ${b.length > 1 ? 'secondary' : 'primary'}" data-act="close">Close</button>`);
  modal({title: d.type === 'proposal' ? `Proposal ${num}` : d.type === 'co' ? `Change order ${num}` : `Invoice ${num}`, body:docHTML(j, d), foot:b.join(''), wide:true, flush:true, cls:'doc-modal'});
}
function permitModal(j){
  const p = permitFiles(j)[0]; if (!p) return;
  modal({title:p.name, wide:true, flush:true, cls:'doc-modal', body:`<div class="docv"><div class="dh"><div class="co"><div><b>${esc(p.issuer)}</b><span>Community Development, Building Division</span></div></div><div class="dt"><h3>Building permit</h3><span>No. ${esc(p.no)}</span><span>Issued ${esc(fmtD(p.date, 'full'))}</span></div></div>
    <div class="parties"><div><h6>Job address</h6><p>${esc(j.client.address)}<br>${esc(j.client.town)}, CA ${esc(j.client.zip || '')}</p></div><div><h6>Contractor</h6><p>${esc(COMPANY.name)}<br>${esc(COMPANY.license)}<br>${esc(COMPANY.phone)}</p></div></div>
    <table><thead><tr><th>Scope</th></tr></thead><tbody><tr><td>${esc(p.scope)} per approved plans. #${esc(j.no)} ${esc(j.title)}.</td></tr></tbody></table>
    <h4 class="doc-h">Inspections</h4><table><tbody>${p.insp.map(x => { const ph = j.phases.find(y => y.name === x); return `<tr><td>${esc(x)}</td><td class="num">${ph && ph.status === 'done' ? 'Passed' : 'Pending'}</td></tr>`; }).join('')}</tbody></table>
    <p class="terms">Keep this permit posted at the job site until the final inspection.</p></div>`,
    foot:`<button class="btn secondary l" data-act="print">${ic('printer')}Print</button><button class="btn primary" data-act="close">Close</button>`});
}
function viewMedia(el){
  const cap = el.dataset.cap || 'Photo';
  const inner = el.dataset.video ? (runtimeMedia[el.dataset.video] ? `<video src="${runtimeMedia[el.dataset.video]}" controls playsinline autoplay></video>` : '<div class="empty">This video was added on another visit and is not on this device.</div>') : `<img src="${esc(el.dataset.src)}" alt="${esc(cap)}">`;
  modal({title:cap, body:`<div class="lightbox">${inner}</div>`, flush:true, wide:true});
}

/* ---------- Forms in modals ---------- */
const cancelBtn = `<button type="button" class="btn secondary" data-act="close">Cancel</button>`;
function jobSelect(){ return `<label class="fld"><span>Job</span><select class="inp" name="job">${S.jobs.filter(x => !isComplete(x)).map(x => `<option value="${x.id}">#${x.no} ${esc(clientName(x))}, ${esc(x.title)}</option>`).join('')}</select></label>`; }
function formJob(f){ return jobById(f.dataset.job || (f.elements.job && f.elements.job.value)); }
function newJobModal(){
  modal({title:'New job', form:'job', body:`
    <div class="row2"><label class="fld"><span>First name</span><input class="inp" name="first" required autofocus></label><label class="fld"><span>Last name</span><input class="inp" name="last" required></label></div>
    <div class="row2"><label class="fld"><span>Mobile</span><input class="inp" name="phone" type="tel" placeholder="(209) 555-0100" required></label><label class="fld"><span>Email</span><input class="inp" name="email" type="email"></label></div>
    <div class="row2"><label class="fld"><span>Street address</span><input class="inp" name="address" required></label><label class="fld"><span>City</span><select class="inp" name="town">${Object.keys(TOWNS).sort().map(t => `<option ${t === 'Manteca' ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <div class="row2"><label class="fld"><span>Service</span><select class="inp" name="service">${Object.keys(VD.SERVICES).map(s => `<option>${s}</option>`).join('')}</select></label><label class="fld"><span>Contract amount</span><input class="inp" name="amount" type="number" min="1000" step="50" required placeholder="32,000"></label></div>
    <div class="row2"><label class="fld"><span>Sold by</span><select class="inp" name="rep"><option>Brian</option><option>Ricardo</option></select></label><label class="fld"><span>Lead source</span><select class="inp" name="source"><option>Facebook</option><option>Google</option><option>Website</option><option>Referral</option><option>Calls</option></select></label></div>
    <label class="check"><input type="checkbox" name="welcome" checked> Send the welcome text and customer portal invite</label>`,
    foot:cancelBtn + `<button class="btn primary">Create job</button>`});
}
function newLogModal(j){
  const names = j && j.crew.length ? j.crew.concat(S.crew.map(c => c.name).filter(n => !j.crew.includes(n)).slice(0, 2)) : S.crew.map(c => c.name);
  modal({title:'New daily log', form:'log', attrs: j ? `data-job="${j.id}"` : '', body:`
    ${j ? '' : jobSelect()}
    <div class="row2"><label class="fld"><span>Date</span><input class="inp" name="date" type="date" value="${today()}" max="${today()}"></label><label class="fld"><span>Weather</span><input class="inp" name="weather" value="${esc(VD.weatherFor(today()))}"></label></div>
    <label class="fld"><span>Notes</span><textarea class="inp" name="text" required ${j ? 'autofocus' : ''} placeholder="What got done, what's next, anything the office should know"></textarea></label>
    <div class="fld"><span>On site</span><div class="chips">${names.map(n => `<label class="chk"><input type="checkbox" name="crew" value="${esc(n)}" ${j && j.crew.includes(n) ? 'checked' : ''}>${esc(n)}</label>`).join('')}</div></div>
    <div class="fld"><span>Photos</span>${photoBox('logmedia')}</div>
    <label class="check"><input type="checkbox" name="share" checked> Share with the customer</label>`,
    foot:cancelBtn + `<button class="btn primary">Save daily log</button>`});
}
function newCoModal(j){
  modal({title:'New change order', form:'co', attrs: j ? `data-job="${j.id}"` : '', body:`
    ${j ? '' : jobSelect()}
    <label class="fld"><span>What's changing</span><input class="inp" name="title" required autofocus placeholder="Upgrade to a quartz vanity top"></label>
    <label class="fld"><span>Details for the customer</span><textarea class="inp" name="desc" placeholder="Replaces the cultured marble top in the proposal."></textarea></label>
    <label class="fld"><span>Price</span><input class="inp" name="amount" type="number" min="0" step="10" required placeholder="850"></label>
    <label class="check"><input type="checkbox" name="send" checked> Send for e-signature now</label>`,
    foot:cancelBtn + `<button class="btn primary">Create change order</button>`});
}
function newInvModal(j){
  modal({title:'New invoice', form:'inv', attrs: j ? `data-job="${j.id}"` : '', body:`
    ${j ? '' : jobSelect()}
    <label class="fld"><span>Description</span><input class="inp" name="name" required value="Progress payment"></label>
    <div class="row2"><label class="fld"><span>Amount</span><input class="inp" name="amount" type="number" min="1" step="1" required placeholder="5,000"></label><label class="fld"><span>Due</span><input class="inp" name="due" type="date" value="${addDays(today(), 3)}"></label></div>
    <p class="small muted" style="margin-top:10px">This bills part of the remaining balance now. The final payment goes down by the same amount.</p>`,
    foot:cancelBtn + `<button class="btn primary">Send invoice</button>`});
}
function newPhotoModal(j){
  modal({title:'Add photos', form:'photo', attrs:`data-job="${j.id}"`, body:`${photoBox('upmedia', 'Choose photos or a video')}
    <label class="fld"><span>Caption</span><input class="inp" name="cap" placeholder="Vanity installed"></label>
    <label class="check"><input type="checkbox" name="share" checked> Share with ${esc(j.client.first)}</label>`,
    foot:cancelBtn + `<button class="btn primary">Upload</button>`});
}
function newTaskModal(j){
  modal({title:'New to-do', form:'task', attrs:`data-job="${j.id}"`, body:`
    <label class="fld"><span>To-do</span><input class="inp" name="text" required autofocus placeholder="Order the shower glass"></label>
    <div class="row2"><label class="fld"><span>Assigned to</span><select class="inp" name="who">${['Brian', 'Ricardo'].concat(j.crew).map(n => `<option>${esc(n)}</option>`).join('')}</select></label><label class="fld"><span>Due</span><input class="inp" name="due" type="date" value="${addDays(today(), 1)}"></label></div>`,
    foot:cancelBtn + `<button class="btn primary">Add to-do</button>`});
}
function recordCostModal(j){
  modal({title:'Record a cost', form:'cost', attrs:`data-job="${j.id}"`, body:`
    <label class="fld"><span>Cost item</span><select class="inp" name="item">${j.budget.map(g => `<optgroup label="${esc(g.name)}">${g.items.map(it => `<option value="${it.id}">${esc(it.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <div class="row2"><label class="fld"><span>Vendor</span><input class="inp" name="vendor" required autofocus placeholder="Home Depot"></label><label class="fld"><span>Amount</span><input class="inp" name="amount" type="number" min="0.01" step="0.01" required placeholder="248.50"></label></div>
    <div class="fld"><span>Receipt</span>${photoBox('rcpt', 'Add a photo of the receipt')}</div>`,
    foot:cancelBtn + `<button class="btn primary">Record cost</button>`});
}
function inviteModal(){
  modal({title:'Invite a user', form:'user', body:`
    <div class="row2"><label class="fld"><span>Name</span><input class="inp" name="name" required autofocus></label><label class="fld"><span>Role</span><input class="inp" name="role" placeholder="Installer"></label></div>
    <div class="row2"><label class="fld"><span>Access</span><select class="inp" name="access"><option>Field</option><option>Office</option><option>Admin</option></select></label><label class="fld"><span>Email or mobile</span><input class="inp" name="contact" required></label></div>`,
    foot:cancelBtn + `<button class="btn primary">Send invite</button>`});
}
function notifHTML(){
  const ev = allEvents().filter(e => !e.sys && (e.client || e.kind === 'log')).slice(0, 8).map(e => { const j = jobById(e.job); return {t:e.t, html:`<a class="di" href="#/team/job/${j.id}"><b>${esc(e.by)} ${esc(e.title)}</b><span>${esc(jobLabel(j))} · ${esc(ago(e.t))}</span></a>`}; });
  const deals = S.deals.filter(d => !d.jobId).map(d => ({t:d.soldAt, html:`<a class="di" href="#/team/sold"><b>New sold deal: ${esc(d.first)} ${esc(d.last)}</b><span>${esc(d.service)} · ${money(d.amount)} · ${esc(ago(d.soldAt))}</span></a>`}));
  return ev.concat(deals).sort((a, b) => b.t.localeCompare(a.t)).slice(0, 8).map(x => x.html).join('') || '<div class="empty">No notifications.</div>';
}

/* ---------- Clicks ---------- */
function act(el){
  const a = el.dataset.act, j = el.dataset.job ? jobById(el.dataset.job) : null;
  switch (a) {
    case 'close': closeModal(); return;
    case 'new-menu': popMenu(el, newMenuHTML()); return;
    case 'job-new': popMenu(el, newMenuHTML(j.id)); return;
    case 'doc-new': popMenu(el, `<button data-act="new-co" data-job="${j.id}">${ic('doc')}Change order</button><button data-act="new-inv" data-job="${j.id}">${ic('dollar')}Invoice</button>`); return;
    case 'notif': {
      S.notesSeen = true; saveState();
      const dot = el.querySelector('.dot'); if (dot) dot.remove();
      if (window.innerWidth <= 900) modal({title:'Notifications', flush:true, body:`<div class="dropdown flat">${notifHTML()}</div>`});
      else popMenu(el, `<div class="dh"><span>Notifications</span><span class="small muted">Last 7 days</span></div>${notifHTML()}`, 'dropdown');
      return;
    }
    case 'more': modal({title:'More', flush:true, body:`<div class="rows more-sheet">
      <a href="#/team/customers">${ic('users')}<span class="grow"><span class="t">Customers</span></span></a>
      <a href="#/team/crew">${ic('clock')}<span class="grow"><span class="t">Crew & time</span></span></a>
      <a href="#/team/reports">${ic('chart')}<span class="grow"><span class="t">Reports</span></span></a>
      <a href="#/team/settings">${ic('settings')}<span class="grow"><span class="t">Settings</span></span></a>
      <button data-act="new-job">${ic('plus')}<span class="grow"><span class="t">New job</span></span></button>
      <a href="#/">${ic('logout')}<span class="grow"><span class="t">Sign out</span></span></a></div>`}); return;
    case 'm-search': modal({title:'Search', body:`<input class="inp" id="mq" type="search" placeholder="Search jobs, customers and documents" autocomplete="off"><div class="m-res" id="mqres"></div>`}); setTimeout(() => { const m = $('#mq'); if (m) m.focus(); }, 60); return;
    case 'new-job': newJobModal(); return;
    case 'new-log': newLogModal(j); return;
    case 'new-co': newCoModal(j); return;
    case 'new-inv': newInvModal(j); return;
    case 'new-photo': newPhotoModal(j); return;
    case 'new-task': newTaskModal(j); return;
    case 'record-cost': recordCostModal(j); return;
    case 'invite': inviteModal(); return;
    case 'phase-done': phaseDoneModal(j, +el.dataset.i); return;
    case 'phase-done-go': closeModal(); completePhase(j, +el.dataset.i); return;
    case 'task': {
      const k = j.tasks.find(x => x.id === el.dataset.id); if (!k) return;
      k.done = !k.done;
      if (k.done) logEvent(j, {kind:'task', by:'Brian', title:'finished a to-do', text:k.text, shared:false});
      saveState(); rerender(); toast(k.done ? 'To-do done' : 'To-do reopened', k.text); return;
    }
    case 'otw': {
      const crew = el.dataset.crew || (j.crew.length ? j.crew.join(' and ') : 'Your crew');
      modal({title:'Crew on the way', body:`<p class="muted">Texts ${esc(j.client.first)} and shows a banner in the customer portal.</p>
        <label class="fld" style="margin-top:12px"><span>Arriving in</span><select class="inp" id="otw-eta"><option value="15">15 minutes</option><option value="25" selected>25 minutes</option><option value="40">40 minutes</option><option value="60">1 hour</option></select></label>
        <div class="sms-to" style="margin-top:14px">Text to ${esc(j.client.phone)}</div><div class="sms" id="otw-prev"></div>`,
        foot:cancelBtn + `<button class="btn primary" data-act="otw-send" data-job="${j.id}" data-crew="${esc(crew)}">Send text</button>`});
      const upd = () => { $('#otw-prev').textContent = `Hi ${j.client.first}, ${crew} from Valencia ${/ and /.test(crew) ? 'are' : 'is'} on the way and should be there in about ${$('#otw-eta').value} minutes. Questions? Call Brian at ${COMPANY.phone}.`; };
      $('#otw-eta').addEventListener('change', upd); upd(); return;
    }
    case 'otw-send': {
      const eta = +$('#otw-eta').value, crew = el.dataset.crew;
      j.onTheWay = {crew, eta, time:fmtTime(nowIso()), at:Date.now()};
      j.msgs.push({from:'auto', text:$('#otw-prev').textContent, t:nowIso()});
      logEvent(j, {kind:'otw', by:'Brian', title:'sent an on-the-way text', text:`${crew}, arriving in about ${eta} minutes.`, shared:false});
      saveState(); closeModal(); rerender();
      toast('Text sent', `${j.client.first} sees "Your crew is on the way" in the customer portal.`); return;
    }
    case 'remind': {
      const inv = j.invoices.find(x => x.id === el.dataset.id);
      logEvent(j, {kind:'inv', sys:true, title:`Payment reminder sent for invoice ${inv.num}`, text:`${money2(inv.amount)} · text and email to ${j.client.first}`, shared:false});
      saveState(); closeModal(); rerender();
      toast('Reminder sent', `Text and email to ${j.client.first} with a link to pay ${money2(inv.amount)}.`); return;
    }
    case 'co-resend': {
      const c = j.cos.find(x => x.id === el.dataset.id);
      logEvent(j, {kind:'co', by:'Brian', title:`resent change order ${c.num} to ${j.client.first}`, text:c.title, shared:false});
      saveState(); closeModal(); rerender();
      toast('Change order resent', `${j.client.first} got a text and email with a link to review and sign.`); return;
    }
    case 'co-sign': {
      const c = j.cos.find(x => x.id === el.dataset.id);
      modal({title:`Change order ${c.num}`, body:`<p><b>${esc(c.title)}</b></p><p class="muted" style="margin-top:4px">${esc(c.desc || '')}</p>
        <div class="kv boxed" style="margin-top:14px"><div>This change</div><div>${money2(c.amount)}</div><div class="last strong">New project total</div><div class="last strong">${money2(contractTotal(j) + c.amount)}</div></div>
        <p class="small muted" style="margin-top:10px">It's added to your final payment.</p>
        <label class="fld" style="margin-top:14px"><span>Type your full name to sign</span><input class="inp sig-inp" id="sig" value="${esc(clientName(j))}"></label>`,
        foot:`<button class="btn secondary" data-act="close">Not now</button><button class="btn primary" data-act="co-sign-go" data-job="${j.id}" data-id="${c.id}">Approve and sign</button>`});
      return;
    }
    case 'co-sign-go': {
      const c = j.cos.find(x => x.id === el.dataset.id);
      c.status = 'approved'; c.approvedOn = today(); c.approvedAt = nowIso(); c.signedBy = ($('#sig') && $('#sig').value.trim()) || clientName(j);
      const fin = j.invoices[j.invoices.length - 1];
      if (fin.status === 'scheduled') { fin.amount += c.amount; fin.coAdded = (fin.coAdded || 0) + c.amount; }
      else j.invoices.push({id:'i' + uid(), name:`Change order ${c.num}`, amount:c.amount, phase:-1, status:'due', issued:today(), issuedAt:nowIso(), due:addDays(today(), 3), num:nextNum(j)});
      VD.addCoToBudget(j, c);
      j.msgs.push({from:'auto', text:`${j.client.first} approved and signed change order ${c.num}: ${c.title} (${money2(c.amount)}).`, t:nowIso()});
      saveState(); closeModal(); rerender();
      toast('Change order signed', `Brian and Ricardo were notified. ${money2(c.amount)} was added to the final payment.`); return;
    }
    case 'pay': {
      const inv = j.invoices.find(x => x.id === el.dataset.id);
      modal({title:'Make a payment', body:`<div class="pay-box"><span>Invoice ${esc(inv.num)} · ${esc(inv.name)}</span><b>${money2(inv.amount)}</b></div>
        <label class="fld" style="margin-top:14px"><span>Pay with</span><select class="inp" id="pay-m"><option value="Bank transfer">Bank transfer</option><option value="Card">Credit or debit card</option></select></label>
        <p class="small muted" style="margin-top:10px">Bank transfers clear in 1 to 2 business days. Card payments post today.</p>`,
        foot:cancelBtn + `<button class="btn primary" data-act="pay-go" data-job="${j.id}" data-id="${inv.id}">Pay ${money2(inv.amount)}</button>`});
      return;
    }
    case 'pay-go': {
      const inv = j.invoices.find(x => x.id === el.dataset.id);
      inv.status = 'paid'; inv.paidOn = today(); inv.paidAt = nowIso(); inv.method = ($('#pay-m') && $('#pay-m').value) || 'Card';
      j.msgs.push({from:'auto', text:`Payment received: ${money2(inv.amount)} for invoice ${inv.num}. Thank you, ${j.client.first}!`, t:nowIso()});
      saveState(); closeModal(); rerender();
      toast('Payment received', `${money2(inv.amount)} recorded in QuickBooks. Brian was notified.`); return;
    }
    case 'doc': openDoc(j, el.dataset.doc, !!el.dataset.portal || location.hash.indexOf('#/portal') === 0); return;
    case 'permit': permitModal(j); return;
    case 'print': window.print(); return;
    case 'view': viewMedia(el); return;
    case 'grp': {
      const key = el.dataset.key; S.ui = S.ui || {}; S.ui.closed = S.ui.closed || {};
      const shut = !S.ui.closed[key]; S.ui.closed[key] = shut;
      el.classList.toggle('closed', shut);
      $$(`tr[data-grp="${key}"]`).forEach(r => r.classList.toggle('hide', shut));
      saveState(); return;
    }
    case 'sync-ghl': toast('GoHighLevel is up to date', `Checked just now. ${plural(S.deals.filter(d => !d.jobId).length, 'sold deal')} waiting to start.`); return;
    case 'sync-one': toast(`${el.dataset.name} synced`, 'Everything is up to date.'); return;
    case 'copy-link': { const v = $('#portal-link').value; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('Link copied', v), () => { $('#portal-link').select(); toast('Select and copy the link', ''); }); return; }
    case 'pw-eye': { const inp = el.parentElement.querySelector('input'); const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; el.innerHTML = ic(show ? 'eyeoff' : 'eye'); el.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); return; }
    case 'forgot': toast('Reset link sent', 'Check your email for a link to set a new password.'); return;
  }
  return false;
}
document.addEventListener('click', e => {
  const t = e.target;
  if (!t.closest('.rel') && !t.closest('.search')) closeMenus();
  const el = t.closest('[data-act]');
  if (el && act(el) !== false) { if (el.tagName === 'A') e.preventDefault(); return; }
  if (t.closest('a[href], button, input, select, textarea, label')) return;
  const row = t.closest('[data-href]'); if (row) go(row.dataset.href);
});

/* ---------- Typing, picking files, settings ---------- */
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q' || t.id === 'mq') {
    const box = $(t.id === 'q' ? '#qres' : '#mqres'), html = searchHTML(t.value);
    box.innerHTML = html; if (t.id === 'q') box.classList.toggle('hide', !html);
    return;
  }
  if (t.dataset.filter) {
    const words = t.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    $$(`#${t.dataset.filter} tbody tr`).forEach(r => { r.classList.toggle('hide', !words.every(w => (r.dataset.text || '').includes(w))); });
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); closeMenus(); return; }
  if ((e.target.id === 'q' || e.target.id === 'mq') && e.key === 'Enter') { const a = $((e.target.id === 'q' ? '#qres' : '#mqres') + ' a'); if (a) { e.preventDefault(); go(a.getAttribute('href')); } }
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && $('#q') && window.innerWidth > 900) { e.preventDefault(); $('#q').focus(); }
});
document.addEventListener('focusin', e => { if (e.target.id === 'q' && e.target.value) { $('#qres').classList.remove('hide'); } });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.matches('select[data-nav]')) { go(t.value); return; }
  if (t.matches('input[data-setting]')) { S.settings = S.settings || {}; S.settings[t.dataset.setting] = t.checked; saveState(); toast('Saved', 'Customers see the change the next time they open the portal.'); return; }
  if (t.matches('input[type=file][data-preview]')) {
    const files = Array.from(t.files || []).slice(0, 8), pv = document.getElementById(t.dataset.preview);
    const media = (await Promise.all(files.map(readMedia))).filter(Boolean);
    t._media = media;
    if (pv) pv.innerHTML = media.map(m => m.type === 'video' ? `<video src="${runtimeMedia[m.ref]}" muted playsinline></video>` : `<img src="${m.src}" alt="">`).join('');
    const lbl = t.closest('.file-pick'); if (lbl) lbl.querySelector('span').textContent = media.length ? plural(media.length, 'file') + ' ready. Change' : 'Add photos or a video';
    return;
  }
  if (t.matches('input[type=file][data-upload]')) {
    const j = jobById(t.dataset.upload), files = Array.from(t.files || []).slice(0, 12);
    const media = (await Promise.all(files.map(readMedia))).filter(Boolean);
    media.forEach(m => j.photos.unshift(Object.assign({id:'p' + uid(), cap:'Progress photo', date:today(), shared:true}, m.type === 'video' ? {video:m.ref} : {src:m.src})));
    if (media.length) logEvent(j, {kind:'post', by:'Brian', title:'added photos', text:'', photos:media.filter(m => m.type === 'image').map(m => m.src), videos:media.filter(m => m.type === 'video').map(m => m.ref), shared:true});
    saveState(); rerender(); toast(plural(media.length, 'file') + ' uploaded', `${j.client.first} can see them in the customer portal.`);
  }
});

/* ---------- Form submits ---------- */
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  const type = f.dataset.form, fd = new FormData(f), val = k => String(fd.get(k) || '').trim();
  const media = pickedMedia(f), photos = media.filter(m => m.type === 'image').map(m => m.src), videos = media.filter(m => m.type === 'video').map(m => m.ref);
  if (type === 'login') { const b = f.querySelector('.auth-go'); b.textContent = 'Signing in...'; b.disabled = true; setTimeout(() => { location.hash = '#/team/dashboard'; }, 650); return; }
  if (type === 'plogin') {
    const row = $('#code-row'), b = $('#plogin-btn');
    if (row.classList.contains('hide')) { b.textContent = 'Sending...'; b.disabled = true; setTimeout(() => { row.classList.remove('hide'); $('#code-note').classList.remove('hide'); b.disabled = false; b.textContent = 'Sign in'; toast('Code sent', 'Check your texts for a 6-digit code.'); }, 800); return; }
    b.textContent = 'Signing in...'; b.disabled = true; setTimeout(() => { location.hash = '#/portal/' + f.dataset.job + '/overview'; }, 600); return;
  }
  if (type === 'company') { toast('Saved', 'Company settings are updated.'); return; }
  if (type === 'user') { S.users.push({name:val('name'), role:val('role') || 'Team member', access:val('access'), email:/@/.test(val('contact')) ? val('contact') : '', phone:/@/.test(val('contact')) ? '' : val('contact'), invited:true}); saveState(); closeModal(); rerender(); toast('Invite sent', `${val('name')} gets a link to set up their account.`); return; }
  if (type === 'job') {
    const j = createJob({first:val('first'), last:val('last'), phone:val('phone'), email:val('email'), address:val('address'), town:val('town'), service:val('service'), amount:+val('amount'), rep:val('rep'), source:val('source'), welcome:fd.get('welcome') === 'on'});
    closeModal(); go('#/team/job/' + j.id);
    toast(`Job #${j.no} created`, fd.get('welcome') === 'on' ? `Welcome text and portal invite sent to ${j.client.first}. Deposit invoice ${j.invoices[0].num} is out.` : 'Schedule, budget and payment schedule are ready.');
    return;
  }
  const j = formJob(f); if (!j) return;
  if (type === 'post') {
    const share = fd.get('share') === 'on', text = val('text'); if (!text && !media.length) return;
    logEvent(j, {kind:'post', by:'Brian', title: share ? 'posted an update' : 'posted a note', text, photos, videos, shared:share});
    media.forEach(m => j.photos.unshift(Object.assign({id:'p' + uid(), cap:text.slice(0, 40) || 'Update photo', date:today(), shared:share}, m.type === 'video' ? {video:m.ref} : {src:m.src})));
    saveState(); rerender(); toast(share ? 'Update posted' : 'Note saved', share ? `${j.client.first} sees it in the customer portal.` : 'Only your team can see it.'); return;
  }
  if (type === 'log') {
    const d = val('date') || today(), share = fd.get('share') === 'on';
    j.log.push({id:'l' + uid(), t: d === today() ? nowIso() : dateAt(d, 16, 0), by:'Brian', text:val('text'), photos, videos, crew:fd.getAll('crew'), weather:val('weather'), shared:share});
    media.forEach(m => j.photos.unshift(Object.assign({id:'p' + uid(), cap:val('text').slice(0, 40), date:d, shared:share}, m.type === 'video' ? {video:m.ref} : {src:m.src})));
    saveState(); closeModal(); go(`#/team/job/${j.id}/logs`); toast('Daily log saved', share ? `${j.client.first} sees it in the customer portal.` : 'Internal only.'); return;
  }
  if (type === 'co') {
    const send = fd.get('send') === 'on';
    const c = {id:'co' + uid(), num:nextNum(j), title:val('title'), desc:val('desc'), amount:+val('amount') || 0, status: send ? 'sent' : 'draft', date:today(), sentAt: send ? nowIso() : null};
    j.cos.push(c);
    if (send) j.msgs.push({from:'auto', text:`Hi ${j.client.first}, change order ${c.num} for your project is ready to review and sign in your portal: ${c.title}, ${money2(c.amount)}.`, t:nowIso()});
    saveState(); closeModal(); go(`#/team/job/${j.id}/documents`);
    toast(send ? `Change order ${c.num} sent` : 'Draft saved', send ? `${j.client.first} can review and sign it in the customer portal.` : ''); return;
  }
  if (type === 'inv') {
    const amt = +val('amount') || 0, fin = j.invoices[j.invoices.length - 1];
    const inv = {id:'i' + uid(), name:val('name'), amount:amt, phase:-1, status:'due', issued:today(), issuedAt:nowIso(), due:val('due') || addDays(today(), 3), num:nextNum(j)};
    if (fin.status === 'scheduled' && fin.amount > amt) fin.amount -= amt;
    j.invoices.splice(Math.max(0, j.invoices.length - 1), 0, inv);
    saveState(); closeModal(); go(`#/team/job/${j.id}/documents`);
    toast(`Invoice ${inv.num} sent`, `${money2(amt)} to ${j.client.first} by text and email. Added to QuickBooks.`); return;
  }
  if (type === 'photo') {
    if (!media.length) { toast('Choose a photo or video first', ''); return; }
    const share = fd.get('share') === 'on';
    media.forEach(m => j.photos.unshift(Object.assign({id:'p' + uid(), cap:val('cap') || 'Progress photo', date:today(), shared:share}, m.type === 'video' ? {video:m.ref} : {src:m.src})));
    logEvent(j, {kind:'post', by:'Brian', title:'added photos', text:val('cap'), photos, videos, shared:share});
    saveState(); closeModal(); go(`#/team/job/${j.id}/files`); toast('Uploaded', share ? `${j.client.first} can see them in the customer portal.` : 'Internal only.'); return;
  }
  if (type === 'task') { j.tasks.push({id:'t' + uid(), text:val('text'), due:val('due') || today(), who:val('who'), done:false}); saveState(); closeModal(); rerender(); toast('To-do added', val('text')); return; }
  if (type === 'cost') {
    const it = allItems(j).find(x => x.id === val('item')), amt = +val('amount') || 0;
    it.rec = Math.round(((it.rec || 0) + amt) * 100) / 100;
    logEvent(j, {kind:'cost', by:'Brian', title:'recorded a cost', text:`${val('vendor')}: ${money2(amt)} for ${it.name}`, photos, shared:false});
    saveState(); closeModal(); rerender(); toast('Cost recorded', 'Added to job costing and sent to QuickBooks as a bill.'); return;
  }
  if (type === 'msg') {
    const text = val('text'); if (!text) return;
    j.msgs.push({from:f.dataset.who, text, t:nowIso()});
    saveState(); rerender();
    toast(f.dataset.who === 'brian' ? 'Text sent' : 'Message sent', f.dataset.who === 'brian' ? `Delivered to ${j.client.first} by text and in the portal.` : 'Brian gets it as a text right away.');
  }
});

/* ---------- Tooltips ---------- */
function hideTip(){ const t = $('#tip'); if (t) t.classList.add('hide'); }
document.addEventListener('mouseover', e => {
  const el = e.target.closest && e.target.closest('[data-tip]'), tip = $('#tip');
  if (!tip) return;
  if (!el) { tip.classList.add('hide'); return; }
  tip.textContent = el.getAttribute('data-tip'); tip.classList.remove('hide');
});
document.addEventListener('mousemove', e => {
  const tip = $('#tip'); if (!tip || tip.classList.contains('hide')) return;
  const w = tip.offsetWidth, x = Math.min(window.innerWidth - w - 8, e.clientX + 14), y = e.clientY + 18;
  tip.style.left = x + 'px'; tip.style.top = (y + tip.offsetHeight > window.innerHeight ? e.clientY - tip.offsetHeight - 10 : y) + 'px';
});

/* ---------- Start ---------- */
loadState();
(function(){
  const tb = document.createElement('div'); tb.id = 'toasts'; tb.className = 'toasts'; tb.setAttribute('aria-live', 'polite'); document.body.appendChild(tb);
  const tip = document.createElement('div'); tip.id = 'tip'; tip.className = 'tip hide'; document.body.appendChild(tip);
})();
window.addEventListener('hashchange', route);
route();
