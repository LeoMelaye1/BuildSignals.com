/* Valencia Construction Pros: sign-in screens and the homeowner's customer portal. */
'use strict';

/* ---------- Sign in ---------- */
function authFrame(inner){
  return `<div class="auth"><div class="auth-in">
    <div class="auth-brand"><span class="mk"><img src="img/logo.png" alt=""></span><span><b>${esc(COMPANY.name)}</b><span>${esc(COMPANY.city)}</span></span></div>
    ${inner}
  </div><div class="auth-foot">© ${new Date().getFullYear()} ${esc(COMPANY.name)} · ${esc(COMPANY.license)}</div></div>`;
}
function viewLogin(){
  return authFrame(`<h1>Welcome back</h1><p class="lead">Sign in to continue.</p>
    <form class="auth-card" data-form="login">
      <label class="fld"><span>Email</span><input class="inp" type="email" name="email" value="brian@valenciaconstructionpros.com" autocomplete="username" required></label>
      <label class="fld"><span>Password</span><span class="pw"><input class="inp" type="password" name="pw" value="valencia2026" autocomplete="current-password" required><button type="button" data-act="pw-eye" aria-label="Show password">${ic('eye')}</button></span></label>
      <div class="auth-row"><label class="check"><input type="checkbox" checked> Keep me signed in</label><button type="button" class="link" data-act="forgot">Forgot password?</button></div>
      <button class="btn primary block auth-go">Sign in</button>
      <div class="auth-sep">Homeowner? <a class="link" href="#/homeowner">Sign in to your project</a></div>
    </form>`);
}
function viewPortalLogin(){
  const j = jobById(S.portalJob) || S.jobs[0];
  return authFrame(`<h1>Your project</h1><p class="lead">Sign in with the mobile number on your contract.</p>
    <form class="auth-card" data-form="plogin" data-job="${j.id}">
      <label class="fld"><span>Mobile number</span><input class="inp" type="tel" name="phone" value="${esc(j.client.phone)}" autocomplete="tel" required></label>
      <label class="fld hide" id="code-row"><span>6-digit code</span><input class="inp code" inputmode="numeric" name="code" value="482913" maxlength="6"></label>
      <p class="small muted hide" id="code-note" style="margin-top:8px">We texted a code to ${esc(j.client.phone)}. It expires in 10 minutes.</p>
      <button class="btn primary block auth-go" id="plogin-btn">Text me a code</button>
      <div class="auth-sep">${esc(COMPANY.name)} team? <a class="link" href="#/">Sign in here</a></div>
    </form>`);
}

/* ---------- Portal frame ---------- */
const PORTAL_TABS = [['overview', 'Overview'], ['schedule', 'Schedule'], ['updates', 'Updates'], ['photos', 'Photos'], ['documents', 'Documents'], ['payments', 'Payments'], ['messages', 'Messages']];
function portalFrame(j, tab, body){
  const n = {documents: coWaiting(j).length, payments: j.invoices.filter(i => i.status === 'due').length};
  const p = activePhase(j), done = isComplete(j);
  return `<div class="portal">
    <header class="p-top">
      <div class="p-bar"><span class="mk"><img src="img/logo.png" alt=""></span><span class="nm"><b>${esc(COMPANY.name)}</b><span>Customer portal</span></span>
        <span class="r"><span class="hide-m muted">${esc(clientName(j))}</span><a class="btn secondary sm" href="#/homeowner">Sign out</a></span></div>
      <div class="p-job">
        <div class="addr">${esc(fullAddress(j.client))}</div>
        <h1>${esc(j.title)}</h1>
        <div class="status">${prog(progressPct(j))}<span>${done ? 'Complete' : 'Now: <b>' + esc(p ? p.name : '') + '</b>'}</span><span>${done ? 'Finished ' + fmtD(jobFinish(j), 'y') : 'Estimated completion ' + fmtD(jobFinish(j), 'y')}</span></div>
        <nav class="tabs">${PORTAL_TABS.map(([k, l]) => `<a href="#/portal/${j.id}/${k}" class="${tab === k ? 'on' : ''}">${l}${n[k] ? `<span class="cnt-b">${n[k]}</span>` : ''}</a>`).join('')}</nav>
      </div>
    </header>
    <main class="p-body">${body}</main>
    <footer class="p-foot">${esc(COMPANY.name)} · ${esc(COMPANY.license)} · ${esc(COMPANY.phone)}</footer>
  </div>`;
}
function viewPortal(j, tab, sub){
  let body;
  if (tab === 'schedule') body = portalSchedule(j);
  else if (tab === 'updates') body = `<div class="panel"><div class="panel-h"><h2>Updates from your crew</h2></div><div class="feed">${feedHTML(portalEvents(j), {portal:true, empty:'Your crew posts updates here as the work goes.'})}</div></div>`;
  else if (tab === 'photos') body = portalPhotos(j);
  else if (tab === 'documents') body = portalDocs(j);
  else if (tab === 'payments') body = portalPayments(j);
  else if (tab === 'messages') body = `<div class="panel"><div class="panel-h"><h2>Messages with Brian</h2><div class="r">Brian gets these as texts</div></div>${threadHTML(j, 'portal')}<form class="composer" data-form="msg" data-job="${j.id}" data-who="client"><input class="inp" name="text" placeholder="Message Brian" autocomplete="off" required><button class="btn primary">${ic('send')}Send</button></form></div>`;
  else body = portalOverview(j);
  return portalFrame(j, tab, body);
}
function portalEvents(j){ return jobEvents(j).filter(e => e.shared && (e.kind === 'log' || e.kind === 'post' || e.kind === 'phase')); }
function otwBanner(j){
  if (!j.onTheWay || Date.now() - j.onTheWay.at > 3 * 3600000) return '';
  return `<div class="otw">${ic('truck')}<div><b>Your crew is on the way</b><span>${esc(j.onTheWay.crew)} left at ${esc(j.onTheWay.time)}. Arriving in about ${j.onTheWay.eta} minutes.</span></div></div>`;
}
function portalActions(j){
  const out = [];
  coWaiting(j).forEach(c => out.push(`<button class="action" data-act="co-sign" data-job="${j.id}" data-id="${c.id}"><span class="grow"><b>Change order ${esc(c.num)}: ${esc(c.title)}</b><span>Adds ${money2(c.amount)} · sent ${fmtD(c.date)}</span></span><span class="go">Review and sign</span></button>`));
  j.invoices.filter(i => i.status === 'due').forEach(i => out.push(`<button class="action" data-act="pay" data-job="${j.id}" data-id="${i.id}"><span class="grow"><b>Invoice ${esc(i.num)} · ${money2(i.amount)}</b><span class="${isOverdue(i) ? 'due' : ''}">${esc(i.name)} · ${isOverdue(i) ? 'was due ' + fmtD(i.due) : 'due ' + relD(i.due)}</span></span><span class="go">Pay now</span></button>`));
  return out;
}
function portalSummary(j){
  const c = contractTotal(j), paid = paidTotal(j);
  return `<div class="kv">
    <div>Contract</div><div>${money2(j.base)}</div>
    <div>Change orders</div><div>${money2(coApproved(j))}</div>
    <div class="strong">Project total</div><div class="strong">${money2(c)}</div>
    <div>Paid to date</div><div>${money2(paid)}</div>
    <div class="last strong">Remaining balance</div><div class="last strong">${money2(c - paid)}</div>
  </div>`;
}
function portalTeam(j){
  const lead = j.crew[0];
  return `<div class="contact">${avatar('Brian', 'dk')}<div class="grow"><b>Brian</b><span>Owner, your project contact</span></div><div class="acts"><a href="tel:${COMPANY.tel}" aria-label="Call Brian" title="Call ${esc(COMPANY.phone)}">${ic('phone')}</a><a href="#/portal/${j.id}/messages" aria-label="Message Brian" title="Message">${ic('msg')}</a></div></div>
    ${lead ? `<div class="contact">${avatar(lead)}<div class="grow"><b>${esc(lead)}</b><span>Crew lead on your job</span></div></div>` : ''}`;
}
function portalOverview(j){
  const acts = portalActions(j);
  const updates = portalEvents(j).slice(0, 3);
  const next = j.phases.filter(p => p.status === 'todo' && p.days).slice(0, 3);
  return `${otwBanner(j)}<div class="p-grid">
    <div class="stack">
      ${acts.length ? `<div class="panel"><div class="panel-h"><h2>Needs your attention</h2><div class="r">${acts.length}</div></div>${acts.join('')}</div>` : ''}
      <div class="panel"><div class="panel-h"><h2>Latest updates</h2><div class="r"><a class="link" href="#/portal/${j.id}/updates">All updates</a></div></div><div class="feed">${feedHTML(updates, {portal:true, empty:'Your crew posts updates here as the work goes.'})}</div></div>
    </div>
    <div class="stack">
      <div class="panel"><div class="panel-h"><h2>Project summary</h2><div class="r"><a class="link" href="#/portal/${j.id}/payments">Payments</a></div></div>${portalSummary(j)}</div>
      <div class="panel"><div class="panel-h"><h2>Your team</h2></div>${portalTeam(j)}</div>
      ${next.length ? `<div class="panel"><div class="panel-h"><h2>Coming up</h2><div class="r"><a class="link" href="#/portal/${j.id}/schedule">Schedule</a></div></div><ol class="tl">${next.map(p => `<li class="todo"><span class="dot"></span><span class="nm">${esc(p.name)}</span><span class="when">${phaseRange(p)}</span></li>`).join('')}</ol></div>` : ''}
    </div>
  </div>`;
}
function portalSchedule(j){
  const rows = j.phases.map(p => `<li class="${p.status}"><span class="dot"></span><span class="nm">${esc(p.name)}<span class="sub">${p.status === 'done' ? 'Done' : p.status === 'active' ? 'Happening now' : p.days ? 'About ' + plural(p.days, 'day') : ''}</span></span><span class="when">${p.days ? phaseRange(p) : fmtD(p.start)}</span></li>`).join('');
  return `<div class="p-grid"><div class="panel"><div class="panel-h"><h2>Schedule</h2><div class="r">${progressPct(j)}% complete</div></div><ol class="tl big">${rows}</ol></div>
    <div class="stack"><div class="panel"><div class="panel-h"><h2>How this works</h2></div><div class="panel-b small muted">Dates move if an inspection or a delivery changes. When they do, this page updates and Brian lets you know. The day before the crew comes, you get a text.</div></div></div></div>`;
}
function portalPhotos(j){
  const ph = j.photos.filter(p => p.shared);
  return `<div class="panel"><div class="panel-h"><h2>Photos</h2><div class="r">${plural(ph.length, 'photo')}</div></div><div class="tiles">${ph.map(p => photoTile(p, j, {portal:true})).join('') || '<div class="empty" style="grid-column:1/-1">Your crew posts photos here as the work goes.</div>'}</div></div>`;
}
function portalDocs(j){
  const rows = [`<tr class="link" data-act="doc" data-job="${j.id}" data-doc="${esc(j.proposalNum)}" data-portal="1"><td class="first"><b>Proposal ${esc(j.proposalNum)}</b><span class="s">Signed ${fmtD(jobStart(j), 'y')}</span></td><td>${st({label:'Signed', cls:'ok'})}</td><td class="num">${money2(j.base)}</td><td class="last"></td></tr>`]
    .concat(j.cos.filter(c => c.status !== 'draft').map(c => `<tr class="link" data-act="doc" data-job="${j.id}" data-doc="${esc(c.num)}" data-portal="1"><td class="first"><b>Change order ${esc(c.num)}</b><span class="s">${esc(c.title)}</span></td><td>${st(coStatus(c, true))}</td><td class="num">${money2(c.amount)}</td><td class="last">${c.status === 'sent' ? `<button class="btn primary sm" data-act="co-sign" data-job="${j.id}" data-id="${c.id}">Review and sign</button>` : ''}</td></tr>`))
    .concat(j.invoices.filter(i => i.num).map(i => `<tr class="link" data-act="doc" data-job="${j.id}" data-doc="${esc(i.num)}" data-portal="1"><td class="first"><b>Invoice ${esc(i.num)}</b><span class="s">${esc(i.name)}</span></td><td>${st(invStatus(i))}</td><td class="num">${money2(i.amount)}</td><td class="last">${i.status === 'due' ? `<button class="btn primary sm" data-act="pay" data-job="${j.id}" data-id="${i.id}">Pay now</button>` : ''}</td></tr>`));
  const permits = permitFiles(j);
  return `<div class="panel"><div class="panel-h"><h2>Documents</h2><div class="r">Tap a document to open it</div></div><div class="tbl-wrap"><table class="tbl docs"><thead><tr><th class="first">Document</th><th>Status</th><th class="num">Amount</th><th class="last"></th></tr></thead><tbody>${rows.join('')}</tbody></table></div></div>
    ${permits.length ? `<div class="panel"><div class="panel-h"><h2>Permits</h2></div><div class="rows">${permits.map(p => `<button data-act="permit" data-job="${j.id}"><span class="grow"><span class="t">${esc(p.name)}</span><span class="s">${esc(p.issuer)} · issued ${fmtD(p.date, 'y')}</span></span><span class="go">Open</span></button>`).join('')}</div></div>` : ''}`;
}
function portalPayments(j){
  const c = contractTotal(j), paid = paidTotal(j);
  const rows = j.invoices.map(i => `<tr><td class="first"><b>${esc(i.name)}</b><span class="s">${i.num ? 'Invoice ' + esc(i.num) : (i.phase >= j.phases.length - 1 ? 'Invoiced when the job is complete' : 'Invoiced when ' + esc(phaseName(j, i.phase)) + ' is complete')}</span></td><td>${st(invStatus(i))}</td><td class="num">${money2(i.amount)}</td><td class="last">${i.status === 'due' ? `<button class="btn primary sm" data-act="pay" data-job="${j.id}" data-id="${i.id}">Pay now</button>` : i.num ? `<button class="btn quiet sm" data-act="doc" data-job="${j.id}" data-doc="${esc(i.num)}" data-portal="1">View</button>` : ''}</td></tr>`).join('');
  return `<div class="kpis k4">
      <div class="kpi"><div class="k">Project total</div><div class="v">${money2(c)}</div><div class="d">Includes ${money2(coApproved(j))} in change orders</div></div>
      <div class="kpi"><div class="k">Paid to date</div><div class="v">${money2(paid)}</div><div class="d">${pct(paid, c)}% of the total</div></div>
      <div class="kpi"><div class="k">Due now</div><div class="v">${money2(openTotal(j))}</div><div class="d ${j.invoices.some(isOverdue) ? 'bad' : ''}">${openTotal(j) ? plural(j.invoices.filter(i => i.status === 'due').length, 'invoice') : 'Nothing due'}</div></div>
      <div class="kpi"><div class="k">Remaining balance</div><div class="v">${money2(c - paid)}</div><div class="d">Billed as each phase is complete</div></div>
    </div>
    <div class="panel"><div class="panel-h"><h2>Payment schedule</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th class="first">Payment</th><th>Status</th><th class="num">Amount</th><th class="last"></th></tr></thead><tbody>${rows}</tbody></table></div></div>
    <p class="note">You only pay as each part of the work is finished. Pay by bank transfer or card.</p>`;
}
