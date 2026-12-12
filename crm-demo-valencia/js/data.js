/* Sample data for the demo. Every name, address, phone and amount is made up.
   Dates are relative to the day the demo is opened, so it always looks current. */
(function(){
  const DAY = 86400000;
  function iso(off){ const d = new Date(); d.setHours(12,0,0,0); return new Date(d.getTime() + off*DAY).toISOString().slice(0,10); }
  function at(off, h, m){ const d = new Date(); d.setDate(d.getDate()+off); d.setHours(h, m||0, 0, 0); return d.toISOString(); }

  const PHASES = {
    'Bathroom remodel':   {names:['Contract signed','Design & selections','Permits','Demo','Rough-in','Tile & finishes','Final walkthrough','Complete'], days:[0,7,14,3,5,10,1,0]},
    'Kitchen remodel':    {names:['Contract signed','Design & selections','Permits','Demo','Rough-in','Cabinets & counters','Final walkthrough','Complete'], days:[0,10,14,4,7,14,1,0]},
    'Driveway & concrete':{names:['Contract signed','Layout & design','Permits','Demo & haul-off','Grade & forms','Pour & finish','Final walkthrough','Complete'], days:[0,4,10,2,3,2,1,0]},
    'ADU':                {names:['Contract signed','Plans & design','Permits','Foundation','Framing','Rough-in','Drywall & finishes','Final inspection','Complete'], days:[0,21,45,14,21,18,30,3,0]}
  };

  // Build a phase list so the active phase is "daysInto" days old today.
  function phases(service, active, daysInto, complete){
    const p = PHASES[service];
    let before = 0; for (let i = 0; i < active; i++) before += p.days[i];
    let off = -(before + daysInto);
    return p.names.map((name, i) => {
      const ph = {name, start: iso(off), days: p.days[i], status: i < active ? 'done' : (i === active ? (complete ? 'done' : 'active') : 'todo')};
      off += p.days[i];
      return ph;
    });
  }

  function seed(){
    const jobs = [
      {
        id:'j1041', no:'1041', service:'Bathroom remodel', title:'Primary bathroom remodel',
        client:{first:'Dana', last:'Whitfield', phone:'(209) 555-0142', email:'dana.whitfield@example.com', address:'1847 Pebble Creek Ct', town:'Tracy'},
        contract:38400, rep:'Brian', crew:['Luis R.','Marco D.'], cover:'img/mh-whole-bath.jpg',
        phases: phases('Bathroom remodel', 5, 4),
        log:[
          {id:'l1', date:iso(0), by:'Luis R.', text:'Shower walls set. Grouting the floor this afternoon. Niche shelf is in.', photo:'img/mh-marble-shower.jpg'},
          {id:'l2', date:iso(-1), by:'Marco D.', text:'Hex floor tile laid and leveled. Bench framed and waterproofed.', photo:'img/mh-hex-floor.jpg'},
          {id:'l3', date:iso(-6), by:'Luis R.', text:'Rough plumbing and electrical passed city inspection.'},
          {id:'l4', date:iso(-15), by:'Luis R.', text:'Demo done. Old tub and vanity hauled off. Subfloor is solid.', photo:'img/before-1.jpg'}
        ],
        photos:[
          {id:'p1', src:'img/mh-marble-shower.jpg', cap:'Shower walls set', date:iso(0), type:'image', shared:true},
          {id:'p2', src:'img/mh-hex-floor.jpg', cap:'Hex floor and bench', date:iso(-1), type:'image', shared:true},
          {id:'p3', src:'img/mh-vanity.jpg', cap:'Vanity wall layout', date:iso(-3), type:'image', shared:true},
          {id:'p4', src:'img/before-1.jpg', cap:'Before', date:iso(-18), type:'image', shared:true}
        ],
        cos:[
          {id:'CO-1', title:'Add recessed niche shelf in shower', desc:'Second niche at 48 in. with matching marble shelf.', amount:480, status:'approved', date:iso(-9)},
          {id:'CO-2', title:'Heated floor under hex tile', desc:'Electric radiant mat, thermostat by the door, dedicated 20A circuit.', amount:1850, status:'sent', date:iso(-1)}
        ],
        budget:[
          {cat:'Materials', budget:9800, actual:8920},
          {cat:'Labor', budget:13200, actual:11400},
          {cat:'Plumbing and electrical subs', budget:4200, actual:4200},
          {cat:'Permits and inspections', budget:650, actual:612},
          {cat:'Dumpster and haul-off', budget:900, actual:900}
        ],
        invoices:[
          {id:'INV-2207', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-30)},
          {id:'INV-2231', name:'Progress 1: demo complete', amount:11400, phase:3, status:'paid', paidOn:iso(-14)},
          {id:'INV-2248', name:'Progress 2: rough-in complete', amount:12000, phase:4, status:'due', due:iso(-2)},
          {id:'INV-2207F', name:'Final payment', amount:14000, phase:7, status:'scheduled'}
        ],
        msgs:[
          {from:'auto', text:'Hi Dana, thank you for choosing Valencia Construction for your primary bathroom project! Your client portal is ready.', t:at(-30,10,4)},
          {from:'client', text:'Hi Brian, will the crew need the garage open tomorrow?', t:at(-1,18,20)},
          {from:'brian', text:'Yes please, around 7:30. They keep the tile saw in there so the dust stays out of the house.', t:at(-1,18,41)}
        ],
        tasks:[], onTheWay:null
      },
      {
        id:'j1038', no:'1038', service:'Kitchen remodel', title:'Kitchen remodel with island',
        client:{first:'Robert', last:'Castillo', phone:'(209) 555-0177', email:'rcastillo@example.com', address:'612 Orchard Ave', town:'Ripon'},
        contract:72900, rep:'Ricardo', crew:['Javier M.','Sergio P.'], cover:null,
        phases: phases('Kitchen remodel', 4, 5),
        log:[
          {id:'l1', date:iso(0), by:'Javier M.', text:'Island drain and gas line roughed in. Waiting on electrician for the pendant boxes.'},
          {id:'l2', date:iso(-3), by:'Sergio P.', text:'Wall between kitchen and dining opened. Header installed per engineer.'}
        ],
        photos:[],
        cos:[
          {id:'CO-1', title:'Move range to island wall', desc:'Relocate gas line and add hood duct through roof.', amount:2650, status:'approved', date:iso(-12)}
        ],
        budget:[
          {cat:'Cabinets and counters', budget:24600, actual:0},
          {cat:'Materials', budget:9200, actual:7100},
          {cat:'Labor', budget:21400, actual:12800},
          {cat:'Plumbing, gas and electrical subs', budget:7800, actual:5200},
          {cat:'Permits and engineering', budget:1900, actual:2240},
          {cat:'Dumpster and haul-off', budget:1100, actual:1100}
        ],
        invoices:[
          {id:'INV-2190', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-40)},
          {id:'INV-2236', name:'Progress 1: demo complete', amount:21000, phase:3, status:'paid', paidOn:iso(-6)},
          {id:'INV-2252', name:'Progress 2: rough-in complete', amount:20000, phase:4, status:'due', due:iso(3)},
          {id:'INV-2190C', name:'Progress 3: cabinets and counters set', amount:18000, phase:5, status:'scheduled'},
          {id:'INV-2190F', name:'Final payment', amount:12900, phase:7, status:'scheduled'}
        ],
        msgs:[
          {from:'client', text:'Ellen wants to know if we can still change the cabinet hardware.', t:at(-2,9,12)},
          {from:'brian', text:'Yes, hardware goes on last. Send me a photo of what she likes and I will price it.', t:at(-2,9,30)}
        ],
        tasks:[{id:'t1', text:'Confirm cabinet delivery date with supplier', due:iso(-1), done:false}],
        onTheWay:null
      },
      {
        id:'j1044', no:'1044', service:'Driveway & concrete', title:'New driveway and side walkway',
        client:{first:'Priya', last:'Natarajan', phone:'(209) 555-0119', email:'priya.n@example.com', address:'2290 Sutter Ridge Dr', town:'Manteca'},
        contract:18600, rep:'Ricardo', crew:['Andre L.','Eddie V.'], cover:null,
        phases: phases('Driveway & concrete', 2, 8),
        log:[{id:'l1', date:iso(-1), by:'Ricardo', text:'Encroachment permit approved. Demo set for this week.'}],
        photos:[],
        cos:[],
        budget:[
          {cat:'Concrete and rebar', budget:5900, actual:0},
          {cat:'Labor', budget:6200, actual:0},
          {cat:'Equipment rental', budget:1400, actual:0},
          {cat:'Permits', budget:380, actual:380},
          {cat:'Haul-off', budget:850, actual:0}
        ],
        invoices:[
          {id:'INV-2244', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-12)},
          {id:'INV-2244B', name:'Progress 1: demo and grade', amount:8000, phase:4, status:'scheduled'},
          {id:'INV-2244C', name:'Progress 2: pour complete', amount:6600, phase:5, status:'scheduled'},
          {id:'INV-2244F', name:'Final payment', amount:3000, phase:7, status:'scheduled'}
        ],
        msgs:[], tasks:[], onTheWay:null
      },
      {
        id:'j1029', no:'1029', service:'ADU', title:'Detached ADU, 640 sq ft',
        client:{first:'Steve', last:'Albright', phone:'(209) 555-0163', email:'s.albright@example.com', address:'455 W Linwood Ave', town:'Turlock'},
        contract:139500, rep:'Brian', crew:['Tomas G.','Eddie V.','Andre L.'], cover:null,
        phases: phases('ADU', 4, 9),
        log:[
          {id:'l1', date:iso(0), by:'Tomas G.', text:'Roof trusses delivered. Setting them tomorrow if the wind stays down.'},
          {id:'l2', date:iso(-4), by:'Tomas G.', text:'Walls framed and sheathed. Window openings checked against plans.'}
        ],
        photos:[],
        cos:[{id:'CO-1', title:'Upgrade to 200A subpanel', desc:'Larger subpanel for future EV charger.', amount:1450, status:'approved', date:iso(-30)}],
        budget:[
          {cat:'Materials', budget:41200, actual:22600},
          {cat:'Labor', budget:46800, actual:21900},
          {cat:'Subcontractors', budget:21500, actual:6400},
          {cat:'Plans, permits and fees', budget:9800, actual:10350},
          {cat:'Equipment and haul-off', budget:3400, actual:1900}
        ],
        invoices:[
          {id:'INV-2104', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-110)},
          {id:'INV-2215', name:'Progress 1: foundation complete', amount:28000, phase:3, status:'paid', paidOn:iso(-12)},
          {id:'INV-2104C', name:'Progress 2: framing complete', amount:32000, phase:4, status:'scheduled'},
          {id:'INV-2104D', name:'Progress 3: rough-in complete', amount:30000, phase:5, status:'scheduled'},
          {id:'INV-2104E', name:'Progress 4: drywall and finishes', amount:26000, phase:6, status:'scheduled'},
          {id:'INV-2104F', name:'Final payment', amount:22500, phase:8, status:'scheduled'}
        ],
        msgs:[{from:'client', text:'Karen asked if the window over the sink can be a little wider.', t:at(-3,16,2)}],
        tasks:[], onTheWay:null
      },
      {
        id:'j1046', no:'1046', service:'Bathroom remodel', title:'Hall bath tub-to-shower',
        client:{first:'Jasmine', last:'Ortiz', phone:'(209) 555-0108', email:'jasmine.ortiz@example.com', address:'1023 Cherokee Ln', town:'Lodi'},
        contract:24800, rep:'Brian', crew:['Luis R.'], cover:null,
        phases: phases('Bathroom remodel', 1, 5),
        log:[{id:'l1', date:iso(-4), by:'Brian', text:'Showroom visit done. She is choosing between two tiles, sending photos.'}],
        photos:[{id:'p1', src:'img/before-2.jpg', cap:'Before', date:iso(-6), type:'image', shared:true}],
        cos:[],
        budget:[
          {cat:'Materials', budget:6400, actual:0},
          {cat:'Labor', budget:9100, actual:0},
          {cat:'Plumbing sub', budget:2600, actual:0},
          {cat:'Permits', budget:480, actual:0},
          {cat:'Dumpster', budget:650, actual:0}
        ],
        invoices:[
          {id:'INV-2253', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-6)},
          {id:'INV-2253B', name:'Progress 1: demo complete', amount:8000, phase:3, status:'scheduled'},
          {id:'INV-2253C', name:'Progress 2: rough-in complete', amount:8000, phase:4, status:'scheduled'},
          {id:'INV-2253F', name:'Final payment', amount:7800, phase:7, status:'scheduled'}
        ],
        msgs:[], tasks:[{id:'t1', text:'Tile choice from Jasmine', due:iso(-2), done:false}], onTheWay:null
      },
      {
        id:'j1022', no:'1022', service:'Bathroom remodel', title:'Primary shower and double vanity',
        client:{first:'Teresa', last:'Lindgren', phone:'(209) 555-0186', email:'tlindgren@example.com', address:'88 Valley Oak Dr', town:'Oakdale'},
        contract:31200, rep:'Ricardo', crew:['Luis R.','Marco D.'], cover:'img/job-black-grid.jpg',
        phases: phases('Bathroom remodel', 7, 3, true),
        log:[{id:'l1', date:iso(-3), by:'Brian', text:'Final walkthrough done. Teresa signed off. Review request goes out in 2 days.'}],
        photos:[
          {id:'p1', src:'img/job-black-grid.jpg', cap:'Finished shower and vanity', date:iso(-3), type:'image', shared:true},
          {id:'p2', src:'img/job-black-trim.jpg', cap:'Glass with black trim', date:iso(-3), type:'image', shared:true}
        ],
        cos:[],
        budget:[
          {cat:'Materials', budget:8100, actual:8460},
          {cat:'Labor', budget:10600, actual:10100},
          {cat:'Plumbing and electrical subs', budget:3500, actual:3500},
          {cat:'Permits', budget:520, actual:520},
          {cat:'Dumpster', budget:700, actual:700}
        ],
        invoices:[
          {id:'INV-2140', name:'Deposit', amount:1000, phase:0, status:'paid', paidOn:iso(-58)},
          {id:'INV-2178', name:'Progress 1: demo complete', amount:9600, phase:3, status:'paid', paidOn:iso(-33)},
          {id:'INV-2199', name:'Progress 2: rough-in complete', amount:10000, phase:4, status:'paid', paidOn:iso(-24)},
          {id:'INV-2140F', name:'Final payment', amount:10600, phase:7, status:'paid', paidOn:iso(-3)}
        ],
        msgs:[{from:'client', text:'We love it. Thank you to Luis and Marco!', t:at(-3,17,45)}],
        tasks:[], onTheWay:null
      }
    ];

    const deals = [
      {id:'d1', first:'Carlos', last:'Medina', phone:'(209) 555-0131', email:'carlos.medina@example.com', address:'3107 Coffee Rd', town:'Modesto',
       service:'Kitchen remodel', project:'kitchen remodel', amount:64200, rep:'Ricardo', source:'Facebook', estimateOn:iso(-2),
       notes:['Shaker cabinets, white, soft close. Quartz counters (Calacatta look).','Wants island with seating for 4; remove soffits.','Ana works from home: quiet hours before 9 AM.','Financing: approved through lender, 12 months same as cash.','Two dogs, keep side gate closed.']},
      {id:'d2', first:'Linda', last:'Pham', phone:'(209) 555-0154', email:'linda.pham@example.com', address:'5520 Brookside Rd', town:'Stockton',
       service:'Bathroom remodel', project:'bathroom', amount:29750, rep:'Brian', source:'Google', estimateOn:iso(-1),
       notes:['Tub-to-shower conversion, low curb, grab bar for her mother.','Large format porcelain, matte black fixtures.','Keep existing vanity, new top and faucet.','Prefers texts over calls.']},
      {id:'d3', first:'Greg', last:'Sorensen', phone:'(209) 555-0125', email:'gsorensen@example.com', address:'1450 Main St', town:'Escalon',
       service:'Driveway & concrete', project:'driveway', amount:21400, rep:'Ricardo', source:'Website', estimateOn:iso(-3),
       notes:['Tear out cracked driveway (about 900 sq ft) and pour new with broom finish.','Add 4 ft side walkway to backyard gate.','RV parks on the left side: thicker slab there.','Wants it done before family visits in late January.']}
    ];

    const crew = [
      {name:'Luis R.', role:'Lead installer', status:'in', job:'j1041', since:'7:02 AM', town:'Tracy'},
      {name:'Marco D.', role:'Tile setter', status:'in', job:'j1041', since:'7:10 AM', town:'Tracy'},
      {name:'Javier M.', role:'Lead carpenter', status:'in', job:'j1038', since:'6:55 AM', town:'Ripon'},
      {name:'Sergio P.', role:'Carpenter', status:'in', job:'j1038', since:'7:05 AM', town:'Ripon'},
      {name:'Tomas G.', role:'Framing lead', status:'in', job:'j1029', since:'6:48 AM', town:'Turlock'},
      {name:'Eddie V.', role:'Laborer', status:'drive', job:'j1029', since:'7:40 AM', town:'Modesto'},
      {name:'Andre L.', role:'Concrete', status:'out', job:'j1044', since:'', town:''}
    ];

    const appts = [
      {time:'8:30 AM', type:'Site visit', who:'Robert Castillo', town:'Ripon', what:'Electrician walk for island pendants', by:'Brian', job:'j1038'},
      {time:'10:00 AM', type:'Estimate', who:'Kathy Lowe', town:'Riverbank', what:'Kitchen remodel', by:'Ricardo', src:'Facebook'},
      {time:'1:00 PM', type:'Estimate', who:'Dennis Ochoa', town:'Ceres', what:'Driveway and patio', by:'Ricardo', src:'Website'},
      {time:'3:30 PM', type:'Estimate', who:'Mei Chen', town:'Lathrop', what:'Two bathrooms', by:'Brian', src:'Google'},
      {time:'5:00 PM', type:'Site visit', who:'Jasmine Ortiz', town:'Lodi', what:'Tile selection, bring samples', by:'Brian', job:'j1046'}
    ];

    return {v:1, jobs, deals, crew, appts, demoCash:0, demoSales:0, demoSold:0, nextNo:1047, nextInv:2260, portalJob:'j1041'};
  }

  window.VDATA = {seed, PHASES, iso, at};
})();
