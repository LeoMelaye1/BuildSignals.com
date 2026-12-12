/* Valencia Construction Pros: team screens. */
'use strict';
const TOWNS = {Lodi:[38.13,-121.27], Stockton:[37.96,-121.29], Tracy:[37.74,-121.43], Manteca:[37.80,-121.22], Ripon:[37.74,-121.12], Escalon:[37.80,-120.99], Modesto:[37.64,-121.00], Salida:[37.71,-121.08], Oakdale:[37.77,-120.85], Turlock:[37.49,-120.85], 'Mountain House':[37.78,-121.54], Lathrop:[37.82,-121.28], Ceres:[37.59,-120.96], Riverbank:[37.74,-120.94]};
const fmtQty = q => (q % 1 ? q.toFixed(2) : q.toLocaleString('en-US'));
const marginTxt = (cost, price) => price ? (100 * (price - cost) / price).toFixed(1) + '%' : '';
const phaseName = (j, i) => (j.phases[i] || {}).name || 'the job';
const docDate = s => fmtD(s, 'y');

/* ---------- Shared pieces ---------- */
function actionRows(j, showJob){
  const t = today(), out = [], who = j.client.first;
  const tag = showJob ? ` · <a class="link" href="#/team/job/${j.id}">${esc(jobLabel(j))}</a>` : '';
  j.invoices.forEach(i => {
    if (i.status !== 'due') return;
    const od = isOverdue(i);
    if (!od && dayDiff(t, i.due) > 5) return;
    out.push({pri: od ? 0 : 3, html:`<div><span class="grow"><span class="t">Invoice ${esc(i.num)} ${od ? 'is overdue' : 'is due ' + relD(i.due)}</span><span class="s">${esc(clientName(j))} · ${money2(i.amount)}${od ? ' · was due ' + fmtD(i.due) : ''}${tag}</span></span><button class="btn secondary sm" data-act="remind" data-job="${j.id}" data-id="${i.id}">Send reminder</button></div>`});
  });
  coWaiting(j).forEach(c => out.push({pri:1, html:`<div><span class="grow"><span class="t">Change order ${esc(c.num)} needs ${esc(who)}'s signature</span><span class="s">${esc(c.title)} · ${money2(c.amount)} · sent ${fmtD(c.date)}${tag}</span></span><button class="btn secondary sm" data-act="co-resend" data-job="${j.id}" data-id="${c.id}">Resend</button></div>`}));
  j.tasks.forEach(k => {
    if (k.done) return;
    if (showJob && k.due > addDays(t, 1)) return;
    const late = k.due < t;
    out.push({pri: late ? 2 : 4, html:`<div><button class="tick" data-act="task" data-job="${j.id}" data-id="${k.id}" aria-label="Mark done" title="Mark done"></button><span class="grow"><span class="t">${esc(k.text)}</span><span class="s ${late ? 'late' : ''}">${esc(k.who || 'Brian')} · ${late ? 'was due ' + fmtD(k.due) : 'due ' + relD(k.due)}${tag}</span></span></div>`});
  });
  return out;
}
function photoTile(p, j, opts){
  opts = opts || {};
  const inner = p.video ? (runtimeMedia[p.video] ? `<video src="${runtimeMedia[p.video]}" muted playsinline></video>` : `<span class="vid">Video</span>`) : `<img src="${esc(p.src)}" alt="${esc(p.cap)}" loading="lazy">`;
  const act = p.video ? `data-act="view" data-video="${esc(p.video)}"` : `data-act="view" data-src="${esc(p.src)}"`;
  return `<button class="tile" ${act} data-cap="${esc(p.cap)}"><span class="im">${inner}</span><span class="cap"><b>${esc(p.cap)}</b><span>${fmtD(p.date)}${opts.portal ? '' : (p.shared ? ' · Shared' : ' · Internal')}</span></span></button>`;
}
function threadHTML(j, side){
  const mine = side === 'team' ? 'brian' : 'client';
  const label = m => m.from === 'brian' ? 'Brian' : m.from === 'client' ? j.client.first : 'Automatic text';
  return `<div class="thread">${j.msgs.map(m => `<div class="bub ${m.from === 'auto' ? 'auto' : (m.from === mine ? 'me' : '')}">${esc(m.text)}<span class="m">${esc(label(m))} · ${esc(fmtWhen(m.t))}</span></div>`).join('') || '<div class="empty">No messages yet.</div>'}</div>`;
}
function salesWindow(days){
  const from = addDays(today(), -days);
  const jobs = S.jobs.filter(j => jobStart(j) >= from && !j.fromDeal);
  const fromDeals = S.deals.filter(d => localIso(new Date(d.soldAt)) >= from);
  const rows = jobs.map(j => ({amount:j.base, source:j.source})).concat(fromDeals.map(d => ({amount:d.amount, source:d.source})));
  return {rows, total: rows.reduce((a, r) => a + r.amount, 0), n: rows.length};
}

/* ---------- Dashboard ---------- */
function viewDashboard(){
  const t = today(), d30 = addDays(t, -30);
  const live = S.jobs.filter(j => !isComplete(j)).sort((a, b) => b.no.localeCompare(a.no));
  const waiting = S.deals.filter(d => !d.jobId);
  const sold = salesWindow(30);
  let collected = 0, open = 0, over = 0;
  S.jobs.forEach(j => j.invoices.forEach(i => {
    if (i.status === 'paid' && i.paidOn >= d30) collected += i.amount;
    if (i.status === 'due') { open += i.amount; if (isOverdue(i)) over += i.amount; }
  }));
  const backlog = live.reduce((a, j) => a + contractTotal(j) - paidTotal(j), 0);
  const kpis = `<div class="kpis">
    <div class="kpi"><div class="k">Sold, last 30 days</div><div class="v">${money(sold.total)}</div><div class="d">${plural(sold.n, 'job')}</div></div>
    <div class="kpi"><div class="k">Collected, last 30 days</div><div class="v">${money(collected)}</div><div class="d">Customer payments</div></div>
    <div class="kpi"><div class="k">Open invoices</div><div class="v">${money(open)}</div><div class="d ${over ? 'bad' : ''}">${over ? money(over) + ' overdue' : 'Nothing overdue'}</div></div>
    <div class="kpi"><div class="k">Jobs in progress</div><div class="v">${live.length}</div><div class="d">${money(backlog)} left to collect</div></div>
    <div class="kpi"><div class="k">Sold, not started</div><div class="v">${waiting.length}</div><div class="d">${money(waiting.reduce((a, d) => a + d.amount, 0))} in contracts</div></div>
  </div>`;
  const rows = live.map(j => {
    const p = activePhase(j), late = p && p.days && phaseEnd(p) < t;
    return `<tr class="link" data-href="#/team/job/${j.id}">
      <td class="first"><b>${esc(clientName(j))}</b><span class="s">#${j.no} · ${esc(j.service)}</span></td>
      <td class="nw">${esc(phaseText(j))}<span class="s ${late ? 'late' : ''}">${p && p.days ? (late ? 'Was due ' : 'Ends ') + fmtD(phaseEnd(p)) : ''}</span></td>
      <td>${prog(progressPct(j))}</td>
      <td class="num">${money(contractTotal(j))}</td>
      <td class="num">${money(contractTotal(j) - paidTotal(j))}</td>
      <td class="last">${st(jobState(j))}</td></tr>`;
  }).join('');
  const acts = S.jobs.reduce((a, j) => a.concat(actionRows(j, true)), []).sort((a, b) => a.pri - b.pri);
  const appts = S.appts.filter(a => a.day === 0).sort((a, b) => clockToMin(a.time) - clockToMin(b.time));
  const apptRows = appts.map(a => `<${a.job ? `a href="#/team/job/${a.job}"` : 'div'}><span class="time">${esc(a.time)}</span><span class="grow"><span class="t">${esc(a.type)}: ${esc(a.who)}</span><span class="s">${esc(a.town)} · ${esc(a.what)} · ${esc(a.by)}</span></span></${a.job ? 'a' : 'div'}>`).join('');
  const dealRows = waiting.map(d => `<a href="#/team/sold"><span class="grow"><span class="t">${esc(d.first)} ${esc(d.last)}</span><span class="s">${esc(d.service)} · ${esc(d.town)} · sold by ${esc(d.rep)}</span></span><span class="amt">${money(d.amount)}</span></a>`).join('');
  const dateLine = new Date().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
  return pageHead('Dashboard', esc(dateLine)) + kpis + `<div class="grid g-2">
    <div class="stack">
      <div class="panel"><div class="panel-h"><h2>Jobs in progress</h2><div class="r"><a class="link" href="#/team/jobs">All jobs</a></div></div>
        <div class="tbl-wrap"><table class="tbl m-stack m-dash"><thead><tr><th class="first">Job</th><th>Phase</th><th>Progress</th><th class="num">Contract</th><th class="num">Balance</th><th class="last">Status</th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="empty">No jobs in progress.</td></tr>'}</tbody></table></div></div>
      <div class="panel"><div class="panel-h"><h2>Recent activity</h2><div class="r">All jobs</div></div><div class="feed">${feedHTML(allEvents().slice(0, 9), {showJob:true})}</div></div>
    </div>
    <div class="stack">
      <div class="panel"><div class="panel-h"><h2>Action items</h2><div class="r">${acts.length || ''}</div></div><div class="rows">${acts.map(x => x.html).join('') || '<div class="empty">Nothing needs you right now.</div>'}</div></div>
      <div class="panel"><div class="panel-h"><h2>Today</h2><div class="r"><a class="link" href="#/team/schedule">Schedule</a></div></div><div class="rows">${apptRows || '<div class="empty">Nothing on the calendar today.</div>'}</div></div>
      <div class="panel"><div class="panel-h"><h2>Sold, ready to start</h2><div class="r"><a class="link" href="#/team/sold">Sold deals</a></div></div><div class="rows">${dealRows || '<div class="empty">No sold deals waiting.</div>'}</div></div>
    </div>
  </div>`;
}

/* ---------- Jobs ---------- */
function viewJobs(q){
  const f = q.f || 'active', svc = q.s || '';
  let list = S.jobs.slice().sort((a, b) => b.no.localeCompare(a.no));
  if (f === 'active') list = list.filter(j => !isComplete(j));
  if (f === 'pre') list = list.filter(j => !isComplete(j) && activeIdx(j) <= 2);
  if (f === 'complete') list = list.filter(isComplete);
  if (svc) list = list.filter(j => j.service === svc);
  const href = (ff, ss) => `#/team/jobs?f=${ff}${ss ? '&s=' + encodeURIComponent(ss) : ''}`;
  const opt = (v, l, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(l)}</option>`;
  const statusSel = `<select class="fsel" data-nav aria-label="Status">${[['active', 'In progress'], ['pre', 'Pre-construction'], ['complete', 'Complete'], ['all', 'All jobs']].map(([k, l]) => opt(href(k, svc), l, f === k)).join('')}</select>`;
  const svcSel = `<select class="fsel" data-nav aria-label="Service">${opt(href(f, ''), 'All services', !svc)}${Object.keys(VD.SERVICES).map(s => opt(href(f, s), s, svc === s)).join('')}</select>`;
  const rows = list.map(j => `<tr class="link" data-href="#/team/job/${j.id}" data-text="${esc((j.no + ' ' + j.title + ' ' + clientName(j) + ' ' + j.client.town + ' ' + j.client.address + ' ' + j.service).toLowerCase())}">
      <td class="first"><b>${esc(j.title)}</b><span class="s">#${j.no} · ${esc(j.service)}</span></td>
      <td class="nw">${esc(clientName(j))}<span class="s">${esc(j.client.town)}</span></td>
      <td class="nw">${esc(phaseText(j))}</td>
      <td class="nw">${st(jobState(j))}</td>
      <td>${prog(progressPct(j))}</td>
      <td class="num">${money(contractTotal(j))}</td>
      <td class="num">${money(paidTotal(j))}</td>
      <td class="num last">${money(contractTotal(j) - paidTotal(j))}</td></tr>`).join('');
  const tot = (fn) => money(list.reduce((a, j) => a + fn(j), 0));
  return pageHead('Jobs', `${plural(S.jobs.length, 'job')} · ${S.jobs.filter(j => !isComplete(j)).length} in progress`, `<button class="btn primary" data-act="new-job">${ic('plus')}New job</button>`)
  + `<div class="panel"><div class="toolbar"><input class="finput" type="search" placeholder="Filter by name, number or town" data-filter="jobs-tbl" aria-label="Filter jobs">${statusSel}${svcSel}<div class="grow"></div><span class="small muted">${plural(list.length, 'job')}</span></div>
    <div class="tbl-wrap"><table class="tbl sticky-1 m-stack m-jobs" id="jobs-tbl"><thead><tr><th class="first">Job</th><th>Customer</th><th>Phase</th><th>Status</th><th>Progress</th><th class="num">Contract</th><th class="num">Paid</th><th class="num last">Balance</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="8" class="empty">No jobs match these filters.</td></tr>'}</tbody>
    ${list.length ? `<tfoot><tr><td class="first">Total</td><td></td><td></td><td></td><td></td><td class="num">${tot(contractTotal)}</td><td class="num">${tot(paidTotal)}</td><td class="num last">${tot(j => contractTotal(j) - paidTotal(j))}</td></tr></tfoot>` : ''}</table></div></div>`;
}

/* ---------- Job page ---------- */
const JOB_TABS = [['dashboard', 'Dashboard'], ['budget', 'Budget'], ['documents', 'Documents'], ['schedule', 'Schedule'], ['logs', 'Daily logs'], ['files', 'Files'], ['messages', 'Messages']];
function viewJob(j, tab, sub, q){
  const s = jobState(j);
  const crumbs = `<a href="#/team/jobs">Jobs</a><span>/</span><span>${esc(clientName(j))}</span><span>/</span><span>${esc(j.client.address)}, ${esc(j.client.town)}</span>`;
  const subLine = `${st(s)}<span class="faint">·</span><span>${esc(phaseText(j))}</span><span class="faint">·</span><span>${esc(j.service)}</span><span class="faint">·</span><span>PM ${esc(j.pm)}</span>`;
  const btns = `<a class="btn secondary" href="#/portal/${j.id}/overview">${ic('eye')}Customer view</a>
    ${isComplete(j) ? '' : `<button class="btn secondary" data-act="otw" data-job="${j.id}">${ic('truck')}Crew on the way</button>`}
    <div class="rel"><button class="btn primary" data-act="job-new" data-job="${j.id}">${ic('plus')}New</button></div>`;
  const counts = {documents: 1 + j.cos.length + j.invoices.filter(i => i.num).length, logs: j.log.length, files: j.photos.length};
  const tabs = `<nav class="tabs">${JOB_TABS.map(([k, l]) => `<a href="#/team/job/${j.id}/${k}" class="${tab === k ? 'on' : ''}">${l}${counts[k] ? `<span class="c">${counts[k]}</span>` : ''}</a>`).join('')}</nav>`;
  let body;
  if (tab === 'budget') body = jobBudget(j, q);
  else if (tab === 'documents') body = jobDocs(j);
  else if (tab === 'schedule') body = jobSchedule(j, q);
  else if (tab === 'logs') body = jobLogs(j);
  else if (tab === 'files') body = jobFiles(j, q);
  else if (tab === 'messages') body = jobMessages(j);
  else body = jobDash(j);
  return pageHead(`#${j.no} ${esc(j.title)}`, subLine, btns, crumbs) + tabs + body;
}

function jobDash(j){
  const acts = actionRows(j, false).sort((a, b) => a.pri - b.pri).map(x => x.html).join('');
  const c = contractTotal(j), paid = paidTotal(j), prof = projProfit(j);
  const summary = `<div class="kv">
    <div>Contract price</div><div>${money2(j.base)}</div>
    <div>Approved change orders</div><div>${money2(coApproved(j))}</div>
    <div class="strong">Contract total</div><div class="strong">${money2(c)}</div>
    <div>Paid to date</div><div>${money2(paid)}</div>
    <div class="strong">Balance</div><div class="strong">${money2(c - paid)}</div>
    <div>Estimated cost</div><div>${money2(estCost(j))}</div>
    <div>Cost to date</div><div>${money2(actualCost(j))}</div>
    <div class="last">Projected profit</div><div class="last ${prof < 0 ? 'neg' : ''}">${money2(prof)} <span class="faint">${pct(prof, c)}%</span></div>
  </div>`;
  const ai = activeIdx(j) < 0 ? j.phases.length - 1 : activeIdx(j);
  const near = j.phases.slice(Math.max(0, ai - 1), ai + 3);
  const sched = `<ol class="tl">${near.map(p => `<li class="${p.status}"><span class="dot"></span><span class="nm">${esc(p.name)}</span><span class="when">${p.days ? phaseRange(p) : fmtD(p.start)}</span></li>`).join('')}</ol>`;
  const contact = (name, role, phone, email, cls, msg) => `<div class="contact">${avatar(name, cls)}<div class="grow"><b>${esc(name)}</b><span>${esc(role)}</span></div><div class="acts">${phone ? `<a href="tel:+1${phone.replace(/\D/g, '')}" title="Call ${esc(phone)}" aria-label="Call ${esc(name)}">${ic('phone')}</a>` : ''}${msg ? `<a href="${msg}" title="Text" aria-label="Text ${esc(name)}">${ic('msg')}</a>` : ''}${email ? `<a href="mailto:${esc(email)}" title="${esc(email)}" aria-label="Email ${esc(name)}">${ic('mail')}</a>` : ''}</div></div>`;
  const contacts = contact(clientName(j), 'Customer · ' + j.client.phone, j.client.phone, j.client.email, 'gd', `#/team/job/${j.id}/messages`)
    + contact(j.pm, 'Project manager', COMPANY.phone, '', 'dk')
    + (j.rep !== j.pm ? contact(j.rep, 'Sales rep', '', '', 'dk') : '')
    + (j.crew.length ? contact(j.crew[0], 'Crew lead', crewPhone(j.crew[0]), '', '') : '');
  const photos = j.photos.slice(0, 6);
  const info = `<div class="kv">
    <div>Address</div><div>${esc(j.client.address)}, ${esc(j.client.town)}</div>
    <div>Service</div><div>${esc(j.service)}</div>
    <div>Lead source</div><div>${esc(j.source || 'Website')}</div>
    <div>Sold by</div><div>${esc(j.rep)}</div>
    <div>Contract signed</div><div>${fmtD(jobStart(j), 'y')}</div>
    <div class="last">Crew</div><div class="last">${esc(j.crew.join(', ') || 'Not assigned')}</div>
  </div>`;
  const composer = `<form class="composer-box" data-form="post" data-job="${j.id}">
      <textarea class="inp" name="text" placeholder="Post an update on this job" required></textarea>
      <div class="preview" id="post-pv"></div>
      <div class="row"><label class="check"><input type="checkbox" name="share" checked> Share with ${esc(j.client.first)} in the customer portal</label>
      <div class="btns"><label class="btn secondary sm">${ic('camera')}Photos<input type="file" accept="image/*,video/*" multiple hidden data-preview="post-pv"></label><button class="btn primary sm">Post</button></div></div>
    </form>`;
  return `<div class="grid g-2">
    <div class="stack">
      ${acts ? `<div class="panel"><div class="panel-h"><h2>Action items</h2></div><div class="rows">${acts}</div></div>` : ''}
      <div class="panel"><div class="panel-h"><h2>Activity</h2><div class="r">Updates, payments and documents</div></div>${composer}<div class="feed">${feedHTML(jobEvents(j))}</div></div>
    </div>
    <div class="stack">
      <div class="panel"><div class="panel-h"><h2>Job summary</h2><div class="r"><a class="link" href="#/team/job/${j.id}/budget">Budget</a></div></div>${summary}</div>
      <div class="panel"><div class="panel-h"><h2>Schedule</h2><div class="r">${prog(progressPct(j))}</div></div>${sched}<div class="panel-f"><a class="link" href="#/team/job/${j.id}/schedule">Open the full schedule</a></div></div>
      <div class="panel"><div class="panel-h"><h2>Contacts</h2></div>${contacts}</div>
      ${photos.length ? `<div class="panel"><div class="panel-h"><h2>Photos</h2><div class="r"><a class="link" href="#/team/job/${j.id}/files">All ${j.photos.length}</a></div></div><div class="pgrid">${photos.map(p => `<button class="pthumb" ${p.video ? `data-act="view" data-video="${esc(p.video)}"` : `data-act="view" data-src="${esc(p.src)}"`} data-cap="${esc(p.cap)}">${p.video ? (runtimeMedia[p.video] ? `<video src="${runtimeMedia[p.video]}" muted playsinline></video>` : '') : `<img src="${esc(p.src)}" alt="${esc(p.cap)}" loading="lazy">`}</button>`).join('')}</div></div>` : ''}
      ${j.notes && j.notes.length ? `<div class="panel"><div class="panel-h"><h2>Estimate notes</h2><div class="r">From GoHighLevel</div></div><div class="panel-b"><ul class="notes-list">${j.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div></div>` : ''}
      <div class="panel"><div class="panel-h"><h2>Job details</h2></div>${info}</div>
    </div>
  </div>`;
}

/* Budget: estimate (cost, price, margin per line) and job costing (budget vs actual). */
function jobBudget(j, q){
  const v = q.v === 'costing' ? 'costing' : 'estimate';
  const est = estCost(j), price = contractTotal(j), act = actualCost(j);
  const seg = `<div class="seg"><a href="#/team/job/${j.id}/budget" class="${v === 'estimate' ? 'on' : ''}">Estimate</a><a href="#/team/job/${j.id}/budget?v=costing" class="${v === 'costing' ? 'on' : ''}">Job costing</a></div>`;
  const totals = v === 'estimate'
    ? `<span>Cost <b>${money2(est)}</b></span><span>Price <b>${money2(price)}</b></span><span>Margin <b>${marginTxt(est, price)}</b></span>`
    : `<span>Budget <b>${money2(est)}</b></span><span>Actual <b>${money2(act)}</b></span><span>Projected profit <b>${money2(projProfit(j))}</b></span>`;
  const closed = S.ui && S.ui.closed ? S.ui.closed : {};
  let head, body, foot;
  if (v === 'estimate') {
    head = `<tr><th class="first">Cost item</th><th class="num">Qty</th><th>Unit</th><th class="num">Unit cost</th><th class="num">Cost</th><th class="num">Unit price</th><th class="num">Price</th><th class="num last">Margin</th></tr>`;
    body = j.budget.map(g => {
      const gc = g.items.reduce((a, it) => a + itemExt(it), 0), gp = g.items.reduce((a, it) => a + it.price, 0), cl = closed[j.id + g.id];
      return `<tr class="grp ${cl ? 'closed' : ''}" data-act="grp" data-key="${j.id + g.id}"><td class="first">${ic('down', 'chev')}${esc(g.name)}</td><td></td><td></td><td></td><td class="num">${money2(gc)}</td><td></td><td class="num">${money2(gp)}</td><td class="num last">${marginTxt(gc, gp)}</td></tr>`
        + g.items.map(it => `<tr class="item ${cl ? 'hide' : ''}" data-grp="${j.id + g.id}"><td class="first">${esc(it.name)}</td><td class="num">${fmtQty(it.qty)}</td><td>${esc(it.unit)}</td><td class="num">${money2(it.unitCost)}</td><td class="num">${money2(itemExt(it))}</td><td class="num">${money2(it.price / it.qty)}</td><td class="num">${money2(it.price)}</td><td class="num last">${marginTxt(itemExt(it), it.price)}</td></tr>`).join('');
    }).join('');
    foot = `<tr><td class="first">Total</td><td></td><td></td><td></td><td class="num">${money2(est)}</td><td></td><td class="num">${money2(price)}</td><td class="num last">${marginTxt(est, price)}</td></tr>`;
  } else {
    const used = (a, b) => { const p = b ? Math.round(100 * a / b) : 0; return `<span class="prog"><span class="track"><i style="width:${Math.min(100, p)}%;${p > 100 ? 'background:var(--bad)' : ''}"></i></span><span>${p}%</span></span>`; };
    head = `<tr><th class="first">Cost item</th><th class="num">Budget</th><th class="num">Actual</th><th class="num">Remaining</th><th>Used</th><th class="last">Phase</th></tr>`;
    body = j.budget.map(g => {
      const gb = g.items.reduce((a, it) => a + itemExt(it), 0), ga = g.items.reduce((a, it) => a + itemActual(it), 0), cl = closed[j.id + g.id];
      const ps = g.phase < 0 ? {label:'Change order', cls:'info'} : (p => p.status === 'done' ? {label:'Done', cls:'ok'} : p.status === 'active' ? {label:'In progress', cls:'info'} : {label:'Not started', cls:'mute'})(j.phases[g.phase] || {});
      return `<tr class="grp ${cl ? 'closed' : ''}" data-act="grp" data-key="${j.id + g.id}"><td class="first">${ic('down', 'chev')}${esc(g.name)}</td><td class="num">${money2(gb)}</td><td class="num">${money2(ga)}</td><td class="num ${gb - ga < 0 ? 'neg' : ''}">${money2(gb - ga)}</td><td>${used(ga, gb)}</td><td class="last">${st(ps)}</td></tr>`
        + g.items.map(it => `<tr class="item ${cl ? 'hide' : ''}" data-grp="${j.id + g.id}"><td class="first">${esc(it.name)}${it.rec ? `<span class="s">Includes ${money2(it.rec)} recorded by hand</span>` : ''}</td><td class="num">${money2(itemExt(it))}</td><td class="num">${money2(itemActual(it))}</td><td class="num ${itemExt(it) - itemActual(it) < 0 ? 'neg' : ''}">${money2(itemExt(it) - itemActual(it))}</td><td>${used(itemActual(it), itemExt(it))}</td><td class="last"></td></tr>`).join('');
    }).join('');
    foot = `<tr><td class="first">Total</td><td class="num">${money2(est)}</td><td class="num">${money2(act)}</td><td class="num">${money2(est - act)}</td><td>${used(act, est)}</td><td class="last"></td></tr>`;
  }
  return `<div class="panel"><div class="toolbar">${seg}<div class="totals">${totals}</div><div class="grow"></div><button class="btn secondary sm" data-act="record-cost" data-job="${j.id}">${ic('receipt')}Record a cost</button></div>
    <div class="tbl-wrap"><table class="tbl sticky-1 budget"><thead>${head}</thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table></div></div>
    <p class="note">${v === 'estimate' ? 'Prices add up to the signed proposal plus approved change orders. Click a group to fold it.' : 'Actual costs come in from QuickBooks bills and crew hours. Phases not started count at budget in projected profit.'}</p>`;
}

/* Documents: proposal, change orders and invoices, each with a numbered PDF-style view. */
function jobDocs(j){
  const approved = j.cos.filter(c => c.status === 'approved'), waiting = coWaiting(j);
  const boxes = `<div class="kpis k4">
    <div class="kpi"><div class="k">Proposal ${esc(j.proposalNum)}</div><div class="v">${money2(j.base)}</div><div class="d">Signed ${fmtD(jobStart(j))}</div></div>
    <div class="kpi"><div class="k">Change orders</div><div class="v">${money2(coApproved(j))}</div><div class="d">${approved.length} approved${waiting.length ? ' · ' + waiting.length + ' waiting' : ''}</div></div>
    <div class="kpi"><div class="k">Invoiced</div><div class="v">${money2(invoicedTotal(j))}</div><div class="d">of ${money2(contractTotal(j))} contract total</div></div>
    <div class="kpi"><div class="k">Paid</div><div class="v">${money2(paidTotal(j))}</div><div class="d ${j.invoices.some(isOverdue) ? 'bad' : ''}">${openTotal(j) ? money2(openTotal(j)) + ' open' : 'Nothing open'}</div></div>
  </div>`;
  const orders = [`<tr class="link" data-act="doc" data-job="${j.id}" data-doc="${esc(j.proposalNum)}"><td class="first"><b>Proposal ${esc(j.proposalNum)}</b><span class="s">${esc(j.title)}</span></td><td>${docDate(jobStart(j))}</td><td>${st({label:'Signed', cls:'ok'})}</td><td class="num last">${money2(j.base)}</td></tr>`]
    .concat(j.cos.map(c => `<tr class="link" data-act="doc" data-job="${j.id}" data-doc="${esc(c.num)}"><td class="first"><b>Change order ${esc(c.num)}</b><span class="s">${esc(c.title)}</span></td><td>${docDate(c.date)}</td><td>${st(coStatus(c))}</td><td class="num last">${money2(c.amount)}</td></tr>`)).join('');
  const invs = j.invoices.map(i => i.status === 'scheduled'
    ? `<tr><td class="first"><b>${esc(i.name)}</b><span class="s">${i.phase >= j.phases.length - 1 ? 'Sends when the job is complete' : 'Sends when ' + esc(phaseName(j, i.phase)) + ' is complete'}</span></td><td class="faint">Not sent</td><td></td><td>${st(invStatus(i))}</td><td class="num last">${money2(i.amount)}</td></tr>`
    : `<tr class="link" data-act="doc" data-job="${j.id}" data-doc="${esc(i.num)}"><td class="first"><b>Invoice ${esc(i.num)}</b><span class="s">${esc(i.name)}</span></td><td>${docDate(i.issued)}</td><td>${i.status === 'paid' ? '' : docDate(i.due)}</td><td>${st(invStatus(i))}</td><td class="num last">${money2(i.amount)}</td></tr>`).join('');
  return `<div class="tab-head"><h2>Documents</h2><div class="rel"><button class="btn primary" data-act="doc-new" data-job="${j.id}">${ic('plus')}New document</button></div></div>${boxes}
    <div class="panel"><div class="panel-h"><h2>Proposal and change orders</h2><div class="r">${money2(contractTotal(j))} contract total</div></div><div class="tbl-wrap"><table class="tbl docs"><thead><tr><th class="first">Document</th><th>Date</th><th>Status</th><th class="num last">Amount</th></tr></thead><tbody>${orders}</tbody></table></div></div>
    <div class="panel"><div class="panel-h"><h2>Invoices</h2><div class="r">${money2(paidTotal(j))} paid of ${money2(contractTotal(j))}</div></div><div class="tbl-wrap"><table class="tbl docs"><thead><tr><th class="first">Invoice</th><th>Sent</th><th>Due</th><th>Status</th><th class="num last">Amount</th></tr></thead><tbody>${invs}</tbody></table></div></div>`;
}
function findDoc(j, num){
  if (num === j.proposalNum) return {type:'proposal', num};
  const c = j.cos.find(x => x.num === num); if (c) return {type:'co', c, num};
  const i = j.invoices.find(x => x.num === num); if (i) return {type:'inv', i, num};
  return null;
}
function docHTML(j, d){
  const head = (title, dates) => `<div class="dh"><div class="co"><span class="mk"><img src="img/logo.png" alt=""></span><div><b>${esc(COMPANY.name)}</b><span>${esc(COMPANY.city)} · ${esc(COMPANY.phone)}</span><span>${esc(COMPANY.license)}</span></div></div><div class="dt"><h3>${title}</h3><span>No. ${esc(d.num)}</span>${dates}</div></div>`;
  const parties = `<div class="parties"><div><h6>Customer</h6><p>${esc(clientName(j))}<br>${esc(j.client.address)}<br>${esc(j.client.town)}, CA ${esc(j.client.zip || '')}<br>${esc(j.client.phone)}<br>${esc(j.client.email)}</p></div><div><h6>Job</h6><p>#${esc(j.no)} ${esc(j.title)}<br>${esc(j.client.address)}, ${esc(j.client.town)}<br>Project manager: ${esc(j.pm)}</p></div></div>`;
  const sign = (when) => `<div class="sig"><div><div class="name">${esc(clientName(j))}</div>Signed electronically by ${esc(clientName(j))}, ${esc(fmtD(when, 'full'))}</div><div><div class="name">Brian</div>Brian, ${esc(COMPANY.name)}</div></div>`;
  if (d.type === 'proposal') {
    const lines = j.budget.filter(g => g.phase >= 0).map(g => `<tr><td class="g" colspan="3">${esc(g.name)}</td></tr>` + g.items.map(it => `<tr><td>${esc(it.name)}</td><td class="num">${fmtQty(it.qty)} ${esc(it.unit)}</td><td class="num">${money2(it.price)}</td></tr>`).join('')).join('');
    const sched = j.invoices.map(i => `<div><span>${esc(i.name)}</span><span>${money2(i.amount - (i.coAdded || 0))}</span></div>`).join('');
    return `<div class="docv">${head('Proposal', `<span>${esc(fmtD(jobStart(j), 'full'))}</span>`)}${parties}
      <table><thead><tr><th>Description</th><th class="num">Quantity</th><th class="num">Amount</th></tr></thead><tbody>${lines}</tbody></table>
      <div class="tot"><div><span>Subtotal</span><span>${money2(j.base)}</span></div><div class="big"><span>Total</span><span>${money2(j.base)}</span></div></div>
      <h4 class="doc-h">Payment schedule</h4><div class="tot sched">${sched}</div>
      <p class="terms">The deposit is $1,000 or 10% of the contract price, whichever is less. Each progress payment is invoiced when its phase is complete and is due within 3 days. Changes to the scope are made by written change order before the work is done. Notice to buyer: you may cancel this contract at any time before midnight of the third business day after you sign it.</p>
      ${sign(jobStart(j))}</div>`;
  }
  if (d.type === 'co') {
    const c = d.c, idx = j.cos.indexOf(c);
    const before = j.cos.slice(0, idx).filter(x => x.status === 'approved').reduce((a, x) => a + x.amount, 0);
    return `<div class="docv">${head('Change order', `<span>${esc(fmtD(c.date, 'full'))}</span>`)}${parties}
      <table><thead><tr><th>Description</th><th class="num">Amount</th></tr></thead><tbody><tr><td><b>${esc(c.title)}</b><br><span class="muted">${esc(c.desc || '')}</span></td><td class="num">${money2(c.amount)}</td></tr></tbody></table>
      <div class="tot"><div><span>Original contract</span><span>${money2(j.base)}</span></div><div><span>Earlier change orders</span><span>${money2(before)}</span></div><div><span>This change order</span><span>${money2(c.amount)}</span></div><div class="big"><span>New contract total</span><span>${money2(j.base + before + c.amount)}</span></div></div>
      <p class="terms">This change order is added to the final payment unless it says otherwise. Work on it starts after it is signed.</p>
      ${c.status === 'approved' ? sign(c.approvedOn) : `<div class="stamp warn">Waiting for signature</div>`}</div>`;
  }
  const i = d.i, paidBefore = j.invoices.filter(x => x.status === 'paid' && x !== i && (x.paidOn || '') <= (i.issued || '')).reduce((a, x) => a + x.amount, 0);
  const s = invStatus(i);
  return `<div class="docv">${head('Invoice', `<span>Sent ${esc(fmtD(i.issued, 'full'))}</span>${i.status === 'paid' ? '' : `<span>Due ${esc(fmtD(i.due, 'full'))}</span>`}`)}${parties}
    <table><thead><tr><th>Description</th><th class="num">Amount</th></tr></thead><tbody><tr><td><b>${esc(i.name)}</b><br><span class="muted">${i.phase > 0 ? esc(phaseName(j, i.phase)) + ' is complete.' : 'Due at signing.'}</span></td><td class="num">${money2(i.amount)}</td></tr></tbody></table>
    <div class="tot"><div><span>Contract total</span><span>${money2(contractTotal(j))}</span></div><div><span>Paid before this invoice</span><span>${money2(paidBefore)}</span></div><div class="big"><span>Amount due</span><span>${money2(i.status === 'paid' ? 0 : i.amount)}</span></div></div>
    <div class="stamp ${s.cls}">${i.status === 'paid' ? 'Paid ' + esc(fmtD(i.paidOn, 'y')) + ' by ' + esc((i.method || 'card').toLowerCase()) : esc(s.label)}</div>
    <p class="terms">Pay online from your customer portal by bank transfer or card, or mail a check to ${esc(COMPANY.name)}, ${esc(COMPANY.city)}. Questions: ${esc(COMPANY.phone)}.</p></div>`;
}

/* Schedule: Gantt with a task list, day columns, links between phases and a today line. */
function jobSchedule(j, q){
  const v = q.v === 'list' ? 'list' : 'gantt', ai = activeIdx(j), ap = activePhase(j);
  const seg = `<div class="seg"><a href="#/team/job/${j.id}/schedule" class="${v === 'gantt' ? 'on' : ''}">Gantt</a><a href="#/team/job/${j.id}/schedule?v=list" class="${v === 'list' ? 'on' : ''}">List</a></div>`;
  const legend = `<div class="legend"><span><i style="background:var(--bar-done)"></i>Done</span><span><i style="background:var(--bar-active)"></i>In progress</span><span><i style="background:var(--bar-todo)"></i>Upcoming</span><span><i style="background:var(--bar-late)"></i>Late</span></div>`;
  const bar = `<div class="toolbar">${seg}<span class="small muted">Overall progress</span>${prog(progressPct(j))}<div class="grow"></div>${legend}${ap ? `<button class="btn primary sm" data-act="phase-done" data-job="${j.id}" data-i="${ai}">${ic('check')}Mark ${esc(ap.name)} complete</button>` : ''}</div>`;
  if (v === 'list') {
    const rows = j.phases.map((p, i) => {
      const late = (p.status === 'active' && p.days && phaseEnd(p) < today());
      const s = p.status === 'done' ? {label:'Done', cls:'ok'} : late ? {label:'Late', cls:'bad'} : p.status === 'active' ? {label:'In progress', cls:'info'} : {label:'Upcoming', cls:'mute'};
      return `<tr><td class="first"><b>${esc(p.name)}</b></td><td>${fmtD(p.start, 'long')}</td><td>${p.days ? fmtD(phaseEnd(p), 'long') : ''}</td><td class="num">${p.days ? plural(p.days, 'day') : 'Milestone'}</td><td>${st(s)}</td><td class="last">${p.status === 'active' ? `<button class="btn secondary sm" data-act="phase-done" data-job="${j.id}" data-i="${i}">Mark complete</button>` : ''}</td></tr>`;
    }).join('');
    return `<div class="panel">${bar}<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="first">Phase</th><th>Start</th><th>End</th><th class="num">Length</th><th>Status</th><th class="last"></th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  return `<div class="panel">${bar}${ganttHTML(j)}</div><p class="note">Marking a phase complete updates ${esc(j.client.first)}'s schedule in the customer portal and sends the next invoice if one is tied to that phase.</p>`;
}
function ganttHead(first, n, dw){
  let months = '', days = '', cols = '', m0 = null, mStart = 0;
  const t = today();
  for (let k = 0; k <= n; k++) {
    const d = k < n ? addDays(first, k) : null, mk = d ? d.slice(0, 7) : 'end';
    if (mk !== m0) {
      if (m0 !== null) {
        const w = (k - mStart) * dw, md = dParse(m0 + '-01');
        months += `<div class="g-month" style="left:${mStart * dw}px;width:${w}px">${w > 110 ? md.toLocaleDateString('en-US', {month:'long', year:'numeric'}) : w > 36 ? md.toLocaleDateString('en-US', {month:'short'}) : ''}</div>`;
      }
      m0 = mk; mStart = k;
    }
    if (!d) break;
    const dd = dParse(d), we = isWeekend(d), isT = d === t;
    if (dw >= 18) days += `<div class="g-day ${we ? 'we' : ''} ${isT ? 'today' : ''}" style="left:${k * dw}px;width:${dw}px"><b>${dd.getDate()}</b>${'SMTWTFS'[dd.getDay()]}</div>`;
    else if (dd.getDay() === 1) days += `<div class="g-day wk" style="left:${k * dw}px;width:${dw * 7}px"><b>${fmtD(d)}</b></div>`;
    if (we && dw >= 8) cols += `<div class="g-col we" style="left:${k * dw}px;width:${dw}px"></div>`;
  }
  return {months, days, cols};
}
function ganttHTML(j){
  const ph = j.phases, t = today(), rowH = 38;
  const first = addDays(jobStart(j), -2);
  const lastEnd = ph.reduce((m, p) => phaseEnd(p) > m ? phaseEnd(p) : m, jobFinish(j));
  const last = addDays(lastEnd > t ? lastEnd : t, 4);
  const n = dayDiff(first, last) + 1;
  const dw = Math.max(7, Math.min(30, Math.floor(860 / n)));
  const W = n * dw, H = ph.length * rowH;
  const h = ganttHead(first, n, dw);
  const x0 = p => dayDiff(first, p.start) * dw;
  const bars = ph.map((p, i) => {
    const x = x0(p), y = i * rowH + 9;
    const late = (p.status === 'active' && p.days && phaseEnd(p) < t) || (p.status === 'todo' && p.days && p.start < t);
    const cls = p.status === 'done' ? 'done' : late ? 'late' : p.status === 'active' ? 'active' : 'todo';
    const tip = `${p.name}: ${p.days ? phaseRange(p) + ', ' + plural(p.days, 'day') : fmtD(p.start)}`;
    if (!p.days) return `<div class="g-mile ${cls}" style="left:${x + dw / 2 - 7}px;top:${y + 3}px" data-tip="${esc(tip)}"></div><span class="g-mlab" style="left:${x + dw / 2 + 10}px;top:${y + 2}px">${esc(p.name)}</span>`;
    const w = spanDays(p) * dw - 2, inside = w > p.name.length * 6.6 + 16;
    return `<div class="g-bar ${cls}" style="left:${x + 1}px;top:${y}px;width:${w}px" data-tip="${esc(tip)}">${inside ? esc(p.name) : `<span class="lab">${esc(p.name)}</span>`}</div>`;
  }).join('');
  let links = '';
  for (let i = 0; i < ph.length - 1; i++) {
    const a = ph[i], b = ph[i + 1];
    const xa = x0(a) + (a.days ? spanDays(a) * dw : dw / 2), xb = x0(b) + (b.days ? 1 : dw / 2);
    const x = Math.max(4, Math.min(xa, xb) - 3);
    links += `<path d="M${x} ${i * rowH + 29} V${(i + 1) * rowH + 6}"/>`;
  }
  const tx = dayDiff(first, t) * dw + dw / 2;
  const left = ph.map((p, i) => `<div class="g-row ${p.status}">${p.status === 'active' ? `<button class="tick cur" data-act="phase-done" data-job="${j.id}" data-i="${i}" title="Mark ${esc(p.name)} complete" aria-label="Mark ${esc(p.name)} complete"></button>` : `<span class="tick ${p.status === 'done' ? 'on' : ''}">${p.status === 'done' ? ic('check') : ''}</span>`}<span class="nm">${esc(p.name)}</span><span class="d">${p.days ? phaseRange(p) : fmtD(p.start)}</span></div>`).join('');
  return `<div class="gantt"><div class="g-left"><div class="gh">Phase</div>${left}</div>
    <div class="g-right" data-today="${tx}"><div class="g-canvas" style="width:${W}px"><div class="g-head">${h.months}${h.days}</div>
      <div class="g-body" style="height:${H}px">${h.cols}${ph.map(() => '<div class="g-line"></div>').join('')}
        <svg class="g-links" width="${W}" height="${H}" aria-hidden="true">${links}</svg>${bars}<div class="g-today" style="left:${tx}px" data-tip="Today, ${esc(fmtD(t))}"></div></div></div></div></div>`;
}

/* Daily logs */
function jobLogs(j){
  const logs = j.log.slice().sort((a, b) => b.t.localeCompare(a.t));
  const cards = logs.map(l => {
    const d = localIso(new Date(l.t));
    const media = (l.photos || []).map(src => `<button data-act="view" data-src="${esc(src)}" data-cap="${esc(l.text.slice(0, 60))}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')
      + (l.videos || []).map(ref => runtimeMedia[ref] ? `<button data-act="view" data-video="${esc(ref)}"><video src="${runtimeMedia[ref]}" muted playsinline></video></button>` : '').join('');
    return `<div class="panel log"><div class="panel-h"><h2>${esc(fmtD(d, 'long'))}</h2><div class="r">${esc(l.by)} · ${esc(fmtTime(l.t))}</div></div>
      <div class="panel-b"><p class="log-text">${esc(l.text)}</p>${media ? `<div class="thumbs">${media}</div>` : ''}
      <div class="log-meta"><span><b>Weather</b>${esc(l.weather || 'Not recorded')}</span><span><b>On site</b>${esc((l.crew || []).join(', ') || 'Not recorded')}</span><span><b>Visibility</b>${l.shared ? 'Shared with ' + esc(j.client.first) : 'Internal only'}</span></div></div></div>`;
  }).join('');
  return `<div class="tab-head"><h2>Daily logs</h2><button class="btn primary" data-act="new-log" data-job="${j.id}">${ic('plus')}New daily log</button></div>${cards || '<div class="panel"><div class="empty">No daily logs yet.</div></div>'}`;
}

/* Files */
function permitFiles(j){
  const out = [], p = j.phases.find(x => /permit/i.test(x.name));
  const issuer = j.client.town === 'Salida' ? 'Stanislaus County' : 'City of ' + j.client.town;
  const no = 'BP' + jobStart(j).slice(2, 4) + '-' + String(1000 + Math.floor(VD.hash(j.id) * 8999));
  if (p && p.status === 'done') out.push({id:'permit', name:`Building permit ${no}`, date:phaseEnd(p), issuer, no, scope:j.service, insp:j.phases.slice(j.phases.indexOf(p) + 1).filter(x => x.days).map(x => x.name)});
  return out;
}
function jobFiles(j, q){
  const f = q.f || 'photos';
  const docs = [{num:j.proposalNum, name:`Proposal ${j.proposalNum} (signed)`, date:jobStart(j)}]
    .concat(j.cos.map(c => ({num:c.num, name:`Change order ${c.num}`, date:c.date})))
    .concat(j.invoices.filter(i => i.num).map(i => ({num:i.num, name:`Invoice ${i.num}`, date:i.issued})));
  const permits = permitFiles(j);
  const folders = [['photos', 'Photos', j.photos.length], ['documents', 'Documents', docs.length], ['permits', 'Plans & permits', permits.length]];
  let tiles;
  if (f === 'documents') tiles = docs.map(d => `<button class="tile doc" data-act="doc" data-job="${j.id}" data-doc="${esc(d.num)}"><span class="im">${ic('doc')}<span class="pdf-tag">PDF</span></span><span class="cap"><b>${esc(d.name)}.pdf</b><span>${fmtD(d.date)}</span></span></button>`).join('');
  else if (f === 'permits') tiles = permits.map(p => `<button class="tile doc" data-act="permit" data-job="${j.id}"><span class="im">${ic('doc')}<span class="pdf-tag">PDF</span></span><span class="cap"><b>${esc(p.name)}.pdf</b><span>${esc(p.issuer)} · ${fmtD(p.date)}</span></span></button>`).join('') || '<div class="empty" style="grid-column:1/-1">Permits show up here once they are issued.</div>';
  else tiles = `<label class="tile up"><span class="im">${ic('upload')}<span>Upload photos</span></span><span class="cap"><b>Add from this device</b><span>Photos or video</span></span><input type="file" accept="image/*,video/*" multiple hidden data-upload="${j.id}"></label>` + j.photos.map(p => photoTile(p, j)).join('');
  return `<div class="panel files"><div class="folders">${folders.map(([k, l, n]) => `<a href="#/team/job/${j.id}/files?f=${k}" class="${f === k ? 'on' : ''}">${ic('folder')}${l}<span>${n}</span></a>`).join('')}</div><div class="tiles">${tiles}</div></div>`;
}

function jobMessages(j){
  return `<div class="panel"><div class="panel-h"><h2>Texts with ${esc(j.client.first)}</h2><div class="r">${esc(j.client.phone)}</div></div>${threadHTML(j, 'team')}
    <form class="composer" data-form="msg" data-job="${j.id}" data-who="brian"><input class="inp" name="text" placeholder="Text ${esc(j.client.first)}" autocomplete="off" required><button class="btn primary">${ic('send')}Send</button></form></div>
    <p class="note">Texts go out from ${esc(COMPANY.phone)} and show in GoHighLevel too, so the whole team sees the same conversation.</p>`;
}

/* ---------- Company schedule ---------- */
function viewSchedule(q){
  const v = q.v === 'jobs' ? 'jobs' : 'agenda';
  const seg = `<div class="seg"><a href="#/team/schedule" class="${v === 'agenda' ? 'on' : ''}">Agenda</a><a href="#/team/schedule?v=jobs" class="${v === 'jobs' ? 'on' : ''}">Jobs</a></div>`;
  let body;
  if (v === 'jobs') body = `<div class="panel">${multiGantt()}</div><p class="note">Click a job to open its schedule.</p>`;
  else {
    const days = [];
    for (let k = 0; k < 10 && days.length < 6; k++) {
      const d = iso(k);
      const items = S.appts.filter(a => a.day === k).map(a => ({m:clockToMin(a.time), html:`<${a.job ? `a href="#/team/job/${a.job}"` : 'div'}><span class="time">${esc(a.time)}</span><span class="grow"><span class="t">${esc(a.type)}: ${esc(a.who)}</span><span class="s">${esc(a.town)} · ${esc(a.what)} · ${esc(a.by)}${a.src ? ' · ' + esc(a.src) + ' lead' : ''}</span></span></${a.job ? 'a' : 'div'}>`}));
      S.jobs.forEach(j => j.phases.forEach(p => {
        if (p.status !== 'done' && p.days && p.start === d && !(p.status === 'active' && k === 0 && dayDiff(p.start, today()) !== 0) && !S.appts.some(a => a.day === k && a.job === j.id)) items.push({m:0, html:`<a href="#/team/job/${j.id}/schedule"><span class="time">All day</span><span class="grow"><span class="t">${esc(p.name)} starts: ${esc(clientName(j))}</span><span class="s">#${j.no} · ${esc(j.client.town)} · ${esc(j.crew.join(', ') || 'Crew not assigned')}</span></span></a>`});
      }));
      items.sort((a, b) => a.m - b.m);
      if (k > 0 && !items.length) continue;
      days.push(`<div class="panel"><div class="panel-h"><h2>${esc(dayName(d))}</h2><div class="r">${k > 1 ? '' : esc(fmtD(d, 'long'))}</div></div><div class="rows">${items.map(x => x.html).join('') || '<div class="empty">Nothing scheduled.</div>'}</div></div>`);
    }
    body = `<div class="stack">${days.join('')}</div>`;
  }
  return pageHead('Schedule', 'Estimates, site visits, inspections and job phases', `${seg}`) + body;
}
function multiGantt(){
  const t = today(), first = addDays(t, -21), n = 84, dw = 12, rowH = 44;
  const jobs = S.jobs.filter(j => !isComplete(j) || dayDiff(jobFinish(j), t) <= 21).sort((a, b) => jobStart(a).localeCompare(jobStart(b)));
  const h = ganttHead(first, n, dw), W = n * dw, H = jobs.length * rowH;
  const segs = jobs.map((j, r) => j.phases.filter(p => p.days).map(p => {
    let x = dayDiff(first, p.start) * dw, w = spanDays(p) * dw - 1;
    if (x + w < 0 || x > W) return '';
    if (x < 0) { w += x; x = 0; }
    if (x + w > W) w = W - x;
    const late = p.status === 'active' && phaseEnd(p) < t;
    const cls = p.status === 'done' ? 'done' : late ? 'late' : p.status === 'active' ? 'active' : 'todo';
    return `<div class="g-bar ${cls} seg-bar" style="left:${x}px;top:${r * rowH + 12}px;width:${Math.max(2, w)}px" data-tip="${esc(jobLabel(j) + ' · ' + p.name + ': ' + phaseRange(p))}"></div>`;
  }).join('')).join('');
  const left = jobs.map(j => `<a class="g-row" style="height:${rowH}px" href="#/team/job/${j.id}/schedule"><span class="nm"><b>#${j.no}</b> ${esc(j.client.last)}</span><span class="d">${esc(phaseText(j))}</span></a>`).join('');
  const tx = dayDiff(first, t) * dw + dw / 2;
  return `<div class="toolbar"><span class="small muted">Three weeks back, nine weeks ahead</span><div class="grow"></div><div class="legend"><span><i style="background:var(--bar-done)"></i>Done</span><span><i style="background:var(--bar-active)"></i>In progress</span><span><i style="background:var(--bar-todo)"></i>Upcoming</span><span><i style="background:var(--bar-late)"></i>Late</span></div></div>
  <div class="gantt multi"><div class="g-left"><div class="gh">Job</div>${left}</div><div class="g-right" data-today="${tx}"><div class="g-canvas" style="width:${W}px"><div class="g-head">${h.months}${h.days}</div><div class="g-body" style="height:${H}px">${h.cols}${jobs.map(() => `<div class="g-line" style="height:${rowH}px"></div>`).join('')}${segs}<div class="g-today" style="left:${tx}px"></div></div></div></div></div>`;
}

/* ---------- Customers ---------- */
function viewCustomers(){
  const rows = [];
  S.jobs.forEach(j => rows.push({c:j.client, last:j.client.last, job:`#${j.no} ${j.title}`, value:contractTotal(j), status:isComplete(j) ? {label:'Past customer', cls:'mute'} : {label:'Active job', cls:'info'}, source:j.source, href:`#/team/job/${j.id}`}));
  S.deals.filter(d => !d.jobId).forEach(d => rows.push({c:d, last:d.last, job:d.service, value:d.amount, status:{label:'Sold, not started', cls:'warn'}, source:d.source, href:'#/team/sold'}));
  rows.sort((a, b) => a.last.localeCompare(b.last));
  const html = rows.map(r => `<tr class="link" data-href="${r.href}" data-text="${esc((cname(r.c) + ' ' + r.c.phone + ' ' + r.c.email + ' ' + r.c.town).toLowerCase())}"><td class="first"><b>${esc(cname(r.c))}</b><span class="s">${esc(r.c.address)}, ${esc(r.c.town)}</span></td><td class="nw">${esc(r.c.phone)}</td><td>${esc(r.c.email)}</td><td>${esc(r.job)}</td><td class="nw">${st(r.status)}</td><td>${esc(r.source || '')}</td><td class="num last">${money(r.value)}</td></tr>`).join('');
  return pageHead('Customers', plural(rows.length, 'customer'))
    + `<div class="panel"><div class="toolbar"><input class="finput" type="search" placeholder="Filter by name, phone or town" data-filter="cust-tbl" aria-label="Filter customers"><div class="grow"></div><span class="src-note">${ic('sync')}Contacts sync with GoHighLevel</span></div>
      <div class="tbl-wrap"><table class="tbl sticky-1 m-stack m-cust" id="cust-tbl"><thead><tr><th class="first">Customer</th><th>Phone</th><th>Email</th><th>Job</th><th>Status</th><th>Lead source</th><th class="num last">Value</th></tr></thead><tbody>${html}</tbody></table></div></div>`;
}

/* ---------- Sold deals from GoHighLevel ---------- */
function viewSold(){
  const waiting = S.deals.filter(d => !d.jobId), started = S.deals.filter(d => d.jobId);
  const cards = waiting.map(d => `<div class="panel deal">
    <div class="panel-h"><h2>${esc(d.first)} ${esc(d.last)}</h2><div class="r">Sold ${esc(lcRel(fmtWhen(d.soldAt)))} by ${esc(d.rep)}</div></div>
    <div class="deal-b">
      <div class="kv">
        <div>Project</div><div>${esc(d.service)}</div>
        <div>Contract</div><div>${money2(d.amount)}</div>
        <div>Address</div><div>${esc(d.address)}, ${esc(d.town)}</div>
        <div>Phone</div><div>${esc(d.phone)}</div>
        <div>Lead source</div><div>${esc(d.source)}</div>
        <div class="last">Estimate</div><div class="last">${esc(fmtD(d.estimateOn, 'long'))}</div>
      </div>
      <div class="notes"><h3>Estimate notes</h3><ul class="notes-list">${d.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>
    </div>
    <div class="panel-f"><span class="src-note">${ic('sync')}From GoHighLevel, ${esc(lcRel(ago(d.soldAt)))}</span><a class="btn primary" href="#/team/sold/${d.id}">Start job</a></div>
  </div>`).join('');
  const startedRows = started.map(d => { const j = jobById(d.jobId); return j ? `<tr class="link" data-href="#/team/job/${j.id}"><td class="first"><b>${esc(d.first)} ${esc(d.last)}</b><span class="s">${esc(d.town)}</span></td><td>#${j.no} ${esc(j.title)}</td><td>${fmtD(jobStart(j), 'y')}</td><td class="num last">${money(d.amount)}</td></tr>` : ''; }).join('');
  return pageHead('Sold deals', 'Deals your reps marked Sold in GoHighLevel, with their estimate notes', `<button class="btn secondary" data-act="sync-ghl">${ic('sync')}Sync now</button>`)
    + (cards ? `<div class="stack">${cards}</div>` : '<div class="panel"><div class="empty">No sold deals waiting. New ones show up here when a rep marks a deal Sold in GoHighLevel.</div></div>')
    + (startedRows ? `<div class="panel" style="margin-top:16px"><div class="panel-h"><h2>Started</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th class="first">Customer</th><th>Job</th><th>Started</th><th class="num last">Contract</th></tr></thead><tbody>${startedRows}</tbody></table></div></div>` : '');
}
function soldSteps(d, j){
  const link = `${location.host || 'buildsignals.com'}${location.pathname.replace(/index\.html$/, '')}#/portal/${j.id}`;
  const dep = j.invoices[0];
  const startPh = j.phases.find((p, i) => i >= 3 && p.days) || j.phases[1];
  const sms = `Hi ${d.first}, thank you for choosing Valencia Construction for your ${d.project} project! Here's your client portal, where you'll see photos, videos, your schedule and progress updates: ${link}. Brian will be your direct contact from here on: ${COMPANY.phone}.`;
  return [
    [`Welcome text and email sent to ${d.first}`, `<div class="sms-to">Text to ${esc(d.phone)}</div><div class="sms">${esc(sms).replace(esc(link), `<a class="link" href="#/portal/${j.id}/overview">${esc(link)}</a>`)}</div><p class="small muted" style="margin-top:6px">Email to ${esc(d.email)} with the same link and Brian's contact card.</p>`],
    [`Job #${j.no} created with schedule and budget`, `<ul>${j.phases.filter(p => p.days).map(p => `<li>${esc(p.name)}: ${phaseRange(p)}</li>`).join('')}</ul>`],
    ['Customer portal invite sent', `<p>${esc(d.first)} signs in with a one-time code texted to ${esc(d.phone)}. No password to remember.</p>`],
    [`Deposit invoice ${dep.num} sent and added to QuickBooks`, `<p>${money2(dep.amount)} due today. The rest of the ${money2(d.amount)} is invoiced as each phase is complete.</p>`],
    ['Brian and Ricardo notified', `<div class="sms-to">Text to Brian and Ricardo</div><div class="sms">New job sold: ${esc(d.first)} ${esc(d.last)}, ${esc(d.town)}. ${esc(d.service)}, ${money(d.amount)}. Sold by ${esc(d.rep)}. Job #${esc(j.no)} is ready.</div>`],
    ['Reminders scheduled', `<ul><li>Start reminder to ${esc(d.first)} on ${fmtD(addDays(startPh.start, -2), 'long')}, 2 days before ${esc(startPh.name.toLowerCase())}</li><li>Mid-job check-in call from Brian on ${fmtD(addWork(startPh.start, 7), 'long')}</li></ul>`],
    ['Review and referral request scheduled', `<p>Sends 2 days after the job is marked complete (about ${fmtD(addDays(jobFinish(j), 2))}): the Google review link first, then a referral ask a week later.</p>`]
  ];
}
function viewSoldFlow(id){
  const d = dealById(id);
  if (!d) return pageHead('Deal not found', '', `<a class="btn secondary" href="#/team/sold">Back to sold deals</a>`);
  const fresh = !d.jobId;
  const j = d.jobId ? jobById(d.jobId) : createJobFromDeal(d);
  const steps = soldSteps(d, j);
  const base = new Date(d.startedAt || nowIso());
  return pageHead(`Starting job #${j.no} for ${esc(d.first)} ${esc(d.last)}`, `${esc(d.service)} · ${esc(d.town)} · ${money(d.amount)} · sold by ${esc(d.rep)}`, '', `<a href="#/team/sold">Sold deals</a><span>/</span><span>${esc(d.first)} ${esc(d.last)}</span>`)
    + `<div class="panel"><div class="panel-h"><h2>Automations</h2><div class="r">${fresh ? 'Running' : 'Finished ' + esc(lcRel(fmtWhen(base.toISOString())))}</div></div><div class="steps" id="steps" data-fresh="${fresh ? 1 : 0}">${steps.map(([t, det], i) => `<div class="step ${fresh ? '' : 'done'}"><span class="ind">${ic('check')}</span><div class="grow"><div class="t"><span>${esc(t)}</span><time>${esc(fmtTime(new Date(base.getTime() + i * 1000).toISOString()))}</time></div><div class="detail">${det}</div></div></div>`).join('')}</div></div>
    <div id="flow-done" class="flow-done ${fresh ? 'hide' : ''}"><p class="muted">All of this ran on its own when the job started.</p><div class="btns"><a class="btn primary" href="#/team/job/${j.id}">Open job #${esc(j.no)}</a><a class="btn secondary" href="#/portal/${j.id}/overview">${ic('eye')}Customer view</a></div></div>`;
}

/* ---------- Crew and time ---------- */
const XY = ([lat, lon]) => [Math.round((lon + 121.62) * 560), Math.round((38.2 - lat) * 640)];
const minClock = m => { const h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
function crewNow(c){
  const since = clockToMin(c.since), now = minutesNow();
  if (isWeekend(today())) return {status:'off', hours:0};
  if (c.status === 'out' || since == null) return {status:'out', hours:0};
  if (now < since) return {status:'pre', hours:0};
  const end = 15 * 60 + 30 + Math.floor(VD.rnd(c.name + '|out') * 4) * 10;
  if (now >= end) return {status:'done', hours:(end - since) / 60, outAt:minClock(end)};
  return {status:c.status, hours:(now - since) / 60};
}
const crewHours = c => crewNow(c).hours;
function viewCrew(){
  const cs = S.crew.map(c => Object.assign({c}, crewNow(c)));
  const on = cs.filter(x => x.status === 'in'), drive = cs.filter(x => x.status === 'drive'), done = cs.filter(x => x.status === 'done'), out = cs.filter(x => x.status === 'out' || x.status === 'pre' || x.status === 'off'), dayOff = isWeekend(today()) ? (isHoliday(today()) ? 'Holiday' : 'Weekend') : '';
  const hours = cs.reduce((a, x) => a + x.hours, 0);
  const kpis = `<div class="kpis k4">
    <div class="kpi"><div class="k">On site</div><div class="v">${on.length}</div><div class="d">${done.length && !on.length && !drive.length ? 'Everyone clocked out for the day' : 'Clocked in at a job'}</div></div>
    <div class="kpi"><div class="k">Driving</div><div class="v">${drive.length}</div><div class="d">Location from their phones</div></div>
    <div class="kpi"><div class="k">Not clocked in</div><div class="v">${out.length}</div><div class="d">${dayOff ? dayOff + ', no crews scheduled' : esc(out.map(x => x.c.name + (x.c.note ? ', ' + x.c.note.toLowerCase() : '')).join('; ') || 'Everyone is in')}</div></div>
    <div class="kpi"><div class="k">Hours today</div><div class="v">${hours.toFixed(1)}</div><div class="d">${money(cs.reduce((a, x) => a + x.hours * x.c.rate, 0))} in labor</div></div>
  </div>`;
  const rows = cs.map(({c, status, hours, outAt}) => {
    const j = status === 'off' ? null : jobById(c.job);
    const lab = {in:{label:'On site', cls:'ok'}, drive:{label:'Driving', cls:'warn'}, done:{label:'Clocked out', cls:'mute'}, pre:{label:'Not clocked in yet', cls:'mute'}, out:{label: c.note || 'Not clocked in', cls:'mute'}, off:{label:'Off today', cls:'mute'}}[status];
    const otw = j && (status === 'drive' || status === 'pre') ? `<button class="btn secondary sm" data-act="otw" data-job="${j.id}" data-crew="${esc(c.name)}">${ic('truck')}On the way</button>` : '';
    return `<tr><td class="first"><b>${esc(c.name)}</b><span class="s">${esc(c.role)}</span></td><td class="nw">${st(lab)}</td><td>${j ? `<a class="link" href="#/team/job/${j.id}">${esc(jobLabel(j))}</a><span class="s">${esc(j.client.town)}</span>` : '<span class="faint">No job today</span>'}</td><td class="nw">${status === 'done' ? esc(c.since) + ' to ' + esc(outAt) : status === 'out' || status === 'pre' || status === 'off' ? '' : esc(c.since)}</td><td class="num">${hours.toFixed(1)}</td><td class="last">${otw}</td></tr>`;
  }).join('');
  const roads = [['Lodi', 'Stockton', 'Manteca', 'Ripon', 'Salida', 'Modesto', 'Ceres', 'Turlock'], ['Lodi', 'Stockton', 'Lathrop', 'Tracy'], ['Mountain House', 'Tracy'], ['Manteca', 'Escalon', 'Oakdale'], ['Modesto', 'Riverbank', 'Oakdale']];
  const roadSVG = roads.map(r => `<polyline points="${r.map(t => XY(TOWNS[t]).join(',')).join(' ')}" fill="none" stroke="#E2E5E3" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const byTown = {};
  cs.filter(x => x.status === 'in' || x.status === 'drive' || x.status === 'done').forEach(x => { (byTown[x.c.town] = byTown[x.c.town] || []).push(x); });
  const k = window.innerWidth < 700 ? 1.7 : 1;
  const towns = Object.keys(TOWNS).map(t => { const [x, y] = XY(TOWNS[t]), pinned = !!byTown[t]; return `<circle cx="${x}" cy="${y}" r="${3 * k}" fill="#B9C1BD"/>` + (k > 1 && !pinned && Object.keys(byTown).length ? '' : `<text x="${x + (pinned ? 22 * k : 8)}" y="${y + 5 * k}" font-size="${15 * k}" fill="${pinned ? '#17201E' : '#7A8481'}" font-weight="${pinned ? 600 : 400}" font-family="Inter, sans-serif">${t}</text>`); }).join('');
  const pins = Object.keys(byTown).map(t => { const [x, y] = XY(TOWNS[t]), xs = byTown[t], dr = xs.some(x => x.status === 'drive'), live = xs.some(x => x.status !== 'done'), fill = dr ? '#F4B638' : live ? '#1E3432' : '#9AA6A2'; return `<g data-tip="${esc(t + ': ' + xs.map(x => x.c.name + (x.status === 'done' ? ' (clocked out)' : '')).join(', '))}"><circle cx="${x}" cy="${y}" r="${16 * k}" fill="${fill}" stroke="#fff" stroke-width="${3 * k}"/><text x="${x}" y="${y + 5 * k}" text-anchor="middle" font-size="${14 * k}" font-weight="700" fill="${dr ? '#162725' : '#fff'}" font-family="Inter, sans-serif">${xs.length}</text></g>`; }).join('');
  const P = Object.keys(TOWNS).map(t => XY(TOWNS[t])), mx = Math.min(...P.map(p => p[0])) - 24 * k, my = Math.min(...P.map(p => p[1])) - 28 * k, vw = Math.max(...P.map(p => p[0])) - mx + 130 * k, vh = Math.max(...P.map(p => p[1])) - my + 30 * k;
  const wk = []; const t0 = dParse(today()); const mon = new Date(t0); mon.setDate(t0.getDate() - ((t0.getDay() + 6) % 7));
  for (let k = 0; k < 6; k++) { const d = new Date(mon); d.setDate(mon.getDate() + k); wk.push(localIso(d)); }
  const sheet = S.crew.map(c => {
    let tot = 0;
    const cells = wk.map((d, k) => {
      let h = '';
      if (d < today()) h = k === 5 ? (VD.rnd(c.name + d) > 0.6 ? 5 : 0) : isHoliday(d) ? 0 : 7.5 + Math.round(VD.rnd(c.name + d) * 4) / 2;
      else if (d === today()) h = Math.round(crewHours(c) * 10) / 10;
      if (h !== '') tot += h;
      return `<td class="num ${d === today() ? 'cur' : ''}">${h === '' ? '' : h ? h.toFixed(1) : '0.0'}</td>`;
    }).join('');
    return `<tr><td class="first"><b>${esc(c.name)}</b><span class="s">${money(c.rate)}/hr</span></td>${cells}<td class="num"><b>${tot.toFixed(1)}</b></td><td class="num last">${money(tot * c.rate)}</td></tr>`;
  }).join('');
  return pageHead('Crew & time', 'Time clock and location from the crew app', '') + kpis + `<div class="grid g-2">
    <div class="stack">
      <div class="panel"><div class="panel-h"><h2>Time clock</h2><div class="r">Today</div></div><div class="tbl-wrap"><table class="tbl m-stack m-crew"><thead><tr><th class="first">Crew member</th><th>Status</th><th>Job</th><th>Clocked in</th><th class="num">Hours</th><th class="last"></th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div class="panel"><div class="panel-h"><h2>Timesheets</h2><div class="r">Week of ${fmtD(wk[0])}</div></div><div class="tbl-wrap"><table class="tbl sticky-1"><thead><tr><th class="first">Crew member</th>${wk.map(d => `<th class="num">${dParse(d).toLocaleDateString('en-US', {weekday:'short'})} ${dParse(d).getDate()}</th>`).join('')}<th class="num">Total</th><th class="num last">Labor</th></tr></thead><tbody>${sheet}</tbody></table></div></div>
    </div>
    <div class="panel map"><div class="panel-h"><h2>Where everyone is</h2><div class="r">Live from the crew app</div></div><svg viewBox="${mx} ${my} ${vw} ${vh}" role="img" aria-label="Map of crew locations">${roadSVG}${towns}${pins}</svg><div class="legend map-legend"><span><i style="background:#1E3432"></i>On site</span><span><i style="background:#F4B638"></i>Driving</span>${done.length ? '<span><i style="background:#9AA6A2"></i>Clocked out</span>' : ''}</div></div>
  </div><p class="note">"On the way" texts the homeowner and shows a banner in their customer portal.</p>`;
}

/* ---------- Reports ---------- */
const LEADS_30 = {Facebook:[34, 11], Google:[19, 7], Website:[15, 5], Calls:[9, 2], Referral:[7, 3]};
function viewReports(){
  const t = today(), d30 = addDays(t, -30), sold = salesWindow(30);
  let collected = 0;
  S.jobs.forEach(j => j.invoices.forEach(i => { if (i.status === 'paid' && i.paidOn >= d30) collected += i.amount; }));
  const live = S.jobs.filter(j => !isComplete(j));
  const liveC = live.reduce((a, j) => a + contractTotal(j), 0), liveP = live.reduce((a, j) => a + projProfit(j), 0);
  const est = Object.values(LEADS_30).reduce((a, v) => a + v[1], 0), leads = Object.values(LEADS_30).reduce((a, v) => a + v[0], 0);
  const kpis = `<div class="kpis">
    <div class="kpi"><div class="k">Sold, last 30 days</div><div class="v">${money(sold.total)}</div><div class="d">${plural(sold.n, 'job')}</div></div>
    <div class="kpi"><div class="k">Close rate</div><div class="v">${pct(sold.n, est)}%</div><div class="d">${sold.n} of ${est} estimates</div></div>
    <div class="kpi"><div class="k">Average job</div><div class="v">${money(sold.n ? sold.total / sold.n : 0)}</div><div class="d">Last 30 days</div></div>
    <div class="kpi"><div class="k">Collected, last 30 days</div><div class="v">${money(collected)}</div><div class="d">Customer payments</div></div>
    <div class="kpi"><div class="k">Projected margin</div><div class="v">${pct(liveP, liveC)}%</div><div class="d">Jobs in progress</div></div>
  </div>`;
  // Sales by month: earlier months from the books, this month from the jobs above.
  const hist = [148000, 156000, 171000, 183000, 196000];
  const now = new Date(), monthStart = localIso(new Date(now.getFullYear(), now.getMonth(), 1));
  const thisMonth = S.jobs.filter(j => jobStart(j) >= monthStart && !j.fromDeal).reduce((a, j) => a + j.base, 0) + S.deals.filter(d => localIso(new Date(d.soldAt)) >= monthStart).reduce((a, d) => a + d.amount, 0);
  const vals = hist.concat([thisMonth]);
  const labels = vals.map((v, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1).toLocaleDateString('en-US', {month:'short'}));
  const narrow = window.innerWidth < 700, Wc = narrow ? 340 : 600, Hc = 200, top = 22, maxV = 250000, bw = narrow ? 34 : 56, gap = (Wc - 60 - bw * 6) / 6;
  const y = v => top + (Hc - top) * (1 - v / maxV);
  const grid = [0, 100000, 200000].map(g => `<line x1="56" x2="${Wc}" y1="${y(g)}" y2="${y(g)}" stroke="#EEF0EF"/><text x="48" y="${y(g) + 4}" text-anchor="end" font-size="11" fill="#7A8481">${g ? '$' + g / 1000 + 'K' : '$0'}</text>`).join('');
  const bars = vals.map((v, i) => {
    const x = 60 + gap / 2 + i * (bw + gap), yt = y(v), hgt = Hc - yt, cur = i === 5, r = Math.min(4, hgt);
    const path = hgt > 0 ? `M${x} ${Hc} V${yt + r} Q${x} ${yt} ${x + r} ${yt} H${x + bw - r} Q${x + bw} ${yt} ${x + bw} ${yt + r} V${Hc} Z` : '';
    return `<g data-tip="${esc(labels[i] + (cur ? ' to date' : '') + ': ' + money(v) + ' sold')}"><rect x="${x - gap / 2}" y="${top}" width="${bw + gap}" height="${Hc - top}" fill="transparent"/><path d="${path}" fill="${cur ? '#5E7F79' : '#1E3432'}"/>${i >= 4 ? `<text x="${x + bw / 2}" y="${yt - 7}" text-anchor="middle" font-size="11.5" fill="#4A5552" font-weight="600">${kmoney(v)}</text>` : ''}<text x="${x + bw / 2}" y="${Hc + 18}" text-anchor="middle" font-size="12" fill="#7A8481">${labels[i]}${cur ? (narrow ? `<tspan x="${x + bw / 2}" dy="14">to date</tspan>` : ' to date') : ''}</text></g>`;
  }).join('');
  const chart = `<svg viewBox="0 0 ${Wc} ${Hc + (narrow ? 42 : 28)}" role="img" aria-label="Sales by month">${grid}<line x1="56" x2="${Wc}" y1="${Hc}" y2="${Hc}" stroke="#CBD1CE"/>${bars}</svg>`;
  const bySrc = {}; sold.rows.forEach(r => { const k = r.source === 'Referrals' ? 'Referral' : r.source; bySrc[k] = bySrc[k] || {n:0, v:0}; bySrc[k].n++; bySrc[k].v += r.amount; });
  const srcRows = Object.keys(LEADS_30).map(k => { const s = bySrc[k] || {n:0, v:0}, [l, e] = LEADS_30[k]; return `<tr><td class="first"><b>${k}</b></td><td class="num">${l}</td><td class="num">${e}</td><td class="num">${s.n}</td><td class="num last">${pct(s.n, e)}%</td></tr>`; }).join('');
  const aging = {cur:0, a:0, b:0, c:0}, agingRows = [];
  S.jobs.forEach(j => j.invoices.forEach(i => {
    if (i.status !== 'due') return;
    const late = dayDiff(i.due, t);
    if (late <= 0) aging.cur += i.amount; else if (late <= 15) aging.a += i.amount; else if (late <= 30) aging.b += i.amount; else aging.c += i.amount;
    agingRows.push(`<a href="#/team/job/${j.id}/documents/${esc(i.num)}"><span class="grow"><span class="t">${esc(clientName(j))}</span><span class="s">Invoice ${esc(i.num)} · ${late > 0 ? `<span class="late">${plural(late, 'day')} late</span>` : 'due ' + esc(relD(i.due))}</span></span><span class="amt">${money2(i.amount)}</span></a>`);
  }));
  const profRows = S.jobs.slice().sort((a, b) => b.no.localeCompare(a.no)).map(j => { const c = contractTotal(j), p = projProfit(j); return `<tr class="link" data-href="#/team/job/${j.id}/budget?v=costing"><td class="first"><b>#${j.no} ${esc(j.client.last)}</b><span class="s">${esc(j.service)}</span></td><td>${st(jobState(j))}</td><td class="num">${money(c)}</td><td class="num">${money(estCost(j))}</td><td class="num">${money(actualCost(j))}</td><td class="num">${money(p)}</td><td class="num last">${pct(p, c)}%</td></tr>`; }).join('');
  const goalMonth = 10000000 / 12, pace = pct(sold.total, goalMonth);
  return pageHead('Reports', 'Sales, leads, cash and job profit') + kpis + `<div class="grid g-2">
    <div class="stack">
      <div class="panel"><div class="panel-h"><h2>Sales by month</h2><div class="r">Signed contracts</div></div><div class="panel-b chart">${chart}</div></div>
      <div class="panel"><div class="panel-h"><h2>Job profit</h2><div class="r">Projected, with phases not started at budget</div></div><div class="tbl-wrap"><table class="tbl sticky-1 m-stack m-prof"><thead><tr><th class="first">Job</th><th>Status</th><th class="num">Contract</th><th class="num">Est. cost</th><th class="num">Cost to date</th><th class="num">Profit</th><th class="num last">Margin</th></tr></thead><tbody>${profRows}</tbody></table></div></div>
    </div>
    <div class="stack">
      <div class="panel"><div class="panel-h"><h2>Pace to $10M</h2></div><div class="panel-b"><div class="pace"><b>${money(sold.total)}</b> sold in the last 30 days. A $10M year needs about <b>${money(goalMonth)}</b> a month.</div><div class="meter" style="margin-top:10px"><i style="width:${Math.min(100, pace)}%;background:var(--brand)"></i></div><div class="small muted" style="margin-top:6px">${pace}% of the monthly pace</div></div></div>
      <div class="panel"><div class="panel-h"><h2>Leads by source</h2><div class="r">Last 30 days</div></div><div class="tbl-wrap"><table class="tbl compact"><thead><tr><th class="first">Source</th><th class="num">Leads</th><th class="num">Estimates</th><th class="num">Sold</th><th class="num last">Close rate</th></tr></thead><tbody>${srcRows}</tbody><tfoot><tr><td class="first">Total</td><td class="num">${leads}</td><td class="num">${est}</td><td class="num">${sold.n}</td><td class="num last">${pct(sold.n, est)}%</td></tr></tfoot></table></div></div>
      <div class="panel"><div class="panel-h"><h2>Open invoices</h2><div class="r">${money(aging.cur + aging.a + aging.b + aging.c)}</div></div>
        <div class="aging"><div><span>Not due yet</span><b>${money(aging.cur)}</b></div><div><span>1 to 15 days late</span><b>${money(aging.a)}</b></div><div><span>16 to 30 days late</span><b>${money(aging.b)}</b></div><div><span>Over 30 days late</span><b>${money(aging.c)}</b></div></div>
        <div class="rows">${agingRows.join('') || '<div class="empty">No open invoices.</div>'}</div></div>
    </div>
  </div><p class="note">Leads and estimates come from GoHighLevel. Sales, payments and costs come from the jobs in this app.</p>`;
}

/* ---------- Settings ---------- */
function viewSettings(tab){
  tab = tab || 'company';
  const tabs = [['company', 'Company'], ['users', 'Users'], ['integrations', 'Integrations'], ['portal', 'Customer portal']];
  let body;
  if (tab === 'users') {
    body = `<div class="panel"><div class="panel-h"><h2>Users</h2><button class="btn primary sm" data-act="invite">${ic('plus')}Invite user</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th class="first">Name</th><th>Role</th><th>Access</th><th>Email</th><th class="last">Phone</th></tr></thead><tbody>${S.users.map(u => `<tr><td class="first"><span class="who-cell">${avatar(u.name, u.access === 'Admin' ? 'dk sm' : 'sm')}<b>${esc(u.name)}</b></span></td><td>${esc(u.role)}</td><td>${esc(u.access)}${u.invited ? '<span class="s">Invite sent</span>' : ''}</td><td>${esc(u.email)}</td><td class="last">${esc(u.phone)}</td></tr>`).join('')}</tbody></table></div></div>
      <p class="note">Admins see everything. Office users see jobs, documents and payments. Field users see their schedule, daily logs, photos and the time clock.</p>`;
  } else if (tab === 'integrations') {
    const rows = [
      ['GoHighLevel', 'Sold deals, estimate notes, contacts and texts', '2 minutes ago'],
      ['QuickBooks Online', 'Customers, invoices, payments and bills', '14 minutes ago'],
      ['Google Calendar', 'Estimates, site visits and inspections', '5 minutes ago'],
      ['Online payments', 'Bank transfer and card payments from the customer portal', 'Live']
    ];
    body = `<div class="panel"><div class="rows integ">${rows.map(([n, d, s]) => `<div><span class="grow"><span class="t">${esc(n)}</span><span class="s">${esc(d)}</span></span><span class="hide-m small muted">${s === 'Live' ? '' : 'Synced ' + esc(s)}</span>${st({label:'Connected', cls:'ok'})}${n === 'Online payments' ? '' : `<button class="btn secondary sm" data-act="sync-one" data-name="${esc(n)}">${ic('sync')}Sync</button>`}</div>`).join('')}</div></div>`;
  } else if (tab === 'portal') {
    const o = S.settings || {};
    const tog = (k, l, d) => `<label class="tog"><input type="checkbox" data-setting="${k}" ${o[k] !== false ? 'checked' : ''}><span><b>${esc(l)}</b><span>${esc(d)}</span></span></label>`;
    const link = `${location.origin}${location.pathname}#/homeowner`;
    body = `<div class="panel"><div class="panel-h"><h2>What customers see</h2></div><div class="panel-b">
      ${tog('schedule', 'Schedule', 'Phases and dates, updated when a phase is marked complete')}
      ${tog('logs', 'Daily logs and updates', 'Only the ones marked "Share with customer"')}
      ${tog('photos', 'Photos', 'Only shared photos')}
      ${tog('pay', 'Online payments', 'Customers can pay invoices by bank transfer or card')}
      ${tog('sign', 'E-signature on change orders', 'Customers approve change orders in the portal')}
      ${tog('otw', 'Crew on the way alerts', 'Text plus a banner in the portal')}
    </div></div>
    <div class="panel"><div class="panel-h"><h2>Sign-in link</h2></div><div class="panel-b"><div class="copy-row"><input class="inp" readonly value="${esc(link)}" id="portal-link"><button class="btn secondary" data-act="copy-link">${ic('link')}Copy</button></div><p class="small muted" style="margin-top:8px">Customers sign in with the mobile number on their contract and a texted code. This link goes out in the welcome text.</p></div></div>`;
  } else {
    body = `<div class="panel"><div class="panel-h"><h2>Company</h2></div><form class="panel-b" data-form="company">
      <div class="row2"><label class="fld"><span>Company name</span><input class="inp" value="${esc(COMPANY.name)}"></label><label class="fld"><span>Main phone</span><input class="inp" value="${esc(COMPANY.phone)}"></label></div>
      <div class="row2"><label class="fld"><span>City</span><input class="inp" value="${esc(COMPANY.city)}"></label><label class="fld"><span>Contractor license</span><input class="inp" value="${esc(COMPANY.license)}"></label></div>
      <div class="row2"><label class="fld"><span>Deposit</span><select class="inp"><option>$1,000 or 10%, whichever is less</option><option>10% of the contract</option></select></label><label class="fld"><span>Invoices due</span><select class="inp"><option>3 days after sending</option><option>7 days after sending</option><option>On receipt</option></select></label></div>
      <div class="fld"><span>Logo</span><div class="logo-row"><span class="mk"><img src="img/logo.png" alt="Valencia logo"></span><span class="small muted">Shown on proposals, invoices and the customer portal</span></div></div>
      <div style="margin-top:16px"><button class="btn primary">Save changes</button></div></form></div>`;
  }
  return pageHead('Settings', '') + `<nav class="tabs">${tabs.map(([k, l]) => `<a href="#/team/settings/${k}" class="${tab === k ? 'on' : ''}">${l}</a>`).join('')}</nav>` + body;
}
