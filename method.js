// The standard's two normative parts: the cycle (DevSecOps with AI, drawn as a cycle) and
// Tandem, the working method for people, teams and their agents.
(function () {
  const D = window.PATH_DEMOS || (window.PATH_DEMOS = {});
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- the cycle: [name, lane (0 you, 1 agent, 2 automation), human?, title, what happens, security at this stage, AI's part, evidence]
  const CY = [
    ['Spec', 0, 'required', 'A person writes what is wanted', 'Who it is for, the number that should move, what done looks like as checkable statements, what is out of scope, and the risk tier. No model can supply this, because it is a decision about what you want.', 'Threat notes: what data is touched, who could abuse this, what must never happen. The risk tier is set here and decides every later check.', 'Attacks the draft: what is ambiguous, which case is missing, how it could ship and still fail.', 'A short spec in the repository'],
    ['Plan', 1, '', 'The agent proposes a plan', 'It reads the code and lists the files it will change, the tests it will write and what is unclear. Nothing has been edited yet.', 'The plan is read for new dependencies, new data flows and new permissions before any of them exist.', 'Writes the plan. A person edits it.', 'A plan you can read in two minutes'],
    ['Contract', 0, 'required', 'A person approves the tests', 'The agent drafts tests from the spec and shows them failing. A person checks that they say what was asked. From here they are read-only for the agent: they are the contract.', 'Abuse cases become tests: another user\'s record, a repeated request, a negative amount, a forged token.', 'Drafts the tests and proposes edge cases a person might miss.', 'Failing tests, committed and locked'],
    ['Build', 1, '', 'The agent implements', 'It writes code and runs the tests in a loop until they pass, in small commits. It can work alone here because pass and fail are unambiguous.', 'The agent works in a sandbox with the least access the task needs: no production data, no secrets, no keys.', 'Does the work.', 'Small commits, tests passing locally'],
    ['Gates', 2, '', 'The pipeline checks everything again', 'On a clean machine: tests, types and lint, and a guard that fails if a test was deleted or weakened. Nobody\'s word is taken for it, including the agent\'s.', 'Static analysis, dependency and secret scanning, a list of every component shipped, and a check that the build can be reproduced.', 'None. This stage is deliberately not a model.', 'A green pipeline run linked to the commit'],
    ['AI review', 1, '', 'A second model reviews the diff cold', 'A fresh session that never saw the task hunts for bugs, shortcuts and anything the first agent assumed.', 'A dedicated security pass: missing ownership checks, injection, secrets in logs, unsafe defaults.', 'Reviews. It must not be the session that wrote the code.', 'Review comments on the pull request'],
    ['Review', 0, 'by risk', 'A person reviews what could hurt', 'Line by line for sign-in, money, personal data and anything that cannot be undone. A skim for the rest. The risk tier says who and how deeply.', 'The human security review. For the highest tier, a second person and, where it applies, an outside audit.', 'Summarises the diff and points at the risky lines. The judgment stays with the person.', 'A named approval on the pull request'],
    ['Release', 2, '', 'A staged release', 'A preview for the change, then a small share of real traffic, then everyone, with automatic rollback if errors rise.', 'Signed builds, secrets injected at deploy time, and for anything irreversible a rehearsal, a cap and a pause switch.', 'Drafts the flag, the alert and the runbook.', 'A deploy record and a way back'],
    ['Observe', 2, '', 'Production tells the truth', 'Error rates, latency and the product metric are watched against targets. For AI features, evals run on real traffic.', 'Alerts on unusual access, audit logs nobody can edit, and watching for newly announced flaws in what is running.', 'Summarises incidents and drafts the first diagnosis. A person confirms it.', 'Dashboards, alerts and logs'],
    ['Decide', 0, 'required', 'A person decides what happens next', 'Keep, change or remove. Whatever went wrong becomes a new test or a new line in the agent\'s rules file, so each turn of the cycle is stricter than the last.', 'Incidents and near misses are reviewed without blame, and each ends as a test, a rule or a removed permission.', 'Proposes the new test or rule. A person accepts it.', 'A decision, and a rule added']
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
    ['The agent loop', 'minutes', 54, ['Edit', 'Run the tests', 'Read the failure'], 'An agent edits, runs the tests, reads what failed and tries again, dozens of times an hour. Nobody watches each turn. It is safe because the tests were approved by a person first and the agent cannot change them.', 'Driven by: the agent. Stopped by: a passing contract, or a question it cannot answer.', 'Produces: small commits that pass locally.'],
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

  // ---- risk tiers
  const TIERS = [
    ['Tier 0', 'Routine', 'Wording, documentation, dependency updates with passing tests.', 'In the wallet app: changing the text on the invoice screen.', 'An agent, unattended', 'Green pipeline', 'Nobody. It merges itself, and a person samples a few each week.', 'Straight to everyone'],
    ['Tier 1', 'Ordinary', 'A normal feature or fix that touches no sensitive data and can be undone.', 'In the wallet app: sorting the statement, a new filter on invoices.', 'Builder with an agent', 'Green pipeline, plus a cold review by a second model', 'One person, skimming, who answers for it by name.', 'Preview, then everyone'],
    ['Tier 2', 'Sensitive', 'Sign-in, permissions, money, personal data, database migrations.', 'In the wallet app: the cash-out endpoint, the ledger, the daily limit.', 'Builder with an agent', 'All of Tier 1, plus abuse-case tests and updated threat notes', 'A second person, the Verifier, line by line. Never the Builder.', 'Preview, then 5%, then everyone, behind a flag'],
    ['Tier 3', 'Irreversible', 'Anything that cannot be undone once released.', 'In the wallet app: a smart contract, key handling, deleting user data.', 'Builder with an agent, in a sandbox with test keys only', 'All of Tier 2, plus a rehearsal on a test network and an independent audit', 'Two people, and an outside reviewer where one exists.', 'Rehearsed, capped, pausable, and announced']
  ];
  D.tiers = el => {
    let i = 2;
    el.innerHTML = `<div class="hd">Risk sets the ceremony</div><p class="goal">Not every change deserves the same attention, and attention is the scarce thing now. The tier is declared in the spec, before any code exists, and it decides everything below.</p>
      <div class="ctl">${TIERS.map((t, k) => `<button class="btn" data-k="${k}">${t[0]} · ${t[1]}</button>`).join('')}</div><div class="cap" aria-live="polite"></div>`;
    const cap = el.querySelector('.cap');
    function draw() { const t = TIERS[i];
      cap.innerHTML = `<b>${t[0]}: ${esc(t[1].toLowerCase())}</b>${esc(t[2])} ${esc(t[3])}<dl class="cyd"><dt>Who builds</dt><dd>${esc(t[4])}</dd><dt>Proof required</dt><dd>${esc(t[5])}</dd><dt>Who approves</dt><dd>${esc(t[6])}</dd><dt>How it is released</dt><dd>${esc(t[7])}</dd></dl>`;
      el.querySelectorAll('[data-k]').forEach((b, k) => { b.classList.toggle('primary', k === i); b.setAttribute('aria-pressed', k === i); }); }
    el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-k]'); if (!b) return; i = +b.dataset.k; draw(); });
    draw();
  };

  // ---- Tandem: the text of the method
  const PRINCIPLES = [
    ['Outcomes, not output', 'Work is a bet on one number moving. Shipping is not the result; the number is.'],
    ['The spec is the unit of work', 'A person\'s contribution is a precise description of what is wanted and how to check it. It is also the agent\'s prompt.'],
    ['Proof before trust', 'Nothing is accepted on anyone\'s word, human or model. Every stage leaves evidence the next one checks.'],
    ['Risk sets the ceremony', 'Attention is the scarce resource. It is spent where a mistake would hurt, and saved everywhere else.'],
    ['Small, always releasable', 'Slices reach production in two days or less. A small mistake is cheap; a large batch hides them.'],
    ['A name on every change', 'An agent can do the work. It cannot answer for it. A person does, by name.'],
    ['Every failure becomes a rule', 'An incident that does not end as a new test, a new rule or a removed permission will happen again.']
  ];
  const ROLES = [
    ['Outcome owner', 'Answers for whether the bet was worth making.', 'Talks to users every week, writes the bet, owns the number, and makes the keep, change or stop decision.'],
    ['Builder', 'Answers for a slice, from spec to production.', 'Writes the spec, directs the agents, edits their plans, releases the change and watches it land.'],
    ['Verifier', 'Answers for the proof.', 'Approves the tests before the build, reviews by risk tier, and may refuse a change. On Tier 2 and above, never the same person as the Builder.'],
    ['Steward', 'Answers for the road and the guard rails.', 'Owns the pipeline, the environments, security checks, the agents\' permissions and the rules file the agents read.'],
    ['Agents', 'Answer for nothing. They do most of the typing.', 'A building agent and a separate reviewing agent, each with the least access its job needs, each bound by the rules file.']
  ];
  // stage -> [answers for it, does it, checks it]
  const RACI = [['Spec', 'Outcome owner', 'Builder', 'Verifier, with an agent attacking the draft'], ['Plan', 'Builder', 'Building agent', 'Builder; Steward on Tier 2 and above'], ['Contract', 'Verifier', 'Building agent drafts', 'Verifier approves and locks'],
    ['Build', 'Builder', 'Building agent', 'The locked tests'], ['Gates', 'Steward', 'Automation', 'Nobody can skip it'], ['AI review', 'Verifier', 'Reviewing agent', 'Verifier reads the findings'],
    ['Review', 'Verifier', 'Verifier, by tier', 'A second person on Tier 3'], ['Release', 'Builder', 'Automation', 'Steward\'s rollback rules'], ['Observe', 'Steward for the system, Outcome owner for the number', 'Automation', 'Targets and alerts'], ['Decide', 'Outcome owner', 'The whole pod', 'The number']];
  const CADENCE = [
    ['Minutes', 'The agent loop', 'Agents edit, test and retry against locked tests. Nobody attends.'],
    ['Daily', 'A written check-in', 'Three lines each: what reached production, what is in flight, what is blocked or risky. A fifteen-minute call only if something is blocked.'],
    ['One or two days', 'A slice goes round the cycle', 'Spec to production. If a slice is not out in two days, it is cut smaller, not extended.'],
    ['Weekly', 'Users, demo, numbers, rules', 'At least one conversation with a real user. A demo of running software, never slides. The numbers reviewed together. The agents\' rules file corrected.'],
    ['1, 2 or 4 weeks', 'The bet', 'Fixed time, variable scope. Ends with a decision from the number: keep, change or stop. One fifth of every bet is cool-down: repair, upgrades, learning, shaping the next bet.'],
    ['Quarterly', 'The guard rails', 'Threat model and architecture reviewed, a restore from backup rehearsed, every person\'s and agent\'s access re-justified.']
  ];
  const ARTIFACTS = [['The bet', 'One page: the problem and its evidence, the one number, the appetite, what will not be built, and what result would stop the work.', 'product/define'],
    ['The spec', 'Per slice: acceptance checks that can be run, the risk tier, threat notes.', 'building/slices'], ['The contract', 'The tests, approved by a person and locked before the build.', 'algorithms/aitdd'],
    ['The decision record', 'Ten lines on why it was built this way. Agents read these.', 'architecture/adr'], ['The rules file', 'What the agents must always and never do. It grows by one line after every failure.', 'orientation/tools'],
    ['The runbook', 'How to pause, inspect and recover. Written before release, rehearsed once.', 'quality/deploys'], ['The evidence trail', 'For any change in production: its spec, tests, pipeline run, reviews and deploy, linked from the pull request.', 'quality/review']];
  const NUMBERS = [['The bet\'s number', 'One per bet. The only measure of success.'], ['Lead time', 'From spec approved to running in production. Target: under two days.'], ['Deploy frequency', 'How often main reaches users. Target: at least daily.'],
    ['Change failure rate', 'The share of releases that needed a fix or a rollback.'], ['Time to restore', 'From something breaking to it working again.'], ['Review queue', 'Changes waiting for a person. This is the work-in-progress limit: when it passes two per Verifier, building stops and reviewing starts.'], ['Cost per shipped slice', 'Model and infrastructure spend, divided by slices that reached users.']];
  const SOURCES = [
    ['Shape Up', 'Fixed time and variable scope; bets instead of a backlog; cool-down.', 'Bets are 1, 2 or 4 weeks, not six, because building is no longer the slow part.'],
    ['Kanban', 'Limit work in progress; pull, do not push.', 'The limit is on changes waiting for review, not on tasks being built, because review is now the bottleneck.'],
    ['Extreme Programming', 'Tests first, small releases, pairing, shared ownership.', 'The pair is a person and an agent. Tests are approved by a person and then locked.'],
    ['Scrum', 'A regular review of working software and a regular look at how the team works.', 'Kept both. Dropped sprint commitments and estimation in points: the bet replaces the first, slicing the second.'],
    ['Continuous discovery', 'Talk to users every week; test the riskiest assumption first.', 'The engineer does it, because there is often no separate product manager in the loop.'],
    ['Lean Startup', 'Build, measure, learn; decide in advance what would make you stop.', 'Every bet carries a written kill criterion.'],
    ['DevSecOps', 'Security in every stage, automated, owned by the team that builds.', 'Extended to the agents themselves: their permissions, their inputs, their output.'],
    ['Site reliability engineering', 'Targets for reliability, error budgets, reviews without blame.', 'Every review ends in a test or a rule, so the agents learn from it too.'],
    ['Team Topologies', 'Small teams aligned to one stream of value; a platform that serves them.', 'A pod is two to five people. Agents count towards what a person can keep in their head.'],
    ['Working backwards', 'Write it down in full sentences before building.', 'The written spec is also what the agent builds from.'],
    ['DORA', 'Four measures of delivery that predict outcomes.', 'Kept all four, and added the review queue and cost per slice.']
  ];
  const RULES = [
    ['Every piece of work traces to a bet with one number and a written reason to stop.', 'product/define'],
    ['Nothing is built without a spec whose acceptance checks can be run.', 'building/slices'],
    ['A person approves the tests before the build, and the builder cannot change them afterwards.', 'algorithms/aitdd'],
    ['Every change has a named person who answers for it. An agent is never that person.', 'quality/review'],
    ['The risk tier is declared in the spec and decides who reviews.', 'quality/agentsci'],
    ['The model that wrote a change is never its only reviewer. On Tier 2 and above, neither is the person who directed it.', 'quality/review'],
    ['Main is always releasable, and a slice reaches production within two days.', 'quality/branches'],
    ['Security checks run in the pipeline on every change, and nobody can skip the pipeline.', 'quality/security'],
    ['Agents work with the least access the task needs: a sandbox, no production data, no secrets, no keys.', 'security/agentsec'],
    ['Releases are staged and reversible. What cannot be reversed is rehearsed, capped and pausable.', 'quality/deploys'],
    ['Production is watched against written targets, and AI features are measured with evals.', 'quality/observe'],
    ['Every incident and every escaped defect ends, within a week, as a new test, a new rule or a removed permission.', 'security/ahead'],
    ['Someone on the team talks to a real user every week.', 'product/discovery']
  ];

  window.PATH_METHOD = {
    RULES,
    html(state, stages) {
      const les = k => { const [sid, lid] = k.split('/'), st = stages.find(x => x.id === sid), l = st && st.lessons.find(x => x.id === lid); return l ? `<a href="#${sid}/${lid}">${esc(l.title)}</a>` : ''; };
      const done = RULES.filter((r, k) => state.done['std/r' + (k + 1)]).length;
      return `<div class="col wide" style="--line:var(--signal)">
      <header class="st-head"><div class="meta"><span class="pill solid">The method</span><span class="pill">Part 2 of the standard</span><span class="pill">version 1.0</span></div>
        <h1>Tandem</h1><p class="lede">A working method for small teams and their agents. It says who answers for what, what gets written down, how often things happen, and what the team measures. It is assembled from the parts of earlier methods that still hold when most code is written by a model.</p></header>
      <section class="block"><h2><small>Why a new method</small>What changed underneath the old ones</h2>
        <div class="prose" style="max-width:760px"><p>Scrum, Kanban and the rest were designed when writing code was the slow, expensive step. They ration building: estimate it, schedule it, protect the people doing it. With agents, building takes minutes. The slow steps are now on either side of it: deciding what is worth building, and proving that what came back is right and safe.</p>
        <p>Tandem rations those two instead. It keeps a person at the points where a decision or a judgment is needed, and gets everyone out of the way everywhere else.</p></div></section>
      <section class="block"><h2><small>The shape</small>Three loops, one inside the next</h2><figure class="demo" data-demo="threeLoops"></figure></section>
      <section class="block"><h2><small>Seven principles</small>What the method believes</h2>
        <ol class="moves seven">${PRINCIPLES.map(p => `<li><b>${esc(p[0])}</b><span>${esc(p[1])}</span></li>`).join('')}</ol></section>
      <section class="block"><h2><small>People</small>Four hats and the agents</h2>
        <p style="max-width:760px">The unit is a <strong>pod</strong>: two to five people working on one bet at a time. The roles are hats, not job titles, and one person may wear several. One rule limits that: on anything sensitive, the Builder and the Verifier are different people.</p>
        <div class="cards">${ROLES.map(r => `<div class="fact"><span class="n" style="font-size:24px">${esc(r[0])}</span><p><strong>${esc(r[1])}</strong> ${esc(r[2])}</p></div>`).join('')}</div>
        <p class="src" style="max-width:760px">Working alone? You wear all four hats. Your Verifier is a second model reviewing cold, plus a night's distance before you approve your own Tier 2 work. Tier 3 still needs another human.</p>
        <div class="tablewrap"><table class="plan"><tr><th>Stage of the cycle</th><th>Who answers for it</th><th>Who does it</th><th>What checks it</th></tr>${RACI.map((r, k) => `<tr><td><b>${k + 1} · ${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('')}</table></div></section>
      <section class="block"><h2><small>Attention</small>Four risk tiers</h2><figure class="demo" data-demo="tiers"></figure></section>
      <section class="block"><h2><small>Rhythm</small>What happens how often</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Every</th><th>What</th><th>How</th></tr>${CADENCE.map(c => `<tr><td class="num"><b>${esc(c[0])}</b></td><td>${esc(c[1])}</td><td>${esc(c[2])}</td></tr>`).join('')}</table></div>
        <p class="src" style="max-width:760px">There is no backlog, no estimation in points and no sprint commitment. Ideas that are not the current bet are either shaped into a future bet or dropped.</p></section>
      <section class="block"><h2><small>Paper</small>Seven things that get written down</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Artifact</th><th>What it holds</th><th>Taught in</th></tr>${ARTIFACTS.map(a => `<tr><td><b>${esc(a[0])}</b></td><td>${esc(a[1])}</td><td>${les(a[2])}</td></tr>`).join('')}</table></div></section>
      <section class="block"><h2><small>Numbers</small>What the pod looks at every week</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Number</th><th>What it tells you</th></tr>${NUMBERS.map(a => `<tr><td><b>${esc(a[0])}</b></td><td>${esc(a[1])}</td></tr>`).join('')}</table></div></section>
      <section class="block"><h2><small>The standard in thirteen rules</small>Check your team against it</h2>
        <p style="max-width:760px">These are the rules a team following the standard keeps. Tick the ones that are true of your team today, not the ones you intend. Each links to the lesson that teaches it.</p>
        <ul class="checks std">${RULES.map((r, k) => `<li><label><input type="checkbox" id="std-r${k + 1}" data-ck="std/r${k + 1}" ${state.done['std/r' + (k + 1)] ? 'checked' : ''}><span><b>${k + 1}.</b> ${esc(r[0])} <small>${les(r[1])}</small></span></label></li>`).join('')}</ul>
        <p class="next" id="std-score" aria-live="polite"><span class="eyebrow">Conformance</span><b>${done} of ${RULES.length} rules kept</b><span>${done === RULES.length ? 'Your team works to the standard.' : 'Start with the lowest-numbered rule you cannot tick. They are in the order that makes the later ones possible.'}</span></p></section>
      <section class="block"><h2><small>Where it comes from</small>What Tandem takes, and what it changes</h2>
        <div class="tablewrap"><table class="plan"><tr><th>From</th><th>It keeps</th><th>It changes, for agents</th></tr>${SOURCES.map(a => `<tr><td><b>${esc(a[0])}</b></td><td>${esc(a[1])}</td><td>${esc(a[2])}</td></tr>`).join('')}</table></div>
        <p class="src" style="max-width:760px">Tandem is this standard's own proposal. It has not been tested in a controlled study; each source it draws on has its own body of practice and evidence.</p></section>
      <nav class="pager"><a href="#map">← The standard</a><a href="#orientation">Start the curriculum →</a></nav></div>`;
    }
  };
})();
