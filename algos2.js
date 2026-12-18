// More algorithm animations, with no code on screen: what each one does, what it costs,
// and when to choose it. Trie, union-find, topological sort, spanning tree, Bloom filter,
// consistent hashing, backtracking, edit distance, greedy scheduling, nearest neighbours,
// Merkle tree, and the chooser.
(function () {
  const D = window.PATH_DEMOS;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const box = (x, y, w, h, t, on, sub, cls) => `<rect class="box${on ? ' on' : ''}${cls ? ' ' + cls : ''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/><text text-anchor="middle" x="${x + w / 2}" y="${y + h / 2 + (sub ? -1 : 4)}">${esc(t)}</text>${sub ? `<text class="sub" text-anchor="middle" x="${x + w / 2}" y="${y + h / 2 + 12}">${esc(sub)}</text>` : ''}`;
  const ln = (x1, y1, x2, y2, on, cls) => `<line class="edge${on ? ' on' : ''}${cls ? ' ' + cls : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const node = (x, y, t, on, cls) => `<circle class="tn${on ? ' on' : ''}${cls ? ' ' + cls : ''}" cx="${x}" cy="${y}" r="14"/><text text-anchor="middle" x="${x}" y="${y + 4}">${esc(t)}</text>`;
  const PAL = ['var(--l-core)', 'var(--l-build)', 'var(--l-ai)', 'var(--l-product)', 'var(--l-cap)', 'var(--l-sec)'];
  const hash = (str, seed) => { let x = seed >>> 0; for (const c of String(str)) x = (Math.imul(x, 31) + c.charCodeAt(0)) >>> 0; return x; };

  // a step-through: o.frames() returns [{svg, t, m}]
  function stepper(el, o) {
    let F = o.frames(), i = 0, timer = null;
    el.innerHTML = `<div class="hd">${esc(o.hd)}</div>${o.top || ''}<div class="scroll"><svg class="dg" viewBox="0 0 ${o.vb[0]} ${o.vb[1]}" role="img" aria-label="${esc(o.label)}"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next step</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    const draw = () => { const f = F[i]; svg.innerHTML = f.svg; cap.innerHTML = `<b>${esc(f.t)}</b>${f.m || ''}`; out.textContent = `${i + 1} / ${F.length}`; el.querySelector('[data-a=prev]').disabled = i === 0; el.querySelector('[data-a=next]').disabled = i === F.length - 1; };
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); } if (a === 'next') { stop(); i = Math.min(F.length - 1, i + 1); }
      if (a === 'play') { if (timer) { stop(); return; } if (i >= F.length - 1) i = 0; ev.target.textContent = 'Pause'; timer = setInterval(() => { if (i >= F.length - 1) { stop(); return; } i++; draw(); }, o.ms || 1500); }
      draw(); });
    draw();
    return { stop, reset() { stop(); F = o.frames(); i = 0; draw(); } };
  }
  // lays out a tree by leaf order; kids(n) returns children
  function layout(root, kids) { const pos = new Map(); let leaf = 0; (function go(nd, d) { const ks = kids(nd); if (!ks.length) { pos.set(nd, [leaf++, d]); return; } ks.forEach(k => go(k, d + 1)); const xs = ks.map(k => pos.get(k)[0]); pos.set(nd, [(xs[0] + xs[xs.length - 1]) / 2, d]); })(root, 0); return { pos, leaves: leaf }; }

  // ---- trie -------------------------------------------------------------------
  D.trie = el => {
    let words = ['car', 'card', 'care', 'cat', 'do', 'dog', 'dot'], prefix = 'ca';
    el.innerHTML = `<div class="hd">Trie: words that share their beginnings</div><div class="scroll"><svg class="dg" viewBox="0 0 720 250" role="img" aria-label="A tree of letters where each path from the top spells a word"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><label>Type a prefix <input type="text" data-p value="ca" maxlength="6" style="width:110px"></label><label>Add a word <input type="text" data-w maxlength="6" placeholder="cart" style="width:110px"></label><button class="btn" data-a="add">Add</button><button class="btn" data-a="reset">Reset</button></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap');
    function draw() {
      const root = { ch: '', c: {}, end: false }; words.forEach(w => { let t = root; for (const ch of w) t = t.c[ch] = t.c[ch] || { ch, c: {}, end: false }; t.end = true; });
      const { pos, leaves } = layout(root, nd => Object.keys(nd.c).sort().map(k => nd.c[k]));
      const XY = nd => { const p = pos.get(nd); return [30 + (p[0] + 0.5) * (660 / leaves), 20 + p[1] * 36]; };
      const path = new Set([root]); let t = root, ok = 0; for (const ch of prefix) { if (!t.c[ch]) { t = null; break; } t = t.c[ch]; path.add(t); ok++; }
      const found = []; if (t) (function go(nd, sofar) { if (nd.end) found.push(sofar); Object.keys(nd.c).sort().forEach(k => go(nd.c[k], sofar + k)); })(t, prefix);
      const under = new Set(); if (t) (function go(nd) { under.add(nd); Object.values(nd.c).forEach(go); })(t);
      let lines = '', dots = ''; (function go(nd) { const [x, y] = XY(nd); Object.values(nd.c).forEach(k => { const [kx, ky] = XY(k); lines += ln(x, y + 14, kx, ky - 14, path.has(k)); go(k); }); dots += node(x, y, nd === root ? '·' : nd.ch, path.has(nd), (nd.end ? 'end' : '') + (under.has(nd) && !path.has(nd) ? ' und' : '')); })(root);
      svg.innerHTML = lines + dots;
      cap.innerHTML = !prefix ? '<b>Each path from the top spells a word</b>Thick rings mark where a word ends. "car", "card" and "care" share the nodes c, a, r, so the shared beginning is stored once.'
        : t ? `<b>"${esc(prefix)}" took ${ok} step${ok > 1 ? 's' : ''}: one per letter</b>Everything below that node starts with "${esc(prefix)}": ${found.slice(0, 8).map(esc).join(', ') || 'nothing'}. The number of steps depends on the length of what you typed, not on how many words are stored. With 300,000 product names it would still be ${ok}.`
          : `<b>No word starts with "${esc(prefix)}"</b>The walk stopped after ${ok} letter${ok === 1 ? '' : 's'}, at the first one with no branch. A miss is found just as fast as a hit.`;
    }
    el.querySelector('[data-p]').addEventListener('input', ev => { prefix = ev.target.value.toLowerCase().replace(/[^a-z]/g, ''); draw(); });
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'add') { const w = el.querySelector('[data-w]').value.toLowerCase().replace(/[^a-z]/g, '').slice(0, 6); if (w && !words.includes(w) && words.length < 12) { words.push(w); prefix = w; el.querySelector('[data-p]').value = w; } el.querySelector('[data-w]').value = ''; }
      if (a === 'reset') { words = ['car', 'card', 'care', 'cat', 'do', 'dog', 'dot']; prefix = ''; el.querySelector('[data-p]').value = ''; }
      draw(); });
    draw();
  };

  // ---- union-find -------------------------------------------------------------
  D.unionFind = el => {
    const N = 8; let par, timer = null;
    const init = () => { par = Array.from({ length: N }, (_, k) => k); };
    const root = (p, x) => { while (p[x] !== x) x = p[x]; return x; };
    el.innerHTML = `<div class="hd">Union-find: who belongs together?</div><div class="scroll"><svg class="dg" viewBox="0 0 720 220" role="img" aria-label="Eight items grouped into trees; each tree is one group"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><label>A <input type="number" data-x value="0" min="0" max="7" style="width:56px"></label><label>B <input type="number" data-y value="1" min="0" max="7" style="width:56px"></label>
      <button class="btn primary" data-a="union">Connect A and B</button><button class="btn" data-a="same">Same group?</button><button class="btn" data-a="demo">Play an example</button><button class="btn" data-a="reset">Reset</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    function draw(f) { const p = f.p, top = { id: -1 }, items = p.map((_, k) => ({ id: k }));
      const { pos, leaves } = layout(top, nd => items.filter(it => nd.id === -1 ? p[it.id] === it.id : p[it.id] === nd.id && it.id !== nd.id));
      const XY = it => { const q = pos.get(it); return [40 + (q[0] + 0.5) * (640 / leaves), 34 + (q[1] - 1) * 56]; };
      let o = '', k = ''; items.forEach(it => { const [x, y] = XY(it); if (p[it.id] !== it.id) { const [px, py] = XY(items[p[it.id]]); k += ln(x, y - 14, px, py + 14, f.hi.includes(it.id) && f.hi.includes(p[it.id])); } o += node(x, y, it.id, f.hi.includes(it.id), p[it.id] === it.id ? 'end' : ''); });
      svg.innerHTML = k + o; cap.innerHTML = `<b>${esc(f.t)}</b>${f.m || ''}`; out.textContent = `${p.filter((v, i) => v === i).length} group${p.filter((v, i) => v === i).length === 1 ? '' : 's'}`; }
    function run(F) { clearInterval(timer); let i = 0; draw(F[0]); if (F.length > 1) timer = setInterval(() => { i++; draw(F[i]); if (i >= F.length - 1) clearInterval(timer); }, 850); }
    const fr = (hi, t, m) => ({ p: par.slice(), hi, t, m });
    function find(x, F) { const path = [x]; let r = x; while (par[r] !== r) { r = par[r]; path.push(r); } F.push(fr(path, `Whose group is ${x} in? Follow the arrows up${path.length > 1 ? ': ' + path.join(' → ') : ''}`, `The item at the top, ${r}, is the name of the group.`));
      if (path.length > 2) { path.forEach(n => { par[n] = r; }); F.push(fr(path, 'Shortcut: point everything on that path straight at the top', 'This is path compression. The next question about any of these takes one step. It is what makes union-find almost O(1) per operation, however large the groups get.')); } return r; }
    function size(r) { return par.filter((_, k) => root(par, k) === r).length; }
    function union(a, b, F) { const ra = find(a, F), rb = find(b, F); if (ra === rb) { F.push(fr([a, b], `${a} and ${b} are already in the same group`, 'Nothing to do. In a network this link would be redundant; in Kruskal\'s algorithm it would create a loop and is skipped.')); return; }
      const [big, small] = size(ra) >= size(rb) ? [ra, rb] : [rb, ra]; par[small] = big; F.push(fr([small, big], `Merge: hang the smaller group under the larger`, `One arrow changes and ${size(big)} items now share a group. Always attaching small under large keeps the trees shallow.`)); }
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return; const x = Math.min(7, Math.max(0, +el.querySelector('[data-x]').value || 0)), y = Math.min(7, Math.max(0, +el.querySelector('[data-y]').value || 0)), F = [];
      if (a === 'union') union(x, y, F);
      if (a === 'same') { const rx = find(x, F), ry = find(y, F); F.push(fr([x, y, rx, ry], rx === ry ? `Yes: both lead to ${rx}` : `No: ${x} leads to ${rx}, ${y} leads to ${ry}`, 'Two finds and one comparison. No search through the connections is needed, which is the whole point.')); }
      if (a === 'demo') { init(); F.push(fr([], 'Eight accounts, no known links', 'Now links arrive one at a time: "0 and 1 share an email", "2 and 3 share a phone", and so on.')); [[0, 1], [2, 3], [4, 5], [1, 3], [6, 7], [5, 7], [0, 7]].forEach(q => union(q[0], q[1], F)); F.push(fr([], 'All eight turned out to be one cluster', 'Seven links, each handled in near-constant time. A graph search after every new link would have re-walked the whole network each time.')); }
      if (a === 'reset') { init(); F.push(fr([], 'Eight separate items', 'Every item starts as its own group of one.')); }
      if (F.length) run(F); });
    init(); draw(fr([], 'Eight separate items', 'Connect pairs and watch groups merge. Each group is a tree, and the item at the top (thick ring) stands for the whole group.'));
    return () => clearInterval(timer);
  };

  // ---- topological sort ---------------------------------------------------
  D.topo = el => {
    const P = { install: [70, 110], lint: [240, 34], test: [240, 110], build: [240, 186], image: [420, 186], deploy: [610, 110] };
    const E = [['install', 'lint'], ['install', 'test'], ['install', 'build'], ['build', 'image'], ['lint', 'deploy'], ['test', 'deploy'], ['image', 'deploy']];
    return stepper(el, { hd: 'Topological sort: an order that respects every dependency', vb: [720, 240], label: 'Six pipeline jobs with arrows showing which must finish before which', ms: 2200, frames() {
      const indeg = {}, done = [], F = []; Object.keys(P).forEach(k => { indeg[k] = E.filter(x => x[1] === k).length; });
      const pic = (cur, t, m) => { let o = `<defs><marker id="tpa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="mk" d="M0 0L10 5L0 10z"/></marker></defs>`;
        E.forEach(([a, b]) => { const gone = done.includes(a); o += `<line class="edge${a === cur ? ' on' : ''}${gone && a !== cur ? ' faded' : ''}" x1="${P[a][0] + 50}" y1="${P[a][1]}" x2="${P[b][0] - 57}" y2="${P[b][1]}" marker-end="url(#tpa)"/>`; });
        Object.keys(P).forEach(k => { o += box(P[k][0] - 50, P[k][1] - 21, 100, 42, k, k === cur, done.includes(k) ? 'done: #' + (done.indexOf(k) + 1) : 'waiting on ' + indeg[k], done.includes(k) && k !== cur ? 'dim' : ''); });
        F.push({ svg: o, t, m }); };
      pic(null, 'Six jobs, seven "must come before" arrows', 'Each box shows how many unfinished jobs it is still waiting on. Anything waiting on 0 is free to run.');
      const ready = Object.keys(P).filter(k => indeg[k] === 0);
      while (ready.length) { const k = ready.shift(); done.push(k); const freed = []; E.forEach(([a, b]) => { if (a === k) { indeg[b]--; if (indeg[b] === 0) { ready.push(b); freed.push(b); } } });
        pic(k, `Run "${k}": it was waiting on nothing`, `Cross off its outgoing arrows. ${freed.length ? 'That frees ' + freed.join(' and ') + '.' : 'Nothing new is freed yet.'}${ready.length > 1 ? ' ' + ready.join(', ') + ' are all free now, so a pipeline can run them in parallel.' : ''}`); }
      pic(null, 'Order: ' + done.join(' → '), 'Every job ran after everything it depends on. If some jobs had been left waiting forever, the arrows contain a loop, and that is exactly how build tools report "circular dependency". Cost: each job and each arrow is touched once, O(V + E).');
      return F; } }).stop;
  };

  // ---- minimum spanning tree (Kruskal) ----------------------------------------
  D.mst = el => {
    const P = { A: [80, 60], B: [260, 34], C: [450, 60], D: [120, 190], E: [320, 170], F: [520, 196], G: [640, 100] };
    const E = [['A', 'B', 4], ['A', 'D', 3], ['B', 'C', 6], ['B', 'E', 2], ['D', 'E', 5], ['C', 'E', 4], ['C', 'G', 3], ['E', 'F', 7], ['F', 'G', 2], ['C', 'F', 5]];
    return stepper(el, { hd: 'Minimum spanning tree: connect everything for the least cost', vb: [720, 230], label: 'Seven sites and the cost of each possible cable between them', ms: 1900, frames() {
      const grp = {}, kept = [], skipped = [], F = []; Object.keys(P).forEach(k => { grp[k] = k; }); let total = 0;
      const pic = (cur, t, m) => { let o = ''; E.forEach(e => { const key = e[0] + e[1], k = kept.includes(key), s = skipped.includes(key); o += `<line class="edge${k ? ' on' : ''}${s ? ' faded' : ''}${cur === key && !k ? ' try' : ''}" x1="${P[e[0]][0]}" y1="${P[e[0]][1]}" x2="${P[e[1]][0]}" y2="${P[e[1]][1]}"/><text class="elabel${k ? ' on' : ''}" text-anchor="middle" x="${(P[e[0]][0] + P[e[1]][0]) / 2 + 9}" y="${(P[e[0]][1] + P[e[1]][1]) / 2 - 6}">${e[2]}</text>`; });
        const gs = [...new Set(Object.values(grp))]; Object.keys(P).forEach(k => { o += `<circle class="tn" style="fill:color-mix(in srgb, ${PAL[gs.indexOf(grp[k]) % 6]} 35%, var(--surface))" cx="${P[k][0]}" cy="${P[k][1]}" r="15"/><text text-anchor="middle" x="${P[k][0]}" y="${P[k][1] + 4}">${k}</text>`; });
        F.push({ svg: o, t, m }); };
      pic(null, 'Seven sites, ten possible cables, each with a price', 'You need every site reachable from every other, as cheaply as possible. Each colour is a group of sites already connected. At the start every site is alone.');
      E.slice().sort((a, b) => a[2] - b[2]).forEach(e => { const key = e[0] + e[1];
        if (grp[e[0]] === grp[e[1]]) { skipped.push(key); pic(key, `${e[0]}–${e[1]} (cost ${e[2]}): skip`, 'Both ends are already the same colour, so they are connected. This cable would only add a loop. The "same group?" check is union-find.'); }
        else { const from = grp[e[1]], to = grp[e[0]]; Object.keys(grp).forEach(k => { if (grp[k] === from) grp[k] = to; }); kept.push(key); total += e[2]; pic(key, `${e[0]}–${e[1]} (cost ${e[2]}): take it`, `Cheapest remaining cable, and it joins two different groups. Running total: ${total}.`); } });
      pic(null, `Done: 6 cables, total cost ${total}`, 'Seven sites always need exactly six cables. Taking the cheapest safe cable every time is a greedy method, and here greedy is provably optimal. Cost: sorting the cables, O(E log E). Used for laying networks and pipes, and for grouping similar items into clusters.');
      return F; } }).stop;
  };

  // ---- Bloom filter -------------------------------------------------------------
  D.bloom = el => {
    const M = 24, seeds = [7, 131, 9173]; let bits, real, last = null;
    const pos = w => seeds.map(sd => hash(w, sd) % M);
    const init = () => { bits = Array(M).fill(0); real = new Set(); ['alice', 'bob', 'carol'].forEach(w => { real.add(w); pos(w).forEach(p => { bits[p] = 1; }); }); last = null; };
    el.innerHTML = `<div class="hd">Bloom filter: "definitely not" or "probably yes", in almost no memory</div><div class="scroll"><svg class="dg" viewBox="0 0 720 120" role="img" aria-label="A row of 24 bits, some switched on"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><label>Name <input type="text" data-w value="dave" maxlength="10" style="width:120px"></label><button class="btn primary" data-a="check">Is it taken?</button><button class="btn" data-a="add">Register it</button><button class="btn" data-a="fp">Find a false alarm</button><button class="btn" data-a="reset">Reset</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    function draw(t, m) { let o = ''; bits.forEach((b, k) => { const hit = last && last.includes(k); o += `<rect class="bit${b ? ' set' : ''}${hit ? (b ? ' hit' : ' miss') : ''}" x="${14 + k * 29}" y="40" width="25" height="36" rx="5"/><text text-anchor="middle" x="${26.5 + k * 29}" y="63">${b}</text><text class="sub" text-anchor="middle" x="${26.5 + k * 29}" y="94">${k}</text>`; });
      if (last) last.forEach((p, k) => { o += `<text class="sub" text-anchor="middle" x="${26.5 + p * 29}" y="${30 - (last.indexOf(p) !== k ? 12 : 0)}">h${k + 1}↓</text>`; });
      svg.innerHTML = o; cap.innerHTML = `<b>${esc(t)}</b>${m}`; out.textContent = `${real.size} names stored in ${M} bits`; }
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return; let w = (el.querySelector('[data-w]').value || 'x').toLowerCase();
      if (a === 'reset') { init(); draw('Three names registered: alice, bob, carol', 'Each name switched on three bits, chosen by three different hash functions. The names themselves are not stored anywhere.'); return; }
      if (a === 'fp') { const pool = ['dave', 'erin', 'frank', 'grace', 'heidi', 'ivan', 'judy', 'mallory', 'nina', 'oscar', 'peggy', 'quinn', 'rupert', 'sybil', 'trent', 'uma', 'victor', 'wendy', 'xena', 'yuri', 'zed', 'kim', 'lee', 'max', 'noor', 'omar', 'pia', 'raj', 'sam', 'tia']; const hit = pool.find(n => !real.has(n) && pos(n).every(p => bits[p])); if (!hit) { last = null; draw('No false alarm among 30 other names yet', 'The filter is still sparse. Register a few more names and try again: as bits fill up, coincidences become likely.'); return; } w = hit; el.querySelector('[data-w]').value = w; }
      last = pos(w);
      if (a === 'add') { real.add(w); last.forEach(p => { bits[p] = 1; }); draw(`Registered "${w}": bits ${last.join(', ')} are on`, 'Adding costs three hash calculations and three bit writes, whatever the size of the filter. Nothing can ever be removed, because other names may share those bits.'); return; }
      const all = last.every(p => bits[p]);
      draw(all ? (real.has(w) ? `"${w}": probably taken (and it is)` : `"${w}": probably taken, but it never was. A false alarm`) : `"${w}": definitely not taken`,
        all ? (real.has(w) ? `All three bits (${last.join(', ')}) are on. The filter says "probably", so the system now does the real, slower lookup to confirm.` : `All three of its bits (${last.join(', ')}) happen to have been switched on by other names. The filter cannot tell. This is the price: a small rate of false "yes". It never gives a false "no".`)
          : `At least one of its bits (${last.filter(p => !bits[p]).join(', ')}) is off. If the name had been added, that bit would be on. So the answer is certain, and the database was never touched.`); });
    init(); draw('Three names registered: alice, bob, carol', 'Each name switched on three bits, chosen by three different hash functions. Ask whether a name is taken, then register a few and look for a false alarm.');
  };

  // ---- consistent hashing ------------------------------------------------------
  D.ring = el => {
    const SA = [20, 140, 260, 80, 200, 320], KA = [5, 35, 60, 95, 120, 150, 185, 215, 240, 275, 300, 335]; let n = 3, moved = [], msg = null;
    const owner = (k, cnt) => { const act = SA.slice(0, cnt).map((a, i) => [a, i]).sort((x, y) => x[0] - y[0]); return (act.find(s => s[0] >= KA[k]) || act[0])[1]; };
    const modOwner = (k, cnt) => (k * 7 + 3) % cnt;
    el.innerHTML = `<div class="hd">Consistent hashing: add a server without reshuffling everything</div><div class="scroll"><svg class="dg" viewBox="0 0 720 250" role="img" aria-label="Servers and keys placed around a ring; each key belongs to the next server clockwise"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn primary" data-a="add">Add a server</button><button class="btn" data-a="del">Remove a server</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    const xy = (deg, r) => [190 + r * Math.sin(deg * Math.PI / 180), 125 - r * Math.cos(deg * Math.PI / 180)];
    function draw() { let o = `<circle class="frame" cx="190" cy="125" r="92"/>`;
      KA.forEach((a, k) => { const [x, y] = xy(a, 92), ow = owner(k, n); o += `<circle class="kdot${moved.includes(k) ? ' mv' : ''}" style="fill:${PAL[ow]}" cx="${x}" cy="${y}" r="7"/>`; });
      SA.slice(0, n).forEach((a, i) => { const [x, y] = xy(a, 92), [tx, ty] = xy(a, 116); o += `<rect class="srvn" style="fill:${PAL[i]}" x="${x - 11}" y="${y - 11}" width="22" height="22" rx="5"/><text text-anchor="middle" x="${tx}" y="${ty + 4}">S${i + 1}</text>`; });
      o += `<text x="390" y="34">keys per server</text>`; SA.slice(0, n).forEach((_, i) => { const c = KA.filter((__, k) => owner(k, n) === i).length; o += `<rect class="srvn" style="fill:${PAL[i]}" x="390" y="${48 + i * 28}" width="${14 + c * 22}" height="18" rx="5"/><text class="sub" x="${412 + c * 22}" y="${61 + i * 28}">S${i + 1}: ${c}</text>`; });
      o += `<text class="sub" x="390" y="218">each dot is a cached item;</text><text class="sub" x="390" y="234">it belongs to the next server clockwise</text>`;
      svg.innerHTML = o; cap.innerHTML = msg || '<b>Twelve cached items, three servers</b>Servers and keys are both hashed onto the same ring. A key belongs to the first server you meet going clockwise. Add or remove a server and count how many keys change owner.'; out.textContent = `${n} servers`; }
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return; const old = n; if (a === 'add' && n < 6) n++; if (a === 'del' && n > 2) n--; if (n === old) return;
      moved = KA.map((_, k) => k).filter(k => owner(k, old) !== owner(k, n)); const naive = KA.filter((_, k) => modOwner(k, old) !== modOwner(k, n)).length;
      msg = `<b>${n > old ? 'Added S' + n : 'Removed S' + old}: ${moved.length} of 12 keys moved</b>Only the keys in the arc next to the change found a new owner (ringed). With the obvious scheme, "key number mod server count", going from ${old} to ${n} servers would have moved <strong>${naive} of 12</strong>, emptying most of the cache at once and sending that traffic to the database. Real systems place each server at many points on the ring to even out the load.`; draw(); });
    draw();
  };

  // ---- backtracking ---------------------------------------------------------
  D.queens = el => stepper(el, { hd: 'Backtracking: try, hit a dead end, undo, try the next', vb: [720, 236], label: 'A six by six board on which queens are placed row by row', ms: 170, frames() {
    const N = 6, cols = [], F = []; let tries = 0, backs = 0;
    const clash = (r, c) => cols.findIndex((cc, rr) => cc === c || Math.abs(cc - c) === Math.abs(rr - r));
    const pic = (tr, bad, t, m) => { let o = ''; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const q = cols[r] === c, isTry = tr && tr[0] === r && tr[1] === c; o += `<rect class="sq${(r + c) % 2 ? ' dk' : ''}${isTry ? (bad ? ' bad' : ' good') : ''}${tr && bad && tr[2] === r && q ? ' bad' : ''}" x="${250 + c * 36}" y="${10 + r * 36}" width="36" height="36"/>${q || isTry ? `<text class="qn" text-anchor="middle" x="${268 + c * 36}" y="${35 + r * 36}">♛</text>` : ''}`; }
      o += `<text class="sub" x="20" y="40">placements tried: ${tries}</text><text class="sub" x="20" y="60">times backed up: ${backs}</text><text class="sub" x="500" y="40">all possible boards:</text><text class="sub" x="500" y="60">46,656</text>`; F.push({ svg: o, t, m }); };
    pic(null, false, 'Place six queens so that none attacks another', 'One queen per row. Go row by row: put a queen in the first column that is safe; if a row has no safe column, go back and move the previous queen.');
    (function solve(r) { if (r === N) return true; for (let c = 0; c < N; c++) { tries++; const k = clash(r, c); if (k >= 0) { pic([r, c, k], true, `Row ${r + 1}, column ${c + 1}: attacked`, 'Rejected at once, together with every board that would have started this way. Cutting off whole branches early is called pruning.'); continue; }
        cols[r] = c; pic([r, c], false, `Row ${r + 1}, column ${c + 1}: safe, move on`, 'Tentatively keep it and try the next row.'); if (solve(r + 1)) return true; cols.pop(); backs++; pic(null, false, `Dead end below row ${r + 1}: take that queen back`, 'No column worked further down, so this choice was wrong. Undo it and try the next column.'); } return false; })(0);
    pic(null, false, `Solved after ${tries} placements instead of 46,656 boards`, 'Backtracking is organised trial and error with an undo. It solves sudoku, timetables, seating plans and dependency version conflicts. The worst case is still exponential, so it suits problems where most wrong choices fail quickly. For large scheduling problems you hand the rules to a constraint solver, which does this far more cleverly.');
    return F; } }).stop;

  // ---- edit distance ----------------------------------------------------------
  D.editDist = el => {
    let a = 'kitten', b = 'sitting';
    const st = stepper(el, { hd: 'Edit distance: how different are two words?', vb: [720, 262], label: 'A table filled in cell by cell; each cell is the cost of turning the start of one word into the start of the other', ms: 260,
      top: `<div class="ctl"><label>From <input type="text" data-s="a" value="kitten" maxlength="7" style="width:110px"></label><label>to <input type="text" data-s="b" value="sitting" maxlength="7" style="width:110px"></label></div>`,
      frames() { const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : null)), F = [], cw = 46, ch = 28, x0 = 360 - (m + 2) * cw / 2;
        const pic = (ci, cj, path, t, mm) => { let o = ''; for (let j = 0; j <= m; j++) o += `<text text-anchor="middle" x="${x0 + (j + 1.5) * cw}" y="20">${j ? esc(b[j - 1]) : '∅'}</text>`;
          for (let i = 0; i <= n; i++) { o += `<text text-anchor="middle" x="${x0 + cw / 2}" y="${48 + i * ch}">${i ? esc(a[i - 1]) : '∅'}</text>`; for (let j = 0; j <= m; j++) { const cur = i === ci && j === cj, src = ci !== null && ((i === ci - 1 && j === cj) || (i === ci && j === cj - 1) || (i === ci - 1 && j === cj - 1)), onp = path && path.some(p => p[0] === i && p[1] === j);
            o += `<rect class="dp${cur || onp ? ' cur' : src ? ' src' : ''}" x="${x0 + (j + 1) * cw + 2}" y="${30 + i * ch}" width="${cw - 4}" height="${ch - 4}" rx="5"/><text text-anchor="middle" x="${x0 + (j + 1.5) * cw}" y="${47 + i * ch}">${T[i][j] === null ? '' : T[i][j]}</text>`; } } F.push({ svg: o, t, m: mm }); };
        pic(null, null, null, `Turn "${a}" into "${b}" with the fewest single-letter edits`, 'An edit is inserting, deleting or replacing one letter. The top row and left column are easy: turning nothing into "sit" takes three insertions. Every other cell will be worked out from three neighbours it can already see.');
        for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const same = a[i - 1] === b[j - 1], d = T[i - 1][j - 1] + (same ? 0 : 1), up = T[i - 1][j] + 1, lf = T[i][j - 1] + 1; T[i][j] = Math.min(d, up, lf);
          pic(i, j, null, `"${a.slice(0, i)}" → "${b.slice(0, j)}" costs ${T[i][j]}`, same ? `The letters match (${esc(a[i - 1])}), so copy the diagonal neighbour for free.` : `Letters differ. Cheapest of: replace (diagonal ${T[i - 1][j - 1]} + 1), delete (above ${T[i - 1][j]} + 1), insert (left ${T[i][j - 1]} + 1).`); }
        const path = []; let i = n, j = m; while (i > 0 || j > 0) { path.push([i, j]); if (i > 0 && j > 0 && T[i][j] === T[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { i--; j--; } else if (i > 0 && T[i][j] === T[i - 1][j] + 1) i--; else j--; } path.push([0, 0]);
        pic(null, null, path, `Answer: ${T[n][m]} edit${T[n][m] === 1 ? '' : 's'}`, `The bottom-right cell is the answer, and the highlighted trail back to the corner is the actual list of edits. The table has ${n} × ${m} cells and each took constant work: O(n·m). This is how spell-checkers pick suggestions, how <code>git diff</code> lines up two files, and how DNA sequences are compared. It is dynamic programming: every cell reuses answers to smaller problems.`);
        return F; } });
    el.querySelectorAll('[data-s]').forEach(inp => inp.addEventListener('input', () => { const v = inp.value.toLowerCase().replace(/[^a-z]/g, '').slice(0, 7) || 'a'; if (inp.dataset.s === 'a') a = v; else b = v; st.reset(); }));
    return st.stop;
  };

  // ---- greedy interval scheduling -------------------------------------------
  D.intervals = el => stepper(el, { hd: 'Greedy: the most meetings in one room', vb: [720, 236], label: 'Eight meeting requests drawn as bars on a timeline', ms: 1800, frames() {
    const M = [['A', 0, 9], ['B', 1, 3], ['C', 2, 5], ['D', 4, 7], ['E', 6, 9], ['F', 8, 10], ['G', 5, 8], ['H', 9, 12]], F = [], took = [], skip = []; let end = -1;
    const pic = (cur, t, m) => { let o = ''; for (let h = 0; h <= 12; h++) o += `<line class="tick" x1="${70 + h * 50}" y1="14" x2="${70 + h * 50}" y2="212"/><text class="sub" text-anchor="middle" x="${70 + h * 50}" y="228">${h + 8}:00</text>`;
      M.forEach((q, k) => { o += `<rect class="iv${took.includes(q[0]) ? ' take' : skip.includes(q[0]) ? ' skip' : ''}${cur === q[0] ? ' cur' : ''}" x="${70 + q[1] * 50}" y="${18 + k * 24}" width="${(q[2] - q[1]) * 50}" height="19" rx="6"/><text x="${52}" y="${32 + k * 24}">${q[0]}</text>`; });
      if (end >= 0) o += `<line class="edge on" x1="${70 + end * 50}" y1="10" x2="${70 + end * 50}" y2="214"/>`; F.push({ svg: o, t, m }); };
    pic(null, 'Eight requests for one room. Accept as many as possible', 'Trying every combination means 256 possibilities for eight meetings and over a million for twenty. There is a rule that gets it right in one pass.');
    M.slice().sort((x, y) => x[2] - y[2]).forEach(q => { if (q[1] >= end) { took.push(q[0]); end = q[2]; pic(q[0], `${q[0]} finishes earliest among what is left: accept`, `The room is now busy until ${end + 8}:00. Choosing whatever frees the room soonest leaves the most time for everyone else.`); } else { skip.push(q[0]); pic(q[0], `${q[0]} starts before the room is free: reject`, 'It overlaps a meeting already accepted.'); } });
    pic(null, `Accepted ${took.length}: ${took.join(', ')}`, 'Sort by finishing time, then one pass: O(n log n). Starting with the earliest request instead would have accepted A, which blocks the room all morning and leaves room for only two meetings. Greedy methods are fast and simple, and correct only when someone has proved the rule. Giving change with odd coin values is the classic case where the greedy rule fails.');
    return F; } }).stop;

  // ---- nearest neighbours -------------------------------------------------------
  D.knn = el => {
    const pts = [], names = ['refund questions', 'delivery questions', 'login problems', 'billing questions'], cen = [[150, 70], [470, 60], [210, 185], [560, 180]]; let sd = 11; const rnd = () => { sd = (sd * 1103515245 + 12345) % 2147483648; return sd / 2147483648; };
    cen.forEach((c, g) => { for (let k = 0; k < 11; k++) pts.push([c[0] + (rnd() - 0.5) * 190, c[1] + (rnd() - 0.5) * 100, g]); });
    let q = [300, 120], idx = false; const CS = 100;
    el.innerHTML = `<div class="hd">Nearest neighbours: finding things that mean something similar</div><div class="scroll"><svg class="dg" viewBox="0 0 720 250" role="img" aria-label="Forty-four dots in four clusters; clicking places a question and finds the three closest dots" style="cursor:crosshair"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><label><input type="checkbox" data-idx> Use an index (approximate search)</label><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    const d2 = p => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    function draw() { const cx = Math.floor(q[0] / CS), cy = Math.floor(q[1] / CS), inCell = p => Math.abs(Math.floor(p[0] / CS) - cx) <= 1 && Math.abs(Math.floor(p[1] / CS) - cy) <= 1;
      const cand = idx ? pts.filter(inCell) : pts, best = cand.slice().sort((x, y) => d2(x) - d2(y)).slice(0, 3), truth = pts.slice().sort((x, y) => d2(x) - d2(y)).slice(0, 3), missed = truth.filter(p => !best.includes(p)).length;
      let o = ''; if (idx) { for (let gx = 0; gx < 8; gx++) for (let gy = 0; gy < 3; gy++) o += `<rect class="cell${Math.abs(gx - cx) <= 1 && Math.abs(gy - cy) <= 1 ? ' in' : ''}" x="${gx * CS}" y="${gy * CS}" width="${CS}" height="${CS}"/>`; }
      best.forEach(p => { o += ln(q[0], q[1], p[0], p[1], true); });
      pts.forEach(p => { o += `<circle class="kdot${best.includes(p) ? ' mv' : ''}${idx && !inCell(p) ? ' off' : ''}" style="fill:${PAL[p[2]]}" cx="${p[0]}" cy="${p[1]}" r="6"/>`; });
      cen.forEach((c, g) => { o += `<text class="sub halo" text-anchor="middle" x="${c[0]}" y="${g < 2 ? 13 : 245}">${names[g]}</text>`; });
      o += `<circle class="qpt" cx="${q[0]}" cy="${q[1]}" r="9"/><text class="sub halo" x="${q[0] + 13}" y="${q[1] - 10}">new question</text>`;
      svg.innerHTML = o; const votes = best.map(p => p[2]), top = votes.sort((x, y) => votes.filter(v => v === y).length - votes.filter(v => v === x).length)[0];
      cap.innerHTML = idx ? `<b>Index: compared with ${cand.length} of ${pts.length} items${missed ? ', and missed ' + missed + ' true neighbour' + (missed > 1 ? 's' : '') : ''}</b>Space is cut into regions ahead of time and only the regions near the question are searched. ${missed ? 'A closer item sat just across a region boundary. That is what "approximate" means: you trade a little accuracy for a great deal of speed.' : 'Same answer as the full search, for a fraction of the work.'} Real indexes (HNSW, IVF) apply this idea in hundreds of dimensions and search millions of items in milliseconds.`
        : `<b>Full search: compared with all ${pts.length} items. Closest are mostly ${best.length ? names[top] : '—'}</b>Each dot is a document turned into numbers (an embedding) so that similar meanings sit close together. Finding the closest dots is how semantic search, recommendations and retrieval for AI answers work. Checking every item is exact and O(n) per question: fine for ten thousand items, too slow for ten million. Click anywhere to move the question.`;
      out.textContent = `${cand.length} distance calculations`; }
    svg.addEventListener('click', ev => { const r = svg.getBoundingClientRect(); if (!r.width || ev.clientX === undefined) return; q = [(ev.clientX - r.left) * 720 / r.width, (ev.clientY - r.top) * 250 / r.height]; draw(); });
    el.querySelector('[data-idx]').addEventListener('change', ev => { idx = ev.target.checked; draw(); });
    draw();
  };

  // ---- Merkle tree ----------------------------------------------------------
  D.merkle = el => {
    const ver = [1, 1, 1, 1, 1, 1, 1, 1]; let hot = [], timer = null, msg = null;
    const hx = s2 => ('000' + (hash(s2, 5381) % 65536).toString(16)).slice(-4);
    el.innerHTML = `<div class="hd">Merkle tree: one fingerprint for a whole pile of data</div><div class="scroll"><svg class="dg" viewBox="0 0 720 240" role="img" aria-label="Eight data blocks at the bottom, with fingerprints combined in pairs up to a single root" style="cursor:pointer"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><span>Click any block at the bottom to change its contents.</span><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    function levels() { const L = [ver.map((v, k) => hx('block' + k + 'v' + v))]; while (L[L.length - 1].length > 1) { const p = L[L.length - 1]; L.push(p.filter((_, k) => k % 2 === 0).map((h, k) => hx(h + p[2 * k + 1]))); } return L; }
    function draw() { const L = levels(); let o = '', k = ''; const X = (lv, i) => 45 + (i + 0.5) * (630 / L[lv].length), Y = lv => 200 - lv * 52;
      L.forEach((row, lv) => row.forEach((h, i) => { if (lv < L.length - 1) k += ln(X(lv, i), Y(lv) - 16, X(lv + 1, i >> 1), Y(lv + 1) + 16, hot.some(q => q[0] === lv && q[1] === i)); o += `<g data-b="${lv === 0 ? i : ''}">${box(X(lv, i) - 34, Y(lv) - 16, 68, 32, h, hot.some(q => q[0] === lv && q[1] === i), lv === 0 ? 'block ' + (i + 1) : lv === L.length - 1 ? 'root' : null)}</g>`; }));
      svg.innerHTML = k + o; out.textContent = `root ${L[L.length - 1][0]}`;
      cap.innerHTML = msg || '<b>Eight blocks of data, one root fingerprint</b>Each block is hashed into a short fingerprint. Fingerprints are hashed together in pairs, and those again, until one remains. If two copies of the data have the same root, every block is identical, and you compared 4 characters instead of gigabytes.'; }
    svg.addEventListener('click', ev => { const g = ev.target.closest && ev.target.closest('g[data-b]'); if (!g || g.dataset.b === '') return; const i = +g.dataset.b; ver[i]++; clearInterval(timer); let lv = 0; hot = [[0, i]];
      msg = `<b>Block ${i + 1} changed, so its fingerprint changed</b>Now watch the change travel upwards.`; draw();
      timer = setInterval(() => { lv++; hot.push([lv, i >> lv]); if (lv >= 3) { clearInterval(timer); msg = `<b>The root is different: something changed</b>Only 4 of the 15 fingerprints were recalculated, one per level: O(log n). To find <em>which</em> block differs between two copies, compare children from the root down and follow the side that differs: again about log n steps. Git uses this to know what changed between commits, package managers to verify downloads, and blockchains to prove a transaction is in a block.`; } draw(); }, 700); });
    draw(); return () => clearInterval(timer);
  };

  // ---- the chooser ----------------------------------------------------------
  const PICK = window.PATH_PICKS = [
    ['Look something up by its exact key', 'Hash table', 'O(1) average', 'Lookup time does not grow with the data.', 'No ordering: it cannot answer "everything between A and F".', 'hash'],
    ['Find a value or a threshold in sorted data', 'Binary search', 'O(log n)', 'Each step discards half of what remains.', 'The data must already be sorted.', 'search'],
    ['Keep data sorted while it changes; ask for ranges', 'Balanced tree (B-tree index)', 'O(log n)', 'Insert, find and "next larger" all stay fast.', 'Slower than a hash table for plain exact lookups.', 'structures'],
    ['Always get the most urgent item, or the top k', 'Heap (priority queue)', 'O(log n) per update', 'The best item is always on top.', 'It cannot search for an arbitrary item quickly.', 'graphs'],
    ['Autocomplete, or anything by prefix', 'Trie', 'O(length of the prefix)', 'Speed depends on what was typed, not on how many words exist.', 'Uses more memory than a plain list of words.', 'strings'],
    ['Measure how different two texts are', 'Edit distance (dynamic programming)', 'O(n·m)', 'Gives the fewest edits and the edits themselves.', 'Too slow for comparing against millions of strings one by one.', 'strings'],
    ['The best stretch of a sequence, or "the last N minutes"', 'Sliding window', 'O(n)', 'Every item enters and leaves the window once.', 'Needs a rule for when the window must shrink.', 'window'],
    ['Fewest steps from A to B', 'Breadth-first search', 'O(V + E)', 'Explores in rings, so the first arrival is the shortest.', 'Ignores costs: every step counts the same.', 'paths'],
    ['Cheapest route when steps have different costs', 'Dijkstra (A* with a hint)', 'O((V + E) log V)', 'Always extends the cheapest known route.', 'Costs must not be negative.', 'paths'],
    ['Are these two connected, as links keep arriving?', 'Union-find', 'nearly O(1) per operation', 'Merges groups without ever re-searching.', 'Cannot split a group again.', 'sets'],
    ['Connect everything for the least total cost', 'Minimum spanning tree', 'O(E log E)', 'Cheapest safe link first is provably optimal.', 'Gives no shortest routes between pairs.', 'sets'],
    ['Put tasks in an order that respects dependencies', 'Topological sort', 'O(V + E)', 'Also detects circular dependencies.', 'Only works when there are no cycles.', 'order'],
    ['Pick the most non-overlapping things', 'Greedy by earliest finish', 'O(n log n)', 'One sort and one pass.', 'Greedy rules are only safe when proven for that problem.', 'order'],
    ['Satisfy a set of rules by trying possibilities', 'Backtracking (or a constraint solver)', 'exponential in the worst case', 'Abandons a wrong path as soon as a rule breaks.', 'Can still explode on large, loosely constrained problems.', 'order'],
    ['The same sub-problem keeps coming back', 'Dynamic programming (memoisation)', 'number of distinct sub-problems', 'Each sub-problem is solved once and remembered.', 'Needs memory for the table.', 'patterns'],
    ['"Have I seen this before?" with very little memory', 'Bloom filter', 'O(k) hashes, a few bits per item', 'Never a false "no".', 'A small rate of false "yes"; nothing can be removed.', 'scale'],
    ['Spread data over servers that come and go', 'Consistent hashing', 'O(log n) to locate a key', 'A server change moves only its neighbours\' keys.', 'Needs many virtual points per server to balance load.', 'scale'],
    ['Detect what changed in a large dataset', 'Merkle tree', 'O(log n) per change', 'One root fingerprint stands for everything.', 'Every write updates a path of fingerprints.', 'scale'],
    ['Find things with similar meaning', 'Vector index (nearest neighbours)', 'about O(log n), approximate', 'Searches millions of embeddings in milliseconds.', 'Approximate: it can miss a true neighbour.', 'scale'],
    ['Keep a cache from growing without limit', 'LRU cache', 'O(1)', 'Evicts what has gone longest unused.', 'A bad fit when old items are requested at random.', 'aitdd']
  ];
  D.chooser = el => {
    let i = 0, all = false;
    el.innerHTML = `<div class="hd">What do you need to do?</div><div class="chips">${PICK.map((p, k) => `<button class="btn chip" data-k="${k}">${esc(p[0])}</button>`).join('')}</div><div class="pickcard" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="all">Show the whole map as a table</button></div><div class="tablewrap" data-t hidden><table class="plan"><tr><th>When you need to…</th><th>Choose</th><th>Cost</th><th>Watch out</th></tr>${PICK.map(p => `<tr><td>${esc(p[0])}</td><td><b>${esc(p[1])}</b></td><td class="mono">${esc(p[2])}</td><td>${esc(p[4])}</td></tr>`).join('')}</table></div>`;
    const card = el.querySelector('.pickcard');
    function draw() { const p = PICK[i]; el.querySelectorAll('[data-k]').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      card.innerHTML = `<div><span class="eyebrow">Choose</span><b class="pk">${esc(p[1])}</b><span class="mono">${esc(p[2])}</span></div><div><span class="eyebrow">Why it fits</span><p>${esc(p[3])}</p></div><div><span class="eyebrow">Watch out</span><p>${esc(p[4])}</p></div>
        <div><span class="eyebrow">Tell the agent</span><p>"Use ${esc(/^[AEIOU]/.test(p[1]) && !/^Union/.test(p[1]) ? 'an' : 'a')} ${esc(p[1].toLowerCase().replace(/ \(.*\)/, ''))} here. It must stay ${esc(p[2])} as the data grows; add a test that would fail if it did not."</p></div>
        <a href="#" data-jump="l-${p[5]}">See it animated →</a>`; }
    el.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.k) { i = +b.dataset.k; draw(); } if (b.dataset.a === 'all') { all = !all; el.querySelector('[data-t]').hidden = !all; b.textContent = all ? 'Hide the table' : 'Show the whole map as a table'; } });
    draw();
  };
})();
