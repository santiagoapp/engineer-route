// Algorithm and delivery visuals: data-structure lab, sorting, sliding window, grid search,
// Dijkstra, test-first kits that really run, the verified loop, branches, deploy strategies.
(function () {
  const D = window.PATH_DEMOS, flow = window.PATH_FLOW, V = window.PATH_VIS;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (id, x, y, label, sub, w) => ({ id, x, y, label, sub, w: w || 124 });
  const e = (from, to, label, extra) => Object.assign({ id: from + '-' + to, from, to, label }, extra || {});
  const s = (title, text, nodes, edges, log, show) => ({ title, text, nodes, edges, log, show });
  const box = (x, y, w, h, t, on, sub) => `<rect class="box${on ? ' on' : ''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/><text text-anchor="middle" x="${x + w / 2}" y="${y + h / 2 + (sub ? -1 : 4)}">${esc(t)}</text>${sub ? `<text class="sub" text-anchor="middle" x="${x + w / 2}" y="${y + h / 2 + 12}">${esc(sub)}</text>` : ''}`;
  const ln = (x1, y1, x2, y2, on) => `<line class="edge${on ? ' on' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  // plays a list of frames; the last frame is the settled state
  function player(draw, ms) {
    let t = null;
    return { run(frames) { clearInterval(t); let i = 0; draw(frames[0]); if (frames.length < 2) return; t = setInterval(() => { i++; draw(frames[i]); if (i >= frames.length - 1) clearInterval(t); }, ms || 600); }, stop() { clearInterval(t); } };
  }

  // ---- data structure lab ---------------------------------------------------
  D.dsLab = el => {
    const bstFrom = vals => { let r = null; vals.forEach(v => { r = ins(r, v); }); return r; };
    function ins(t, v) { if (!t) return { v, l: null, r: null }; if (v < t.v) t.l = ins(t.l, v); else if (v > t.v) t.r = ins(t.r, v); return t; }
    const S = { arr: [4, 8, 15, 16, 23], stack: [3, 7], queue: [5, 2, 9], list: [12, 7, 30], bst: bstFrom([50, 30, 70, 20, 40, 60]), heap: [2, 5, 3, 9, 8] };
    const T = [
      { id: 'arr', name: 'Array', ops: [['read', 'Read index'], ['insert', 'Insert at index'], ['append', 'Append'], ['remove', 'Remove index']], idx: true,
        uses: 'Used for: almost everything. Lists of rows, pixels, characters in a string. Reading by position is instant; inserting anywhere but the end means moving everything after it.', cost: 'read O(1) · append O(1) · insert or remove in the middle O(n)' },
      { id: 'stack', name: 'Stack', ops: [['push', 'Push'], ['pop', 'Pop'], ['peek', 'Peek']],
        uses: 'Used for: undo history, the back button, the call stack of every running program, checking that brackets match. Last in, first out.', cost: 'push O(1) · pop O(1) · peek O(1)' },
      { id: 'queue', name: 'Queue', ops: [['enq', 'Enqueue'], ['deq', 'Dequeue']],
        uses: 'Used for: background jobs, print queues, requests waiting for a server, breadth-first search. First in, first out, so nobody waits forever.', cost: 'enqueue O(1) · dequeue O(1)' },
      { id: 'list', name: 'Linked list', ops: [['addh', 'Add at head'], ['find', 'Find value'], ['del', 'Remove value']],
        uses: 'Used for: the inside of queues and LRU caches, and anywhere you insert and remove at the ends constantly. Each node only knows the next one, so there is no jumping to position 5.', cost: 'add at head O(1) · find O(n) · remove once found O(1)' },
      { id: 'bst', name: 'Search tree', ops: [['tins', 'Insert'], ['tfind', 'Find'], ['walk', 'Walk in order'], ['stick', 'Insert 1 to 5 in order'], ['bal', 'Reset']],
        uses: 'Used for: database indexes (as B-trees), sorted maps, autocomplete. Smaller goes left, larger goes right, so each comparison throws away half the tree, as long as the tree stays bushy.', cost: 'find, insert O(log n) when balanced · O(n) when it degenerates into a stick' },
      { id: 'heap', name: 'Heap', ops: [['hins', 'Insert'], ['hpop', 'Take smallest']],
        uses: 'Used for: priority queues, schedulers, "top 10 of a million", Dijkstra\'s shortest path. The smallest item is always on top, and the tree lives inside a plain array.', cost: 'peek smallest O(1) · insert O(log n) · take smallest O(log n)' }
    ];
    let tab = 0;
    el.innerHTML = `<div class="hd">Data structure lab</div><div class="ctl seg">${T.map((t, k) => `<button class="btn" data-tab="${k}">${t.name}</button>`).join('')}</div>
      <div class="scroll"><svg class="dg" viewBox="0 0 720 236" role="img" aria-label="Drawing of the selected data structure"></svg></div>
      <div class="cap" aria-live="polite"></div>
      <div class="ctl"><label>Value <input type="number" data-v value="42" style="width:76px"></label><label data-il>Index <input type="number" data-i value="1" min="0" style="width:60px"></label><span data-ops class="ctl"></span></div>
      <p class="uses"></p>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap');
    const copy = o => JSON.parse(JSON.stringify(o));
    const R = {
      arr(a, h) { let o = ''; for (let i = 0; i < 8; i++) { const x = 44 + i * 80; o += a[i] === undefined || a[i] === null ? `<rect class="frame" x="${x}" y="80" width="70" height="50" rx="7"/>` : box(x, 80, 70, 50, a[i], h.on && h.on.includes(i)); o += `<text class="sub" text-anchor="middle" x="${x + 35}" y="150">[${i}]</text>`; } return o + `<text class="sub" x="44" y="66">one block of memory, 8 slots</text>`; },
      stack(a, h) { let o = `<text class="sub" text-anchor="middle" x="360" y="228">bottom</text>`; a.forEach((v, i) => { o += box(300, 180 - i * 34, 120, 30, v, h.on && h.on.includes(i)); }); if (a.length) o += `<text class="sub" x="432" y="${200 - (a.length - 1) * 34}">← top: the only item you can touch</text>`; return o; },
      queue(a, h) { let o = ''; a.forEach((v, i) => { o += box(60 + i * 78, 90, 70, 50, v, h.on && h.on.includes(i)); }); if (a.length) o += `<text class="sub" text-anchor="middle" x="95" y="160">front: leaves next</text><text class="sub" text-anchor="middle" x="${95 + (a.length - 1) * 78}" y="78">back: joins here</text>`; return o + `<defs><marker id="qa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="mk" d="M0 0L10 5L0 10z"/></marker></defs><line class="edge" x1="690" y1="115" x2="${70 + a.length * 78}" y2="115" marker-end="url(#qa)"/>`; },
      list(a, h) { let o = `<defs><marker id="la" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="mk" d="M0 0L10 5L0 10z"/></marker></defs><text class="sub" x="30" y="78">head</text>`; a.forEach((v, i) => { const x = 30 + i * 112; o += box(x, 90, 72, 46, v, h.on && h.on.includes(i), 'next →'); o += `<line class="edge" x1="${x + 72}" y1="113" x2="${x + 105}" y2="113" marker-end="url(#la)"/>`; }); return o + `<text class="sub" x="${36 + a.length * 112}" y="117">null</text>`; },
      bst(t, h) { let o = '', k = ''; (function go(nd, lo, hi, d, px, py) { if (!nd) return; const x = (lo + hi) / 2, y = 22 + d * 46; if (px !== null) k += ln(px, py + 13, x, y - 13, h.on && h.on.includes(nd.v)); o += box(x - 22, y - 14, 44, 28, nd.v, h.on && h.on.includes(nd.v)); go(nd.l, lo, x, d + 1, x, y); go(nd.r, x, hi, d + 1, x, y); })(t, 10, 710, 0, null, null); return k + o; },
      heap(a, h) { let o = '', k = ''; const pos = i => { const d = Math.floor(Math.log2(i + 1)), c = i - (2 ** d - 1), wd = 480 / 2 ** d; return [120 + wd * (c + 0.5), 24 + d * 48]; };
        a.forEach((v, i) => { const [x, y] = pos(i); if (i) { const [px, py] = pos((i - 1) >> 1); k += ln(px, py + 13, x, y - 13, false); } o += box(x - 22, y - 14, 44, 28, v, h.on && h.on.includes(i)); });
        a.forEach((v, i) => { o += box(150 + i * 60, 184, 54, 30, v, h.on && h.on.includes(i)); o += `<text class="sub" text-anchor="middle" x="${177 + i * 60}" y="230">${i}</text>`; });
        return k + o + `<text class="sub" x="150" y="174">the same heap, stored as an array</text>`; }
    };
    const P = player(f => { svg.innerHTML = R[T[tab].id](f.s, f.h || {}); cap.innerHTML = `<b>${esc(f.t)}</b>${f.m || ''}`; }, 650);
    const fr = (st, on, t, m) => ({ s: copy(st), h: { on }, t, m });
    function depth(t) { return t ? 1 + Math.max(depth(t.l), depth(t.r)) : 0; }
    function act(op) {
      const v = +el.querySelector('[data-v]').value || 0, ix = Math.max(0, +el.querySelector('[data-i]').value || 0), F = [];
      const a = S.arr, st = S.stack, q = S.queue, L = S.list, h = S.heap;
      if (op === 'read') { if (ix >= a.length) F.push(fr(a, [], 'Nothing there', `Index ${ix} is past the end. In most languages this is an error, in C it is a security hole.`)); else F.push(fr(a, [ix], `arr[${ix}] is ${a[ix]}`, 'The computer jumps straight to start + index × size. One step, whether the array holds 5 items or 5 million. That is O(1).')); }
      if (op === 'append') { if (a.length >= 8) F.push(fr(a, [], 'Full', 'A real array would now allocate a bigger block and copy everything across, which is why appending is "usually" O(1).')); else { a.push(v); F.push(fr(a, [a.length - 1], `Appended ${v}`, 'The end is free, so nothing moves. O(1).')); } }
      if (op === 'insert') { if (a.length >= 8) F.push(fr(a, [], 'Full', 'No free slot. Remove something first.')); else { const at = Math.min(ix, a.length); a.push(null); for (let j = a.length - 1; j > at; j--) { a[j] = a[j - 1]; a[j - 1] = null; F.push(fr(a, [j], `Make room: shift into [${j}]`, 'Everything after the gap moves one place right, one item at a time.')); } a[at] = v; F.push(fr(a, [at], `Inserted ${v} at [${at}] after ${a.length - 1 - at} moves`, 'Insert at the front of a million items and a million items move. That is O(n), and it is why "insert at position 0 in a loop" is a classic slow bug.')); } }
      if (op === 'remove') { if (ix >= a.length) F.push(fr(a, [], 'Nothing there', 'Index out of range.')); else { const moves = a.length - 1 - ix; a[ix] = null; F.push(fr(a, [ix], `Removed [${ix}]`, 'That leaves a hole.')); for (let j = ix; j < a.length - 1; j++) { a[j] = a[j + 1]; a[j + 1] = null; F.push(fr(a, [j], `Close the gap: shift into [${j}]`, '')); } a.pop(); F.push(fr(a, [], `Done after ${moves} moves`, 'Removing from the end is free. Removing from the front moves everything. O(n).')); } }
      if (op === 'push') { if (st.length >= 6) F.push(fr(st, [], 'Stack overflow', 'A real call stack has a limit too. Runaway recursion hits it, and that is where the famous error gets its name.')); else { st.push(v); F.push(fr(st, [st.length - 1], `Pushed ${v}`, 'New items always go on top. O(1).')); } }
      if (op === 'pop') { if (!st.length) F.push(fr(st, [], 'Empty', 'Popping an empty stack is an error. Good code checks first.')); else { F.push(fr(st, [st.length - 1], `Pop takes ${st[st.length - 1]}`, 'Only the top can leave: last in, first out.')); st.pop(); F.push(fr(st, [], 'Popped', 'This is exactly how undo works: every action is pushed, Ctrl+Z pops the latest.')); } }
      if (op === 'peek') F.push(fr(st, st.length ? [st.length - 1] : [], st.length ? `Top is ${st[st.length - 1]}` : 'Empty', 'Peek looks without removing.'));
      if (op === 'enq') { if (q.length >= 8) F.push(fr(q, [], 'Queue is full', 'A bounded queue pushes back on whoever is producing work. That is a feature: it is called backpressure.')); else { q.push(v); F.push(fr(q, [q.length - 1], `${v} joins at the back`, 'O(1). It will wait its turn.')); } }
      if (op === 'deq') { if (!q.length) F.push(fr(q, [], 'Empty', 'A worker asking an empty queue simply waits.')); else { F.push(fr(q, [0], `${q[0]} is served`, 'The one who has waited longest goes first: first in, first out.')); q.shift(); F.push(fr(q, [], 'Dequeued', 'Everyone moves up. A job queue does this all day: web requests enqueue work, workers dequeue it.')); } }
      if (op === 'addh') { if (L.length >= 6) F.push(fr(L, [], 'Enough nodes for this screen', 'Remove one first.')); else { L.unshift(v); F.push(fr(L, [0], `${v} is the new head`, 'Create a node, point it at the old head, move the head label. Two pointer changes, no shifting. O(1). Compare that with inserting at the front of an array.')); } }
      if (op === 'find' || op === 'del') { let hit = -1; for (let i = 0; i < L.length; i++) { F.push(fr(L, [i], `Is ${L[i]} equal to ${v}?`, i === 0 ? 'A list has no index. You start at the head and follow the arrows.' : 'Follow the arrow to the next node.')); if (L[i] === v) { hit = i; break; } }
        if (hit < 0) F.push(fr(L, [], `${v} is not in the list`, `Checked all ${L.length} nodes to be sure. O(n).`)); else if (op === 'find') F.push(fr(L, [hit], `Found after ${hit + 1} step${hit ? 's' : ''}`, 'Worst case you walk the whole list. O(n).')); else { L.splice(hit, 1); F.push(fr(L, [], `Unlinked ${v}`, 'Removing is one pointer change: the previous node now points past it. Finding it was the expensive part.')); } }
      if (op === 'tins' || op === 'tfind') { const path = []; let t = S.bst, found = false; while (t) { path.push(t.v); if (v === t.v) { found = true; break; } F.push(fr(S.bst, path.slice(), `${v} ${v < t.v ? '<' : '>'} ${t.v}: go ${v < t.v ? 'left' : 'right'}`, 'One comparison, and half of what remains is ruled out.')); t = v < t.v ? t.l : t.r; }
        if (op === 'tfind') F.push(fr(S.bst, found ? path : [], found ? `Found ${v} in ${path.length} step${path.length > 1 ? 's' : ''}` : `${v} is not in the tree`, `The tree holds this many levels: ${depth(S.bst)}. That is the most comparisons any search needs.`));
        else if (found) F.push(fr(S.bst, path, `${v} is already there`, 'A search tree used as a set ignores duplicates.'));
        else if (path.length >= 5) F.push(fr(S.bst, path, 'This branch is five levels deep', 'Look at the shape. If it has become a stick, every search walks the whole thing. Press Reset and insert in a mixed order.'));
        else { S.bst = ins(S.bst, v); F.push(fr(S.bst, path.concat(v), `Inserted ${v} as a new leaf`, `Took ${path.length} comparison${path.length === 1 ? '' : 's'}.`)); } }
      if (op === 'walk') { const seen = []; (function go(t) { if (!t) return; go(t.l); seen.push(t.v); F.push(fr(S.bst, seen.slice(), 'Left subtree, then the node, then right', 'Visited so far: ' + seen.join(', ') + '. In-order traversal reads a search tree in sorted order for free.')); go(t.r); })(S.bst); }
      if (op === 'stick') { S.bst = null; [1, 2, 3, 4, 5].forEach(x => { S.bst = ins(S.bst, x); F.push(fr(S.bst, [x], `Insert ${x}`, 'Each new value is larger than everything before it, so it always goes right.')); }); F.push(fr(S.bst, [], 'A stick, not a tree', 'Sorted input turns a plain search tree into a linked list: O(n) for everything. Databases and standard libraries use self-balancing trees (B-trees, red-black trees) so this cannot happen. You use those; you do not write them.')); }
      if (op === 'bal') { S.bst = bstFrom([50, 30, 70, 20, 40, 60]); F.push(fr(S.bst, [], 'Balanced again', 'Six values, three levels.')); }
      if (op === 'hins') { if (h.length >= 7) F.push(fr(h, [], 'Seven is enough for this screen', 'Take the smallest out first.')); else { h.push(v); let i = h.length - 1; F.push(fr(h, [i], `${v} goes in the next free slot`, 'Bottom row, leftmost gap: that keeps the tree packed, which is what lets it live in an array.')); while (i > 0) { const p = (i - 1) >> 1; if (h[p] <= h[i]) break; F.push(fr(h, [i, p], `${h[i]} is smaller than its parent ${h[p]}: swap`, 'This is "sifting up". The parent of slot i is slot (i − 1) ÷ 2, rounded down.')); [h[p], h[i]] = [h[i], h[p]]; i = p; } F.push(fr(h, [i], 'Heap rule restored', 'Every parent is smaller than its children. At most one swap per level: O(log n).')); } }
      if (op === 'hpop') { if (!h.length) F.push(fr(h, [], 'Empty', '')); else { const top = h[0]; F.push(fr(h, [0], `Smallest is ${top}, always at the top`, 'Reading it is O(1).')); const last = h.pop(); if (h.length) { h[0] = last; F.push(fr(h, [0], `Move the last item (${last}) to the top`, 'The shape stays packed, but the order is now wrong.')); let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l] < h[m]) m = l; if (r < h.length && h[r] < h[m]) m = r; if (m === i) break; F.push(fr(h, [i, m], `${h[i]} is larger than child ${h[m]}: swap with the smaller child`, 'This is "sifting down".')); [h[m], h[i]] = [h[i], h[m]]; i = m; } } F.push(fr(h, [], `Took ${top}. Heap rule restored`, 'Take the smallest repeatedly and items come out sorted. That is heapsort, and it is how a scheduler always knows what runs next.')); } }
      if (F.length) P.run(F);
    }
    function show() {
      const t = T[tab];
      el.querySelectorAll('[data-tab]').forEach((b, k) => b.setAttribute('aria-pressed', k === tab));
      el.querySelector('[data-ops]').innerHTML = t.ops.map(o => `<button class="btn" data-op="${o[0]}">${o[1]}</button>`).join('');
      el.querySelector('[data-il]').style.display = t.idx ? '' : 'none';
      el.querySelector('.uses').innerHTML = `${esc(t.uses)}<br><span class="mono">${esc(t.cost)}</span>`;
      P.run([{ s: copy(S[t.id]), h: {}, t: t.name, m: 'Type a value and press an operation. Watch how many things have to move.' }]);
    }
    el.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.tab) { tab = +b.dataset.tab; show(); } else if (b.dataset.op) act(b.dataset.op); });
    show();
    return () => P.stop();
  };

  // ---- sorting ----------------------------------------------------------------
  D.sortViz = el => {
    const N = 16, ALG = {
      bubble: ['Bubble sort', 'Compare neighbours, swap if out of order, repeat. O(n²). Nobody uses it in production; it is here because it is the easiest to watch and the best one to compare the others against.'],
      insertion: ['Insertion sort', 'Take the next item and slide it left into place, like sorting a hand of cards. O(n²) in general but nearly linear on nearly-sorted data, which is why real libraries switch to it for small pieces.'],
      merge: ['Merge sort', 'Split in half, sort each half, merge the two sorted halves. Always O(n log n) and stable (equal items keep their order). Variants of it sort your arrays in Python, Java and JavaScript.'],
      quick: ['Quicksort', 'Pick a pivot, move smaller items left and larger right, repeat on each side. O(n log n) on average, in place, very fast in practice. A bad pivot on sorted input degrades it to O(n²).']
    };
    let alg = 'bubble', base = [], frames = [], i = 0, timer = null;
    const shuffle = kind => { base = Array.from({ length: N }, (_, k) => k + 1); if (kind === 'rev') base.reverse(); else if (kind === 'near') { [base[3], base[4]] = [base[4], base[3]]; [base[10], base[12]] = [base[12], base[10]]; } else for (let k = N - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [base[k], base[j]] = [base[j], base[k]]; } };
    function build() {
      const a = base.slice(); let c = 0, w = 0; frames = [];
      const f = (cmp, extra, note) => frames.push(Object.assign({ a: a.slice(), cmp: cmp || [], c, w, note }, extra || {}));
      f([], {}, 'Unsorted.');
      if (alg === 'bubble') for (let end = N - 1; end > 0; end--) { let sw = false; for (let j = 0; j < end; j++) { c++; if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; w += 2; sw = true; } f([j, j + 1], { done: end + 1 }, 'The largest unsorted bar bubbles to the right.'); } if (!sw) break; }
      if (alg === 'insertion') for (let k = 1; k < N; k++) { let j = k; while (j > 0) { c++; if (a[j - 1] <= a[j]) { f([j - 1, j], { range: [0, k] }, 'Already in place: stop sliding.'); break; } [a[j - 1], a[j]] = [a[j], a[j - 1]]; w += 2; f([j - 1, j], { range: [0, k] }, 'Slide left until the bar on the left is smaller.'); j--; } }
      if (alg === 'merge') (function ms(lo, hi) { if (hi - lo < 1) return; const mid = (lo + hi) >> 1; ms(lo, mid); ms(mid + 1, hi); const L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1); let x = 0, y = 0, k = lo; while (x < L.length || y < R.length) { if (y >= R.length || (x < L.length && (c++, L[x] <= R[y]))) a[k] = L[x++]; else a[k] = R[y++]; w++; f([k], { range: [lo, hi] }, `Merging two sorted runs into positions ${lo} to ${hi}.`); k++; } })(0, N - 1);
      if (alg === 'quick') (function qs(lo, hi) { if (lo >= hi) return; const p = a[hi]; let m = lo; for (let j = lo; j < hi; j++) { c++; if (a[j] < p) { [a[m], a[j]] = [a[j], a[m]]; w += 2; m++; } f([j, m], { range: [lo, hi], pivot: hi }, `Pivot is the last bar of this section. Smaller bars are moved to its left.`); } [a[m], a[hi]] = [a[hi], a[m]]; w += 2; f([m], { range: [lo, hi], pivot: m }, 'The pivot drops into its final position.'); qs(lo, m - 1); qs(m + 1, hi); })(0, N - 1);
      f([], { done: 0, all: true }, 'Sorted.'); i = 0;
    }
    el.innerHTML = `<div class="hd">Sorting, bar by bar</div><div class="ctl seg">${Object.keys(ALG).map(k => `<button class="btn" data-alg="${k}">${ALG[k][0]}</button>`).join('')}</div>
      <div class="scroll"><svg class="dg" viewBox="0 0 720 220" role="img" aria-label="Bars being sorted"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Step</button><button class="btn" data-a="play">Play</button>
      <button class="btn" data-in="rand">Shuffle</button><button class="btn" data-in="near">Nearly sorted</button><button class="btn" data-in="rev">Reversed</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    function draw() {
      const f = frames[i]; let o = '';
      if (f.range) o += `<rect class="frame" x="${28 + f.range[0] * 42}" y="6" width="${(f.range[1] - f.range[0] + 1) * 42 - 4}" height="206" rx="8"/>`;
      f.a.forEach((v, k) => { const h = 12 + v * 11, cls = f.all || (f.done && k >= f.done) ? 'bar ok' : f.pivot === k ? 'bar pv' : f.cmp.includes(k) ? 'bar cmp' : 'bar'; o += `<rect class="${cls}" x="${32 + k * 42}" y="${206 - h}" width="30" height="${h}" rx="4"/><text class="sub" text-anchor="middle" x="${47 + k * 42}" y="${200 - h}">${v}</text>`; });
      svg.innerHTML = o;
      cap.innerHTML = `<b>${ALG[alg][0]}: ${esc(f.note)}</b>${ALG[alg][1]}`;
      out.textContent = `step ${i} / ${frames.length - 1} · ${f.c} comparisons · ${f.w} writes`;
      el.querySelectorAll('[data-alg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.alg === alg));
    }
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.alg) { stop(); alg = b.dataset.alg; build(); }
      if (b.dataset.in) { stop(); shuffle(b.dataset.in); build(); }
      if (b.dataset.a === 'prev') { stop(); i = Math.max(0, i - 1); }
      if (b.dataset.a === 'next') { stop(); i = Math.min(frames.length - 1, i + 1); }
      if (b.dataset.a === 'play') { if (timer) { stop(); return; } if (i >= frames.length - 1) i = 0; b.textContent = 'Pause'; timer = setInterval(() => { if (i >= frames.length - 1) { stop(); return; } i++; draw(); }, 110); }
      draw(); });
    shuffle('rand'); build(); draw();
    return stop;
  };

  // ---- sliding window ---------------------------------------------------------
  D.slideWin = el => {
    let str = 'pwwkewabc', frames = [], i = 0, timer = null;
    function build() { frames = []; let l = 0, best = [0, 0]; const seen = new Set();
      frames.push({ l: 0, r: -1, best, note: 'Find the longest stretch with no repeated character.', why: 'The slow way checks every possible stretch: O(n²) of them. The window visits each character at most twice.' });
      for (let r = 0; r < str.length; r++) { while (seen.has(str[r])) { frames.push({ l, r, best, clash: r, note: `"${str[r]}" is already in the window`, why: 'Shrink from the left until the duplicate is gone. The right edge never moves backwards.' }); seen.delete(str[l]); l++; }
        seen.add(str[r]); if (r - l + 1 > best[1] - best[0]) best = [l, r + 1]; frames.push({ l, r, best, note: `Take "${str[r]}". Window is "${str.slice(l, r + 1)}"`, why: `Longest so far: "${str.slice(best[0], best[1])}" (${best[1] - best[0]}).` }); }
      frames.push({ l: best[0], r: best[1] - 1, best, end: true, note: `Answer: "${str.slice(best[0], best[1])}", length ${best[1] - best[0]}`, why: 'One pass. The same shape solves "busiest 5 minutes in a log", rate limiting over the last minute, and moving averages on a chart.' }); i = 0; }
    el.innerHTML = `<div class="hd">Sliding window</div><div class="scroll"><svg class="dg" viewBox="0 0 720 130" role="img" aria-label="A window sliding across a string"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><label>Your text <input type="text" data-s value="${str}" maxlength="14" style="width:170px"></label><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Step</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    function draw() { const f = frames[i]; let o = ''; const x0 = 360 - str.length * 24;
      [...str].forEach((c, k) => { o += box(x0 + k * 48, 44, 42, 42, c, k >= f.l && k <= f.r) + `<text class="sub" text-anchor="middle" x="${x0 + k * 48 + 21}" y="104">${k}</text>`; });
      if (f.r >= f.l) o += `<rect class="win" x="${x0 + f.l * 48 - 5}" y="36" width="${(f.r - f.l + 1) * 48 + 4}" height="58" rx="10"/><text class="sub" text-anchor="middle" x="${x0 + f.l * 48 + 21}" y="26">left</text><text class="sub" text-anchor="middle" x="${x0 + f.r * 48 + 21}" y="${f.r === f.l ? 122 : 26}">right</text>`;
      svg.innerHTML = o; cap.innerHTML = `<b>${esc(f.note)}</b>${esc(f.why)}`; out.textContent = `${i} / ${frames.length - 1}`; }
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); } if (a === 'next') { stop(); i = Math.min(frames.length - 1, i + 1); }
      if (a === 'play') { if (timer) { stop(); return; } if (i >= frames.length - 1) i = 0; ev.target.textContent = 'Pause'; timer = setInterval(() => { if (i >= frames.length - 1) { stop(); return; } i++; draw(); }, 800); }
      draw(); });
    el.querySelector('[data-s]').addEventListener('input', ev => { stop(); str = (ev.target.value || 'a').slice(0, 14); build(); draw(); });
    build(); draw(); return stop;
  };

  // ---- grid search --------------------------------------------------------------
  D.gridPath = el => {
    const W = 18, H = 9, C = 38, A = 4 * W + 1, B = 4 * W + 16; let walls = new Set(), timer = null;
    const preset = () => { walls = new Set(); for (let y = 1; y < 8; y++) if (y !== 6) walls.add(y * W + 6); for (let y = 0; y < 7; y++) if (y !== 2) walls.add(y * W + 11); };
    el.innerHTML = `<div class="hd">Find a route: breadth-first against depth-first</div><div class="scroll"><svg class="dg grid" viewBox="0 0 ${W * C + 4} ${H * C + 4}" role="img" aria-label="A grid with walls, a start and a goal"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn primary" data-a="bfs">Run breadth-first</button><button class="btn" data-a="dfs">Run depth-first</button><button class="btn" data-a="clear">Clear walls</button><button class="btn" data-a="reset">Reset walls</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    let cells = [];
    function base() { let o = ''; for (let k = 0; k < W * H; k++) o += `<rect data-c="${k}" class="gc${walls.has(k) ? ' wall' : ''}${k === A ? ' a' : ''}${k === B ? ' b' : ''}" x="${2 + (k % W) * C}" y="${2 + Math.floor(k / W) * C}" width="${C - 2}" height="${C - 2}" rx="5"/>`;
      o += `<text text-anchor="middle" x="${2 + (A % W) * C + 18}" y="${2 + 4 * C + 23}">A</text><text text-anchor="middle" x="${2 + (B % W) * C + 18}" y="${2 + 4 * C + 23}">B</text>`; svg.innerHTML = o; cells = [...svg.querySelectorAll('rect')]; }
    const nb = k => { const x = k % W, y = Math.floor(k / W), r = []; if (x < W - 1) r.push(k + 1); if (y < H - 1) r.push(k + W); if (x > 0) r.push(k - 1); if (y > 0) r.push(k - W); return r.filter(q => !walls.has(q)); };
    function run(kind) { clearInterval(timer); base(); const prev = new Map([[A, -1]]), order = [], bag = [A]; let found = false;
      while (bag.length) { const cur = kind === 'bfs' ? bag.shift() : bag.pop(); if (kind === 'dfs') { if (order.includes(cur)) continue; } order.push(cur); if (cur === B) { found = true; break; }
        for (const q of nb(cur)) { if (kind === 'bfs') { if (!prev.has(q)) { prev.set(q, cur); bag.push(q); } } else if (!order.includes(q)) { prev.set(q, cur); bag.push(q); } } }
      const path = []; if (found) for (let k = B; k !== -1; k = prev.get(k)) path.unshift(k);
      let t = 0; cap.innerHTML = kind === 'bfs' ? '<b>Breadth-first: a queue</b>It explores everything one step away, then two steps, then three, like a ripple. The first time it touches B, no shorter route can exist.' : '<b>Depth-first: a stack</b>It follows one corridor as far as it goes and backs up only when stuck. It finds <em>a</em> route with little memory, and it has no idea whether that route is short.';
      timer = setInterval(() => { for (let z = 0; z < 3 && t < order.length; z++, t++) { const k = order[t]; if (k !== A && k !== B) cells[k].setAttribute('class', 'gc seen'); }
        out.textContent = `${Math.min(t, order.length)} squares explored`;
        if (t >= order.length) { clearInterval(timer); path.forEach(k => { if (k !== A && k !== B) cells[k].setAttribute('class', 'gc path'); }); out.textContent = found ? `${order.length} squares explored · route is ${path.length - 1} steps` : 'No route: B is walled off'; } }, 40); }
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a, c = ev.target.dataset && ev.target.dataset.c;
      if (c !== undefined) { const k = +c; if (k === A || k === B) return; clearInterval(timer); walls.has(k) ? walls.delete(k) : walls.add(k); base(); out.textContent = ''; return; }
      if (a === 'bfs' || a === 'dfs') run(a); if (a === 'clear') { clearInterval(timer); walls = new Set(); base(); } if (a === 'reset') { clearInterval(timer); preset(); base(); } });
    preset(); base(); cap.innerHTML = '<b>Click squares to build or remove walls</b>Then run both searches on the same maze and compare the route length and how much each one explored. Maps, game characters, network packets and "who is three connections away" are all this problem.';
    return () => clearInterval(timer);
  };

  // ---- Dijkstra ---------------------------------------------------------------
  D.dijkstra = el => {
    const P = { A: [60, 120], B: [220, 40], C: [220, 200], D: [420, 40], E: [420, 200], F: [600, 120] };
    const E = [['A', 'B', 4], ['A', 'C', 2], ['C', 'B', 1], ['B', 'D', 5], ['C', 'E', 10], ['D', 'E', 2], ['D', 'F', 6], ['E', 'F', 3]];
    const frames = []; (function () { const dist = { A: 0 }, prev = {}, done = [], pq = [['A', 0]];
      const f = (cur, edge, t, m) => frames.push({ cur, edge, dist: Object.assign({}, dist), prev: Object.assign({}, prev), done: done.slice(), pq: pq.map(x => x.slice()), t, m });
      f(null, null, 'Cheapest route from A to F', 'Each road has a cost: minutes, money, latency. Breadth-first counts hops, so it would pick A-B-D-F (three hops, cost 15). Dijkstra keeps a priority queue of places ordered by the cheapest known cost to reach them.');
      while (pq.length) { pq.sort((a, b) => a[1] - b[1]); const [u, d] = pq.shift(); if (done.includes(u)) continue; done.push(u);
        f(u, null, `Take the cheapest unfinished place: ${u} (cost ${d})`, `Nothing cheaper can reach ${u} later, because every other candidate already costs at least as much. So ${u} is final.`);
        if (u === 'F') break;
        E.forEach(([a, b, w]) => { const v = a === u ? b : b === u ? a : null; if (!v || done.includes(v)) return; const nd = d + w;
          if (dist[v] === undefined || nd < dist[v]) { const old = dist[v]; dist[v] = nd; prev[v] = u; pq.push([v, nd]); f(u, [a, b], `${u} → ${v} costs ${d} + ${w} = ${nd}`, old === undefined ? `First known way to reach ${v}. Put it in the queue.` : `Better than the ${old} we had. Update it. This step is called relaxing an edge.`); }
          else f(u, [a, b], `${u} → ${v} would cost ${nd}`, `We already reach ${v} for ${dist[v]}. Ignore.`); }); }
      const path = []; for (let k = 'F'; k; k = prev[k]) path.unshift(k);
      frames.push({ cur: 'F', path, dist: Object.assign({}, dist), prev, done, pq: [], t: `Cheapest route: ${path.join(' → ')}, cost ${dist.F}`, m: 'Five hops, and cheaper than the three-hop route. Used by maps, network routing and anything that asks "cheapest way from here to there". It needs costs that are never negative, and a heap for the queue: O((V + E) log V).' }); })();
    let i = 0, timer = null;
    el.innerHTML = `<div class="hd">Dijkstra's shortest path</div><div class="scroll"><svg class="dg" viewBox="0 0 680 240" role="img" aria-label="A weighted graph with six places"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="scroll"><table class="dtab"></table></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next step</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), tab = el.querySelector('table'), out = el.querySelector('output');
    function draw() { const f = frames[i]; let o = '';
      E.forEach(([a, b, w]) => { const on = (f.edge && f.edge[0] === a && f.edge[1] === b) || (f.path && Math.abs(f.path.indexOf(a) - f.path.indexOf(b)) === 1 && f.path.includes(a) && f.path.includes(b)); o += ln(P[a][0], P[a][1], P[b][0], P[b][1], on) + `<text class="elabel${on ? ' on' : ''}" text-anchor="middle" x="${(P[a][0] + P[b][0]) / 2 + (P[a][0] === P[b][0] ? 12 : 0)}" y="${(P[a][1] + P[b][1]) / 2 - 7}">${w}</text>`; });
      Object.keys(P).forEach(k => { o += box(P[k][0] - 24, P[k][1] - 20, 48, 40, k, k === f.cur || (f.path && f.path.includes(k)), f.dist[k] === undefined ? '∞' : String(f.dist[k])); });
      svg.innerHTML = o; cap.innerHTML = `<b>${esc(f.t)}</b>${esc(f.m)}`;
      tab.innerHTML = `<tr><th>Place</th>${Object.keys(P).map(k => `<th>${k}</th>`).join('')}<th>Queue, cheapest first</th></tr><tr><td>Cheapest known</td>${Object.keys(P).map(k => `<td class="${f.done.includes(k) ? 'fin' : ''}">${f.dist[k] === undefined ? '∞' : f.dist[k]}${f.done.includes(k) ? ' ✓' : ''}</td>`).join('')}<td class="mono">${f.pq.slice().sort((a, b) => a[1] - b[1]).map(x => x[0] + ':' + x[1]).join('  ') || '—'}</td></tr>`;
      out.textContent = `${i + 1} / ${frames.length}`; }
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); } if (a === 'next') { stop(); i = Math.min(frames.length - 1, i + 1); }
      if (a === 'play') { if (timer) { stop(); return; } if (i >= frames.length - 1) i = 0; ev.target.textContent = 'Pause'; timer = setInterval(() => { if (i >= frames.length - 1) { stop(); return; } i++; draw(); }, 1800); }
      draw(); });
    draw(); return stop;
  };

  // ---- test-first kits: the tests really run, in this page ------------------
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const K = window.PATH_KITS = {
    bsearch: { name: 'Binary search', uses: [['Database indexes', 'finding one row among a billion in about 30 steps'], ['git bisect', 'finding the commit that broke the build'], ['Autocomplete and dictionaries', 'the first word starting with "pre"'], ['Any yes/no boundary', 'the largest upload size the server still accepts']],
      prompt: 'Implement binarySearch(sortedArray, target) in JavaScript. Return the index of target, or -1 if it is absent. The array is sorted ascending and may be empty.\n\nBefore writing the function, write the tests: empty array, one element (present and absent), target at the first and last index, target smaller and larger than everything, and a property test that compares against indexOf for 200 random sorted arrays. Show me the tests failing, then implement. Do not change the tests afterwards.',
      v1: function binarySearch(a, t) {
        let lo = 0, hi = a.length - 1;
        while (lo < hi) {            // stops one step too early
          const mid = (lo + hi) >> 1;
          if (a[mid] === t) return mid;
          if (a[mid] < t) lo = mid + 1; else hi = mid - 1;
        }
        return -1;
      },
      v2: function binarySearch(a, t) {
        let lo = 0, hi = a.length - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (a[mid] === t) return mid;
          if (a[mid] < t) lo = mid + 1; else hi = mid - 1;
        }
        return -1;
      },
      bug: 'The loop condition is lo < hi, so when the range narrows to a single element it is never checked. Try it by hand on [1, 3, 5, 7, 9] looking for 5 and it works, which is exactly why it survives a quick manual check.',
      tests: [['finds a value in the middle', f => f([1, 3, 5, 7, 9], 5) === 2], ['empty array returns -1', f => f([], 4) === -1], ['single element, present', f => f([4], 4) === 0], ['finds the last element', f => f([1, 3, 5, 7], 7) === 3], ['finds the first element', f => f([1, 3, 5, 7], 1) === 0], ['absent value returns -1', f => f([1, 3, 5, 7], 4) === -1],
        ['agrees with indexOf on 200 random arrays', f => { for (let r = 0; r < 200; r++) { const a = [...new Set(Array.from({ length: r % 12 }, (_, k) => (k * 7 + r * 3) % 23))].sort((x, y) => x - y); for (let t = 0; t < 24; t++) if (f(a, t) !== a.indexOf(t)) return false; } return true; }]] },
    mergesort: { name: 'Merge sort', uses: [['Your language\'s built-in sort', 'Python, Java and JavaScript use merge-based sorts'], ['Sorting a table by two columns', 'needs a stable sort: sort by name, then by date'], ['Files too big for memory', 'sort chunks, then merge them'], ['Merging two sorted feeds', 'timelines, logs from two servers']],
      prompt: 'Implement mergeSort(items, key) in JavaScript: returns a new array sorted ascending by key(item), and must be stable (items with equal keys keep their original order). Do not use Array.prototype.sort.\n\nTests first: empty, one item, already sorted, reversed, duplicates, a stability test with records that share a key, a check that the input is not modified, and a comparison against the built-in sort on 100 random arrays.',
      v1: function mergeSort(xs, key) {
        if (xs.length < 2) return xs.slice();
        const mid = xs.length >> 1;
        const L = mergeSort(xs.slice(0, mid), key), R = mergeSort(xs.slice(mid), key);
        const out = []; let i = 0, j = 0;
        while (i < L.length && j < R.length)
          out.push(key(L[i]) < key(R[j]) ? L[i++] : R[j++]);   // ties take from the right
        return out.concat(L.slice(i), R.slice(j));
      },
      v2: function mergeSort(xs, key) {
        if (xs.length < 2) return xs.slice();
        const mid = xs.length >> 1;
        const L = mergeSort(xs.slice(0, mid), key), R = mergeSort(xs.slice(mid), key);
        const out = []; let i = 0, j = 0;
        while (i < L.length && j < R.length)
          out.push(key(L[i]) <= key(R[j]) ? L[i++] : R[j++]);
        return out.concat(L.slice(i), R.slice(j));
      },
      bug: 'On a tie it takes the item from the right half, so equal items swap order. Numbers still come out sorted, so a test that only sorts numbers cannot see it. The stability test can.',
      tests: [['sorts numbers', f => same(f([3, 1, 2], x => x), [1, 2, 3])], ['empty and single', f => same(f([], x => x), []) && same(f([7], x => x), [7])], ['handles duplicates', f => same(f([2, 1, 2, 1], x => x), [1, 1, 2, 2])], ['does not modify the input', f => { const a = [3, 1, 2]; f(a, x => x); return same(a, [3, 1, 2]); }],
        ['is stable: equal keys keep their order', f => same(f([{ n: 'Ana', d: 2 }, { n: 'Bo', d: 1 }, { n: 'Cy', d: 2 }, { n: 'Di', d: 1 }], x => x.d).map(x => x.n), ['Bo', 'Di', 'Ana', 'Cy'])],
        ['agrees with the built-in sort on 100 arrays', f => { for (let r = 0; r < 100; r++) { const a = Array.from({ length: r % 15 }, (_, k) => (k * 11 + r * 5) % 17); if (!same(f(a, x => x), a.slice().sort((x, y) => x - y))) return false; } return true; }]] },
    twosum: { name: 'Hash map lookup', uses: [['Removing duplicates', 'have I seen this email before?'], ['Joining two lists', 'match orders to customers by id'], ['Caches', 'look up a computed result by its input'], ['Counting', 'how many times each word appears']],
      prompt: 'Implement pairWithSum(numbers, target) in JavaScript: return the indices [i, j] (i < j) of two different elements that add up to target, or null. It must run in one pass, O(n), using a Map.\n\nTests first: a simple hit, no hit, negative numbers, the same value used twice ([3, 3] with target 6), and the trap where one element is exactly half the target ([3, 1] with target 6 must be null).',
      v1: function pairWithSum(nums, target) {
        const seen = new Map();
        nums.forEach((x, i) => seen.set(x, i));          // fills the map first
        for (let i = 0; i < nums.length; i++) {
          const j = seen.get(target - nums[i]);
          if (j !== undefined) return [Math.min(i, j), Math.max(i, j)];
        }
        return null;
      },
      v2: function pairWithSum(nums, target) {
        const seen = new Map();
        for (let i = 0; i < nums.length; i++) {
          const j = seen.get(target - nums[i]);
          if (j !== undefined) return [j, i];
          seen.set(nums[i], i);
        }
        return null;
      },
      bug: 'It fills the map before searching, so an element can be paired with itself: [3, 1] with target 6 returns [0, 0]. Checking before inserting fixes it and makes it a true single pass.',
      tests: [['finds a pair', f => same(f([2, 7, 11, 15], 9), [0, 1])], ['returns null when there is none', f => f([1, 2, 3], 99) === null], ['works with negatives', f => same(f([-4, 10, 4], 0), [0, 2])], ['two equal values', f => same(f([3, 3], 6), [0, 1])], ['never pairs an element with itself', f => f([3, 1], 6) === null]] },
    brackets: { name: 'Stack: matching brackets', uses: [['Compilers and linters', 'is every { closed?'], ['Editors', 'highlighting the matching bracket'], ['Undo and redo', 'two stacks'], ['Parsing HTML, JSON, maths', 'anything nested']],
      prompt: 'Implement isBalanced(text) in JavaScript: true if every (, [ and { is closed by the right bracket in the right order. Ignore all other characters.\n\nTests first: empty string, simple pairs, nested, wrong order "(]", a closer with nothing open ")", an opener never closed "((", and real code with other characters in it.',
      v1: function isBalanced(text) {
        const pair = { ')': '(', ']': '[', '}': '{' }, stack = [];
        for (const c of text) {
          if ('([{'.includes(c)) stack.push(c);
          else if (pair[c] && stack.pop() !== pair[c]) return false;
        }
        return true;                 // forgets what is still open
      },
      v2: function isBalanced(text) {
        const pair = { ')': '(', ']': '[', '}': '{' }, stack = [];
        for (const c of text) {
          if ('([{'.includes(c)) stack.push(c);
          else if (pair[c] && stack.pop() !== pair[c]) return false;
        }
        return stack.length === 0;
      },
      bug: 'It returns true at the end without checking that the stack is empty, so "((" passes. Forgetting the leftover state is the most common stack bug.',
      tests: [['empty string is balanced', f => f('') === true], ['simple pairs', f => f('()[]{}') === true], ['nested', f => f('{[()]}') === true], ['wrong order', f => f('(]') === false], ['closer with nothing open', f => f(')') === false], ['opener never closed', f => f('((') === false], ['real code', f => f('if (a[0]) { run(b); }') === true]] },
    window: { name: 'Sliding window', uses: [['Rate limiting', 'requests in the last 60 seconds'], ['Monitoring', 'error rate over the last 5 minutes'], ['Charts', 'moving averages'], ['Text', 'longest run without a repeat']],
      prompt: 'Implement longestUnique(text) in JavaScript: the length of the longest substring with no repeated character, in O(n) with a sliding window.\n\nTests first: empty string, all the same character, all different, a repeat at the start, and "abba" (the left edge must never move backwards).',
      v1: function longestUnique(text) {
        const last = new Map(); let left = 0, best = 0;
        for (let r = 0; r < text.length; r++) {
          if (last.has(text[r])) left = last.get(text[r]) + 1;   // can jump backwards
          last.set(text[r], r);
          best = Math.max(best, r - left + 1);
        }
        return best;
      },
      v2: function longestUnique(text) {
        const last = new Map(); let left = 0, best = 0;
        for (let r = 0; r < text.length; r++) {
          if (last.has(text[r])) left = Math.max(left, last.get(text[r]) + 1);
          last.set(text[r], r);
          best = Math.max(best, r - left + 1);
        }
        return best;
      },
      bug: 'On "abba", when the second "a" arrives the left edge jumps back to index 1, behind where it already was, and the window wrongly includes both b\'s. This is the textbook sliding-window bug and "abba" is the textbook test for it.',
      tests: [['empty string', f => f('') === 0], ['all the same', f => f('aaaa') === 1], ['all different', f => f('abcd') === 4], ['classic example', f => f('abcabcbb') === 3], ['left edge never moves back', f => f('abba') === 2], ['longer case', f => f('pwwkewabc') === 6]] },
    bfs: { name: 'Breadth-first shortest path', uses: [['Maps and games', 'fewest moves from A to B'], ['Social graphs', 'how many connections apart?'], ['Web crawlers', 'pages within 3 clicks'], ['Build systems', 'what depends on this module?']],
      prompt: 'Implement shortestHops(graph, from, to) in JavaScript, where graph is an object mapping a node to an array of neighbours. Return the smallest number of edges between from and to, or -1 if unreachable. Use breadth-first search with a queue.\n\nTests first: from equals to (0), direct neighbour (1), a graph with a short and a long route, a cycle (must terminate), and an unreachable node.',
      v1: function shortestHops(graph, from, to) {
        const stack = [[from, 0]], seen = new Set([from]);
        while (stack.length) {
          const [node, d] = stack.pop();          // pop takes the newest: depth-first
          if (node === to) return d;
          for (const nb of graph[node] || [])
            if (!seen.has(nb)) { seen.add(nb); stack.push([nb, d + 1]); }
        }
        return -1;
      },
      v2: function shortestHops(graph, from, to) {
        const queue = [[from, 0]], seen = new Set([from]);
        while (queue.length) {
          const [node, d] = queue.shift();
          if (node === to) return d;
          for (const nb of graph[node] || [])
            if (!seen.has(nb)) { seen.add(nb); queue.push([nb, d + 1]); }
        }
        return -1;
      },
      bug: 'One word: pop() instead of shift(). That turns the queue into a stack and the search into depth-first, which finds a route but not the shortest. It passes every test where only one route exists.',
      tests: [['same node is 0 hops', f => f({ a: ['b'], b: ['a'] }, 'a', 'a') === 0], ['direct neighbour', f => f({ a: ['b'], b: ['a'] }, 'a', 'b') === 1], ['unreachable', f => f({ a: ['b'], b: ['a'], z: [] }, 'a', 'z') === -1], ['cycle terminates', f => f({ a: ['b'], b: ['c'], c: ['a'] }, 'a', 'c') === 2],
        ['picks the short route over the long one', f => f({ a: ['e', 'b'], b: ['c'], c: ['d'], d: ['e'], e: [] }, 'a', 'e') === 1 && f({ s: ['x', 'p'], p: ['q'], q: ['t'], x: ['t'], t: [] }, 's', 't') === 2]] },
    topk: { name: 'Heap: top k', uses: [['Leaderboards', 'top 10 of 5 million players'], ['Search results', 'the 20 best matches'], ['Schedulers', 'which job runs next'], ['Monitoring', 'the 5 slowest requests this hour']],
      prompt: 'Implement topK(numbers, k) in JavaScript: the k largest values, largest first. Do not sort the whole input; keep a min-heap of size k so it works on a stream too large to hold in memory.\n\nTests first: k of 0, k larger than the input, duplicates, negative numbers, and a comparison with sort-and-slice on 100 random arrays.',
      v1: function topK(nums, k) {
        const heap = [];                           // kept sorted ascending, heap[0] is smallest
        for (const x of nums) {
          if (heap.length < k) { heap.push(x); heap.sort((a, b) => a - b); }
          else if (x > heap[0]) { heap[0] = x; }   // replaces but does not restore order
        }
        return heap.sort((a, b) => b - a);
      },
      v2: function topK(nums, k) {
        const heap = [];
        for (const x of nums) {
          if (heap.length < k) { heap.push(x); heap.sort((a, b) => a - b); }
          else if (k > 0 && x > heap[0]) { heap[0] = x; heap.sort((a, b) => a - b); }
        }
        return heap.sort((a, b) => b - a);
      },
      bug: 'After replacing the smallest it does not restore the order, so heap[0] is no longer the smallest and a later value evicts the wrong item. (A real heap would sift down in O(log k); the sort here stands in for that to keep the example short.)',
      tests: [['three largest', f => same(f([5, 1, 9, 3, 7], 3), [9, 7, 5])], ['k of 0', f => same(f([1, 2], 0), [])], ['k larger than input', f => same(f([2, 1], 5), [2, 1])], ['duplicates', f => same(f([4, 4, 4, 1], 2), [4, 4])], ['negatives', f => same(f([-5, -1, -3], 2), [-1, -3])],
        ['agrees with sort-and-slice on 100 arrays', f => { for (let r = 0; r < 100; r++) { const a = Array.from({ length: 4 + r % 14 }, (_, q) => (q * 13 + r * 7) % 31), k = 1 + r % 4; if (!same(f(a, k), a.slice().sort((x, y) => y - x).slice(0, k))) return false; } return true; }]] },
    coins: { name: 'Dynamic programming: fewest coins', uses: [['Giving change', 'and any "fewest steps to reach a total"'], ['Diff tools', 'the smallest edit between two files'], ['Spell check', 'edit distance between words'], ['Planning', 'best value within a budget']],
      prompt: 'Implement fewestCoins(coins, amount) in JavaScript: the smallest number of coins that add up to amount, or -1 if impossible. Coins may be reused. Use bottom-up dynamic programming.\n\nTests first: amount 0, a single coin, an impossible amount, and coins [1, 3, 4] with amount 6, where taking the biggest coin first gives the wrong answer.',
      v1: function fewestCoins(coins, amount) {
        let count = 0;                           // greedy: always the biggest coin that fits
        for (const c of coins.slice().sort((a, b) => b - a))
          while (amount >= c) { amount -= c; count++; }
        return amount === 0 ? count : -1;
      },
      v2: function fewestCoins(coins, amount) {
        const best = Array(amount + 1).fill(Infinity);
        best[0] = 0;
        for (let a = 1; a <= amount; a++)
          for (const c of coins)
            if (c <= a && best[a - c] + 1 < best[a]) best[a] = best[a - c] + 1;
        return best[amount] === Infinity ? -1 : best[amount];
      },
      bug: 'The model wrote a greedy solution. Greedy is right for ordinary currency and wrong in general: with coins 1, 3, 4 and amount 6 it takes 4 + 1 + 1 (three coins) when 3 + 3 is two. A plausible algorithm that is correct on the obvious examples is the hardest kind of bug to see by reading.',
      tests: [['amount 0 needs no coins', f => f([1, 2], 0) === 0], ['ordinary coins', f => f([1, 5, 10, 25], 30) === 2], ['impossible amount', f => f([5, 10], 3) === -1], ['greedy gives the wrong answer here', f => f([1, 3, 4], 6) === 2], ['greedy dead-ends here', f => f([4, 3], 6) === 2]] },
    lru: { name: 'LRU cache', uses: [['Browser and CDN caches', 'keep what was used recently, drop the rest'], ['Database buffer pools', 'which pages stay in memory'], ['Memoising slow calls', 'with a cap so memory cannot grow forever'], ['LLM apps', 'caching embeddings and repeated answers']],
      prompt: 'Implement makeLRU(capacity) in JavaScript, returning { get(key), set(key, value) }. When full, set evicts the least recently used key. Both get and set count as use. get returns undefined for a missing key. Both operations must be O(1); you may rely on Map keeping insertion order.\n\nTests first: basic get and set, eviction of the oldest, a get that saves a key from eviction, and overwriting an existing key (must not evict anything and must refresh it).',
      v1: function makeLRU(capacity) {
        const m = new Map();
        return {
          get(k) { return m.get(k); },               // reading does not count as use
          set(k, v) {
            if (m.size >= capacity && !m.has(k)) m.delete(m.keys().next().value);
            m.delete(k); m.set(k, v);
          }
        };
      },
      v2: function makeLRU(capacity) {
        const m = new Map();
        return {
          get(k) { if (!m.has(k)) return undefined; const v = m.get(k); m.delete(k); m.set(k, v); return v; },
          set(k, v) {
            if (m.size >= capacity && !m.has(k)) m.delete(m.keys().next().value);
            m.delete(k); m.set(k, v);
          }
        };
      },
      bug: 'get does not mark the key as recently used, so this is a first-in-first-out cache wearing an LRU label. It caches, it evicts, it looks right in a demo, and it throws away your hottest entry.',
      tests: [['stores and returns', f => { const c = f(2); c.set('a', 1); return c.get('a') === 1 && c.get('zz') === undefined; }], ['evicts the oldest', f => { const c = f(2); c.set('a', 1); c.set('b', 2); c.set('c', 3); return c.get('a') === undefined && c.get('c') === 3; }],
        ['a read saves a key from eviction', f => { const c = f(2); c.set('a', 1); c.set('b', 2); c.get('a'); c.set('c', 3); return c.get('a') === 1 && c.get('b') === undefined; }],
        ['overwriting refreshes and evicts nothing', f => { const c = f(2); c.set('a', 1); c.set('b', 2); c.set('a', 9); c.set('c', 3); return c.get('a') === 9 && c.get('b') === undefined; }]] },
    dijkstra: { name: 'Dijkstra', uses: [['Maps', 'fastest route, not fewest turns'], ['Network routing', 'lowest-latency path between data centres'], ['Logistics', 'cheapest shipping route'], ['Games', 'movement cost over mixed terrain']],
      prompt: 'Implement cheapest(graph, from, to) in JavaScript, where graph maps a node to an array of [neighbour, cost] pairs and costs are never negative. Return the lowest total cost, or Infinity if unreachable. Use Dijkstra\'s algorithm.\n\nTests first: from equals to, a single edge, unreachable, and a graph where the route with the fewest edges is NOT the cheapest. Also assert that the function throws on a negative cost.',
      v1: function cheapest(graph, from, to) {
        const queue = [[from, 0]], seen = new Set([from]);
        while (queue.length) {
          const [node, cost] = queue.shift();        // plain queue: breadth-first, ignores cost
          if (node === to) return cost;
          for (const [nb, w] of graph[node] || [])
            if (!seen.has(nb)) { seen.add(nb); queue.push([nb, cost + w]); }
        }
        return Infinity;
      },
      v2: function cheapest(graph, from, to) {
        const dist = { [from]: 0 }, done = new Set(), queue = [[from, 0]];
        while (queue.length) {
          queue.sort((a, b) => a[1] - b[1]);
          const [node, cost] = queue.shift();
          if (done.has(node)) continue;
          done.add(node);
          if (node === to) return cost;
          for (const [nb, w] of graph[node] || []) {
            if (w < 0) throw new Error('negative cost');
            if (dist[nb] === undefined || cost + w < dist[nb]) { dist[nb] = cost + w; queue.push([nb, dist[nb]]); }
          }
        }
        return Infinity;
      },
      bug: 'It is breadth-first search with the costs added up along the way. It returns the cost of the route with the fewest edges, which is right whenever that also happens to be the cheapest. It also never rejects negative costs.',
      tests: [['same node costs 0', f => f({ a: [] }, 'a', 'a') === 0], ['single edge', f => f({ a: [['b', 4]], b: [] }, 'a', 'b') === 4], ['unreachable is Infinity', f => f({ a: [], b: [] }, 'a', 'b') === Infinity],
        ['cheapest is not the fewest edges', f => f({ a: [['f', 15], ['c', 2]], c: [['b', 1]], b: [['f', 3]], f: [] }, 'a', 'f') === 6],
        ['rejects a negative cost', f => { try { f({ a: [['b', -1]], b: [] }, 'a', 'b'); return false; } catch (err) { return true; } }]] }
  };
  const src = fn => { const lines = fn.toString().split('\n'); const pad = Math.min(...lines.slice(1).filter(l => l.trim()).map(l => l.match(/^ */)[0].length)); return lines.map((l, k) => k ? l.slice(pad) : l).join('\n'); };
  D.kit = el => {
    const k = K[el.dataset.key]; if (!k) { el.remove(); return; }
    let ver = 'v1', timer = null, ran = false;
    el.classList.add('kit');
    el.innerHTML = `<div class="hd">Build it with AI, test-first · ${esc(k.name)}</div>
      <div class="kuses">${k.uses.map(u => `<div><b>${esc(u[0])}</b><span>${esc(u[1])}</span></div>`).join('')}</div>
      <div class="prompt"><div class="prompt-bar"><span>1 · The prompt: tests before code</span><button class="btn copy" data-copy>Copy</button></div><pre>${esc(k.prompt)}</pre></div>
      <div class="kgrid"><div><h5 data-ih></h5><pre class="kcode" data-impl></pre></div>
      <div><h5>3 · The tests, running in this page</h5><ul class="ktests">${k.tests.map(t => `<li><i></i><span>${esc(t[0])}</span></li>`).join('')}</ul></div></div>
      <div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn primary" data-a="run">Run the tests</button><button class="btn" data-a="fix" disabled>Apply the fix and re-run</button><button class="btn" data-a="src">Show test code</button><output></output></div>
      <pre class="kcode" data-tsrc hidden>${esc(k.tests.map(t => `test(${JSON.stringify(t[0])}, ${t[1].toString()});`).join('\n'))}</pre>`;
    const cap = el.querySelector('.cap'), out = el.querySelector('output'), lis = [...el.querySelectorAll('.ktests li')];
    function paint() { el.querySelector('[data-ih]').textContent = ver === 'v1' ? '2 · What the model wrote first' : '2 · After the fix'; el.querySelector('[data-impl]').textContent = src(k[ver]); }
    function run() { clearInterval(timer); lis.forEach(li => { li.className = ''; }); let i = 0, pass = 0; out.textContent = 'running…';
      const one = () => { if (i >= k.tests.length) { clearInterval(timer); ran = true; const all = pass === k.tests.length; out.textContent = `${pass} of ${k.tests.length} passed`;
          cap.innerHTML = all ? (ver === 'v2' ? '<b>All green, and now it means something</b>The tests were written before the code and failed first, so passing them is evidence. Your part was the prompt and the list of cases. Keep the tests in the repository: they protect this function from the next change, whoever makes it.' : '<b>All green</b>')
            : `<b>${k.tests.length - pass} test${k.tests.length - pass > 1 ? 's' : ''} failed: the code looked right and was not</b>${esc(k.bug)}`;
          el.querySelector('[data-a=fix]').disabled = all; return; }
        let ok = false; try { ok = k.tests[i][1](k[ver]) === true; } catch (err) { ok = false; }
        lis[i].className = ok ? 'ok' : 'no'; if (ok) pass++; i++; };
      timer = setInterval(one, 260); one(); }
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'run') run();
      if (a === 'fix') { ver = 'v2'; paint(); run(); }
      if (a === 'src') { const p = el.querySelector('[data-tsrc]'); p.hidden = !p.hidden; ev.target.textContent = p.hidden ? 'Show test code' : 'Hide test code'; } });
    paint(); cap.innerHTML = '<b>Read the code first. Would you approve it?</b>Then run the tests. These are real: the function on the left is executed against each case in your browser.';
    return () => clearInterval(timer);
  };

  // ---- the verified loop ------------------------------------------------------
  const LOOP = [
    ['Spec', 0, 'required', 'You write what is wanted', 'Who it is for, what done looks like as checkable statements, and what is out of scope. No model can supply this, because it is a decision about what you want.', 'A short spec in the repository'],
    ['Plan', 1, '', 'The agent proposes a plan', 'It reads the code and lists the files it will change, the tests it will write and what is unclear. Nothing has been edited yet.', 'A plan you can read in two minutes'],
    ['Contract', 0, 'required', 'You approve the plan and the tests', 'The agent drafts tests from your spec and shows them failing. You check they describe what you asked for. From here on they are read-only for the agent: they are the contract.', 'Failing tests, committed and locked'],
    ['Build', 1, '', 'The agent implements', 'It writes code and runs the tests in a loop until they pass, in small commits. It can work alone here because pass and fail are unambiguous.', 'Small commits, tests passing locally'],
    ['Gates', 2, '', 'The pipeline checks everything again', 'On a clean machine: tests, types, lint, dependency and secret scans, and a guard that fails if tests were deleted or weakened. Nobody\'s word is taken for it, including the agent\'s.', 'A green pipeline run linked to the commit'],
    ['AI review', 1, '', 'A second model reviews the diff', 'A fresh session that never saw the task hunts for bugs, security holes and shortcuts. It shares none of the first agent\'s assumptions.', 'Review comments on the pull request'],
    ['Review', 0, 'by risk', 'You review what could hurt', 'Line by line for sign-in, money, personal data and anything that cannot be undone. A skim for the rest. This is where your attention buys the most.', 'Your approval on the pull request'],
    ['Release', 2, '', 'Staged release', 'A preview environment for the branch, then 5% of traffic, then everyone, with automatic rollback if errors rise.', 'A deploy record and a way back'],
    ['Observe', 2, '', 'Production tells the truth', 'Error rates, latency and the product metric are watched against a target. For AI features, evals run on real traffic.', 'Dashboards and alerts'],
    ['Decide', 0, 'required', 'You decide what happens next', 'Keep, change or remove. Whatever went wrong becomes a new test or a new line in the agent\'s instruction file, so the loop gets stricter each time round.', 'A decision, and a rule added']
  ];
  D.aiCycle = el => {
    let i = 0, timer = null; const X = k => 92 + k * 66, Y = l => 60 + l * 62, LN = ['You', 'AI agent', 'Automation'];
    el.innerHTML = `<div class="hd">The verified loop: a development cycle you can trust</div>
      <p class="goal">Generating code is fast and cheap, so the cycle is now organised around proof. Every stage leaves evidence the next one checks. A person is required at three points and reviews by risk at a fourth.</p>
      <div class="scroll"><svg class="dg" viewBox="0 0 760 244" role="img" aria-label="Ten stages across three lanes: you, the AI agent, and automation"></svg></div>
      <div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next stage</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    function draw() { let o = `<defs><marker id="cya" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="mk" d="M0 0L10 5L0 10z"/></marker></defs>`;
      LN.forEach((t, l) => { o += `<rect class="frame" x="6" y="${Y(l) - 26}" width="748" height="52" rx="10"/><text class="sub" x="14" y="${Y(l) + 4}">${t}</text>`; });
      LOOP.forEach((st, k) => { if (k < LOOP.length - 1) { const nx = LOOP[k + 1]; o += `<line class="edge${k === i - 1 ? ' on' : ''}" x1="${X(k) + (st[1] === nx[1] ? 31 : 0)}" y1="${Y(st[1]) + (st[1] === nx[1] ? 0 : nx[1] > st[1] ? 17 : -17)}" x2="${X(k + 1) - (st[1] === nx[1] ? 34 : 12)}" y2="${Y(nx[1]) + (st[1] === nx[1] ? 0 : nx[1] > st[1] ? -21 : 21)}" marker-end="url(#cya)"/>`; } });
      LOOP.forEach((st, k) => { o += `<rect class="box${k === i ? ' on' : ''}${st[2] ? ' hum' : ''}" x="${X(k) - 31}" y="${Y(st[1]) - 17}" width="62" height="34" rx="8"/><text text-anchor="middle" class="sub" x="${X(k)}" y="${Y(st[1]) + 4}">${st[0]}</text>`; });
      o += `<path class="edge" d="M${X(9)} ${Y(0) - 17} V10 H${X(0)} V${Y(0) - 21}" marker-end="url(#cya)"/><text class="sub" text-anchor="middle" x="400" y="26">what you learned becomes a new test or a new rule</text>`;
      svg.innerHTML = o; const st = LOOP[i];
      cap.innerHTML = `<b>${i + 1}. ${esc(st[3])}</b>${esc(st[4])}<span class="evi"><span class="pill${st[2] ? ' solid' : ''}">${st[2] === 'required' ? 'Human required' : st[2] ? 'Human, by risk' : st[1] === 1 ? 'AI does this' : 'Automated'}</span> Evidence left behind: ${esc(st[5])}</span>`;
      out.textContent = `${i + 1} / ${LOOP.length}`; el.querySelector('[data-a=prev]').disabled = i === 0; el.querySelector('[data-a=next]').disabled = i === LOOP.length - 1; }
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); } if (a === 'next') { stop(); i = Math.min(LOOP.length - 1, i + 1); }
      if (a === 'play') { if (timer) { stop(); return; } if (i >= LOOP.length - 1) i = 0; ev.target.textContent = 'Pause'; timer = setInterval(() => { if (i >= LOOP.length - 1) { stop(); return; } i++; draw(); }, 4200); }
      draw(); });
    draw(); return stop;
  };

  // ---- feature branches ---------------------------------------------------------
  D.branchFlow = el => {
    const ST = [
      ['main is always releasable', 'Every commit on main has passed the pipeline and could go to production right now. Everything else in this lesson exists to keep that true.'],
      ['Branch off for one small change', '<code>git switch -c feat/payment-links</code>. A branch is a private copy of the history. One branch per task, and when agents work in parallel, one branch (or worktree) per agent.'],
      ['Commit in small steps', 'You or the agent commit as each piece works. Small commits are easy to review and easy to undo.'],
      ['Push and open a pull request', 'The pull request is the proposal: "merge this into main". Opening it starts two things automatically: the pipeline, and a preview environment with its own URL.'],
      ['Meanwhile, main moves', 'A teammate merged something. The longer your branch lives, the further it drifts and the worse the eventual conflict. Pull main into your branch daily.'],
      ['Bring main in, resolve the conflict', 'Two changes touched the same lines. Git stops and asks. An agent can propose the resolution; you read it, because a wrong merge compiles perfectly well.'],
      ['Checks pass, review approves', 'Green pipeline, a cold AI review, and a human approval sized to the risk. Branch protection makes main refuse anything without these.'],
      ['Merge, deploy, delete the branch', 'One squashed commit lands on main, the pipeline runs again and deploys it. The branch is deleted. Total life: ideally under two days. Unfinished features hide behind a flag instead of living on a long branch.']
    ];
    let i = 0, timer = null;
    el.innerHTML = `<div class="hd">One change, from branch to main</div><div class="scroll"><svg class="dg" viewBox="0 0 740 210" role="img" aria-label="A git history with a main line and a feature branch"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next step</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    const dot = (x, y, t, on, cls) => `<circle class="cm${on ? ' on' : ''}${cls ? ' ' + cls : ''}" cx="${x}" cy="${y}" r="11"/>${t ? `<text class="sub" text-anchor="middle" x="${x}" y="${y + (y < 100 ? -18 : 26)}">${t}</text>` : ''}`;
    function draw() { let o = `<text x="14" y="64">main</text><line class="edge" x1="70" y1="60" x2="${i >= 7 ? 700 : i >= 4 ? 470 : 240}" y2="60"/>`;
      o += dot(100, 60, 'a1', false) + dot(200, 60, 'a2', i === 0);
      if (i >= 4) o += dot(430, 60, 'teammate', i === 4);
      if (i >= 1) { o += `<text x="14" y="154">feat/links</text><path class="edge${i === 1 ? ' on' : ''}" d="M200 71 C 200 150, 240 150, 280 150"/><line class="edge" x1="280" y1="150" x2="${i >= 5 ? 560 : i >= 2 ? 390 : 290}" y2="150"/>`; }
      if (i >= 2) o += dot(300, 150, 'tests', i === 2) + dot(380, 150, 'code', i === 2);
      if (i >= 3 && i < 7) o += `<rect class="box${i === 3 || i === 6 ? ' on' : ''}" x="596" y="118" width="134" height="64" rx="8"/><text text-anchor="middle" x="663" y="138">Pull request</text><text class="sub" text-anchor="middle" x="663" y="154">pipeline: ${i >= 6 ? 'passed ✓' : i === 5 ? 're-running' : 'running'}</text><text class="sub" text-anchor="middle" x="663" y="170">${i >= 6 ? 'approved ✓' : 'preview-142.app'}</text>`;
      if (i >= 5) o += `<path class="edge${i === 5 ? ' on' : ''}" d="M430 71 C 430 130, 470 150, 500 150"/>` + dot(520, 150, 'merge main', i === 5);
      if (i >= 7) o += `<path class="edge on" d="M531 150 C 590 150, 600 60, 629 60"/>` + dot(640, 60, 'squash', true) + `<text class="sub" text-anchor="middle" x="640" y="92">deployed</text>`;
      svg.innerHTML = o; cap.innerHTML = `<b>${esc(ST[i][0])}</b>${ST[i][1]}`; out.textContent = `${i + 1} / ${ST.length}`;
      el.querySelector('[data-a=prev]').disabled = i === 0; el.querySelector('[data-a=next]').disabled = i === ST.length - 1; }
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); } if (a === 'next') { stop(); i = Math.min(ST.length - 1, i + 1); }
      if (a === 'play') { if (timer) { stop(); return; } if (i >= ST.length - 1) i = 0; ev.target.textContent = 'Pause'; timer = setInterval(() => { if (i >= ST.length - 1) { stop(); return; } i++; draw(); }, 3200); }
      draw(); });
    draw(); return stop;
  };

  // ---- deploy strategies ----------------------------------------------------
  D.deployViz = el => {
    const o6 = 'oooooo', F = (srv, pct, err, t, m, idle) => ({ srv, pct, err, t, m, idle });
    const PLAN = {
      rolling: { name: 'Rolling', good: [F(o6, 0, 0, 'Version 1 on six servers', 'All traffic on the old version.'), F('nnoooo', 33, 0, 'Replace two', 'Two servers are taken out, updated and put back once their health check passes.'), F('nnnnoo', 67, 0, 'Replace two more', 'Old and new run side by side, so the new version must cope with the old database schema and vice versa.'), F('nnnnnn', 100, 0, 'Done', 'No extra servers needed and no downtime. This is the default in most platforms.')],
        bad: [F(o6, 0, 0, 'Version 1 on six servers', 'All traffic on the old version.'), F('nnoooo', 33, 33, 'Replace two: errors appear', 'A third of requests now hit the broken version.'), F('oooooo', 0, 0, 'Health checks fail, rollout reverses', 'The platform stops and puts the old version back. About a third of users saw errors for a few minutes.')] },
      bluegreen: { name: 'Blue-green', good: [F(o6, 0, 0, 'Blue is live', 'Six servers on version 1.', 'xxxxxx'), F(o6, 0, 0, 'Start green beside it', 'A complete second set on version 2, receiving no users. Run smoke tests against it.', 'nnnnnn'), F('nnnnnn', 100, 0, 'Flip the switch', 'The load balancer sends everyone to green in one move.', 'oooooo'), F('nnnnnn', 100, 0, 'Keep blue for an hour', 'If anything looks wrong, flipping back takes seconds. Cost: double the servers during the release.', 'oooooo')],
        bad: [F(o6, 0, 0, 'Blue is live', 'Six servers on version 1.', 'xxxxxx'), F(o6, 0, 0, 'Start green beside it', 'Smoke tests pass. The bug only appears with real traffic.', 'nnnnnn'), F('nnnnnn', 100, 100, 'Flip: everyone gets the bug', 'All users are affected at once. That is the weakness of an all-at-once switch.', 'oooooo'), F(o6, 0, 0, 'Flip back', 'Seconds later everyone is on blue again. Fast recovery, but nobody was spared.', 'nnnnnn')] },
      canary: { name: 'Canary', good: [F(o6, 0, 0, 'Version 1 everywhere', ''), F('nooooo', 5, 0, 'One server, 5% of traffic', 'A small slice of real users gets version 2. Its error rate and latency are compared with the rest.'), F('nnnooo', 50, 0, 'Metrics look the same: widen', 'Promotion is automatic when the canary is as healthy as the baseline.'), F('nnnnnn', 100, 0, 'Everyone', 'Slower than the others, and the safest for anything you cannot fully test beforehand.')],
        bad: [F(o6, 0, 0, 'Version 1 everywhere', ''), F('nooooo', 5, 5, 'One server, 5% of traffic: errors', 'The canary\'s error rate is far above the baseline.'), F(o6, 0, 0, 'Automatic rollback', 'The canary is removed without anyone being paged. One user in twenty saw the bug, briefly. This is why teams that deploy many times a day use canaries.')] },
      flag: { name: 'Feature flag', good: [F('nnnnnn', 0, 0, 'New code is deployed, switched off', 'Version 2 is on every server but the new feature sits behind a flag that is off. Deploying and releasing are now separate acts.'), F('nnnnnn', 5, 0, 'Turn it on for staff, then 5%', 'No deploy needed: the flag service decides per user.'), F('nnnnnn', 50, 0, 'Half of users', 'You can compare the two halves, which is an A/B test for free.'), F('nnnnnn', 100, 0, 'Everyone, then delete the flag', 'Old flags are clutter that hides bugs. Remove them once the feature is permanent.')],
        bad: [F('nnnnnn', 0, 0, 'New code is deployed, switched off', 'Nothing has changed for users.'), F('nnnnnn', 5, 5, 'On for 5%: errors', 'The feature misbehaves for the users who have it.'), F('nnnnnn', 0, 0, 'Turn the flag off', 'One click, a few seconds, no deploy and no rollback. The fix ships later behind the same flag.')] }
    };
    let strat = 'canary', bad = false, i = 0, timer = null;
    el.innerHTML = `<div class="hd">Four ways to release a new version</div><div class="ctl seg">${Object.keys(PLAN).map(k => `<button class="btn" data-s="${k}">${PLAN[k].name}</button>`).join('')}<label><input type="checkbox" data-bad> The new version has a bug</label></div>
      <div class="scroll"><svg class="dg" viewBox="0 0 720 200" role="img" aria-label="Servers running the old and new version and the share of traffic each receives"></svg></div><div class="cap" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next step</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output');
    const fr = () => PLAN[strat][bad ? 'bad' : 'good'];
    function draw() { const f = fr()[i]; let o = `<text class="sub" x="20" y="24">live servers</text>`;
      [...f.srv].forEach((c, k) => { o += `<rect class="srv ${c === 'n' ? 'new' : 'old'}" x="${20 + k * 76}" y="34" width="66" height="44" rx="8"/><text text-anchor="middle" x="${53 + k * 76}" y="61">${c === 'n' ? 'v2' : 'v1'}</text>`; });
      if (f.idle) { o += `<text class="sub" x="500" y="24">${f.idle[0] === 'x' ? '' : 'standing by, no traffic'}</text>`; [...f.idle].forEach((c, k) => { if (c !== 'x') o += `<rect class="srv idle" x="${500 + (k % 3) * 70}" y="${34 + Math.floor(k / 3) * 26}" width="62" height="20" rx="5"/><text class="sub" text-anchor="middle" x="${531 + (k % 3) * 70}" y="${48 + Math.floor(k / 3) * 26}">${c === 'n' ? 'v2' : 'v1'}</text>`; }); }
      o += `<text class="sub" x="20" y="112">users reaching the new ${strat === 'flag' ? 'feature' : 'version'}: ${f.pct}%</text><rect class="srv old" x="20" y="120" width="680" height="18" rx="9"/><rect class="srv new" x="20" y="120" width="${6.8 * f.pct}" height="18" rx="9"/>`;
      o += `<text class="sub" x="20" y="166">requests failing: ${f.err}%</text><rect class="srv old" x="20" y="174" width="680" height="14" rx="7"/><rect class="srv err" x="20" y="174" width="${6.8 * f.err}" height="14" rx="7"/>`;
      svg.innerHTML = o; cap.innerHTML = `<b>${esc(f.t)}</b>${esc(f.m)}`; out.textContent = `${i + 1} / ${fr().length}`;
      el.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === strat));
      el.querySelector('[data-a=prev]').disabled = i === 0; el.querySelector('[data-a=next]').disabled = i === fr().length - 1; }
    const stop = () => { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; };
    el.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (b.dataset.s) { stop(); strat = b.dataset.s; i = 0; }
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); } if (a === 'next') { stop(); i = Math.min(fr().length - 1, i + 1); }
      if (a === 'play') { if (timer) { stop(); return; } if (i >= fr().length - 1) i = 0; b.textContent = 'Pause'; timer = setInterval(() => { if (i >= fr().length - 1) { stop(); return; } i++; draw(); }, 2400); }
      draw(); });
    el.querySelector('[data-bad]').addEventListener('change', ev => { stop(); bad = ev.target.checked; i = 0; draw(); });
    draw(); return stop;
  };

  // ---- step-through diagrams --------------------------------------------------
  D.vEnvs = el => flow(el, {
    w: 760, h: 240, label: 'A change is promoted through local, pipeline, preview, staging and production environments',
    nodes: [n('local', 14, 40, 'Local', 'your machine'), n('ci', 162, 40, 'Pipeline', 'clean machine'), n('prev', 310, 40, 'Preview', 'one per branch'), n('stage', 458, 40, 'Staging', 'copy of production'), n('prod', 606, 40, 'Production', 'real users'),
      n('img', 162, 160, 'One built artifact', 'same image all the way', 270), n('cfg', 458, 160, 'Configuration', 'differs per environment', 272)],
    edges: [e('local', 'ci', 'push'), e('ci', 'prev'), e('prev', 'stage', 'merge'), e('stage', 'prod', 'promote'), e('ci', 'img', 'builds')],
    steps: [
      s('Local: fast and fake', 'Your laptop, or a cloud dev container. The app, a throwaway database with made-up data, and stubs for anything that costs money or sends email. One command should start all of it. This is also where your coding agent works.', ['local']),
      s('The pipeline: a clean machine', 'Every push is built and tested from scratch on a machine with nothing installed. "Works on my machine" is settled here. The build produces one artifact, usually a container image, tagged with the commit.', ['ci', 'img'], ['local-ci', 'ci-img']),
      s('Preview: one per pull request', 'The pipeline deploys the branch to a temporary environment with its own URL and an empty database. Reviewers, designers and the cold-review agent click the real thing instead of imagining it from a diff. It is destroyed when the branch merges.', ['prev'], ['ci-prev']),
      s('Staging: a rehearsal', 'A long-lived environment shaped like production: same services, same infrastructure code, realistic but anonymised data. Database migrations and risky integrations are rehearsed here.', ['stage'], ['prev-stage']),
      s('Production: real users, real data', 'Reached only through the pipeline, never by hand. Released gradually, watched, and reversible.', ['prod'], ['stage-prod']),
      s('Promote the same artifact', 'The image that passed in staging is the exact one that runs in production. Rebuilding per environment means you tested something different from what you shipped.', ['img']),
      s('Only configuration changes', 'Database address, API keys, feature flags, log level. These come from the environment, never from the code. Production secrets live in a secret manager that neither your laptop nor your agent can read.', ['cfg'])
    ]
  });
  D.vIac = el => flow(el, {
    w: 760, h: 240, label: 'The whole ecosystem described in files in the repository: container, pipeline, infrastructure, and how changes to them are applied',
    frames: [{ x: 8, y: 8, w: 232, h: 224, label: 'in your repository' }],
    nodes: [n('dock', 24, 34, 'Dockerfile', 'how to build and run', 200), n('pipe', 24, 98, 'Pipeline file', 'checks and deploy steps', 200), n('iac', 24, 162, 'Infrastructure code', 'servers, database, DNS', 200),
      n('image', 310, 34, 'Image', 'in a registry', 150), n('run', 310, 98, 'Pipeline run', 'on every push', 150), n('plan', 310, 162, 'Plan', 'what would change', 150), n('envs', 560, 98, 'Environments', 'preview, staging, production', 190)],
    edges: [e('dock', 'image', 'build'), e('pipe', 'run'), e('iac', 'plan'), e('image', 'envs'), e('run', 'envs', 'deploy'), e('plan', 'envs', 'apply')],
    steps: [
      s('Everything is a file under review', 'If your environments were clicked together in a cloud console, nobody can reproduce them, review a change to them or roll one back. Described as files, they get the same branches, pull requests and history as your code.', ['dock', 'pipe', 'iac']),
      s('A container: the app and everything it needs', 'A Dockerfile lists the base system, the dependencies and the start command. The built image runs identically on your laptop, in the pipeline and in production.', ['dock', 'image'], ['dock-image']),
      s('The pipeline as code', 'One file says what runs on every push: install, lint, type check, test, build the image, scan it, deploy a preview. Because it is in the repository, changing the checks is itself a reviewed change.', ['pipe', 'run'], ['pipe-run']),
      s('Infrastructure as code', 'Tools like Terraform or Pulumi describe the servers, database, network and DNS. <code>plan</code> shows exactly what would be created, changed or destroyed before anything happens.', ['iac', 'plan'], ['iac-plan']),
      s('Apply through the pipeline', 'A merged infrastructure change is applied by the pipeline, with its own credentials. Staging and production are built from the same code with different sizes, so they cannot quietly drift apart.', ['plan', 'envs'], ['plan-envs', 'run-envs', 'image-envs']),
      s('With an agent', 'Agents write Dockerfiles, pipeline files and infrastructure code well, because there are millions of examples. You read every <code>plan</code> yourself before it is applied: a line that says a database will be <em>replaced</em> means its data will be destroyed. And the agent never holds production credentials. The pipeline does.', ['plan'])
    ]
  });
  D.vTddAi = el => flow(el, {
    w: 760, h: 240, label: 'The test-first loop with an AI model: cases, failing tests, implementation, hidden cases, mutation check',
    frames: [{ x: 8, y: 8, w: 744, h: 92, label: 'you decide' }, { x: 8, y: 128, w: 744, h: 104, label: 'the model does' }],
    nodes: [n('cases', 20, 36, 'List the cases', 'edges, traps, sizes', 150), n('lock', 250, 36, 'Approve the tests', 'now read-only', 150), n('hid', 480, 36, 'Hidden cases', 'it never saw these', 130), n('ok', 640, 36, 'Accept', null, 100),
      n('tests', 130, 160, 'Write tests', 'they must fail', 140), n('impl', 330, 160, 'Implement', 'until green', 140), n('mut', 530, 160, 'Break it on purpose', 'tests must notice', 170)],
    edges: [e('cases', 'tests'), e('tests', 'lock'), e('lock', 'impl'), e('impl', 'hid'), e('hid', 'mut'), e('mut', 'ok')],
    steps: [
      s('1. You list the cases', 'Before any code: the ordinary input, the empty input, one item, duplicates, the largest size, and the trap specific to this algorithm. This list is the part that needs understanding, and it is short.', ['cases']),
      s('2. The model writes the tests, and they fail', 'It turns your cases into runnable tests and adds a property test: compare against a slow, obviously correct version on hundreds of random inputs. Run them. All red, because nothing is implemented.', ['tests'], ['cases-tests']),
      s('3. You approve and lock them', 'Skim the tests: do they say what you meant? Commit them and tell the model they are read-only. A model that may edit the tests can always reach green.', ['lock'], ['tests-lock']),
      s('4. The model implements until green', 'Now it can loop on its own. Whether it used the textbook algorithm or something odd matters less than before, because the behaviour is pinned down.', ['impl'], ['lock-impl']),
      s('5. You run cases it never saw', 'Keep two or three cases back. If the code passes the visible tests and fails yours, it fitted the tests instead of solving the problem.', ['hid'], ['impl-hid']),
      s('6. Break the code on purpose', 'Ask the model to make five small wrong edits, one at a time (<code>&lt;</code> to <code>&lt;=</code>, remove a line), and run the tests each time. Every edit should turn something red. An edit that survives shows a hole in your tests.', ['mut'], ['hid-mut']),
      s('7. Accept, and keep the tests', 'Finally check the cost: time it at 1,000, 10,000 and 100,000 items. Ten times the input should take about ten times as long for O(n) and about a hundred times for O(n²). Then merge the code and the tests together.', ['ok'], ['mut-ok'])
    ]
  });
})();
