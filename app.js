// Shell: routing, rendering, progress, sync and the tutor.
(function () {
  const { overview, stages } = window.PATH, DEMOS = window.PATH_DEMOS, LABS = window.PATH_LABS || {}, VIS = window.PATH_VIS || {};
  const FLAWS = window.PATH_FLAWS || {};
  const MODES = { coach: ['Coach', 'AI asks, you answer'], spar: ['Sparring partner', 'you build, AI critiques'], build: ['Builder', 'AI builds from your spec, you verify'], adversary: ['Adversary', 'AI sets the trap, you find it'] };
  const KEY = 'engineer-route.v1';
  const state = { v: 1, done: {}, quiz: {}, skill: {} };
  const $ = (s, r = document) => r.querySelector(s);
  // Diagrams are styled by the stylesheet. Copy the essentials onto the elements too, so they
  // stay legible where the stylesheet is dropped (reader modes, copy and paste, feed readers).
  const rgb = c => { const m = (c || '').match(/-?[\d.]+/g); if (!m) return null; const v = m.slice(0, 3).map(Number); return /^color\(/.test(c) ? v.map(x => x * 255) : v; };
  const grey = c => { const v = rgb(c); return !v || Math.max(...v) - Math.min(...v) < 30; };
  function hardenSvg(svg) {
    const els = [...svg.querySelectorAll('rect,circle,ellipse,path,line,polyline,polygon,text')];
    const want = els.map(n => {
      const cs = getComputedStyle(n), text = n.tagName === 'text', o = {};
      if (text) { o.fill = grey(cs.fill) ? 'currentColor' : cs.fill; o['font-size'] = cs.fontSize; }
      else {
        const noStroke = cs.stroke === 'none';
        o.fill = cs.fill === 'none' ? 'none' : grey(cs.fill) ? (noStroke ? 'currentColor' : 'none') : cs.fill;
        o.stroke = noStroke ? 'none' : grey(cs.stroke) ? 'currentColor' : cs.stroke;
        o['stroke-width'] = cs.strokeWidth;
      }
      return [cs.fill, cs.stroke, o];
    });
    els.forEach((n, k) => { const o = want[k][2]; for (const a in o) if (!n.hasAttribute(a)) { n.setAttribute(a, o[a]); n.dataset.h = (n.dataset.h || '') + a + ' '; } if (n.tagName === 'text') n.style.fontSize = o['font-size']; });
    // An attribute must never change what the stylesheet draws: undo any that did.
    els.forEach((n, k) => { if (!n.dataset.h) return; const cs = getComputedStyle(n); if (cs.fill !== want[k][0] || cs.stroke !== want[k][1]) n.dataset.h.trim().split(' ').forEach(a => { if (a !== 'font-size') n.removeAttribute(a); }); });
  }
  let hardenT = 0;
  function harden(root) { try { root.querySelectorAll('svg').forEach(hardenSvg); } catch (e) { /* cosmetic only */ } }
  if (window.MutationObserver) new MutationObserver(() => { clearTimeout(hardenT); hardenT = setTimeout(() => harden(document.getElementById('view')), 120); }).observe(document.documentElement, { childList: true, subtree: true });

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let cleanups = [], remoteDoc = null, saveTimer = null, current = null, tutorSend = null, pendingJump = null;

  // ---------------------------------------------------------------- state
  function merge(s) {
    if (!s || typeof s !== 'object') return;
    ['done', 'quiz', 'skill'].forEach(k => { if (s[k] && typeof s[k] === 'object') Object.assign(state[k], s[k]); });
  }
  function loadLocal() { try { merge(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* storage unavailable */ } }
  function setSync(t) { const el = $('#sync'); if (el) el.textContent = t; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      if (!remoteDoc) return;
      try { await remoteDoc.set({ v: 1, done: state.done, quiz: state.quiz, skill: state.skill }); setSync('Progress saved to your account'); }
      catch (e) { setSync('Saved in this browser only'); }
    }, 900);
  }
  async function initRemote() {
    if (!window.claude || !window.claude.use) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const id = await user.id(); if (!id) return;
      const doc = db.doc('data/users/' + id + '/progress');
      const snap = await doc.get();
      if (snap.exists) { merge(snap.data()); route(true); }
      remoteDoc = doc; setSync('Progress syncs to your account');
    } catch (e) { /* stay local */ }
  }

  // ------------------------------------------------------------- progress
  const key = (st, id) => st.id + '/' + id;
  const stageProgress = st => { const d = st.checklist.filter(c => state.done[key(st, c[0])]).length; return [d, st.checklist.length]; };
  function paintRail() {
    let D = 0, T = 0;
    stages.forEach((st, i) => {
      const [d, t] = stageProgress(st); D += d; T += t;
      const a = $(`.stop[data-id="${st.id}"]`); if (!a) return;
      const r = $('.roundel', a); r.style.setProperty('--p', Math.round(d / t * 100)); r.classList.toggle('full', d === t);
      $('small', a).textContent = `${d} of ${t} done`;
      a.toggleAttribute('aria-current', false); if (current === st.id) a.setAttribute('aria-current', 'page');
    });
    const h = $('.stop[data-id="map"]'); if (h) { h.removeAttribute('aria-current'); if (current === 'map') h.setAttribute('aria-current', 'page'); }
    $('#overall-bar').style.width = (T ? D / T * 100 : 0) + '%';
    $('#overall-text').textContent = `${D} of ${T} skills checked off`;
    const labKeys = Object.keys(LABS), labsDone = labKeys.filter(k => state.done['lab/' + k]).length;
    $('#labs-text').textContent = `${labsDone} of ${labKeys.length} AI labs done`;
  }
  function buildRail() {
    $('#stops').innerHTML = `<li><a class="stop" data-id="map" href="#map" style="--line:var(--l-start)"><span class="roundel"><b>◎</b></span><span class="t"><b>Route map</b><small>start here</small></span></a></li>` +
      stages.map((st, i) => `<li><a class="stop" data-id="${st.id}" href="#${st.id}" style="--line:var(--l-${st.line})" title="Stop ${i}: ${esc(st.title)}"><span class="roundel"><b>${i}</b></span><span class="t"><b>${esc(st.title)}</b><small></small></span></a></li>`).join('');
  }

  // ------------------------------------------------------------- overview
  function routeMapSvg() {
    const n = stages.length, perRow = Math.ceil(n / 2), W = 900, gap = (W - 140) / (perRow - 1);
    // first row runs left to right, second row comes back right to left under it
    const pos = stages.map((_, i) => i < perRow ? [70 + i * gap, 70] : [W - 70 - (i - perRow) * gap, 210]);
    let h = '';
    for (let i = 0; i < n - 1; i++) {
      const [x1, y1] = pos[i], [x2, y2] = pos[i + 1], c = `var(--l-${stages[i + 1].line})`;
      h += y1 === y2 ? `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`
        : `<path d="M${x1} ${y1} C ${x1 + 90} ${y1}, ${x2 + 90} ${y2}, ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`;
    }
    stages.forEach((st, i) => {
      const [x, y] = pos[i], [d, t] = stageProgress(st), full = d === t;
      h += `<a href="#${st.id}" aria-label="Stop ${i}: ${esc(st.title)}, ${d} of ${t} done"><circle cx="${x}" cy="${y}" r="17" fill="${full ? `var(--l-${st.line})` : 'var(--surface)'}" stroke="var(--l-${st.line})" stroke-width="5"/>
        <text class="code" x="${x}" y="${y + 4}" text-anchor="middle" ${full ? 'style="fill:var(--surface)"' : ''}>${i}</text>
        <text x="${x}" y="${y + 42}" text-anchor="middle" font-size="13.5" font-weight="600">${esc(st.short)}</text>
        <text x="${x}" y="${y + 59}" text-anchor="middle" font-size="11" style="fill:var(--muted)">${esc(st.time.split(',')[0])}</text></a>`;
    });
    return `<svg viewBox="0 0 ${W} 290" role="img" aria-label="Route map with ${n} stops from learning how to learn to the capstone">${h}</svg>`;
  }
  function nextStep() {
    for (let i = 0; i < stages.length; i++) {
      const st = stages[i], todo = st.checklist.find(c => !state.done[key(st, c[0])]);
      if (todo) return { st, i, todo: todo[1], started: stages.some(x => stageProgress(x)[0] > 0) };
    }
    return null;
  }
  function renderGlossary() {
    const G = window.PATH_GLOSSARY || [];
    return `<div class="col" style="--line:var(--signal)"><header class="st-head"><div class="meta"><span class="pill solid">Reference</span><span class="pill">${G.length} terms</span></div>
      <h1>Glossary</h1><p class="lede">The words this route uses, in plain language, with the stop where each is taught.</p>
      <div class="ctl"><label for="gl-q">Filter <input type="text" id="gl-q" placeholder="type a word" autocomplete="off"></label></div></header>
      <dl class="gloss">${G.map(g => { const st = stages.find(x => x.id === g[2]); return `<div data-t="${esc((g[0] + ' ' + g[1]).toLowerCase())}"><dt>${esc(g[0])}</dt><dd>${esc(g[1])} ${st ? `<a href="#${st.id}">Stop ${stages.indexOf(st)}</a>` : ''}</dd></div>`; }).join('')}</dl>
      <nav class="pager"><a href="#map">← Route map</a></nav></div>`;
  }
  function renderOverview() {
    const o = overview, nx = nextStep();
    return `<div class="col wide" style="--line:var(--signal)">
      <header class="hero"><span class="eyebrow">A learning route for software engineers · researched December 2026</span>
        <h1>AI writes the code. <em>You</em> answer for it.</h1>
        <p class="lede">Agents made producing code cheap. The market now pays for what surrounds the code: knowing how software works, checking that it is right, keeping it secure, and deciding what is worth building. This route takes you through those skills in order: ${stages.length} stops, ${stages.reduce((a, x) => a + x.lessons.length, 0)} lessons, and a hands-on AI lab in every one. Plan on roughly 14 to 19 months at 15 to 20 hours a week.</p></header>
      <div class="routemap">${routeMapSvg()}</div>
      ${nx ? `<a class="next" href="#${nx.st.id}"><span class="eyebrow">${nx.started ? 'Continue where you left off' : 'Your first step'}</span><b>Stop ${nx.i} · ${esc(nx.st.title)}</b><span>Next skill: ${esc(nx.todo)}</span></a>` : '<div class="next"><span class="eyebrow">Route complete</span><b>Every skill is checked off.</b><span>Keep the weekly cadence from the last stop.</span></div>'}
      <section class="block"><h2><small>The new cycle</small>Where the human is needed, and where not</h2><figure class="demo" data-demo="aiCycle"></figure></section>
      <section class="block"><h2><small>See it first</small>How a product gets built now</h2><figure class="demo" data-demo="journey"></figure></section>
      <section class="block" style="max-width:760px"><h2><small>Start here</small>How to use this guide</h2>
        <ol class="rules">${o.start.map(s => `<li><div><b>${s[0]}.</b> ${s[1]}</div></li>`).join('')}</ol></section>
      <section class="block" style="max-width:760px"><h2><small>Looking for something?</small>Find a lesson</h2>
        <div class="ctl"><label for="find-q" style="flex:1">Search ${stages.reduce((a, x) => a + x.lessons.length, 0)} lessons <input type="text" id="find-q" placeholder="for example: index, prompt injection, retention" autocomplete="off" style="flex:1;min-width:0"></label></div>
        <ul class="res" id="find-out" aria-live="polite"></ul></section>
      <section class="block"><h2><small>AI in every lesson</small>Four ways to work with it</h2>
        <p style="max-width:760px">You use AI at every stop, from the first day. What changes is who does the thinking. Each lab is marked with one of four modes, and the route moves from mostly Coach at the start to mostly Builder at the end.</p>
        <div class="cards">${o.modes.map(m => `<div class="fact"><span class="eyebrow">${m[2]}</span><span class="n" style="font-size:26px">${m[1]}</span><p>${m[3]}</p></div>`).join('')}</div></section>
      <section class="block"><h2><small>Then and now</small>How the daily work changed</h2>
        <div class="tablewrap"><table class="plan"><tr><th></th><th>The older way</th><th>How it is done now</th></tr>
        ${o.shift.map(r => `<tr><td><b>${r[0]}</b></td><td style="color:var(--muted)">${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div>
        <p class="src" style="max-width:760px">The left column still matters as a foundation: you can't review what you could never have written. The route teaches both, in the order that makes the right column safe.</p></section>
      <section class="block"><h2><small>Why the route exists</small>What changed in the market</h2>
        <div class="cards">${o.facts.map(f => `<div class="fact"><span class="n">${f[0]}</span><p>${f[1]}</p><small>${f[2]}</small></div>`).join('')}</div>
        <div class="prose" style="max-width:760px">${o.marketNote}</div></section>
      <section class="block" style="max-width:760px"><h2><small>What to aim at</small>Skills, ranked by how much they now set you apart</h2>
        <ol class="rules">${o.skills.map(s => `<li><div><b>${s[0]}.</b> ${s[1]}</div></li>`).join('')}</ol>
        <p class="src">This ranking is an inference from the evidence above, not a survey result.</p></section>
      <section class="block" style="max-width:760px"><h2><small>How to travel</small>Six rules for learning with AI</h2>
        <p>One principle runs through the whole route: <strong>hand over more as your ability to check the result grows.</strong> AI is always on. In early stops it coaches and tests you; in later stops agents do most of the building while you specify, review and verify.</p>
        <ol class="rules">${o.rules.map(s => `<li><div><b>${s[0]}</b> ${s[1]}</div></li>`).join('')}</ol></section>
      <section class="block"><h2><small>Find your stop</small>Rate yourself, unaided</h2><figure class="demo" data-demo="radar"></figure></section>
      <section class="block"><h2><small>Your pace</small>Plan the rest of the route</h2><figure class="demo" data-demo="planner"></figure></section>
      <section class="block"><h2><small>Timetable</small>The route at a glance</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Stop</th><th>Time</th><th>How to use AI here</th><th>You leave when</th></tr>
        ${stages.map((st, i) => `<tr><td><a href="#${st.id}"><b>${i} · ${esc(st.title)}</b></a></td><td class="num">${esc(st.time)}</td><td>${esc(st.ai)}</td><td>${esc(st.exit)}</td></tr>`).join('')}</table></div>
        <p class="src">Durations are estimates scaled from established self-study curricula (OSSU, Teach Yourself CS). Stops overlap in practice: security and product habits start early and deepen later.</p></section>
      <section class="block" style="max-width:760px"><h2><small>A normal week</small>What 15 hours on the route looks like</h2>
        <div class="tablewrap"><table class="plan"><tr><th>Block</th><th>Hours</th><th>What you do</th></tr>
        <tr><td>Lessons and demos</td><td class="num">3</td><td>Read two or three lessons. Play with each demo until you can predict what it will do.</td></tr>
        <tr><td>AI labs</td><td class="num">4</td><td>One lab per lesson, with your assistant or coding agent. Run the check at the end of each.</td></tr>
        <tr><td>Milestone project</td><td class="num">5</td><td>Build the stop's project. This is where most of the learning happens.</td></tr>
        <tr><td>Unaided block</td><td class="num">2</td><td>Assistant closed. Rebuild something from earlier in the week, or debug by hand.</td></tr>
        <tr><td>Review and write</td><td class="num">1</td><td>Spaced self-quiz on older material, update your wrong log, write one short note in public.</td></tr></table></div>
        <p class="src">Stuck on a word? The <a href="#glossary">glossary</a> explains the route's key terms in plain language.</p></section>
      <section class="block" style="max-width:760px"><h2><small>Honest limits</small>What the evidence can't tell you yet</h2><div class="prose">${o.limits}</div></section>
    </div>`;
  }

  // -------------------------------------------------------------- station
  function renderStage(st) {
    const i = stages.indexOf(st), prev = stages[i - 1], next = stages[i + 1];
    return `<div class="col" style="--line:var(--l-${st.line})">
      <header class="st-head"><div class="meta"><span class="pill solid">Stop ${i}</span><span class="pill">${esc(st.lineName)}</span><span class="pill">${esc(st.time)}</span></div>
        <h1>${esc(st.title)}</h1><p class="lede">${esc(st.tagline)}</p>
        <nav class="toc" aria-label="On this stop">${st.lessons.map((l, k) => `<a href="#" data-jump="l-${l.id}">${k + 1}. ${esc(l.title)}</a>`).join('')}</nav></header>
      <section class="block"><h2><small>Why this stop</small>Why it matters now</h2><div class="prose">${st.why}</div></section>
      ${st.lessons.map((l, k) => `<article class="lesson" id="l-${l.id}"><h3><span>${i}.${k + 1}</span>${esc(l.title)}</h3><div class="prose">${l.body}</div>${l.demo ? `<figure class="demo" data-demo="${l.demo}"></figure>` : ''}${VIS[st.id + '/' + l.id] ? `<figure class="demo" data-demo="${VIS[st.id + '/' + l.id]}" data-key="${st.id}/${l.id}"></figure>` : ''}${(l.more || []).map(m => `<figure class="demo" data-demo="${m[0]}" data-key="${m[1]}"></figure>`).join('')}${FLAWS[st.id + '/' + l.id] ? `<figure class="demo" data-demo="flaw" data-key="${st.id}/${l.id}"></figure>` : ''}${renderLab(st, l)}</article>`).join('')}
      <aside class="callout"><h3>Using AI at this stop: ${esc(st.ai)}</h3><div class="cols"><div class="do"><h4>Do</h4><ul>${st.aiDo.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="dont"><h4>Avoid</h4><ul>${st.aiDont.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div></aside>
      <section class="project"><span class="eyebrow">Milestone project</span><h3>${esc(st.project.title)}</h3><p>${esc(st.project.brief)}</p><ul>${st.project.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p><b>Exit check, unaided:</b> ${esc(st.exit)}</p></section>
      <section class="block"><h2><small>Track it</small>Can you do this without an assistant?</h2><ul class="checks">${st.checklist.map(c => `<li><label><input type="checkbox" id="ck-${st.id}-${c[0]}" data-ck="${key(st, c[0])}" ${state.done[key(st, c[0])] ? 'checked' : ''}><span>${esc(c[1])}</span></label></li>`).join('')}</ul></section>
      <section class="block"><h2><small>Retrieve it</small>Self-check</h2><div class="quiz">${st.quiz.map(q => renderQ(st, q)).join('')}</div></section>
      <section class="tutor" hidden><h3>Ask the tutor about this stop</h3><p class="src">Answers come from Claude and follow the attempt-first rule: expect a question back before an answer.</p><div class="log" aria-live="polite"></div>
        <div class="ctl"><button class="btn" data-ask="Quiz me on this stop. Ask one question at a time and wait for my answer.">Quiz me</button><button class="btn" data-ask="Give me one practice exercise for this stop that I should solve without AI. Do not include the solution.">Give me an exercise</button><button class="btn" data-ask="Show me a short, flawed piece of AI-written code or design related to this stop and ask me to find the flaw. Do not reveal it yet.">Find the flaw</button></div>
        <form><label for="tutor-q" class="src" style="flex-basis:100%">Your question or answer</label><textarea id="tutor-q" placeholder="Explain what you tried, or answer the tutor's question"></textarea><button class="btn primary">Send</button></form></section>
      <section class="block"><h2><small>Go deeper</small>Resources</h2><ul class="res">${st.resources.map(r => `<li><div><a href="${esc(r[2])}"><b>${esc(r[0])}</b></a><span class="tag">${esc(r[4])}</span></div><span>${esc(r[1])}. ${esc(r[3])}</span></li>`).join('')}</ul></section>
      <nav class="pager">${prev ? `<a href="#${prev.id}">← ${i - 1} · ${esc(prev.title)}</a>` : '<a href="#map">← Route map</a>'}${next ? `<a href="#${next.id}">${i + 1} · ${esc(next.title)} →</a>` : '<a href="#map">Back to the route map →</a>'}</nav>
    </div>`;
  }
  function renderLab(st, l) {
    const lab = LABS[st.id + '/' + l.id]; if (!lab) return '';
    const m = MODES[lab.mode] || MODES.coach;
    return `<section class="ailab" data-mode="${lab.mode}"><div class="lab-top"><span class="pill solid">AI lab</span><span class="lab-mode"><b>${m[0]}</b> · ${m[1]}</span></div>
      <h4>${esc(lab.title)}</h4><ol>${lab.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      ${lab.prompt.split('\n---\n').map((pr, k, all) => `<div class="prompt"><div class="prompt-bar"><span>${all.length > 1 ? (k === 0 ? 'First prompt' : 'Then, as a separate message') : 'Prompt to adapt'}</span><button class="btn copy" data-copy>Copy</button></div><pre>${esc(pr)}</pre></div>`).join('')}
      <p class="verify"><b>You verify:</b> ${esc(lab.check)}</p>
      <div class="ctl"><label class="labdone"><input type="checkbox" id="lab-${st.id}-${l.id}" data-ck="lab/${st.id}/${l.id}" ${state.done['lab/' + st.id + '/' + l.id] ? 'checked' : ''}> I did this lab and ran the check</label>
      <button class="btn" data-labtutor="${st.id}/${l.id}" hidden>Walk me through this lab</button></div></section>`;
  }
  function renderQ(st, q) {
    const got = state.quiz[key(st, q.id)], answered = got !== undefined;
    // stable shuffle per question, so the right answer is not always in the same place
    let seed = [...key(st, q.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const order = q.opts.map((_, k) => k);
    for (let k = order.length - 1; k > 0; k--) { seed = (seed * 1664525 + 1013904223) >>> 0; const j = seed % (k + 1); [order[k], order[j]] = [order[j], order[k]]; }
    return `<div class="q" data-q="${key(st, q.id)}"><p class="qq">${esc(q.q)}</p><div class="opts">${order.map(k => `<button data-opt="${k}" class="${answered && k === q.a ? 'right' : answered && k === got ? 'wrong' : ''}">${esc(q.opts[k])}</button>`).join('')}</div>${answered ? `<p class="why"><b>${got === q.a ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}</p>` : ''}</div>`;
  }

  // ---------------------------------------------------------------- tutor
  async function initTutor(st) {
    const box = $('.tutor'); if (!box || !window.claude || !window.claude.use) return;
    let sample; try { sample = await window.claude.use('sample'); } catch (e) { return; }
    if (!sample || current !== st.id) return;
    box.hidden = false;
    document.querySelectorAll('[data-labtutor]').forEach(b => { b.hidden = false; });
    const log = $('.log', box), ta = $('textarea', box), msgs = []; let busy = false, ctl = null;
    cleanups.push(() => ctl && ctl.abort());
    const add = (role, text) => { const d = document.createElement('div'); d.className = 'msg ' + (role === 'user' ? 'u' : 'a'); d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    const sys = `You are a tutor inside a learning guide for software engineers in the AI era. Current stop: "${st.title}". Topics covered: ${st.lessons.map(l => l.title).join('; ')}. Teach for skill formation: if the learner has not shown an attempt, ask what they tried or ask them to predict first; give one hint at a time before any full answer; never write complete solutions to exercises; when they answer a quiz question, say whether it is right and why. Be concrete and brief, under 180 words. Plain text only, no Markdown symbols.`;
    async function send(text) {
      if (busy || !text.trim()) return; busy = true;
      add('user', text); msgs.push({ role: 'user', content: text });
      const out = add('assistant', 'Thinking…'); ctl = new AbortController();
      try {
        const input = msgs.map((m, k) => k === 0 ? { role: m.role, content: sys + '\n\nLearner: ' + m.content } : m);
        const r = await sample(input, { cache: false, signal: ctl.signal, onText: ({ text }) => { out.textContent = text; log.scrollTop = log.scrollHeight; } });
        out.textContent = r.text; msgs.push({ role: 'assistant', content: r.text });
      } catch (e) {
        msgs.pop();
        if (e && e.code === 'not_granted') { box.hidden = true; }
        else out.textContent = e && e.code === 'rate_limited' ? 'The tutor is rate limited right now. Try again in a minute.' : 'The tutor could not answer. Try again.';
      }
      busy = false;
    }
    tutorSend = k => {
      const lab = LABS[k]; if (!lab) return;
      box.scrollIntoView({ block: 'center' });
      send(`I want to do the AI lab "${lab.title}" (${(MODES[lab.mode] || MODES.coach)[0]} mode). Its steps: ${lab.steps.join(' ')} I verify by: ${lab.check} Walk me through it one step at a time. Start by asking what I have ready, and do not do the work for me.`);
    };
    cleanups.push(() => { tutorSend = null; });
    box.addEventListener('click', e => { const q = e.target.dataset && e.target.dataset.ask; if (q) send(q); });
    $('form', box).addEventListener('submit', e => { e.preventDefault(); const v = ta.value; ta.value = ''; send(v); });
  }

  // --------------------------------------------------------------- router
  function route(keepScroll) {
    const id = (location.hash || '').slice(1), st = stages.find(s => s.id === id);
    cleanups.forEach(f => { try { f(); } catch (e) { /* ignore */ } }); cleanups = [];
    current = st ? st.id : 'map';
    const main = $('#view');
    if (!st && id === 'glossary') current = 'glossary';
    main.innerHTML = st ? renderStage(st) : current === 'glossary' ? renderGlossary() : renderOverview();
    document.title = st ? st.title + ' · The engineer\'s route' : 'The engineer\'s route';
    main.querySelectorAll('[data-demo]').forEach(el => {
      const fn = DEMOS[el.dataset.demo]; if (!fn) { el.remove(); return; }
      try {
        const c = fn(el, { state, save, stages, progress: stageProgress, axes: stages.slice(1, -1).map(s => ({ id: s.id, label: s.title, short: s.short })) });
        if (typeof c === 'function') cleanups.push(c);
      } catch (e) { el.remove(); }
    });
    harden(main);
    paintRail();
    if (!keepScroll) window.scrollTo(0, 0);
    if (pendingJump) { const t = document.getElementById(pendingJump); pendingJump = null; if (t) t.scrollIntoView(); }
    const cur = $('.stop[aria-current]'); if (cur && cur.scrollIntoView && innerWidth <= 880) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    if (st) initTutor(st);
  }

  document.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.ck; if (!k) return;
    state.done[k] = e.target.checked; save(); paintRail();
  });
  document.addEventListener('click', e => {
    const j = e.target.closest('[data-jump]');
    if (j) { e.preventDefault(); const t = document.getElementById(j.dataset.jump); if (t) t.scrollIntoView(); return; }
    const go = e.target.closest('[data-goto]');
    if (go) pendingJump = go.dataset.goto;
    const lt = e.target.closest('[data-labtutor]');
    if (lt) { if (tutorSend) tutorSend(lt.dataset.labtutor); return; }
    const cp = e.target.closest('[data-copy]');
    if (cp) {
      const txt = cp.closest('.prompt').querySelector('pre').textContent;
      const done = ok => { cp.textContent = ok ? 'Copied' : 'Select and copy'; setTimeout(() => { cp.textContent = 'Copy'; }, 1600); };
      try { navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); } catch (err) { done(false); }
      return;
    }
    const o = e.target.closest('.q [data-opt]'); if (!o) return;
    const box = o.closest('.q'), k = box.dataset.q; if (state.quiz[k] !== undefined) return;
    state.quiz[k] = +o.dataset.opt; save();
    const st = stages.find(s => k.startsWith(s.id + '/')), q = st.quiz.find(x => key(st, x.id) === k);
    box.outerHTML = renderQ(st, q);
  });
  let INDEX = null;
  document.addEventListener('input', e => {
    if (e.target.id !== 'find-q') return;
    INDEX = INDEX || stages.flatMap((st, i) => st.lessons.map((l, k) => ({ st, i, l, k, text: (l.title + ' ' + l.body.replace(/<[^>]+>/g, ' ') + ' ' + ((LABS[st.id + '/' + l.id] || {}).title || '')).toLowerCase() })));
    const q = e.target.value.trim().toLowerCase(), out = $('#find-out');
    if (q.length < 2) { out.innerHTML = ''; return; }
    const hits = INDEX.filter(x => x.text.includes(q)).sort((a, b) => (b.l.title.toLowerCase().includes(q) ? 1 : 0) - (a.l.title.toLowerCase().includes(q) ? 1 : 0)).slice(0, 10);
    out.innerHTML = hits.length ? hits.map(x => `<li><div><a href="#${x.st.id}" data-goto="l-${x.l.id}"><b>${esc(x.l.title)}</b></a></div><span>Stop ${x.i} · ${esc(x.st.title)} · lesson ${x.k + 1}</span></li>`).join('') : '<li><span>No lesson mentions that. Try the <a href="#glossary">glossary</a>.</span></li>';
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'gl-q') return;
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.gloss > div').forEach(d => { d.hidden = !!q && !d.dataset.t.includes(q); });
  });
  window.addEventListener('hashchange', () => route(false));

  // Markdown export gets the checklist with the viewer's ticks.
  addEventListener('claude:export', e => {
    try { e.detail.setRows('.checks', stages.flatMap((st, i) => st.checklist.map(c => ({ Stop: i + ' · ' + st.title, Skill: c[1], Done: state.done[key(st, c[0])] ? 'yes' : 'no' })))); } catch (err) { /* optional */ }
  });

  function start(d) {
    loadLocal(); merge(d);
    buildRail(); route(true); initRemote();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => state);
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
