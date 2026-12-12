/* Valencia Construction Pros: company data for the project app.
   Customer names, phone numbers and street addresses are made up. Photos are Valencia's own jobs.
   Dates are relative to today, so schedules, invoices and logs always look current. */
(function(){
'use strict';
const DAY = 86400000;
function iso(off){ const d = new Date(); d.setHours(12,0,0,0); return new Date(d.getTime() + off*DAY).toISOString().slice(0,10); }
function at(off, h, m){ const d = new Date(); d.setDate(d.getDate()+off); d.setHours(h, m||0, 0, 0); return d.toISOString(); }
/* Work happens Monday to Friday: schedules, crew logs and office documents land on weekdays. */
/* Days off: weekends plus the holidays a remodeling crew takes. */
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function holidays(y){
  const nth = (m, dow, n) => new Date(y, m, 1 + (dow - new Date(y, m, 1).getDay() + 7) % 7 + (n - 1) * 7);
  const last = (m, dow) => { const e = new Date(y, m + 1, 0); return new Date(y, m, e.getDate() - (e.getDay() - dow + 7) % 7); };
  const tg = nth(10, 4, 4);
  return [new Date(y, 0, 1), last(4, 1), new Date(y, 6, 4), nth(8, 1, 1), tg, new Date(y, 10, tg.getDate() + 1), new Date(y, 11, 24), new Date(y, 11, 25), new Date(y, 11, 31)].map(ymd);
}
const HOL = {};
function isWk(d){ const n = new Date(d + 'T12:00:00').getDay(), y = +d.slice(0, 4); return n === 0 || n === 6 || (HOL[y] = HOL[y] || holidays(y)).includes(d); }
function addWork(d, n){ let x = d, k = Math.abs(n); const st = n < 0 ? -1 : 1; while (k > 0) { x = shift(x, st); if (!isWk(x)) k--; } return x; }
/* The last working day on or before today: on a weekend or holiday the crew's latest work is from the day before. */
function base(){ const t = iso(0); return isWk(t) ? addWork(t, -1) : t; }
function isoW(off){ const b = base(); return off === 0 ? b : addWork(b, off); }
function atw(off, h, m){ const d = new Date(isoW(off) + 'T12:00:00'); d.setHours(h, m || 0, 0, 0); return d.toISOString(); }
function wd(off){ const d = new Date(); d.setDate(d.getDate() + off); return d.toLocaleDateString('en-US', {weekday:'long'}); }
function hash(s){ let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
/* Well-mixed 0..1 value for a string, so similar ids still get different numbers. */
function rnd(s){ let h = Math.floor(hash(s) * 4294967295) >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return (h >>> 0) / 4294967296; }

const COMPANY = {name:'Valencia Construction Pros', phone:'(209) 448-8209', tel:'+12094488209', city:'Manteca, CA', license:'CSLB #1117099'};

/* Each service: phases [name, working days] and budget cost groups [group, phase index, items [name, qty, unit, weight]]. */
const SERVICES = {
  'Bathroom remodel': {
    phases:[['Contract signed',0],['Design & selections',7],['Permits',14],['Demo',3],['Rough-in',5],['Tile & finishes',10],['Final walkthrough',1],['Complete',0]],
    groups:[
      ['Permits & fees', 2, [['Building permit',1,'EA',3],['Plan check & inspections',1,'EA',1]]],
      ['Demolition & disposal', 3, [['Demo labor',16,'HR',4],['Dumpster, 10 yd',1,'EA',2.5],['Floor protection & dust control',1,'LS',1]]],
      ['Plumbing', 4, [['Rough plumbing, licensed sub',1,'LS',9],['Thermostatic shower valve & trim',1,'EA',3.5],['Linear shower drain',1,'EA',2]]],
      ['Electrical', 4, [['Electrical rough-in, licensed sub',1,'LS',6],['Recessed LED lights',4,'EA',2],['Exhaust fan, humidity sensing',1,'EA',1.5]]],
      ['Tile & waterproofing', 5, [['Waterproofing membrane',120,'SF',3],['Wall tile, porcelain',140,'SF',8],['Floor tile, hex mosaic',60,'SF',4],['Tile setting labor',200,'SF',14],['Setting materials & grout',1,'LS',2]]],
      ['Fixtures & finishes', 5, [['Vanity, 60 in. double',1,'EA',8],['Quartz vanity top',1,'EA',5],['Frameless glass enclosure',1,'EA',9],['Fixtures & accessories',1,'LS',4],['Paint & trim',1,'LS',3]]]
    ]
  },
  'Kitchen remodel': {
    phases:[['Contract signed',0],['Design & selections',10],['Permits',14],['Demo',4],['Rough-in',7],['Cabinets & counters',14],['Final walkthrough',1],['Complete',0]],
    groups:[
      ['Plans, permits & engineering', 2, [['Building permit',1,'EA',2],['Structural engineering, wall removal',1,'LS',2]]],
      ['Demolition', 3, [['Demo labor',24,'HR',4],['Dumpster, 20 yd',1,'EA',2.5],['Protection & dust control',1,'LS',1]]],
      ['Framing & structural', 4, [['LVL beam & header',1,'LS',4],['Framing labor',32,'HR',4]]],
      ['Plumbing & gas', 4, [['Plumbing rough-in, licensed sub',1,'LS',6],['Gas line relocation',1,'LS',3]]],
      ['Electrical & lighting', 4, [['Electrical rough-in, licensed sub',1,'LS',7],['Pendant & under-cabinet lighting',1,'LS',3]]],
      ['Drywall & paint', 4, [['Drywall patch & texture',1,'LS',4],['Paint, walls & ceiling',1,'LS',3]]],
      ['Cabinets', 5, [['Cabinet package, shaker',1,'LS',26],['Cabinet install labor',40,'HR',6],['Cabinet hardware',42,'EA',1.5]]],
      ['Countertops & backsplash', 5, [['Quartz countertops',62,'SF',13],['Backsplash tile',38,'SF',2],['Backsplash install',38,'SF',2]]],
      ['Fixtures & appliances', 5, [['Sink, faucet & disposal',1,'LS',3],['Appliance install',1,'LS',2]]]
    ]
  },
  'Hardscape & concrete': {
    phases:[['Contract signed',0],['Layout & design',4],['Permits',10],['Demo & haul-off',2],['Grade & base',3],['Pavers & finish',4],['Final walkthrough',1],['Complete',0]],
    groups:[
      ['Permits', 2, [['Encroachment permit',1,'EA',2]]],
      ['Demolition & haul-off', 3, [['Concrete removal',900,'SF',8],['Haul-off & disposal',3,'LD',4]]],
      ['Grading & base', 4, [['Excavation & grading',1,'LS',6],['Class II base rock',18,'TN',5],['Compaction',1,'LS',2]]],
      ['Pavers & edging', 5, [['Pavers, sandstone blend',1050,'SF',22],['Paver install labor',1050,'SF',20],['Bedding & polymeric sand',1,'LS',3],['Concrete edge restraint',180,'LF',4]]],
      ['Planting & cleanup', 5, [['Planter beds & lava rock',1,'LS',4],['Final cleanup',1,'LS',1]]]
    ]
  },
  'ADU': {
    phases:[['Contract signed',0],['Plans & design',21],['Permits',45],['Foundation',14],['Framing',21],['Rough-in',18],['Drywall & finishes',30],['Final inspection',3],['Complete',0]],
    groups:[
      ['Plans & engineering', 1, [['Architectural plans',1,'LS',5],['Structural & Title 24',1,'LS',3]]],
      ['Permits & impact fees', 2, [['Building permit & plan check',1,'EA',5],['School & impact fees',1,'EA',4]]],
      ['Site work & utilities', 3, [['Excavation & trenching',1,'LS',5],['Sewer & water laterals',1,'LS',6],['Electrical service trench',1,'LS',3]]],
      ['Foundation', 3, [['Slab foundation',640,'SF',12]]],
      ['Framing', 4, [['Lumber package',1,'LS',14],['Framing labor',1,'LS',12],['Roof trusses',1,'LS',6]]],
      ['Roofing', 4, [['Composition shingle roof',8,'SQ',6]]],
      ['Windows & doors', 4, [['Vinyl windows, dual pane',9,'EA',5],['Exterior doors',2,'EA',2]]],
      ['Mechanical, electrical & plumbing', 5, [['Plumbing rough-in',1,'LS',8],['Electrical rough-in & 200A subpanel',1,'LS',8],['Ductless mini-split',1,'LS',6]]],
      ['Insulation & drywall', 6, [['Insulation',1800,'SF',3],['Drywall hang & finish',2100,'SF',7]]],
      ['Interior finishes', 6, [['Kitchenette cabinets & counters',1,'LS',9],['Bathroom tile & fixtures',1,'LS',8],['LVP flooring',640,'SF',4],['Interior paint',1,'LS',3],['Interior doors & trim',1,'LS',3]]],
      ['Exterior finishes', 6, [['Stucco',1,'LS',8],['Exterior paint',1,'LS',2]]]
    ]
  }
};

/* Phase list where phase `active` started `daysInto` days ago. */
function phases(service, active, daysInto, complete){
  const p = SERVICES[service].phases, st = [];
  st[active] = daysInto ? addWork(base(), -daysInto) : base();
  for (let i = active - 1; i >= 0; i--) st[i] = addWork(st[i + 1], -p[i][1]);
  for (let i = active + 1; i < p.length; i++) st[i] = addWork(st[i - 1], p[i - 1][1]);
  return p.map(([name, days], i) => ({name, start: st[i], days, status: i < active ? 'done' : (i === active ? (complete ? 'done' : 'active') : 'todo')}));
}

/* Budget: cost items sized to the job, priced so the line items add up to the signed proposal. */
function buildBudget(job, margin){
  const svc = SERVICES[job.service];
  const target = job.base * (1 - margin);
  const kind = (name, unit) => /permit|fees|plan check|engineering|plans|survey/i.test(name) ? 0.10 : /licensed sub/i.test(name) ? 0.20 : (unit === 'HR' || /labor|install|setting|framing|finish carpentry/i.test(name)) ? 0.45 : 0.30;
  const groups = svc.groups.map(([name, phase, items], gi) => ({
    id:'g' + gi, name, phase,
    items: items.map(([iname, qty, unit, w], ii) => ({id:'g' + gi + 'i' + ii, name:iname, qty, unit, raw: w * (0.86 + rnd(job.id + '|' + iname) * 0.28), mk: kind(iname, unit)}))
  }));
  const all = groups.flatMap(g => g.items);
  const W = all.reduce((a, it) => a + it.raw, 0);
  all.forEach(it => {
    let uc = target * it.raw / W / it.qty;
    it.unitCost = uc >= 100 ? Math.round(uc) : Math.round(uc * 100) / 100;
  });
  const p0 = all.reduce((a, it) => a + it.qty * it.unitCost * (1 + it.mk), 0), sc = job.base / p0;
  let acc = 0;
  all.forEach((it, k) => {
    it.price = k === all.length - 1 ? Math.round((job.base - acc) * 100) / 100 : Math.round(it.qty * it.unitCost * (1 + it.mk) * sc * 100) / 100;
    acc += it.price;
    delete it.raw; delete it.mk;
  });
  return groups;
}
function applyActuals(job, over){
  job.budget.forEach(g => {
    if (g.phase < 0) return;
    const st = (job.phases[g.phase] || {}).status;
    g.items.forEach(it => {
      const ext = it.qty * it.unitCost;
      const fixed = /licensed sub|permit|fees|plan check|engineering|plans/i.test(it.name);
      let f = fixed ? 1 : 0.95 + rnd(job.id + '|' + it.id + '|act') * 0.1;
      if (over && over[it.name]) f = over[it.name];
      it.actual = st === 'done' ? Math.round(ext * f) : st === 'active' ? Math.round(ext * (0.4 + rnd(it.id + '|' + job.id + '|run') * 0.25)) : 0;
    });
  });
}
const WEATHER = ['Clear, 57°F','Fog until 11, then sun, 53°F','Partly cloudy, 58°F','Overcast, 54°F','Clear and cold, 49°F','Sunny, 60°F','Cloudy, 55°F'];
function weatherFor(dayIso){ return WEATHER[Math.floor(rnd(dayIso + '|wx') * WEATHER.length)]; }

function seed(){
  const J = [];

  J.push({
    id:'j1041', no:'1041', service:'Bathroom remodel', title:'Primary bathroom remodel', base:38400, margin:0.25,
    client:{first:'Dana', last:'Whitfield', phone:'(209) 555-0142', email:'dana.whitfield@example.com', address:'1847 Pebble Creek Ct', town:'Tracy', zip:'95377'},
    rep:'Brian', pm:'Brian', crew:['Luis R.','Marco D.'], cover:'img/mh-whole-bath.jpg', source:'Facebook',
    phases: phases('Bathroom remodel', 5, 4),
    log:[
      {id:'l1', t:atw(0,15,40), by:'Luis R.', text:'Shower walls set and the floor is grouted. Second niche shelf is in.', photos:['img/mh-marble-shower.jpg'], crew:['Luis R.','Marco D.'], shared:true},
      {id:'l2', t:atw(-1,16,5), by:'Marco D.', text:'Hex floor tile laid and leveled. Bench framed, waterproofed and flood tested 24 hours.', photos:['img/mh-hex-floor.jpg'], crew:['Luis R.','Marco D.'], shared:true},
      {id:'l3', t:atw(-5,14,20), by:'Luis R.', text:'Rough plumbing and electrical passed city inspection. Inspector signed the card on site.', photos:[], crew:['Luis R.'], shared:true},
      {id:'l4', t:atw(-8,15,10), by:'Luis R.', text:'Moved the shower valve 6 in. toward the door per Dana. Linear drain set at the back wall.', photos:[], crew:['Luis R.','Marco D.'], shared:false},
      {id:'l5', t:atw(-10,16,30), by:'Luis R.', text:'Demo done. Old tub and vanity hauled off. Subfloor is solid, no water damage.', photos:['img/before-1.jpg'], crew:['Luis R.','Marco D.'], shared:true}
    ],
    photos:[
      {id:'p1', src:'img/mh-marble-shower.jpg', cap:'Shower walls set', date:isoW(0), shared:true},
      {id:'p2', src:'img/mh-hex-floor.jpg', cap:'Hex floor and bench', date:isoW(-1), shared:true},
      {id:'p3', src:'img/mh-vanity.jpg', cap:'Vanity wall layout', date:isoW(-3), shared:true},
      {id:'p4', src:'img/mh-whole-bath.jpg', cap:'Progress, full room', date:isoW(-3), shared:false},
      {id:'p5', src:'img/before-1.jpg', cap:'Before', date:isoW(-13), shared:true}
    ],
    cos:[
      {id:'co1', title:'Second recessed niche in shower', desc:'Second niche at 48 in. with a matching marble shelf.', amount:480, status:'approved', date:isoW(-10), approvedOn:iso(-9)},
      {id:'co2', title:'Heated floor under hex tile', desc:'Electric radiant mat under the hex floor, programmable thermostat by the door, dedicated 20A circuit.', amount:1850, status:'sent', date:isoW(-1)}
    ],
    invoices:[
      {id:'i1', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-30), method:'Card'},
      {id:'i2', name:'Progress 1: demo complete', amount:11400, phase:3, status:'paid', paidOn:iso(-14), method:'Bank transfer'},
      {id:'i3', name:'Progress 2: rough-in complete', amount:12000, phase:4, status:'due', due:iso(-2)},
      {id:'i4', name:'Final payment', amount:14000, phase:7, status:'scheduled'}
    ],
    msgs:[
      {from:'auto', text:'Hi Dana, thank you for choosing Valencia Construction for your bathroom project! Here is your client portal, where you will see photos, your schedule and progress updates. Brian will be your direct contact from here on: (209) 448-8209.', t:at(-30,10,4)},
      {from:'client', text:'Hi Brian, will the crew need the garage open tomorrow?', t:at(-1,18,20)},
      {from:'brian', text:'Yes please, around 7:30. They keep the tile saw in there so the dust stays out of the house.', t:at(-1,18,41)}
    ],
    tasks:[{id:'t1', text:'Confirm glass measure date with installer', due:isoW(1), who:'Brian', done:false}],
    over:null
  });

  J.push({
    id:'j1038', no:'1038', service:'Kitchen remodel', title:'Kitchen remodel with island', base:72900, margin:0.27,
    client:{first:'Robert', last:'Castillo', phone:'(209) 555-0177', email:'rcastillo@example.com', address:'612 Orchard Ave', town:'Ripon', zip:'95366'},
    rep:'Ricardo', pm:'Ricardo', crew:['Javier M.','Sergio P.'], cover:null, source:'Website',
    phases: phases('Kitchen remodel', 4, 5),
    log:[
      {id:'l1', t:atw(0,14,55), by:'Javier M.', text:'Island drain and gas line roughed in. Waiting on the electrician for the pendant boxes.', photos:[], crew:['Javier M.','Sergio P.'], shared:true},
      {id:'l2', t:atw(-3,15,30), by:'Sergio P.', text:'Wall between kitchen and dining opened. LVL header installed per the engineer letter.', photos:[], crew:['Javier M.','Sergio P.'], shared:true},
      {id:'l3', t:atw(-6,16,0), by:'Javier M.', text:'Demo complete. Soffits removed, found an old vent run, capped it.', photos:[], crew:['Javier M.','Sergio P.'], shared:false}
    ],
    photos:[],
    cos:[{id:'co1', title:'Move range to the island wall', desc:'Relocate the gas line and run a new hood duct through the roof.', amount:2650, status:'approved', date:isoW(-13), approvedOn:iso(-12)}],
    invoices:[
      {id:'i1', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-40), method:'Card'},
      {id:'i2', name:'Progress 1: demo complete', amount:21000, phase:3, status:'paid', paidOn:iso(-6), method:'Bank transfer'},
      {id:'i3', name:'Progress 2: rough-in complete', amount:20000, phase:4, status:'scheduled'},
      {id:'i4', name:'Progress 3: cabinets and counters set', amount:18000, phase:5, status:'scheduled'},
      {id:'i5', name:'Final payment', amount:12900, phase:7, status:'scheduled'}
    ],
    msgs:[
      {from:'client', text:'Ellen wants to know if we can still change the cabinet hardware.', t:at(-2,9,12)},
      {from:'brian', text:'Yes, hardware goes on last. Send me a photo of what she likes and I will price it.', t:at(-2,9,30)}
    ],
    tasks:[{id:'t1', text:'Confirm cabinet delivery date with supplier', due:isoW(-1), who:'Ricardo', done:false}],
    over:{'Structural engineering, wall removal':1.18}
  });

  J.push({
    id:'j1044', no:'1044', service:'Hardscape & concrete', title:'Front walkway and paver courtyard', base:18600, margin:0.3,
    client:{first:'Priya', last:'Natarajan', phone:'(209) 555-0119', email:'priya.n@example.com', address:'2290 Sutter Ridge Dr', town:'Manteca', zip:'95336'},
    rep:'Ricardo', pm:'Ricardo', crew:['Andre L.','Eddie V.'], cover:'img/h-walkway-house.jpg', source:'Google',
    phases: phases('Hardscape & concrete', 6, 0),
    log:[
      {id:'l1', t:atw(-1,16,10), by:'Andre L.', text:'Polymeric sand swept in and set. Planter beds edged and lava rock down. Ready for walkthrough.', photos:['img/h-curved-walkway.jpg','img/h-paver-walkway.jpg'], crew:['Andre L.','Eddie V.'], shared:true},
      {id:'l2', t:atw(-2,15,45), by:'Eddie V.', text:'Pavers laid on the main walkway and courtyard. Edge restraint poured along the planters.', photos:['img/h-street-view.jpg'], crew:['Andre L.','Eddie V.'], shared:true},
      {id:'l3', t:atw(-5,15,0), by:'Andre L.', text:'Base rock compacted in two lifts. Checked slope away from the house.', photos:[], crew:['Andre L.','Eddie V.'], shared:true}
    ],
    photos:[
      {id:'p1', src:'img/h-walkway-house.jpg', cap:'Walkway to the front door', date:isoW(-1), shared:true},
      {id:'p2', src:'img/h-curved-walkway.jpg', cap:'Curved walkway and planter', date:isoW(-1), shared:true},
      {id:'p3', src:'img/h-paver-walkway.jpg', cap:'Side walkway', date:isoW(-1), shared:true},
      {id:'p4', src:'img/h-street-view.jpg', cap:'From the street', date:isoW(-2), shared:true}
    ],
    cos:[],
    invoices:[
      {id:'i1', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-24), method:'Card'},
      {id:'i2', name:'Progress 1: demo and grade', amount:8000, phase:4, status:'paid', paidOn:iso(-6), method:'Bank transfer'},
      {id:'i3', name:'Progress 2: pavers complete', amount:6600, phase:5, status:'due', due:iso(5)},
      {id:'i4', name:'Final payment', amount:3000, phase:7, status:'scheduled'}
    ],
    msgs:[
      {from:'client', text:'It looks amazing. Can we do the walkthrough tomorrow after work?', t:at(-1,19,2)},
      {from:'brian', text:'4:30 tomorrow works. Ricardo will meet you there with the punch list.', t:at(-1,19,20)}
    ],
    tasks:[{id:'t1', text:'Final walkthrough with Priya, 4:30 PM', due:iso(0), who:'Ricardo', done:false}],
    over:null
  });

  J.push({
    id:'j1029', no:'1029', service:'ADU', title:'Detached ADU, 640 sq ft', base:139500, margin:0.24,
    client:{first:'Steve', last:'Albright', phone:'(209) 555-0163', email:'s.albright@example.com', address:'455 W Linwood Ave', town:'Turlock', zip:'95380'},
    rep:'Brian', pm:'Brian', crew:['Tomas G.','Eddie V.','Andre L.'], cover:null, source:'Referral',
    phases: phases('ADU', 4, 9),
    log:[
      {id:'l1', t:atw(0,15,15), by:'Tomas G.', text:'Roof trusses delivered and stacked. We set them as soon as the wind dies down.', photos:[], crew:['Tomas G.','Eddie V.'], shared:true},
      {id:'l2', t:atw(-4,15,50), by:'Tomas G.', text:'Walls framed and sheathed. Window rough openings checked against the plans.', photos:[], crew:['Tomas G.','Eddie V.','Andre L.'], shared:true}
    ],
    photos:[],
    cos:[{id:'co1', title:'Upgrade to a 200A subpanel', desc:'Larger subpanel for a future EV charger.', amount:1450, status:'approved', date:isoW(-31), approvedOn:iso(-30)}],
    invoices:[
      {id:'i1', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-110), method:'Card'},
      {id:'i2', name:'Progress 1: foundation complete', amount:28000, phase:3, status:'paid', paidOn:iso(-12), method:'Bank transfer'},
      {id:'i3', name:'Progress 2: framing complete', amount:32000, phase:4, status:'scheduled'},
      {id:'i4', name:'Progress 3: rough-in complete', amount:30000, phase:5, status:'scheduled'},
      {id:'i5', name:'Progress 4: drywall and finishes', amount:26000, phase:6, status:'scheduled'},
      {id:'i6', name:'Final payment', amount:22500, phase:8, status:'scheduled'}
    ],
    msgs:[{from:'client', text:'Karen asked if the window over the sink can be a little wider.', t:at(-3,16,2)}],
    tasks:[{id:'t1', text:'Price a wider kitchenette window for Karen', due:iso(0), who:'Brian', done:false}],
    over:{'School & impact fees':1.12}
  });

  J.push({
    id:'j1046', no:'1046', service:'Bathroom remodel', title:'Hall bath, tub to walk-in shower', base:24800, margin:0.26,
    client:{first:'Jasmine', last:'Ortiz', phone:'(209) 555-0108', email:'jasmine.ortiz@example.com', address:'1023 Cherokee Ln', town:'Lodi', zip:'95240'},
    rep:'Brian', pm:'Brian', crew:['Luis R.'], cover:'img/b-master-before.jpg', source:'Facebook',
    phases: phases('Bathroom remodel', 1, 5),
    log:[{id:'l1', t:atw(-4,17,0), by:'Brian', text:'Showroom visit done. Jasmine is choosing between two wall tiles and will send photos.', photos:[], crew:[], shared:true}],
    photos:[
      {id:'p1', src:'img/b-master-before.jpg', cap:'Before, tub and shower', date:isoW(-6), shared:true},
      {id:'p2', src:'img/b-vanity-before.jpg', cap:'Before, vanity wall', date:isoW(-6), shared:true}
    ],
    cos:[],
    invoices:[
      {id:'i1', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-6), method:'Card'},
      {id:'i2', name:'Progress 1: demo complete', amount:8000, phase:3, status:'scheduled'},
      {id:'i3', name:'Progress 2: rough-in complete', amount:8000, phase:4, status:'scheduled'},
      {id:'i4', name:'Final payment', amount:7800, phase:7, status:'scheduled'}
    ],
    msgs:[], tasks:[{id:'t1', text:'Tile choice from Jasmine', due:isoW(-2), who:'Brian', done:false}],
    over:null
  });

  J.push({
    id:'j1022', no:'1022', service:'Bathroom remodel', title:'Primary shower and double vanity', base:31200, margin:0.25,
    client:{first:'Teresa', last:'Lindgren', phone:'(209) 555-0186', email:'tlindgren@example.com', address:'88 Valley Oak Dr', town:'Oakdale', zip:'95361'},
    rep:'Ricardo', pm:'Brian', crew:['Luis R.','Marco D.'], cover:'img/job-black-grid.jpg', source:'Facebook',
    phases: phases('Bathroom remodel', 7, 3, true),
    log:[{id:'l1', t:atw(-4,16,40), by:'Brian', text:'Final walkthrough done. Teresa signed off. Review request goes out in 2 days.', photos:['img/job-black-grid.jpg'], crew:['Luis R.'], shared:true}],
    photos:[
      {id:'p1', src:'img/job-black-grid.jpg', cap:'Finished shower and vanity', date:isoW(-3), shared:true},
      {id:'p2', src:'img/job-black-trim.jpg', cap:'Glass with black trim', date:isoW(-3), shared:true}
    ],
    cos:[],
    invoices:[
      {id:'i1', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-58), method:'Card'},
      {id:'i2', name:'Progress 1: demo complete', amount:9600, phase:3, status:'paid', paidOn:iso(-33), method:'Bank transfer'},
      {id:'i3', name:'Progress 2: rough-in complete', amount:10000, phase:4, status:'paid', paidOn:iso(-24), method:'Bank transfer'},
      {id:'i4', name:'Final payment', amount:10600, phase:7, status:'paid', paidOn:iso(-3), method:'Check'}
    ],
    msgs:[{from:'client', text:'We love it. Thank you to Luis and Marco!', t:at(-3,17,45)}],
    tasks:[], over:null
  });

  J.push({
    id:'j1019', no:'1019', service:'Kitchen remodel', title:'Kitchen remodel, quartz island', base:68750, margin:0.26,
    client:{first:'Michael', last:'Duarte', phone:'(209) 555-0193', email:'mduarte@example.com', address:'4512 Kiernan Ave', town:'Salida', zip:'95368'},
    rep:'Brian', pm:'Ricardo', crew:['Javier M.','Sergio P.'], cover:'img/k-island-pendants.jpg', source:'Referral',
    phases: phases('Kitchen remodel', 7, 21, true),
    log:[
      {id:'l1', t:atw(-22,16,15), by:'Ricardo', text:'Final walkthrough done with Michael and Erin. Punch list: one cabinet door to adjust. Done same day.', photos:['img/k-island-pendants.jpg','img/k-quartz.jpg'], crew:['Javier M.'], shared:true},
      {id:'l2', t:atw(-24,15,40), by:'Javier M.', text:'Hood vented, range set, backsplash grouted and sealed.', photos:['img/k-hood-range.jpg'], crew:['Javier M.','Sergio P.'], shared:true}
    ],
    photos:[
      {id:'p1', src:'img/k-island-pendants.jpg', cap:'Island and pendants', date:isoW(-21), shared:true},
      {id:'p2', src:'img/k-quartz.jpg', cap:'Quartz island, prep sink', date:isoW(-21), shared:true},
      {id:'p3', src:'img/k-hood-range.jpg', cap:'Range wall and hood', date:isoW(-24), shared:true},
      {id:'p4', src:'img/k-glass-cabinets.jpg', cap:'Glass uppers and coffee bar', date:isoW(-24), shared:true},
      {id:'p5', src:'img/k-dining.jpg', cap:'Kitchen to dining', date:isoW(-21), shared:true}
    ],
    cos:[{id:'co1', title:'Glass-front upper cabinets', desc:'Swap two upper doors for glass fronts with interior lights.', amount:1240, status:'approved', date:isoW(-60), approvedOn:iso(-59)}],
    invoices:[
      {id:'i1', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-95), method:'Card'},
      {id:'i2', name:'Progress 1: demo complete', amount:20000, phase:3, status:'paid', paidOn:iso(-50), method:'Bank transfer'},
      {id:'i3', name:'Progress 2: rough-in complete', amount:19000, phase:4, status:'paid', paidOn:iso(-42), method:'Bank transfer'},
      {id:'i4', name:'Progress 3: cabinets and counters set', amount:16000, phase:5, status:'paid', paidOn:iso(-27), method:'Bank transfer'},
      {id:'i5', name:'Final payment', amount:12750, phase:7, status:'paid', paidOn:iso(-19), method:'Check'}
    ],
    msgs:[{from:'client', text:'Erin cannot stop showing people the kitchen. Thank you all.', t:at(-20,18,30)}],
    tasks:[], over:null
  });

  J.forEach(j => {
    j.budget = buildBudget(j, j.margin);
    applyActuals(j, j.over);
    // Approved change orders: added to the budget and billed on the final invoice.
    const fin = j.invoices[j.invoices.length - 1];
    j.cos.forEach(c => {
      if (c.status !== 'approved') return;
      fin.amount += c.amount;
      fin.coAdded = (fin.coAdded || 0) + c.amount;
      addCoToBudget(j, c);
    });
    j.log.forEach(l => { l.weather = weatherFor(l.t.slice(0,10)); });
    const welcome = j.msgs.find(m => m.from === 'auto' && /thank you for choosing/i.test(m.text));
    if (welcome) { const d = new Date(j.phases[0].start + 'T12:00:00'); d.setHours(10, 4, 0, 0); welcome.t = d.toISOString(); }
    // Document numbers in date order: proposal first, then change orders and invoices.
    const docs = [];
    j.cos.forEach(c => docs.push({o:c, d:c.date}));
    j.invoices.forEach(i => {
      const b = billDate(j, i);
      if (i.status === 'paid') { i.issued = b; i.paidOn = i.phase <= 0 ? b : shift(b, 2 + Math.floor(hash(j.id + i.id) * 4)); if (i.paidOn > iso(0)) i.paidOn = iso(0); while (isWk(i.paidOn)) i.paidOn = shift(i.paidOn, -1); if (i.paidOn < i.issued) i.paidOn = i.issued; }
      else if (i.status === 'due') { i.issued = b; i.due = shift(b, 3); }
      else i.issued = null;
      if (i.issued) docs.push({o:i, d:i.issued});
    });
    docs.sort((a, b) => a.d.localeCompare(b.d));
    j.seq = 1;
    j.proposalNum = j.no + '-' + (j.seq++);
    docs.forEach(x => { x.o.num = j.no + '-' + (j.seq++); });
  });

  const deals = [
    {id:'d1', first:'Carlos', last:'Medina', phone:'(209) 555-0131', email:'carlos.medina@example.com', address:'3107 Coffee Rd', town:'Modesto', zip:'95355',
     service:'Kitchen remodel', project:'kitchen remodel', amount:64200, rep:'Ricardo', source:'Facebook', estimateOn:iso(-2), soldAt:at(0,9,14),
     notes:['Shaker cabinets, white, soft close. Quartz counters, Calacatta look.','Island with seating for 4. Remove the soffits.','Ana works from home: quiet hours before 9 AM.','Financing approved through the lender, 12 months same as cash.','Two dogs, keep the side gate closed.']},
    {id:'d2', first:'Linda', last:'Pham', phone:'(209) 555-0154', email:'linda.pham@example.com', address:'5520 Brookside Rd', town:'Stockton', zip:'95219',
     service:'Bathroom remodel', project:'bathroom', amount:29750, rep:'Brian', source:'Google', estimateOn:iso(-1), soldAt:at(-1,18,2),
     notes:['Tub-to-shower conversion, low curb, grab bar for her mother.','Large format porcelain, matte black fixtures.','Keep the existing vanity box. New top and faucet.','Prefers texts over calls.']},
    {id:'d3', first:'Greg', last:'Sorensen', phone:'(209) 555-0125', email:'gsorensen@example.com', address:'1450 Main St', town:'Escalon', zip:'95320',
     service:'Hardscape & concrete', project:'driveway', amount:21400, rep:'Ricardo', source:'Website', estimateOn:iso(-3), soldAt:at(-1,11,40),
     notes:['Tear out the cracked driveway, about 900 sq ft. New pavers to match the walkway.','Add a 4 ft side walkway to the backyard gate.','RV parks on the left side: thicker base there.','Wants it done before family visits in late January.']}
  ];

  const crew = [
    {name:'Luis R.', role:'Lead installer', status:'in', job:'j1041', since:'7:02 AM', town:'Tracy', rate:38},
    {name:'Marco D.', role:'Tile setter', status:'in', job:'j1041', since:'7:10 AM', town:'Tracy', rate:34},
    {name:'Javier M.', role:'Lead carpenter', status:'in', job:'j1038', since:'6:55 AM', town:'Ripon', rate:38},
    {name:'Sergio P.', role:'Carpenter', status:'in', job:'j1038', since:'7:05 AM', town:'Ripon', rate:30},
    {name:'Tomas G.', role:'Framing lead', status:'in', job:'j1029', since:'6:48 AM', town:'Turlock', rate:40},
    {name:'Eddie V.', role:'Laborer', status:'drive', job:'j1029', since:'7:40 AM', town:'Modesto', rate:24},
    {name:'Andre L.', role:'Hardscape lead', status:'out', job:'', since:'', town:'', rate:36, note:'Day off'}
  ];

  const appts = [
    {day:0, time:'8:30 AM', type:'Site visit', who:'Robert Castillo', town:'Ripon', what:'Electrician walk for the island pendants', by:'Ricardo', job:'j1038'},
    {day:0, time:'10:00 AM', type:'Estimate', who:'Kathy Lowe', town:'Riverbank', what:'Kitchen remodel', by:'Ricardo', src:'Facebook'},
    {day:0, time:'1:00 PM', type:'Estimate', who:'Dennis Ochoa', town:'Ceres', what:'Driveway and patio', by:'Ricardo', src:'Website'},
    {day:0, time:'3:30 PM', type:'Estimate', who:'Mei Chen', town:'Lathrop', what:'Two bathrooms', by:'Brian', src:'Google'},
    {day:0, time:'5:00 PM', type:'Site visit', who:'Jasmine Ortiz', town:'Lodi', what:'Tile selection, bring samples', by:'Brian', job:'j1046'},
    {day:1, time:'9:00 AM', type:'Estimate', who:'Paul Herrera', town:'Manteca', what:'Primary bathroom', by:'Brian', src:'Facebook'},
    {day:1, time:'11:30 AM', type:'Inspection', who:'Steve Albright', town:'Turlock', what:'Framing inspection, city of Turlock', by:'Brian', job:'j1029'},
    {day:1, time:'2:00 PM', type:'Estimate', who:'Rosa Delgado', town:'Stockton', what:'Kitchen and hall bath', by:'Ricardo', src:'Calls'},
    {day:0, time:'4:30 PM', type:'Walkthrough', who:'Priya Natarajan', town:'Manteca', what:'Final walkthrough and punch list', by:'Ricardo', job:'j1044'},
    {day:2, time:'9:00 AM', type:'Estimate', who:'Monica Avila', town:'Manteca', what:'Bathroom and laundry room', by:'Ricardo', src:'Facebook'},
    {day:2, time:'1:30 PM', type:'Estimate', who:'Gary Fong', town:'Tracy', what:'Walk-in shower', by:'Brian', src:'Google'},
    {day:3, time:'10:00 AM', type:'Estimate', who:'Leticia Ramos', town:'Lodi', what:'Paver patio', by:'Ricardo', src:'Website'},
    {day:4, time:'8:00 AM', type:'Delivery', who:'Robert Castillo', town:'Ripon', what:'Cabinet delivery window, 8 to 10 AM', by:'Ricardo', job:'j1038'},
    {day:4, time:'3:00 PM', type:'Estimate', who:'Henry Wu', town:'Mountain House', what:'Two bathrooms', by:'Brian', src:'Facebook'}
  ];
  // Appointment day k is the k-th working day from today.
  appts.forEach(a => { if (a.day > 0) a.day = Math.round((new Date(addWork(iso(0), a.day) + 'T12:00:00') - new Date(iso(0) + 'T12:00:00')) / DAY); });

  const users = [
    {name:'Brian', role:'Owner', access:'Admin', email:'brian@valenciaconstructionpros.com', phone:'(209) 448-8209'},
    {name:'Ricardo', role:'Owner', access:'Admin', email:'ricardo@valenciaconstructionpros.com', phone:''},
    {name:'Office', role:'Office admin', access:'Office', email:'office@valenciaconstructionpros.com', phone:''},
    {name:'Luis R.', role:'Lead installer', access:'Field', email:'', phone:'(209) 555-0311'},
    {name:'Javier M.', role:'Lead carpenter', access:'Field', email:'', phone:'(209) 555-0312'},
    {name:'Tomas G.', role:'Framing lead', access:'Field', email:'', phone:'(209) 555-0313'},
    {name:'Andre L.', role:'Hardscape lead', access:'Field', email:'', phone:'(209) 555-0314'}
  ];

  // Nothing is dated later than right now: today's crew logs only show up once they would have been posted.
  const nowT = new Date().toISOString();
  J.forEach(j => {
    const late = j.log.filter(l => l.t > nowT);
    if (late.length) {
      const pics = new Set([].concat(...late.map(l => l.photos || [])));
      j.log = j.log.filter(l => l.t <= nowT);
      j.photos = j.photos.filter(p => !(pics.has(p.src) && p.date >= isoW(0)));
    }
    j.msgs = j.msgs.filter(m => m.t <= nowT);
    if (j.events) j.events = j.events.filter(e => e.t <= nowT);
  });
  deals.forEach(d => { if (d.soldAt > nowT) d.soldAt = new Date(Date.parse(d.soldAt) - DAY).toISOString(); });

  return {v:2, jobs:J, deals, crew, appts, users, extraCash:0, extraSales:0, extraSold:0, nextNo:1047, portalJob:'j1041', notesSeen:false};
}

function billDate(j, inv){ const p = inv.phase; if (p <= 0) return j.phases[0].start; const nx = j.phases[p + 1]; return nx ? nx.start : j.phases[p].start; }
function shift(d, n){ const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0,10); }
function addCoToBudget(j, c){
  let g = j.budget.find(x => x.id === 'gco');
  if (!g) { g = {id:'gco', name:'Change orders', phase:-1, items:[]}; j.budget.push(g); }
  const done = j.phases[j.phases.length-1].status === 'done';
  const cost = Math.round(c.amount * 0.66);
  g.items.push({id:'co_' + c.id, name:c.title, qty:1, unit:'LS', unitCost:cost, price:c.amount, actual: done ? cost : Math.round(cost * 0.5), co:c.id});
}

window.VDATA = {seed, SERVICES, COMPANY, iso, at, shift, hash, rnd, billDate, buildBudget, applyActuals, addCoToBudget, weatherFor};
})();
