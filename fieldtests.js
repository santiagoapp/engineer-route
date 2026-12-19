// Field tests of the standard, version 1.0: what was tried, what was found, what changed.
// Verdicts are judgments made in hindsight by reviewers briefed to find failures, not proofs.
(function () {
  // [set, case, year, verdict (C caught, L limited, M missed), what the standard lacked]
  const CASES = [
    ['ai', 'Replit agent deletes a production database', '2025', 'C', 'The rule names the control but not how it is enforced, and has no idea of a freeze. Caught only if agent limits are real credentials.'],
    ['ai', 'Lovable apps with missing row-level security', '2025', 'L', 'An insecure platform default never appears in a diff, and abuse tests were not required from outside.'],
    ['ai', 'Tea app data breach', '2025', 'M', 'The standard governed changes, not what was already running: no inventory, retention or decommissioning.'],
    ['ai', 'Air Canada chatbot ruling', '2024', 'L', 'Nothing said what an AI feature may state or promise, or who answers for it.'],
    ['ai', 'Amazon Q extension prompt injection', '2025', 'L', 'The pipeline was treated as a guard, never as a target. No rule for tools and extensions.'],
    ['ai', 'Nx "s1ngularity" npm attack', '2025', 'L', 'Tier 0 merged dependency updates automatically, which is the attack path.'],
    ['ai', 'Shai-Hulud npm worm', '2025', 'L', 'The same, plus long-lived publishing credentials and no plan for exposed secrets.'],
    ['ai', 'EchoLeak in Microsoft 365 Copilot', '2025', 'M', 'No rule for a model that reads untrusted content while holding private data.'],
    ['ai', 'McHire hiring chatbot exposure', '2025', 'L', 'Old and vendor systems were outside the standard. The flaw itself would have been caught.'],
    ['ai', 'Chevrolet dealer chatbot "$1 car"', '2023', 'M', 'No limits on what a public assistant may commit to.'],
    ['ai', 'Samsung source code pasted into ChatGPT', '2023', 'M', 'Nothing on data sent to third-party models.'],
    ['ai', 'Amazon Kiro production incident (cause disputed)', '2025', 'L', 'No stage where agents act on production; agents inherited a person\'s credentials.'],
    ['ai', 'PocketOS agent incident', '2025', 'L', 'The rules file is not a control. A stray token and backups were inside the agent\'s reach.'],

    ['web3', 'The DAO', '2016', 'L', 'No duty to act on a credible public warning about a live irreversible system.'],
    ['web3', 'Parity multisig freeze', '2017', 'M', 'Nobody verified the deployed state, and the kill function was itself the hole.'],
    ['web3', 'Knight Capital', '2012', 'L', 'No proof that every server ran the reviewed build. Rolling back made it worse.'],
    ['web3', 'Ronin bridge', '2022', 'M', 'Key custody and independent signers. No change was involved at all.'],
    ['web3', 'Wormhole bridge', '2022', 'L', 'A security fix was reportedly visible in public before it was deployed.'],
    ['web3', 'Nomad bridge', '2022', 'L', 'The audit was not tied to the deployed commit and its starting values.'],
    ['web3', 'Euler Finance', '2023', 'M', 'An audit was treated as proof. No machine-checked invariants.'],
    ['web3', 'Bybit via the Safe signing interface', '2025', 'M', 'The signing ceremony, and trust in a third party\'s interface.'],
    ['web3', 'Mango Markets', '2022', 'M', 'Economic and price-feed design, which no code review covers.'],
    ['web3', 'Curve and the Vyper compiler bug', '2023', 'L', 'Review reads source code; the chain runs what the compiler produced.'],

    ['ops', 'CrowdStrike content update', '2024', 'L', 'Content and configuration bypassed the code path, and low tiers release to everyone at once.'],
    ['ops', 'GitLab database deletion', '2017', 'L', 'Manual commands on production, and backups that had never been restored.'],
    ['ops', 'Equifax breach', '2017', 'M', 'A system nobody was changing never met the pipeline. No owner or deadline for patches.'],
    ['ops', 'Log4Shell', '2021', 'L', 'Dependencies you did not choose, and no emergency lane.'],
    ['ops', 'xz backdoor', '2024', 'M', 'Trust in upstream maintainers, and automatic merging of dependency updates.'],
    ['ops', 'SolarWinds', '2020', 'M', 'The build system itself was compromised.'],
    ['ops', 'Facebook network outage', '2021', 'M', 'An operator command, and recovery tools that depended on the broken system.'],
    ['ops', 'Cloudflare regex outage', '2019', 'L', 'A fast lane for rules, with no limit on resource use.'],
    ['ops', 'Cloudflare outage', '2025', 'M', 'Machine-generated configuration trusted and pushed everywhere.'],
    ['ops', 'AWS S3 outage', '2017', 'M', 'An operational tool with no limits on what one command could remove.'],
    ['ops', 'Heartbleed', '2014', 'M', 'An under-resourced upstream project, no fuzzing, no plan to rotate secrets.'],
    ['ops', 'Okta support system breach', '2023', 'M', 'Credentials of people and service accounts, and a support system outside the product.'],
    ['ops', 'Codecov uploader compromise', '2021', 'M', 'The pipeline as the thing attacked.'],
    ['ops', 'LastPass', '2022', 'M', 'The home computer of a person with privileged access.'],

    ['proj', 'HealthCare.gov launch', '2013', 'L', 'Nothing above the pod: no programme owner, and a legal date with a minimum scope.'],
    ['proj', 'TSB bank migration', '2018', 'L', 'In a migration scope is not variable, and readiness was judged by those who owned the date.'],
    ['proj', 'UK Post Office Horizon', '1999–2019', 'M', 'No duty towards users who were harmed. Their reports were not counted.'],
    ['proj', 'FBI Virtual Case File', '2005', 'C', 'Small releasable slices would have exposed it early. Two days to production is impossible in accredited settings.'],
    ['proj', 'Quibi', '2020', 'L', 'The owner of a bet wrote it, measured it and judged it, unchecked.'],
    ['proj', 'Google Stadia', '2023', 'M', 'A one-to-four-week horizon is wrong for a platform, and there was no idea of a promise to customers.'],
    ['proj', 'Sonos app relaunch', '2024', 'L', '"Cut scope" was read as permission to remove features people already had.'],
    ['proj', 'Knight Capital, process side', '2012', 'C', 'Staged release and a rehearsed stop would have caught it. No incident commander was named.'],
    ['proj', 'Boeing 737 MAX software process', '2018–19', 'M', 'The verifier was not independent of commercial pressure, and the risk level was set once and never revisited.']
  ];
  const SETS = { ai: 'AI-era incidents', web3: 'Web3 and fintech', ops: 'Operations and security', proj: 'Projects and products' };
  const V = { C: 'Caught', L: 'Limited', M: 'Missed' };

  // Audits of real projects: rule -> [SQLite, Kubernetes, Linux, Uniswap v4, Bitwarden, Cal.com]  K keeps, P partly, B breaks, ? cannot tell
  const AUDIT_P = ['SQLite', 'Kubernetes', 'Linux kernel', 'Uniswap v4', 'Bitwarden', 'Cal.com'];
  const AUDIT = [
    ['1 · A bet with one number', 'BPB???'], ['2 · A spec with runnable checks', 'PPBPPP'], ['3 · Tests approved first, then locked', 'BPBBBB'], ['4 · A named person answers', 'KKKKKK'],
    ['5 · The declared tier decides review', 'BPPBPP'], ['6 · The author is never the only reviewer', 'PKPKKK'], ['7 · Releasable main, two days to production', 'PBBBPK'], ['8 · Security checks nobody can skip', 'PKBPPP'],
    ['9 · Agents have least access', 'PPP?PP'], ['10 · Staged and reversible', 'PKPBKP'], ['11 · Production watched against targets', 'BPB?PP'], ['12 · Every incident becomes a test or rule', 'KPPPPP'], ['13 · A user every week', 'P?????']
  ];
  // Hard contexts: [setting, verdict, biggest misfit]
  const CONTEXTS = [
    ['A regulated bank\'s payments system', 'With a heavy profile', 'The builder may not release their own change, and no tier may merge with nobody approving. Mandated work cannot be dropped or cut.'],
    ['A medical device with firmware', 'Not as the lifecycle of record', 'Learning on live users is not allowed. Risk is classified per system by harm, not per change by its author.'],
    ['A solo developer shipping through app stores', 'With a profile', 'A store release cannot be rolled back, which makes every release the highest tier, and that tier needs a second person.'],
    ['Two founders before product-market fit', 'With a light profile', 'One number, staging and written targets are noise at ten users. Locked tests tax throwaway prototypes.'],
    ['A machine-learning team', 'With a heavy profile', 'No place for work that is expected to fail, and tests cannot be the contract for a model.'],
    ['A live-service game studio', 'Partly', '"Fun" is not a number, console certification takes days, and art and design have no place in the cycle.'],
    ['A volunteer open-source library', 'Not as a method', 'No bets, no owner, no paid rhythm. Reviewer attention is the scarce thing and contributors are strangers.'],
    ['A 40-team organisation', 'Not without a layer above the pod', 'Nothing coordinates pods, and "cut scope, never the date" collides with contracts.'],
    ['An analytics team', 'With the lightest profile', 'Failures are plausible wrong numbers, silently. Ad hoc questions are not bets.']
  ];
  // What changed in version 2, and the evidence for each change
  const CHANGES = [
    ['Added "the watch": nine standing duties and seven core rules for what is already running', 'Many of the real incidents, and most of the money lost, involved no code change: stolen keys, configuration pushes, operator commands, forgotten data, unpatched systems.'],
    ['Least access now covers people, service accounts and pipelines, and must be a credential, not an instruction', 'Ronin, Bybit, Okta, LastPass. In two agent incidents the rules file was the control that failed.'],
    ['Dependency updates removed from Tier 0; a cooling-off period and pinned versions added', 'Tier 0 merged them automatically, which is the path used by the xz backdoor and the 2025 npm worms.'],
    ['Configuration, content, flags and operator commands are changes, with no fast lane', 'CrowdStrike, Cloudflare twice, Facebook, AWS S3.'],
    ['The tier has a floor set by what a change touches, including how many users it reaches', 'Tiers were self-declared and ignored blast radius. A fleet-wide content update was Tier 0 or 1.'],
    ['Tier 3 proof is machine-checked invariants, an audit of the exact deployed commit, and a check after release', 'Audits were present and failed at Euler, Nomad and The DAO. At Knight, Parity and Nomad, what ran was not what was reviewed.'],
    ['Caps and a pause are standing controls, not release steps', 'The only clause that reliably helped across the web3 and fintech losses.'],
    ['An output contract for AI features, and a rule on data sent to model providers', 'Air Canada, the Chevrolet chatbot, EchoLeak, Samsung.'],
    ['A decision within a day on any credible warning; a duty to people harmed', 'The DAO, Parity, Knight, Equifax; the Post Office Horizon scandal.'],
    ['"Tests approved and locked first" became "proof cannot be weakened by whoever is checked"', 'None of six successful projects locks tests first; all have independent verification. In the live test a Verifier approved a broken test that had never run.'],
    ['"Two days to production" became "proven on main in two days, released as fast as the channel allows"', 'Impossible for app stores, console builds, firmware and smart contracts, and it contradicted the standard\'s own Tier 3.'],
    ['One number per bet became a primary number with guard numbers; obligations are not bets', 'Mango, Quibi and Boeing show a single number pointing the wrong way. Vulnerabilities and legal work cannot be dropped like ideas.'],
    ['A stated scope, six profiles, and a list of what is not covered', 'Adoptable as written in none of nine real settings.'],
    ['A layer above the pod', 'HealthCare.gov, TSB and the 40-team setting all failed where version 1.0 was silent.'],
    ['The solo path no longer lets a model stand in for a second person on sensitive work', 'It contradicted the rule that the author is never the only reviewer.'],
    ['The cold review must be a different model with a clean context, every finding answered', 'In the live test it found confirmed high-severity defects in builds that passed every test.']
  ];
  // Live experiment results are filled in below once scoring is complete.
  const LIVE = window.__LIVE__ || [];

  const D = window.PATH_DEMOS || (window.PATH_DEMOS = {});
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  D.fieldCases = el => {
    let set = 'all', ver = 'all';
    el.innerHTML = `<div class="hd">${CASES.length} real cases against version 1.0</div><p class="goal">Each case was researched from public sources, then judged rule by rule by a reviewer told to find where the standard fails. "Caught" needed a specific mechanism that would have stopped it, not a rule that sounds relevant.</p>
      <div class="ctl wrap" data-g="set"><button class="btn" data-v="all">All sets</button>${Object.keys(SETS).map(k => `<button class="btn" data-v="${k}">${esc(SETS[k])}</button>`).join('')}</div>
      <div class="ctl wrap" data-g="ver"><button class="btn" data-v="all">All verdicts</button>${Object.keys(V).map(k => `<button class="btn" data-v="${k}">${V[k]}</button>`).join('')}</div>
      <p class="src" aria-live="polite"></p><div class="tablewrap"><table class="plan cases"></table></div>`;
    const tb = el.querySelector('table'), note = el.querySelector('p.src');
    function draw() { const rows = CASES.filter(c => (set === 'all' || c[0] === set) && (ver === 'all' || c[3] === ver));
      const n = k => rows.filter(c => c[3] === k).length;
      note.textContent = `${rows.length} cases shown: ${n('C')} caught, ${n('L')} limited, ${n('M')} missed.`;
      tb.innerHTML = `<tr><th>Case</th><th>Verdict</th><th>What version 1.0 lacked</th></tr>` + rows.map(c => `<tr><td><b>${esc(c[1])}</b><br><span class="src">${esc(SETS[c[0]])} · ${esc(c[2])}</span></td><td><span class="vd ${c[3]}">${V[c[3]]}</span></td><td>${esc(c[4])}</td></tr>`).join('');
      el.querySelectorAll('.ctl[data-g] .btn').forEach(b => { const on = b.dataset.v === (b.parentNode.dataset.g === 'set' ? set : ver); b.classList.toggle('primary', on); b.setAttribute('aria-pressed', on); }); }
    el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.ctl[data-g] .btn'); if (!b) return; if (b.parentNode.dataset.g === 'set') set = b.dataset.v; else ver = b.dataset.v; draw(); });
    draw();
  };

  window.PATH_FIELD = { CASES, SETS, V, AUDIT, AUDIT_P, CONTEXTS, CHANGES,
    html() {
      const n = k => CASES.filter(c => c[3] === k).length, L = window.PATH_LIVE || {};
      const cell = ch => `<td class="au ${ch === '?' ? 'unk' : ch}">${{ K: 'keeps', P: 'partly', B: 'breaks', '?': 'unknown' }[ch]}</td>`;
      return `<div class="col wide" style="--line:var(--signal)">
      <header class="st-head"><div class="meta"><span class="pill solid">Field tests</span><span class="pill">of version 1.0</span><span class="pill">December 2026</span></div>
        <h1>What happened when the standard met real cases</h1><p class="lede">Version 1.0 was tested four ways: against documented incidents, against how successful projects really work, against settings it was not written for, and in a live experiment where agents built the same feature with and without the cycle. It did badly in useful ways. Version 2 is the result.</p></header>
      <section class="block"><div class="cards four"><div class="fact"><span class="n">${n('C')} of ${CASES.length}</span><p>real incidents that version 1.0 would cleanly have caught. ${n('L')} more it would have limited. ${n('M')} it would have missed.</p></div>
        <div class="fact"><span class="n">1 of 13</span><p>rules kept by all six successful projects audited: a named person answers for every change.</p></div>
        <div class="fact"><span class="n">0 of 9</span><p>real settings where version 1.0 could be adopted as written.</p></div>
        <div class="fact"><span class="n">${esc(L.headline || '…')}</span><p>${esc(L.headlineText || '')}</p></div></div></section>
      <section class="block"><h2><small>Test 1</small>Real incidents, in hindsight</h2><figure class="demo" data-demo="fieldCases"></figure>
        <div class="prose" style="max-width:760px"><p><strong>What the misses have in common.</strong> Version 1.0 governed the flow of changes and said nothing about the standing state of a system. Most of the money lost, and most of the outages, came from things nobody was changing through a pipeline: keys and who holds them, configuration and content pushed outside the code path, commands typed by operators, old systems and old data, dependencies written by strangers, and warnings nobody was obliged to act on.</p>
        <p><strong>What held.</strong> Staged, capped, pausable release was the one rule that repeatedly would have helped. Least access for agents was strong in three AI-era cases. A test that tries to read another user's record would have caught the one classic application flaw in the set.</p>
        <p><strong>What never mattered.</strong> In these incidents, "one number per bet", "a user every week" and "a named person" never prevented anything. They may still be right; these cases could not show it.</p></div></section>
      <section class="block"><h2><small>Test 2</small>Six successful projects, audited against the rules</h2>
        <div class="tablewrap"><table class="plan audit"><tr><th>Version 1.0 rule</th>${AUDIT_P.map(p => `<th>${esc(p)}</th>`).join('')}</tr>${AUDIT.map(r => `<tr><td><b>${esc(r[0])}</b></td>${[...r[1]].map(cell).join('')}</tr>`).join('')}</table></div>
        <div class="prose" style="max-width:760px"><p>From public evidence only; "unknown" means it could not be seen from outside. Cal.com is judged on its public repository up to April 2026.</p>
        <p>These projects ship things other people run and cannot recall, which version 1.0 never considered. None of the six approves and locks tests before building. All of them have what that rule was reaching for: proof that does not come only from the builder. None lets an agent merge alone. Several do things the standard did not ask for and should: a compatibility promise, a private channel for vulnerability reports, continuous fuzzing, and audits tied to a frozen version.</p></div></section>
      <section class="block"><h2><small>Test 3</small>Nine settings it was not written for</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Setting</th><th>Adoptable?</th><th>Biggest misfit</th></tr>${CONTEXTS.map(c => `<tr><td><b>${esc(c[0])}</b></td><td>${esc(c[1])}</td><td>${esc(c[2])}</td></tr>`).join('')}</table></div>
        <p class="src" style="max-width:760px">Desk reviews by reviewers playing an experienced practitioner in each setting, checked against the published regulations and store policies where they apply. No real team was consulted.</p></section>
      <section class="block"><h2><small>Test 4</small>A live experiment: the same feature, built ${esc(String(L.builds || ''))} times</h2>${L.html || ''}</section>
      <section class="block"><h2><small>The result</small>What changed in version 2</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Change</th><th>The evidence for it</th></tr>${CHANGES.map(c => `<tr><td><b>${esc(c[0])}</b></td><td>${esc(c[1])}</td></tr>`).join('')}</table></div>
        <a class="next" href="#method"><span class="eyebrow">Part 2 of the standard</span><b>Read Tandem, version 2.1</b><span>Twenty-one core rules, four defaults, six profiles and the watch.</span></a></section>
      <section class="block" style="max-width:760px"><h2><small>Honest limits</small>What these tests can and cannot show</h2><div class="prose">
        <ul><li><strong>Hindsight flatters and punishes.</strong> Judging whether a rule "would have" stopped a past incident is an opinion. The reviewers were told to be sceptical, and the cases were chosen partly because they looked hard for the standard.</li>
        <li><strong>The tests were run by AI agents,</strong> not by engineers who lived through these events. Facts were checked against public sources, and items that could not be confirmed were flagged; several primary documents could not be opened.</li>
        <li><strong>Version 2 has not been tested.</strong> It was written from these findings. Whether it would do better on a fresh set of cases is unknown.</li>
        <li><strong>No real team has used either version.</strong> Whether the method helps people ship a product is still an open question.</li>
        <li><strong>The live experiment is small:</strong> one feature, one kind of task, one family of models, and the "person" steps were played by an AI.</li></ul></div></section>
      <nav class="pager"><a href="#method">← The method</a><a href="#path">The core path →</a></nav></div>`;
    } };
})();
