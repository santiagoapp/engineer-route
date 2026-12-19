// The standard's two normative parts: the cycle (DevSecOps with AI, drawn as a cycle) and
// Tandem, the working method for people, teams and their agents. Version 2.1: revised after field tests,
// then after an adversarial review (agents.js holds the part about how agents are organised).
(function () {
  const D = window.PATH_DEMOS || (window.PATH_DEMOS = {});
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- the cycle: [name, lane (0 you, 1 agent, 2 automation), human?, title, what happens, security at this stage, AI's part, evidence]
  const CY = [
    ['Spec', 0, 'required', 'A person writes what is wanted', 'Who it is for, the number that should move, what done looks like as checkable statements, what is out of scope, and the risk tier. No model can supply this, because it is a decision about what you want.', 'Threat notes: what data is touched, who could abuse this, what must never happen. The risk tier is set here. Its floor comes from what the change touches, and the author can raise it but never lower it.', 'Attacks the draft: what is ambiguous, which case is missing, how it could ship and still fail.', 'A short spec in the repository'],
    ['Plan', 1, '', 'The work is planned and cut to fit', 'The manager agent reads the code, lists what is unclear, and cuts the work into packets small enough for one agent each. Open decisions go to a person before anything is built. Nothing has been edited yet.', 'The plan is read for new dependencies, new data flows and new permissions before any of them exist.', 'Writes the plan and sizes the packets. A person edits it.', 'A plan you can read in two minutes, in the run ledger'],
    ['Contract', 0, 'required', 'A person approves the tests', 'An agent that will not do the building drafts tests from the spec and shows them failing. A person checks that they say what was asked. From here they are read-only for the agent: they are the contract.', 'Abuse cases become tests: another user\'s record, a repeated request, a negative amount, a forged token.', 'Drafts the tests and proposes edge cases a person might miss.', 'Failing tests, committed and locked'],
    ['Build', 1, '', 'The agent implements', 'Each packet goes to an agent that writes code and runs the tests in a loop until they pass, inside a budget. It can work alone here because pass and fail are unambiguous. What it hands back is a claim, and the manager agent re-runs the evidence.', 'The agent works in a sandbox with the least access the task needs: no production data, no secrets, no keys.', 'Does the work.', 'Small commits, tests passing locally'],
    ['Gates', 2, '', 'The pipeline checks everything again', 'On a clean machine: tests, types and lint, and a guard that fails if a test was deleted or weakened. Nobody\'s word is taken for it, including the agent\'s.', 'Static analysis, dependency and secret scanning, a list of every component shipped. Each gate has been shown to catch a known-bad case, and the pipeline itself is guarded like production.', 'None. This stage is deliberately not a model.', 'A green pipeline run linked to the commit'],
    ['AI review', 1, '', 'A second model reviews the diff cold', 'A fresh session that never saw the task hunts for bugs, shortcuts and anything the first agent assumed.', 'A dedicated security pass by a different model with a clean context: missing ownership checks, injection, secrets in logs, unsafe defaults. Every finding is fixed or answered.', 'Reviews. It must not be the session that wrote the code.', 'Review comments on the pull request'],
    ['Review', 0, 'by risk', 'A person reviews what could hurt', 'Line by line for sign-in, money, personal data and anything that cannot be undone. A skim for the rest. The risk tier says who and how deeply.', 'The human security review. For the highest tier, a second person and, where it applies, an outside audit.', 'Summarises the diff and points at the risky lines. The judgment stays with the person.', 'A named approval on the pull request'],
    ['Release', 2, '', 'A staged release', 'A preview for the change, then a small share of real traffic, then everyone, with automatic rollback if errors rise.', 'Signed builds, secrets injected at deploy time, and a check that what is running is what was reviewed. For anything irreversible: a rehearsal, a cap and a pause.', 'Drafts the flag, the alert and the runbook.', 'A deploy record and a way back'],
    ['Observe', 2, '', 'Production tells the truth', 'Error rates, latency and the product metric are watched against targets. For AI features, evals run on real traffic.', 'Alerts on unusual access, each with a named person. Audit logs nobody can edit. Standing caps on money and data, and a watch for newly announced flaws in what is running.', 'Summarises incidents and drafts the first diagnosis. A person confirms it.', 'Dashboards, alerts and logs'],
    ['Decide', 0, 'required', 'A person decides what happens next', 'Keep, change or remove. Every finding is filed with the earliest stage that should have caught it, and becomes a test, a gate or a rule there, so each turn of the cycle is stricter than the last.', 'A credible warning gets a decision within a day. Incidents are reviewed without blame, each ends as a test, a rule or a removed permission, and anyone harmed is told.', 'Proposes the new test or rule. A person accepts it.', 'A decision, and a rule added']
  ];
  const LANE = ['A person', 'An AI agent', 'Automation'];

  D.aiCycle = el => {
    let i = 0, turn = 1, timer = null; const CX = 380, CYc = 218, R = 172, BW = 88, BH = 34, N = CY.length;
    const ang = k => (-90 + k * 360 / N) * Math.PI / 180, pt = (a, r) => [CX + (r || R) * Math.cos(a), CYc + (r || R) * Math.sin(a)];
    const gap = a => { const tx = Math.abs(Math.sin(a)), ty = Math.abs(Math.cos(a)); return (Math.min(tx > .01 ? (BW / 2) / tx : 1e9, ty > .01 ? (BH / 2) / ty : 1e9) + 5) / R; };
    el.innerHTML = `<div class="hd">The cycle: DevSecOps with AI in it</div>
      <p class="goal">Development, security and operations are one cycle, not three departments. Every stage has a security duty, every stage leaves evidence the next one checks, and the last stage feeds the first. Select a stage, or play it round.</p>
      <div class="scroll"><svg class="dg ring" viewBox="0 0 760 436" role="group" aria-label="Ten stages arranged in a circle: spec, plan, contract, build, gates, AI review, review, release, observe, decide, and back to spec"></svg></div>
      <p class="legend"><span><i class="lg hum"></i>A person is required</span><span><i class="lg ai"></i>An AI agent does it</span><span><i class="lg auto"></i>Automation does it</span></p>
      <div class="cap cyc" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next stage</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    function draw() {
      let o = `<defs><marker id="rga" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="mk" d="M0 0L10 5L0 10z"/></marker></defs>`;
      o += `<circle class="frame" cx="${CX}" cy="${CYc}" r="112"/>`;
      for (let k = 0; k < N; k++) { const a1 = ang(k) + gap(ang(k)), a2 = ang(k + 1) - gap(ang(k + 1)), p1 = pt(a1), p2 = pt(a2);
        o += `<path class="edge${k === i ? ' on' : ''}" d="M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A ${R} ${R} 0 0 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}" marker-end="url(#rga)"/>`; }
      CY.forEach((s, k) => { const [x, y] = pt(ang(k));
        o += `<g class="nd" data-k="${k}" tabindex="0" role="button" aria-pressed="${k === i}" aria-label="Stage ${k + 1}: ${esc(s[0])}"><rect class="box${k === i ? ' on' : ''}${s[1] === 0 ? ' hum' : s[1] === 2 ? ' auto' : ''}" x="${(x - BW / 2).toFixed(1)}" y="${(y - BH / 2).toFixed(1)}" width="${BW}" height="${BH}" rx="9"/><text text-anchor="middle" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}">${k + 1} ${esc(s[0])}</text></g>`; });
      o += `<text text-anchor="middle" x="${CX}" y="${CYc - 30}" class="ctr">Dev · Sec · Ops</text><text text-anchor="middle" class="sub" x="${CX}" y="${CYc - 8}">security at every stage</text><text text-anchor="middle" class="sub" x="${CX}" y="${CYc + 12}">evidence at every stage</text><text text-anchor="middle" class="sub" x="${CX}" y="${CYc + 40}">turn ${turn}: each turn adds</text><text text-anchor="middle" class="sub" x="${CX}" y="${CYc + 56}">a test or a rule</text>`;
      svg.innerHTML = o; const s = CY[i];
      cap.innerHTML = `<b>${i + 1}. ${esc(s[3])}</b>${esc(s[4])}
        <dl class="cyd"><dt>Who</dt><dd>${LANE[s[1]]}${s[2] === 'required' ? '. Cannot be delegated.' : s[2] ? ', with depth set by the risk tier.' : '.'}</dd><dt>Security here</dt><dd>${esc(s[5])}</dd><dt>AI's part</dt><dd>${esc(s[6])}</dd><dt>Evidence left</dt><dd>${esc(s[7])}</dd></dl>`;
      out.textContent = `stage ${i + 1} of ${N} · turn ${turn}`;
    }
    const step = d => { i += d; if (i >= N) { i = 0; turn++; } if (i < 0) { i = N - 1; turn = Math.max(1, turn - 1); } };
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const n = ev.target.closest && ev.target.closest('.nd'); if (n) { stop(); i = +n.dataset.k; draw(); return; }
      const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'prev') { stop(); step(-1); } if (a === 'next') { stop(); step(1); }
      if (a === 'play') { if (timer) { stop(); return; } ev.target.textContent = 'Pause'; timer = setInterval(() => { step(1); draw(); }, 3800); }
      draw(); });
    svg.addEventListener('keydown', ev => { const n = ev.target.closest && ev.target.closest('.nd'); if (!n || (ev.key !== 'Enter' && ev.key !== ' ')) return; ev.preventDefault(); stop(); i = +n.dataset.k; draw(); const f = svg.querySelector(`.nd[data-k="${i}"]`); if (f && f.focus) f.focus(); });
    draw(); return stop;
  };

  // ---- three loops at three speeds
  const RINGS = [
    ['The agent loop', 'minutes', 54, ['Edit', 'Run the tests', 'Read the failure'], 'An agent edits, runs the tests, reads what failed and tries again, dozens of times an hour. Nobody watches each turn. It is safe because the tests were approved by a person first, the agent cannot change them, and the packet it works on has a budget.', 'Driven by: the agent, inside one packet. Stopped by: a passing contract, its budget, two failed attempts, or any trigger that needs a person.', 'Produces: small commits that pass locally.'],
    ['The cycle', 'one or two days', 106, ['Spec', 'Contract', 'Build', 'Gates', 'Review', 'Release', 'Observe', 'Decide'], 'One slice of a feature goes all the way round the cycle and reaches real users. Slices are cut small enough to finish in two days, so main is always releasable and a mistake is always small.', 'Driven by: the Builder, with the Verifier. Stopped by: a failed gate or a review finding.', 'Produces: a change in production, with its evidence trail.'],
    ['The bet', '1, 2 or 4 weeks', 158, ['Discover', 'Shape', 'Bet', 'Build in slices', 'Measure', 'Keep, change or stop'], 'The team commits a fixed amount of time to one outcome with one number attached. If time runs short the scope is cut, never the date and never the checks. At the end the number decides: keep, change or stop.', 'Driven by: the Outcome owner. Stopped by: the appetite running out, or the kill criterion being met.', 'Produces: a measured result and a decision.']
  ];
  D.threeLoops = el => {
    let i = 1; const CX = 380, CYc = 190;
    el.innerHTML = `<div class="hd">Three loops at three speeds</div>
      <p class="goal">The method is three loops, one inside the next. The inner one spins in minutes and belongs to the agent. The outer one turns in weeks and belongs to people. Most methods written before agents describe only the middle one.</p>
      <div class="scroll"><svg class="dg ring" viewBox="0 0 760 380" role="group" aria-label="Three concentric loops: the agent loop in minutes, the cycle in days, the bet in weeks"></svg></div>
      <div class="cap" aria-live="polite"></div>
      <div class="ctl">${RINGS.map((r, k) => `<button class="btn" data-k="${k}">${esc(r[0])} · ${esc(r[1])}</button>`).join('')}</div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap');
    function draw() { let o = '';
      RINGS.forEach((r, k) => { o += `<circle class="lp${k === i ? ' on' : ''}" data-k="${k}" cx="${CX}" cy="${CYc}" r="${r[2]}"/>`; });
      const r = RINGS[i], n = r[3].length;
      r[3].forEach((t, k) => { const a = (-90 + k * 360 / n) * Math.PI / 180, x = CX + r[2] * Math.cos(a), y = CYc + r[2] * Math.sin(a);
        o += `<circle class="lpd" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/><text class="sub halo" text-anchor="${Math.abs(Math.cos(a)) < .3 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end'}" x="${(x + (Math.abs(Math.cos(a)) < .3 ? 0 : Math.cos(a) > 0 ? 10 : -10)).toFixed(1)}" y="${(y + (Math.abs(Math.cos(a)) < .3 ? (Math.sin(a) < 0 ? -11 : 19) : 4)).toFixed(1)}">${esc(t)}</text>`; });
      RINGS.forEach((q, k) => { if (k !== i) o += `<text class="sub halo dim" text-anchor="middle" x="${CX}" y="${CYc + q[2] + 4}">${esc(q[0].toLowerCase())}</text>`; });
      svg.innerHTML = o;
      cap.innerHTML = `<b>${esc(r[0])}: ${esc(r[1])}</b>${esc(r[4])}<span class="evi">${esc(r[5])}</span><span class="evi">${esc(r[6])}</span>`;
      el.querySelectorAll('.ctl [data-k]').forEach((b, k) => { b.classList.toggle('primary', k === i); b.setAttribute('aria-pressed', k === i); }); }
    el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-k]'); if (!b) return; i = +b.dataset.k; draw(); });
    draw();
  };

  // ---- risk tiers (version 2: the floor is set by what a change touches, not by its author)
  const TIERS = [
    ['Tier 0', 'Routine', 'Only files on a list the pipeline enforces as unable to change behaviour: internal documentation and comments. Nothing a customer reads, because in a bank wording can be a promise.', 'In the neobank: the engineering handbook, a comment, a diagram.', 'An agent, unattended', 'Green pipeline', 'A named standing approver, who samples these every week. It merges itself; someone still answers for it.', 'Straight to everyone'],
    ['Tier 1', 'Ordinary', 'A normal feature or fix that touches no sensitive data and can be undone. Dependency updates, after a cooling-off period.', 'In the neobank: sorting the statement, a new filter on invoices, the text on the invoice screen.', 'Builder with an agent', 'Green pipeline, plus a cold review by a different model with a clean context. Every finding is fixed or answered.', 'One person, who reads the tests, skims the rest and answers for it by name.', 'Preview, then everyone'],
    ['Tier 2', 'Sensitive', 'Sign-in, permissions, money, personal data, migrations. Also the pipeline\'s own configuration, the agents\' rules files and prompts, and anything that reaches every user or server at once.', 'In the neobank: the cash-out endpoint, the ledger, the daily limit, the deploy workflow.', 'Builder with an agent', 'All of Tier 1, plus abuse-case tests run from outside as an anonymous user, a check that the tests fail when the code is deliberately broken, and updated threat notes', 'A second person, the Verifier, line by line. Never the Builder, and a model\'s review does not count as that person. Whoever wrote it does not deploy it.', 'Preview, then 5%, then everyone, behind a flag'],
    ['Tier 3', 'Irreversible', 'Anything that cannot be undone once released, including a release channel with no way back.', 'In the neobank: a smart contract, key handling, deleting user data, an app-store build.', 'Builder with an agent, in a sandbox with test keys only', 'All of Tier 2, plus invariants a machine checks, a rehearsal, an independent audit of the exact commit and configuration, and a check after release that what is running is what was reviewed. An audit alone is not proof.', 'Two people, and an outside reviewer.', 'Rehearsed, capped and pausable, or built with no operator powers at all. Announced.']
  ];
  D.tiers = el => {
    let i = 2;
    el.innerHTML = `<div class="hd">Risk sets the ceremony</div><p class="goal">Attention is the scarce thing now, so it is spent by risk. The tier has a floor set by what the change touches: how sensitive, how reversible, and how many users or systems it reaches at once. The pipeline computes the floor from the files a change touches. The author and the manager agent may raise it and can never lower it.</p>
      <div class="ctl">${TIERS.map((t, k) => `<button class="btn" data-k="${k}">${t[0]} · ${t[1]}</button>`).join('')}</div><div class="cap" aria-live="polite"></div>`;
    const cap = el.querySelector('.cap');
    function draw() { const t = TIERS[i];
      cap.innerHTML = `<b>${t[0]}: ${esc(t[1].toLowerCase())}</b>${esc(t[2])} ${esc(t[3])}<dl class="cyd"><dt>Who builds</dt><dd>${esc(t[4])}</dd><dt>Proof required</dt><dd>${esc(t[5])}</dd><dt>Who approves</dt><dd>${esc(t[6])}</dd><dt>How it is released</dt><dd>${esc(t[7])}</dd></dl>`;
      el.querySelectorAll('[data-k]').forEach((b, k) => { b.classList.toggle('primary', k === i); b.setAttribute('aria-pressed', k === i); }); }
    el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-k]'); if (!b) return; i = +b.dataset.k; draw(); });
    draw();
  };

  // ---- the watch: standing duties, for what is running and not being changed
  // [name, what it requires, how often, the field test that showed the gap]
  const WATCH = [
    ['The register', 'A list of everything running, with an owner for each: systems, data and how long it is kept, keys, dependencies, vendors. Anything without an owner is switched off.', 'Reviewed monthly, checked from outside daily', 'The Tea app breach: data nobody was changing, so no check ever met it.'],
    ['Access and keys', 'Least access for people, service accounts, agents and pipelines alike. Limits are credentials, never instructions in a file. Destructive actions need a credential no agent holds. A map of who can sign or move what.', 'Re-justified every quarter', 'Ronin and Bybit: about $2 billion lost with no code change at all. Replit: an instruction to freeze was not a control.'],
    ['Everything that alters production', 'Configuration, content, flags, permissions and operator commands take the same staged path as code. There is no fast lane, and consumers keep the last good version.', 'On every such change', 'CrowdStrike, both Cloudflare outages, Facebook and AWS S3: none was a code change.'],
    ['The supply chain', 'Dependencies, tools and extensions are changes. No automatic merging, a cooling-off period, pinned versions, install scripts off. The pipeline is treated as production.', 'On every update, with a daily scan', 'xz, the 2025 npm worms, Codecov and SolarWinds. Version 1.0 merged dependency updates automatically.'],
    ['Caps and a pause', 'Standing limits on how much money or data can move, and a pause someone can reach, in force at all times and tested. Not only during a release.', 'Tested every quarter', 'Across ten web3 and fintech losses this was the only clause that reliably helped, and it was worded for releases only.'],
    ['Recovery', 'Restoring from backup, rolling back, and working without your own tools are rehearsed and timed. Backups are out of reach of anything that can delete production.', 'Rehearsed every quarter', 'GitLab: five backup methods, none working. Knight Capital: the rollback made it worse.'],
    ['Patches and warnings', 'A critical patch has an owner and a deadline. A credible warning gets a decision within a day: pause, cap, or a written reason not to. There is a public way to report a flaw.', 'Within a day of a warning', 'Equifax, The DAO, Parity, Knight\'s 97 unread alerts: the warning existed and nothing obliged anyone to act.'],
    ['What an AI feature may say', 'A written output contract: what it may state, promise and do, and what it must refuse. Untrusted input, private data and an outbound channel are never combined unguarded. What may be sent to a model provider is decided in advance.', 'Checked by evals on every change, including hostile inputs', 'Air Canada, the Chevrolet "$1 car", EchoLeak and Samsung.'],
    ['People who are harmed', 'When something goes wrong, the people affected are told and put right. Their reports are counted as evidence, not as noise.', 'Every incident', 'The UK Post Office Horizon scandal.']
  ];
  D.watch = el => {
    let i = 1;
    el.innerHTML = `<div class="hd">The watch: nine standing duties</div><p class="goal">The cycle governs what is changing. The watch governs what is already running. In the field tests, many of the real incidents, and most of the money lost, involved no code change at all. Version 1.0 had nothing to say about them.</p>
      <div class="ctl wrap">${WATCH.map((t, k) => `<button class="btn" data-k="${k}">${esc(t[0])}</button>`).join('')}</div><div class="cap" aria-live="polite"></div>`;
    const cap = el.querySelector('.cap');
    function draw() { const t = WATCH[i];
      cap.innerHTML = `<b>${esc(t[0])}</b>${esc(t[1])}<dl class="cyd"><dt>How often</dt><dd>${esc(t[2])}</dd><dt>Why it is here</dt><dd>${esc(t[3])}</dd></dl>`;
      el.querySelectorAll('[data-k]').forEach((b, k) => { b.classList.toggle('primary', k === i); b.setAttribute('aria-pressed', k === i); }); }
    el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-k]'); if (!b) return; i = +b.dataset.k; draw(); });
    draw();
  };

  // ---- profiles: who the standard fits, and how
  // [name, who, what changes, what never relaxes or what it cannot do]
  const PROFILES = [
    ['Team', 'The default. One pod of two to five people that owns its own deploy, can release at will, can reach its users and sees results within weeks.', 'Nothing. Every rule applies as written.', 'This is the setting the standard was written and tested for.'],
    ['Solo', 'One person and their agents.', 'You wear all four hats. For Tier 1, a different model with a clean context is your second reader. Bets may be informal.', 'Tier 2 on other people\'s data and all of Tier 3 still need a second human. A model does not count. If you cannot find one, do not ship that tier.'],
    ['Startup', 'A few people before product-market fit, with a handful of users.', 'A prototype lane: throwaway work needs no spec or locked tests, and never touches real users\' data or money. One number per bet may be a hypothesis and a decision rule.', 'Tier 3 does not shrink with the company. A contract or a key is as irreversible for two founders as for a bank.'],
    ['Artifact', 'You ship something other people run and you cannot recall: a library, a protocol, a smart contract, an app-store client.', 'A slice is proven on main within two days, then reaches users on a declared schedule with a freeze and a soak. Production is watched through a public defect channel and a support window. A compatibility promise becomes a core rule.', 'Every release is Tier 3 where there is no way back.'],
    ['Regulated', 'A bank, an insurer, anything with an auditor and a regulator.', 'Whoever writes a change never deploys it, at any tier. No tier merges with nobody approving. The evidence trail becomes a kept record. Mandated work is not a bet and cannot be dropped. The AI tools are themselves inventoried and approved.', 'The standard is an inner loop here. Your regulator\'s rules come first wherever they differ.'],
    ['Many pods', 'More than one pod working on one product or towards one date.', 'Add the layer above the pod described below: a shared direction, bets placed together, declared dependencies, and a person who owns the whole.', 'Without that layer the method reproduces autonomy without alignment.']
  ];
  const NOTCOVERED = [['Safety-critical systems', 'Medical devices, avionics, anything where learning on live users is not allowed. Use the cycle as an inner loop under your quality system, never as the lifecycle of record.'],
    ['Volunteer open source', 'No bets, no owner, no paid rhythm. Take the core rules as a contribution policy and protect reviewer attention first.'],
    ['Research and model training', 'Work that is expected to fail most of the time. Use time-boxed probes with a decision rule; a negative result is a finished piece of work.'],
    ['Hiring, careers, budgets', 'Out of scope.']];
  D.profiles = el => {
    let i = 0;
    el.innerHTML = `<div class="hd">Which profile are you?</div><p class="goal">Version 1.0 claimed to fit everyone. Tested against nine real settings, it fitted none as written. Version 2 says who it is for, and what each setting changes.</p>
      <div class="ctl wrap">${PROFILES.map((t, k) => `<button class="btn" data-k="${k}">${esc(t[0])}</button>`).join('')}</div><div class="cap" aria-live="polite"></div>`;
    const cap = el.querySelector('.cap');
    function draw() { const t = PROFILES[i];
      cap.innerHTML = `<b>${esc(t[0])}</b>${esc(t[1])}<dl class="cyd"><dt>What changes</dt><dd>${esc(t[2])}</dd><dt>What does not</dt><dd>${esc(t[3])}</dd></dl>`;
      el.querySelectorAll('[data-k]').forEach((b, k) => { b.classList.toggle('primary', k === i); b.setAttribute('aria-pressed', k === i); }); }
    el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-k]'); if (!b) return; i = +b.dataset.k; draw(); });
    draw();
  };

  // ---- Tandem: the text of the method
  const PRINCIPLES = [
    ['Outcomes, not output', 'Work is a bet on a number moving. Shipping is not the result; the number is.'],
    ['The spec is the unit of work', 'A person\'s contribution is a precise description of what is wanted and how to check it. In the live test, the precision of the spec decided the result more than anything else.'],
    ['Proof before trust', 'Nothing is accepted on anyone\'s word, human or model. Every stage leaves evidence the next one checks.'],
    ['Risk sets the ceremony', 'Attention is the scarce resource. It is spent where a mistake would hurt, and saved everywhere else.'],
    ['Small, always releasable', 'A small mistake is cheap; a large batch hides them.'],
    ['A name on every change', 'An agent can do the work. It cannot answer for it. A person does, by name.'],
    ['Every failure becomes a rule', 'An incident that does not end as a new test, a new rule or a removed permission will happen again.'],
    ['What is running matters as much as what is changing', 'Keys, access, old data, configuration and dependencies cause more real losses than new code does.']
  ];
  const ROLES = [
    ['Outcome owner', 'Answers for whether the bet was worth making.', 'Talks to users, writes the bet, owns the number, and makes the keep, change or stop decision. A second person countersigns each bet, so nobody writes, measures and judges their own.'],
    ['Builder', 'Answers for a slice, from spec to production.', 'Writes the spec, directs the agents, edits their plans, and watches the change land. Reads and can explain everything an agent produced before anyone else reviews it.'],
    ['Verifier', 'Answers for the proof.', 'Approves the tests, reviews by tier, and may refuse a change. On Tier 2 and above, never the same person as the Builder. A refusal is overridden only in writing, by someone outside the pod.'],
    ['Steward', 'Answers for the road, the guard rails and the watch.', 'Owns the pipeline, the environments, security checks, the registers, the agents\' credentials and the rules file. Someone else reviews the Steward\'s own changes.'],
    ['Agents', 'Answer for nothing. They do most of the typing.', 'A manager agent that cuts and routes the work, a scout that only reads, a test drafter, building agents and a separate reviewing agent on a different model. Each has its own narrow identity and the least access its job needs. The model and version behind each is recorded, and changing it is a Tier 2 change.']
  ];
  const RACI = [['Spec', 'Outcome owner', 'Builder', 'Verifier, with an agent attacking the draft'], ['Plan', 'Builder', 'Manager agent', 'Builder; Steward on Tier 2 and above'], ['Contract', 'Verifier', 'Test-drafting agent', 'Verifier approves and locks'],
    ['Build', 'Builder', 'Building agents, one packet each', 'The locked tests; the manager agent re-runs every handback'], ['Gates', 'Steward', 'Automation', 'Nobody can skip it'], ['AI review', 'Verifier', 'Reviewing agent', 'Verifier reads the findings'],
    ['Review', 'Verifier', 'Verifier, by tier', 'A second person on Tier 3'], ['Release', 'Builder', 'Automation', 'Steward\'s rollback rules'], ['Observe', 'Steward for the system, Outcome owner for the number', 'Automation', 'Targets and alerts, each with a named person'], ['Decide', 'Outcome owner', 'The whole pod', 'The number and its guard numbers']];
  const CADENCE = [
    ['Minutes', 'The agent loop', 'Agents edit, test and retry against locked tests. Nobody attends.'],
    ['Daily', 'A written check-in', 'Three lines each: what reached production, what is in flight, what is blocked or risky. A fifteen-minute call only if something is blocked.'],
    ['One or two days', 'A slice goes round the cycle', 'Spec to proven on main. It reaches users as fast as the release channel allows. A slice that is not proven in two days is cut smaller, not extended.'],
    ['Weekly', 'Users, demo, numbers, rules', 'Evidence from real users reaches the team. A demo of running software, never slides. The numbers reviewed together. The agents\' rules file corrected.'],
    ['2 or 4 weeks', 'The bet', 'Fixed time, variable scope, never below what users already have. Ends with a decision from the number: keep, change or stop. One fifth of every bet is cool-down. One-week bets are for probes only.'],
    ['Each bet', 'The method reviews itself', 'The pod reads the findings ledger and the list of rules it skipped: which stage keeps missing things, which rule cost more than it saved, which decisions the manager agent kept that a person should have had.'],
    ['Within a day', 'Warnings', 'A credible warning about something live gets a decision: pause, cap, or a written reason not to.'],
    ['Quarterly', 'The watch', 'Registers and access re-justified, caps and the pause tested, a restore rehearsed, the threat model and architecture reviewed. Each duty has a date, and an overdue one blocks the next bet.']
  ];
  const ARTIFACTS = [['The bet', 'One page: the problem and its evidence, the primary number and its guard numbers, the appetite, what will not be built, and what result would stop the work.', 'product/define'],
    ['The spec', 'Per slice: acceptance checks that can be run, the risk tier, threat notes, and every decision the builder would otherwise make silently.', 'building/slices'], ['The contract', 'The tests, seen to fail for the right reason, approved by a person and locked.', 'algorithms/aitdd'],
    ['The decision record', 'Ten lines on why it was built this way. Agents read these.', 'architecture/adr'], ['The rules file', 'What the agents must always and never do. Guidance, not a control: real limits are credentials.', 'orientation/tools'],
    ['The runbook', 'How to pause, inspect and recover. Written before release, rehearsed once.', 'quality/deploys'], ['The evidence trail', 'For any change in production: its spec, tests, pipeline run, reviews and deploy, linked from the pull request.', 'quality/review'],
    ['The registers', 'What is running and who owns it; who holds which access and keys; which dependencies and vendors are trusted; what has been promised to customers.', 'security/supply'],
    ['The output contract', 'For each AI feature: what it may state, promise and do, and what it must refuse.', 'product/aiux'],
    ['The packet and the handback', 'What one agent is handed: one outcome, its check, its files, its budget. And what it returns: what changed, the evidence, what was not done.', 'ai/agentic'],
    ['The run ledger', 'Kept in the repository for every slice: the packets, attempts, costs, the model used, and every ruling a person made, numbered. An agent re-reads it after its context is compacted.', 'architecture/agentready'],
    ['The findings ledger', 'Every finding from any stage, with the earliest stage that should have caught it and what was changed for good.', 'quality/review']];
  const NUMBERS = [['The bet\'s number', 'One primary number per bet, with guard numbers that must not get worse.'], ['Lead time', 'From spec approved to proven on main. Target: under two days.'], ['Deploy frequency', 'How often main reaches users, by release channel.'],
    ['Change failure rate', 'The share of releases that needed a fix or a rollback.'], ['Time to restore', 'From something breaking to it working again.'], ['Review queue', 'Changes waiting for a person. This is the work-in-progress limit: when it passes two per Verifier, building stops and reviewing starts. A Builder has at most two slices in flight.'], ['Cost per shipped slice', 'Model and infrastructure spend, divided by slices that reached users.'],
    ['Decisions waiting', 'Decision requests a person has not answered, and how long they wait. More than three on one slice sends it back to Spec.'], ['Escaped findings', 'Findings caught later than the stage that should have caught them. This is the number that says whether the feedback loops work.'],
    ['Planted defects caught', 'Known-bad changes are slipped in on purpose. The share that the reviewing agent and the people catch measures the checkers themselves.'], ['Packets right first time', 'The share of packets whose first handback held up. A falling number means the work is being cut too big or briefed too thinly.']];
  const SOURCES = [
    ['Shape Up', 'Fixed time and variable scope; bets instead of a backlog; cool-down.', 'Bets are 2 or 4 weeks, not six. Basecamp itself rejects short cycles, so this remains an untested choice.'],
    ['Kanban', 'Limit work in progress; pull, do not push.', 'The limit is on changes waiting for review, not on tasks being built, because review is now the bottleneck.'],
    ['Extreme Programming', 'Tests first, small releases, pairing, shared ownership.', 'The pair is a person and an agent. Tests are approved by a person and then locked.'],
    ['Scrum', 'A regular review of working software and a regular look at how the team works.', 'Kept both. Dropped sprint commitments and estimation in points.'],
    ['Continuous discovery', 'Evidence from users every week; test the riskiest assumption first.', 'The engineer does it, because there is often no separate product manager in the loop.'],
    ['Lean Startup', 'Build, measure, learn; decide in advance what would make you stop.', 'Every bet carries a written reason to stop.'],
    ['DevSecOps', 'Security in every stage, automated, owned by the team that builds.', 'Extended to the agents and to the pipeline itself, which is treated as production.'],
    ['Site reliability engineering', 'Targets for reliability, error budgets, reviews without blame.', 'Every review ends in a test or a rule, so the agents learn from it too.'],
    ['Team Topologies', 'Small teams aligned to one stream of value; a platform that serves them.', 'A pod is two to five people. Agents count towards what a person can keep in their head.'],
    ['Working backwards', 'Write it down in full sentences before building.', 'The written spec is also what the agent builds from.'],
    ['DORA', 'Four measures of delivery that predict outcomes.', 'Kept all four, and added the review queue and cost per slice.']
  ];
  // [group, rule, lesson]. Core rules never relax. Defaults may be adapted by a profile.
  const RULES = [
    ['flow', 'Nothing is built without a spec whose acceptance checks can be run and whose risk tier is declared.', 'building/slices'],
    ['flow', 'Proof cannot be weakened by whoever is being checked. Tests are approved and locked before the build, or the result is verified afterwards by someone independent. A test counts only once it has been seen to fail for the right reason.', 'algorithms/aitdd'],
    ['flow', 'Every change has a named person who answers for it. An agent is never that person.', 'quality/review'],
    ['flow', 'The tier has a floor set by what the change touches. Its author may raise it and can never lower it.', 'quality/agentsci'],
    ['flow', 'The model that wrote a change is never its only reviewer, and on Tier 2 and above a model\'s review never stands in for the second person.', 'quality/review'],
    ['flow', 'Everything that alters production takes the staged path: code, configuration, content, flags, permissions and operator commands. There is no fast lane.', 'quality/deploys'],
    ['flow', 'Security checks run in the pipeline on every change and nobody can skip it. The pipeline itself is treated as production, and every gate has been shown to catch a known-bad case.', 'quality/security'],
    ['flow', 'Releases are staged and reversible. What cannot be reversed is rehearsed, capped, pausable, and checked after release to be exactly what was reviewed.', 'quality/deploys'],
    ['watch', 'People, service accounts, agents and pipelines have the least access their job needs. Limits are credentials, never instructions. Backups are out of reach of anything that can delete production.', 'security/agentsec'],
    ['watch', 'Everything running is on a list with an owner: systems, data, keys, dependencies, vendors. What has no owner is switched off.', 'security/breach'],
    ['watch', 'Dependencies and tools are changes: no automatic merging, a cooling-off period, pinned versions. A critical patch has an owner and a deadline.', 'security/supply'],
    ['watch', 'Production is watched against written targets and every alert has a named person. Caps and a reachable pause protect money and data at all times.', 'quality/observe'],
    ['watch', 'Recovery is rehearsed and timed: restore, rollback, and working without your own tools.', 'architecture/failure'],
    ['watch', 'Every AI feature has a written output contract and is measured with evals that include hostile inputs. What is sent to model providers is decided in advance.', 'ai/aisec'],
    ['watch', 'A credible warning gets a decision within a day. Every incident ends as a test, a rule or a removed permission, and the people harmed are told and put right.', 'security/ahead'],
    ['default', 'New work traces to a bet with a primary number, guard numbers and a written reason to stop. Fixes, security work and promises trace to the defect or the promise.', 'product/define'],
    ['default', 'Main is always releasable and a slice is proven within two days. It reaches users as fast as the release channel allows.', 'quality/branches'],
    ['default', 'Evidence from real users reaches the team every week.', 'product/discovery'],
    ['default', 'A pod is two to five people on one bet at a time. Nothing is kept in a backlog except obligations: defects, vulnerabilities and promises.', 'product/loop'],
    ['agents', 'Work reaches an agent as a packet: one outcome, one check, a declared scope, no open decisions, and a budget with a stop. It is cut to leave more than half the agent\'s context free.', 'ai/agentic'],
    ['agents', 'One agent writes to a given set of files at a time. Parallel building starts only after the interface between the pieces is written and tested.', 'architecture/agentready'],
    ['agents', 'An agent\'s report is a claim. Nothing is accepted from a handback until its evidence has been re-run by something other than the agent that produced it.', 'quality/gaming'],
    ['agents', 'A manager agent may split, route, check and ask. It never decides what is wanted, approves proof, lowers a tier or grants access. Its limits are credentials, and a named person answers for each run.', 'security/agentsec'],
    ['agents', 'A written list of triggers sends a decision to a named person. While waiting, the default is to stop, and no answer is never a yes.', 'orientation/cycle'],
    ['agents', 'Every finding is filed with the earliest stage that should have caught it. A finding seen twice becomes a permanent check, and once per bet the pod reviews the method itself.', 'quality/review']
  ];
  const GROUPS = { flow: ['Core · the flow of changes', 'Eight rules for what is changing. They never relax, in any profile.'], watch: ['Core · the watch', 'Seven rules for what is already running. They never relax either.'], agents: ['Core · agents at work', 'Six rules for how agents are run. New in version 2.1 and not yet field-tested.'], default: ['Defaults', 'Four rules that a named profile may adapt. Say which profile you follow.'] };

  window.PATH_METHOD = {
    RULES,
    html(state, stages) {
      const les = k => { const [sid, lid] = k.split('/'), st = stages.find(x => x.id === sid), l = st && st.lessons.find(x => x.id === lid); return l ? `<a href="#${sid}/${lid}">${esc(l.title)}</a>` : ''; };
      const done = RULES.filter((r, k) => state.done['std2/r' + (k + 1)]).length;
      let n = 0;
      return `<div class="col wide" style="--line:var(--signal)">
      <header class="st-head"><div class="meta"><span class="pill solid">The method</span><span class="pill">Part 2 of the standard</span><span class="pill">version 2.1</span><a class="pill" href="#tests">revised after field tests</a><a class="pill" href="#agents">agents at work</a></div>
        <h1>Tandem</h1><p class="lede">A working method for small teams and their agents. It says who answers for what, how much attention each change gets, what is watched while nothing is changing, and what the team measures. Version 2 was rewritten after version 1 was tested against about fifty real incidents, six real projects, nine hard settings and a live build experiment. Version 2.1 adds how the agents themselves are organised, after a review whose only job was to attack version 2.</p></header>
      <section class="block"><h2><small>Why a new method</small>What changed underneath the old ones</h2>
        <div class="prose" style="max-width:760px"><p>Scrum, Kanban and the rest were designed when writing code was the slow, expensive step. They ration building. With agents, building takes minutes. The slow steps are now on either side of it: deciding what is worth building, and proving that what came back is right and safe.</p>
        <p>Tandem rations those two instead. It keeps a person at the points where a decision or a judgment is needed, and gets everyone out of the way everywhere else.</p></div></section>
      <section class="block"><h2><small>Scope</small>Who it fits, and how</h2><figure class="demo" data-demo="profiles"></figure>
        <div class="tablewrap"><table class="plan"><tr><th>Not covered</th><th>What to do instead</th></tr>${NOTCOVERED.map(a => `<tr><td><b>${esc(a[0])}</b></td><td>${esc(a[1])}</td></tr>`).join('')}</table></div></section>
      <section class="block"><h2><small>The shape</small>Three loops, one inside the next</h2><figure class="demo" data-demo="threeLoops"></figure></section>
      <section class="block"><h2><small>The other half</small>The watch</h2><figure class="demo" data-demo="watch"></figure></section>
      <section class="block"><h2><small>New in 2.1</small>How the agents are organised</h2>
        <p style="max-width:760px">Work is cut into packets that fit an agent. A manager agent hands them out, checks what comes back, and stops to ask a person at nine named triggers. Every stage has a way back, and every finding changes something for good.</p>
        <a class="next" href="#agents"><span class="eyebrow">Part 2, continued</span><b>Agents at work</b><span>Feedback at every stage, sizing rules, the manager agent, when a person decides, and every weak point we know of.</span></a></section>
      <section class="block"><h2><small>Eight principles</small>What the method believes</h2>
        <ol class="moves seven">${PRINCIPLES.map(p => `<li><b>${esc(p[0])}</b><span>${esc(p[1])}</span></li>`).join('')}</ol></section>
      <section class="block"><h2><small>People</small>Four hats and the agents</h2>
        <p style="max-width:760px">The unit is a <strong>pod</strong>: two to five people working on one bet at a time. The roles are hats, not job titles, and one person may wear several. Two limits apply: on anything sensitive the Builder and the Verifier are different people, and nobody judges their own bet alone. Design, research and on-call are real work with real owners; name them in the pod even though they are not hats here.</p>
        <div class="cards">${ROLES.map(r => `<div class="fact"><span class="n" style="font-size:24px">${esc(r[0])}</span><p><strong>${esc(r[1])}</strong> ${esc(r[2])}</p></div>`).join('')}</div>
        <div class="tablewrap"><table class="plan"><tr><th>Stage of the cycle</th><th>Who answers for it</th><th>Who does it</th><th>What checks it</th></tr>${RACI.map((r, k) => `<tr><td><b>${k + 1} · ${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('')}</table></div></section>
      <section class="block"><h2><small>Attention</small>Four risk tiers</h2><figure class="demo" data-demo="tiers"></figure></section>
      <section class="block"><h2><small>Rhythm</small>What happens how often</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Every</th><th>What</th><th>How</th></tr>${CADENCE.map(c => `<tr><td class="num"><b>${esc(c[0])}</b></td><td>${esc(c[1])}</td><td>${esc(c[2])}</td></tr>`).join('')}</table></div>
        <p style="max-width:760px"><strong>The emergency path.</strong> "No fast lane" does not mean an urgent fix waits. It means the fix takes the same gates with less ceremony around them: two named people, the smallest change that stops the harm, a cap on what it may touch, and the full review within two working days. An emergency is declared by a person, never by an agent, and each one is counted.</p>
        <p class="src" style="max-width:760px">There is no estimation in points and no sprint commitment. Ideas that are not the current bet are shaped into a future bet or dropped. Obligations are the exception: defects, vulnerabilities and promises to customers are kept on a list until they are met.</p></section>
      <section class="block" style="max-width:760px"><h2><small>More than one pod</small>The layer above</h2>
        <div class="prose"><p>Version 1.0 stopped at the pod, and that was its largest gap on the management side: HealthCare.gov, TSB and every multi-team setting tested failed there. When several pods share a product or a date, add five things.</p>
        <ul><li><strong>A direction</strong> for the next six to twelve months, written down, that bets are chosen against.</li><li><strong>A betting table:</strong> the pods' bets are placed together, by people who can see all of them.</li><li><strong>One owner of the whole,</strong> with a shared main branch and an integrated demo every week.</li><li><strong>Declared dependencies.</strong> A bet names what it needs from other pods, and an interface between pods is a contract whose tests the consuming pod approves.</li><li><strong>Fixed dates with a floor.</strong> When a date cannot move, the order is: the checks, then the minimum scope, then the date. Readiness is judged by someone who does not own the date.</li></ul>
        <p>Replacing or migrating a system people already use is its own kind of work: list what exists, run old and new side by side, move people in groups. "Cut scope" never means removing what users already have.</p></div></section>
      <section class="block"><h2><small>Paper</small>Twelve things that get written down</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Artifact</th><th>What it holds</th><th>Taught in</th></tr>${ARTIFACTS.map(a => `<tr><td><b>${esc(a[0])}</b></td><td>${esc(a[1])}</td><td>${les(a[2])}</td></tr>`).join('')}</table></div></section>
      <section class="block"><h2><small>Numbers</small>What the pod looks at every week</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Number</th><th>What it tells you</th></tr>${NUMBERS.map(a => `<tr><td><b>${esc(a[0])}</b></td><td>${esc(a[1])}</td></tr>`).join('')}</table></div></section>
      <section class="block"><h2><small>The standard in twenty-five rules</small>Check your team against it</h2>
        <p style="max-width:760px">Twenty-one core rules and four defaults. Tick the ones that are true of your team today, not the ones you intend. A team works to the standard when it keeps every core rule, and either the defaults or a named profile's version of them.</p>
        ${Object.keys(GROUPS).map(g => `<h3 class="h3">${esc(GROUPS[g][0])}</h3><p class="src" style="max-width:760px">${esc(GROUPS[g][1])}</p><ul class="checks std">${RULES.map((r, k) => r[0] !== g ? '' : `<li><label><input type="checkbox" id="std-r${k + 1}" data-ck="std2/r${k + 1}" ${state.done['std2/r' + (k + 1)] ? 'checked' : ''}><span><b>${++n}.</b> ${esc(r[1])} <small>${les(r[2])}</small></span></label></li>`).join('')}</ul>`).join('')}
        <p class="next" id="std-score" aria-live="polite"><span class="eyebrow">Conformance</span><b>${done} of ${RULES.length} rules kept</b><span>Start with the lowest-numbered core rule you cannot tick.</span></p></section>
      <section class="block"><h2><small>Where it comes from</small>What Tandem takes, and what it changes</h2>
        <div class="tablewrap"><table class="plan"><tr><th>From</th><th>It keeps</th><th>It changes, for agents</th></tr>${SOURCES.map(a => `<tr><td><b>${esc(a[0])}</b></td><td>${esc(a[1])}</td><td>${esc(a[2])}</td></tr>`).join('')}</table></div>
        <p class="src" style="max-width:760px">Tandem is this standard's own proposal. Version 2 was written from tests of version 1 on paper against real cases and from one small live experiment. Version 2.1 was written from a review of version 2 and from published practice, and has not been tested at all. Neither has been used by a real team. See <a href="#tests">the field tests</a> for what was found and <a href="#agents" data-goto="a-weak">the weak points</a> for what is still open.</p></section>
      <nav class="pager"><a href="#map">← The standard</a><a href="#agents">Agents at work →</a></nav></div>`;
    }
  };
})();
