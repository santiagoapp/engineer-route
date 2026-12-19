// Interactive demos. Each entry takes (el, ctx) and may return a cleanup function.
// ctx = { state, save } so a demo can keep a learner's input between visits.
(function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uid = 0;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- generic step-through diagram -------------------------------------
  // cfg: { w, h, nodes:[{id,x,y,w,h,label,sub}], edges:[{id,from,to,label}],
  //        steps:[{title,text,nodes:[],edges:[],show:[],log}] , frames:[{x,y,w,h,label}] }
  function flow(el, cfg) {
    const id = 'fl' + (++uid);
    let i = 0, timer = null;
    el.innerHTML = `<div class="scroll"><svg class="dg" viewBox="0 0 ${cfg.w} ${cfg.h}" role="img" aria-label="${esc(cfg.label)}"></svg></div>
      <div class="cap" aria-live="polite"></div>
      ${cfg.steps.some(s => s.log) ? '<div class="tracelog"></div>' : ''}
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next step</button>
      <button class="btn" data-a="play">Play</button><output></output></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.cap'), out = el.querySelector('output'), log = el.querySelector('.tracelog');
    const N = Object.fromEntries(cfg.nodes.map(n => [n.id, Object.assign({ w: 110, h: 44 }, n)]));
    function anchor(a, b) {
      const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
      const dx = bx - ax, dy = by - ay;
      if (Math.abs(dx) * (a.h + b.h) >= Math.abs(dy) * (a.w + b.w)) {
        return dx > 0 ? [a.x + a.w, ay, b.x - 7, by] : [a.x, ay, b.x + b.w + 7, by];
      }
      return dy > 0 ? [ax, a.y + a.h, bx, b.y - 7] : [ax, a.y, bx, b.y + b.h + 7];
    }
    function draw() {
      const s = cfg.steps[i];
      const vis = n => !s.show || s.show.includes(n);
      let h = `<defs><marker id="${id}a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="mk" d="M0 0L10 5L0 10z"/></marker>
        <marker id="${id}b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="mk-on" d="M0 0L10 5L0 10z"/></marker></defs>`;
      (cfg.frames || []).forEach(f => {
        if (f.show && !f.show.includes(i)) return;
        h += `<rect class="frame" x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="10"/><text class="sub" x="${f.x + 10}" y="${f.y + 16}">${esc(f.label)}</text>`;
      });
      cfg.edges.forEach(e => {
        if (!vis(e.from) || !vis(e.to)) return;
        const on = (s.edges || []).includes(e.id);
        if (e.elbow) { // leave the side of `from`, travel level, then turn up or down into `to`
          const a = N[e.from], b = N[e.to], ay = a.y + a.h / 2, bx = b.x + b.w / 2, left = bx < a.x;
          const sx = left ? a.x : a.x + a.w, ty = ay > b.y ? b.y + b.h + 7 : b.y - 7;
          h += `<path class="edge${on ? ' on' : ''}" d="M${sx} ${ay} H${bx} V${ty}" marker-end="url(#${id}${on ? 'b' : 'a'})"/>`;
          if (e.label) h += `<text class="elabel${on ? ' on' : ''}" text-anchor="middle" x="${(sx + bx) / 2}" y="${ay - 6}">${esc(e.label)}</text>`;
          return;
        }
        const [x1, y1, x2, y2] = anchor(N[e.from], N[e.to]);
        const off = e.off || 0, horiz = Math.abs(x2 - x1) > Math.abs(y2 - y1);
        const p = horiz ? [x1, y1 + off, x2, y2 + off] : [x1 + off, y1, x2 + off, y2];
        h += `<line class="edge${on ? ' on' : ''}" x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" marker-end="url(#${id}${on ? 'b' : 'a'})"/>`;
        if (e.label) h += `<text class="elabel${on ? ' on' : ''}" text-anchor="${horiz ? 'middle' : 'start'}" x="${(p[0] + p[2]) / 2 + (horiz ? 0 : 6)}" y="${(p[1] + p[3]) / 2 + (horiz ? (off > 0 ? 14 : -6) : 4)}">${esc(e.label)}</text>`;
      });
      cfg.nodes.forEach(n0 => {
        const n = N[n0.id]; if (!vis(n.id)) return;
        const on = (s.nodes || []).includes(n.id);
        h += `<rect class="box${on ? ' on' : ''}" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8"/>
          <text text-anchor="middle" x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + (n.sub ? -2 : 4)}">${esc(n.label)}</text>`;
        if (n.sub) h += `<text class="sub" text-anchor="middle" x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + 13}">${esc(n.sub)}</text>`;
      });
      svg.innerHTML = h;
      cap.innerHTML = `<b>${esc(s.title)}</b>${s.text}`;
      out.textContent = `${i + 1} / ${cfg.steps.length}`;
      if (log) log.innerHTML = cfg.steps.slice(0, i + 1).filter(x => x.log).map(x => `<div>${esc(x.log)}</div>`).join('');
      el.querySelector('[data-a=prev]').disabled = i === 0;
      el.querySelector('[data-a=next]').disabled = i === cfg.steps.length - 1;
    }
    function stop() { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; }
    el.addEventListener('click', e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); }
      if (a === 'next') { stop(); i = Math.min(cfg.steps.length - 1, i + 1); }
      if (a === 'play') {
        if (timer) { stop(); return; }
        if (i === cfg.steps.length - 1) i = 0;
        e.target.textContent = 'Pause';
        timer = setInterval(() => { if (i >= cfg.steps.length - 1) { stop(); return; } i++; draw(); }, 2200);
      }
      draw();
    });
    draw();
    return stop;
  }

  const D = {};

  // ---- stage 0 ------------------------------------------------------------
  D.spacing = el => {
    let mode = 'spaced';
    const W = 640, H = 240, L = 44, B = 200, T = 18, R = 620, days = 30;
    const x = d => L + (R - L) * d / days, y = r => B - (B - T) * r;
    function curve(reviews) {
      let pts = [], S = 1.6, last = 0, rv = reviews.slice(), end = 0;
      for (let d = 0; d <= days; d += 0.25) {
        if (rv.length && d >= rv[0]) { last = rv.shift(); S *= 2.3; }
        end = Math.exp(-(d - last) / S);
        pts.push(`${x(d).toFixed(1)},${y(end).toFixed(1)}`);
      }
      return { pts: pts.join(' '), end };
    }
    function draw() {
      const cram = curve([]), sp = curve([1, 4, 10, 21]);
      const a = mode === 'spaced' ? sp : cram;
      el.innerHTML = `<div class="hd">Try it: one long session or four short retrievals</div>
        <div class="ctl"><button class="btn" data-m="cram" aria-pressed="${mode === 'cram'}">Study once, hard</button>
        <button class="btn" data-m="spaced" aria-pressed="${mode === 'spaced'}">Retrieve on days 1, 4, 10, 21</button></div>
        <div class="scroll"><svg class="dg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Recall over 30 days for one study session versus four spaced retrievals">
        <line class="edge" x1="${L}" y1="${B}" x2="${R}" y2="${B}"/><line class="edge" x1="${L}" y1="${T}" x2="${L}" y2="${B}"/>
        <text class="sub" x="${L - 6}" y="${T + 4}" text-anchor="end">100%</text><text class="sub" x="${L - 6}" y="${B + 4}" text-anchor="end">0</text>
        ${[0, 10, 20, 30].map(d => `<text class="sub" x="${x(d)}" y="${B + 18}" text-anchor="middle">day ${d}</text>`).join('')}
        <polyline points="${(mode === 'spaced' ? cram : sp).pts}" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".28"/>
        <polyline points="${a.pts}" fill="none" stroke="var(--line)" stroke-width="3"/>
        <circle cx="${x(days)}" cy="${y(a.end)}" r="5" fill="var(--line)"/>
        <text x="${x(days) - 10}" y="${y(a.end) - 10}" text-anchor="end">${Math.round(a.end * 100)}% left at day 30</text>
        </svg></div>
        <figcaption>An illustrative model of the spacing effect, drawn from an exponential forgetting curve where each successful retrieval slows later forgetting. The shape is what the research supports; the exact percentages are not measurements.</figcaption>`;
    }
    el.addEventListener('click', e => { if (e.target.dataset.m) { mode = e.target.dataset.m; draw(); } });
    draw();
  };

  D.radar = (el, ctx) => {
    const axes = ctx.axes;
    const lv = ['Never touched it', 'Know the words', 'Done it with help', 'Do it unaided', 'Could teach it'];
    const sk = ctx.state.skill;
    el.innerHTML = `<div class="hd">Where are you today?</div><div class="two"><div class="sliders">${axes.map(a =>
      `<label for="sk-${a.id}">${esc(a.label)}<output id="sko-${a.id}"></output><input type="range" id="sk-${a.id}" min="0" max="4" step="1" value="${sk[a.id] ?? 1}"></label>`).join('')}</div>
      <svg class="dg" style="min-width:0" viewBox="0 0 320 300" role="img" aria-label="Radar chart of your self-rated level per area"></svg></div>
      <div class="verdict" aria-live="polite"></div>
      <figcaption>Your ratings are saved with your progress. Rate what you can do without an AI assistant open.</figcaption>`;
    const svg = el.querySelector('svg'), verdict = el.querySelector('.verdict');
    function draw() {
      const cx = 160, cy = 150, R = 105, n = axes.length;
      const pt = (k, v) => { const a = -Math.PI / 2 + k * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
      let h = '';
      [0.25, 0.5, 0.75, 1].forEach(r => h += `<polygon points="${axes.map((_, k) => pt(k, r).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="currentColor" opacity=".18"/>`);
      const vals = axes.map(a => +(document.getElementById('sk-' + a.id).value));
      axes.forEach((a, k) => {
        const [lx, ly] = pt(k, 1.17);
        h += `<line x1="${cx}" y1="${cy}" x2="${pt(k, 1)[0]}" y2="${pt(k, 1)[1]}" stroke="currentColor" opacity=".18"/>
          <text class="sub" x="${lx}" y="${ly + 4}" text-anchor="middle">${esc(a.short)}</text>`;
        document.getElementById('sko-' + a.id).textContent = lv[vals[k]];
      });
      h += `<polygon points="${vals.map((v, k) => pt(k, Math.max(v, 0.15) / 4).map(z => z.toFixed(1)).join(',')).join(' ')}" fill="var(--signal)" fill-opacity=".22" stroke="var(--signal)" stroke-width="2.5"/>`;
      svg.innerHTML = h;
      const first = axes.findIndex((a, k) => vals[k] < 3);
      verdict.innerHTML = first < 0
        ? 'You rate yourself unaided everywhere. Go straight to <a href="#capstone">the capstone</a> and prove it with a shipped product.'
        : `Suggested starting stop: <a href="#${axes[first].id}"><b>${esc(axes[first].label)}</b></a>, the first area you can't yet do unaided. Skim earlier stops, and take their self-checks to confirm.`;
    }
    el.addEventListener('input', e => {
      if (!e.target.id.startsWith('sk-')) return;
      sk[e.target.id.slice(3)] = +e.target.value; ctx.save(); draw();
    });
    draw();
  };

  // ---- stage 1 ------------------------------------------------------------
  D.callstack = el => {
    const steps = [
      { st: ['fact(4)'], ln: 1, t: 'main calls fact(4). A frame is pushed: it holds n = 4 and where to return to.' },
      { st: ['fact(4)', 'fact(3)'], ln: 3, t: 'fact(4) can\'t finish until it knows fact(3). It pauses on line 3 and a new frame is pushed.' },
      { st: ['fact(4)', 'fact(3)', 'fact(2)'], ln: 3, t: 'Same again. Each frame has its own n. Nothing has been multiplied yet.' },
      { st: ['fact(4)', 'fact(3)', 'fact(2)', 'fact(1)'], ln: 2, t: 'Base case: n is 1, so this call returns 1 without recursing. Without this line the stack grows until it overflows.' },
      { st: ['fact(4)', 'fact(3)', 'fact(2) → 2 × 1 = 2'], ln: 3, t: 'fact(1) is popped. fact(2) resumes where it paused and returns 2.' },
      { st: ['fact(4)', 'fact(3) → 3 × 2 = 6'], ln: 3, t: 'fact(2) is popped. fact(3) returns 6.' },
      { st: ['fact(4) → 4 × 6 = 24'], ln: 3, t: 'fact(3) is popped. fact(4) returns 24 to main and the stack is empty again.' }
    ];
    const code = ['function fact(n) {', '  if (n <= 1) return 1;', '  return n * fact(n - 1);', '}'];
    let i = 0;
    function draw() {
      const s = steps[i];
      el.innerHTML = `<div class="hd">Step through a recursive call</div><div class="stackwrap">
        <pre>${code.map((c, k) => k === s.ln - 1 ? `<b style="color:var(--line)">${esc(c)}   ◀</b>` : esc(c)).join('\n')}</pre>
        <div><div class="sub mono" style="margin-bottom:6px">call stack (top is running)</div><div class="stack">${s.st.map(f => `<div>${esc(f)}</div>`).join('')}</div></div></div>
        <div class="cap" aria-live="polite">${esc(s.t)}</div>
        <div class="ctl"><button class="btn" data-a="p" ${i === 0 ? 'disabled' : ''}>Back</button><button class="btn primary" data-a="n" ${i === steps.length - 1 ? 'disabled' : ''}>Next step</button><output>${i + 1} / ${steps.length}</output></div>
        <figcaption>A stack trace is a printout of this picture: the frame that failed, its caller, the caller's caller. Some languages print the newest frame first; Python prints it last.</figcaption>`;
    }
    el.addEventListener('click', e => { const a = e.target.dataset.a; if (a === 'p') i--; if (a === 'n') i++; if (a) draw(); });
    draw();
  };

  // ---- stage 2 ------------------------------------------------------------
  D.bigO = el => {
    const rows = [
      ['O(1)', 'hash lookup', n => 0],
      ['O(log n)', 'binary search', n => Math.log10(Math.max(1, Math.log2(n)))],
      ['O(n)', 'one pass', n => Math.log10(n)],
      ['O(n log n)', 'good sort', n => Math.log10(n * Math.max(1, Math.log2(n)))],
      ['O(n²)', 'nested loops', n => 2 * Math.log10(n)],
      ['O(2ⁿ)', 'all subsets', n => n * 0.30103]
    ];
    const fmtT = l => { // l = log10(seconds)
      if (l > 17.6) return 'longer than the universe has existed';
      const s = Math.pow(10, l);
      if (s < 1e-6) return 'under a microsecond';
      if (s < 1e-3) return (s * 1e6).toFixed(0) + ' µs';
      if (s < 1) return (s * 1e3).toFixed(0) + ' ms';
      if (s < 120) return s.toFixed(1) + ' s';
      if (s < 7200) return (s / 60).toFixed(0) + ' min';
      if (s < 172800) return (s / 3600).toFixed(0) + ' hours';
      if (s < 3.15e7 * 2) return (s / 86400).toFixed(0) + ' days';
      return Number((s / 3.15e7).toPrecision(2)).toLocaleString('en-US') + ' years';
    };
    el.innerHTML = `<div class="hd">Drag n and watch the curves separate</div>
      <div class="ctl"><label for="bigo-n">Input size n <input type="range" id="bigo-n" min="0" max="60" value="30"></label><output></output></div>
      <div class="bigo">${rows.map(r => `<div class="r"><b>${r[0]}</b><div class="tr"><i></i></div><span></span></div>`).join('')}</div>
      <figcaption>Bars use a log scale: each equal step right is 10× more work. Times assume 100 million simple operations per second. At n = 1,000,000, the difference between n log n and n² is the difference between a blink and a few hours.</figcaption>`;
    const out = el.querySelector('output'), rs = [...el.querySelectorAll('.r')];
    function draw() {
      const n = Math.round(Math.pow(10, el.querySelector('input').value / 10));
      out.textContent = 'n = ' + n.toLocaleString('en-US');
      rows.forEach((r, k) => {
        const l = r[2](n);
        rs[k].querySelector('i').style.width = Math.max(1.5, Math.min(100, l / 18 * 100)) + '%';
        rs[k].querySelector('span').textContent = r[1] + ' · ' + fmtT(l - 8);
      });
    }
    el.addEventListener('input', draw); draw();
  };

  D.searchRace = el => {
    const arr = Array.from({ length: 32 }, (_, k) => k * 3 + 2);
    let tgt = 27, timer = null;
    el.innerHTML = `<div class="hd">Click any number to make it the target, then race</div>
      <div><div class="mono" style="margin-bottom:4px">Linear search: check every cell from the left <output id="sr-lo"></output></div><div class="cells" data-r="lin"></div></div>
      <div><div class="mono" style="margin-bottom:4px">Binary search: halve the sorted range each time <output id="sr-bo"></output></div><div class="cells" data-r="bin"></div></div>
      <div class="ctl"><button class="btn primary">Race</button></div>
      <figcaption>Binary search needs at most 5 or 6 checks for 32 sorted items and about 20 for a million. It only works because the data is sorted, which is the same reason a database index is kept in order.</figcaption>`;
    const lin = el.querySelector('[data-r=lin]'), bin = el.querySelector('[data-r=bin]');
    function paint(row, seen, cur, hit) {
      row.innerHTML = arr.map((v, k) => `<b data-k="${k}" class="${k === tgt ? 'tgt ' : ''}${hit === k ? 'hit' : cur === k ? 'cur' : seen.has(k) ? 'seen' : ''}">${v}</b>`).join('');
    }
    function reset() { clearInterval(timer); paint(lin, new Set(), -1, -1); paint(bin, new Set(), -1, -1); el.querySelector('#sr-lo').textContent = ''; el.querySelector('#sr-bo').textContent = ''; }
    function run() {
      reset();
      let li = 0, lo = 0, hi = arr.length - 1, ls = new Set(), bs = new Set(), ld = false, bd = false, lc = 0, bc = 0;
      const tick = () => {
        if (!ld) { lc++; if (li === tgt) { ld = true; paint(lin, ls, -1, li); } else { paint(lin, ls, li, -1); ls.add(li); li++; } el.querySelector('#sr-lo').textContent = `· ${lc} checks`; }
        if (!bd) {
          bc++; const mid = (lo + hi) >> 1;
          if (mid === tgt) { bd = true; paint(bin, bs, -1, mid); }
          else { paint(bin, bs, mid, -1); if (arr[mid] < arr[tgt]) { for (let k = lo; k <= mid; k++) bs.add(k); lo = mid + 1; } else { for (let k = mid; k <= hi; k++) bs.add(k); hi = mid - 1; } }
          el.querySelector('#sr-bo').textContent = `· ${bc} checks`;
        }
        if (ld && bd) clearInterval(timer);
      };
      tick(); timer = setInterval(tick, reduced() ? 0 : 380);
    }
    el.addEventListener('click', e => {
      if (e.target.dataset.k) { tgt = +e.target.dataset.k; reset(); }
      else if (e.target.classList.contains('btn')) run();
    });
    reset();
    return () => clearInterval(timer);
  };

  D.graphWalk = el => {
    const C = 17, Rw = 9, S = [4, 1], G = [4, 15];
    const walls = new Set();
    [[1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [2, 9], [3, 9], [4, 9], [5, 9], [6, 9], [7, 9], [0, 12], [1, 12], [2, 12], [3, 12], [5, 12], [6, 12], [6, 13]].forEach(([r, c]) => walls.add(r * C + c));
    let mode = 'bfs', timer = null;
    el.innerHTML = `<div class="hd">Same maze, two ways to explore it</div>
      <div class="ctl"><button class="btn" data-m="bfs" aria-pressed="true">Breadth-first (queue)</button><button class="btn" data-m="dfs" aria-pressed="false">Depth-first (stack)</button><button class="btn primary" data-a="run">Explore</button></div>
      <div class="gridw"></div><div class="cap" aria-live="polite">Green is the start, red is the goal, dark cells are walls.</div>
      <figcaption>Breadth-first spreads like a ripple and guarantees the shortest path in an unweighted graph. Depth-first follows one corridor to its end before backing up: less memory, no shortest-path guarantee. Dependency resolution, route planning and "people you may know" are all one of these two walks.</figcaption>`;
    const grid = el.querySelector('.gridw'), cap = el.querySelector('.cap');
    function paint(vis, path) {
      let h = '';
      for (let r = 0; r < Rw; r++) for (let c = 0; c < C; c++) {
        const k = r * C + c;
        h += `<i class="${walls.has(k) ? 'w' : r === S[0] && c === S[1] ? 's' : r === G[0] && c === G[1] ? 'g' : path.has(k) ? 'p' : vis.has(k) ? 'v' : ''}"></i>`;
      }
      grid.innerHTML = h;
    }
    function run() {
      clearInterval(timer);
      const start = S[0] * C + S[1], goal = G[0] * C + G[1];
      const prev = new Map([[start, -1]]), order = [], fr = [start], done = new Set();
      const dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
      while (fr.length) {
        const cur = mode === 'bfs' ? fr.shift() : fr.pop();
        if (mode === 'dfs') { if (done.has(cur)) continue; done.add(cur); }
        order.push(cur); if (cur === goal) break;
        const r = (cur / C) | 0, c = cur % C;
        for (const [dr, dc] of dirs) {
          const nr = r + dr, nc = c + dc, k = nr * C + nc;
          if (nr < 0 || nc < 0 || nr >= Rw || nc >= C || walls.has(k)) continue;
          if (mode === 'bfs') { if (!prev.has(k)) { prev.set(k, cur); fr.push(k); } }
          else if (!done.has(k)) { prev.set(k, cur); fr.push(k); }
        }
      }
      const path = []; for (let k = goal; k !== -1 && k !== undefined; k = prev.get(k)) path.push(k);
      let i = 0; const vis = new Set();
      const fin = () => { paint(new Set(order), new Set(path)); cap.innerHTML = `<b>${mode === 'bfs' ? 'Breadth-first' : 'Depth-first'}</b>Explored ${order.length} cells and found a path of ${path.length - 1} steps${mode === 'bfs' ? ', the shortest possible.' : '. Run breadth-first to compare.'}`; };
      if (reduced()) { fin(); return; }
      timer = setInterval(() => { if (i >= order.length) { clearInterval(timer); fin(); return; } vis.add(order[i++]); paint(vis, new Set()); }, 28);
    }
    el.addEventListener('click', e => {
      if (e.target.dataset.m) { mode = e.target.dataset.m; el.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); run(); }
      if (e.target.dataset.a === 'run') run();
    });
    paint(new Set(), new Set());
    return () => clearInterval(timer);
  };

  D.hashing = el => {
    const NB = 8, buckets = Array.from({ length: NB }, () => []);
    const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100003, 7);
    ['ana', 'li', 'omar', 'zoe', 'raj'].forEach(k => buckets[hash(k) % NB].push(k));
    let hot = -1, hotKey = '', msg = 'Five keys are already stored. Add your own, or look one up.';
    function draw() {
      const n = buckets.reduce((a, b) => a + b.length, 0);
      el.querySelector('.buckets').innerHTML = buckets.map((b, k) => `<div class="b${k === hot ? ' on' : ''}"><b>${k}</b><div class="ch">${b.map(x => `<span class="chip${k === hot && x === hotKey ? ' on' : ''}">${esc(x)}</span>`).join('') || '<span class="sub mono" style="color:var(--muted)">empty</span>'}</div></div>`).join('');
      el.querySelector('.cap').innerHTML = msg;
      el.querySelector('output').textContent = `${n} keys in ${NB} buckets · load factor ${(n / NB).toFixed(2)}`;
    }
    el.innerHTML = `<div class="hd">A hash table in eight buckets</div>
      <form class="ctl"><label for="hash-key">Key <input type="text" id="hash-key" maxlength="14" value="maya" autocomplete="off"></label>
      <button class="btn primary" data-a="add">Store</button><button class="btn" data-a="find" type="button">Look up</button><output></output></form>
      <div class="buckets"></div><div class="cap" aria-live="polite"></div>
      <figcaption>The hash function turns the key into a number, and the number picks a bucket, so a lookup jumps straight to one short list instead of scanning everything. As the load factor rises, chains get longer and lookups slow down; real tables resize before that happens.</figcaption>`;
    const inp = el.querySelector('input');
    function act(kind) {
      const k = inp.value.trim().toLowerCase(); if (!k) return;
      const h = hash(k), b = h % NB; hot = b; hotKey = k;
      const at = buckets[b].indexOf(k);
      if (kind === 'add') {
        if (at < 0) buckets[b].push(k);
        msg = `<b>hash("${esc(k)}") = ${h}</b>${h} mod ${NB} = ${b}, so it goes in bucket ${b}${at >= 0 ? ' (already there)' : buckets[b].length > 1 ? `. That bucket already held ${buckets[b].length - 1}: a collision, resolved by chaining.` : '.'}`;
      } else {
        msg = `<b>hash("${esc(k)}") = ${h} → bucket ${b}</b>${at >= 0 ? `Found after comparing ${at + 1} key${at ? 's' : ''}, out of ${buckets.reduce((a, x) => a + x.length, 0)} stored.` : `Not found, after comparing only the ${buckets[b].length} key${buckets[b].length === 1 ? '' : 's'} in that bucket.`}`;
      }
      draw();
    }
    el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); act('add'); });
    el.querySelector('[data-a=find]').addEventListener('click', () => act('find'));
    draw();
  };

  // ---- stage 3 ------------------------------------------------------------
  D.requestTrip = el => flow(el, {
    w: 760, h: 250, label: 'The path of one web request from browser to database and back',
    nodes: [
      { id: 'br', x: 10, y: 100, w: 100, label: 'Browser' }, { id: 'dns', x: 150, y: 16, w: 110, label: 'DNS', sub: 'name → IP' },
      { id: 'cdn', x: 300, y: 100, w: 110, label: 'CDN / edge', sub: 'TLS ends here' }, { id: 'app', x: 460, y: 100, w: 120, label: 'App server', sub: 'your code' },
      { id: 'cache', x: 630, y: 16, w: 110, label: 'Cache', sub: 'memory' }, { id: 'db', x: 630, y: 180, w: 110, label: 'Database', sub: 'disk' }
    ],
    edges: [
      { id: 'e1', from: 'br', to: 'dns', label: 'lookup' }, { id: 'e2', from: 'br', to: 'cdn', label: 'TCP + TLS, then HTTP', off: -8 }, { id: 'e3', from: 'cdn', to: 'app', label: 'forward', off: -8 },
      { id: 'e4', from: 'app', to: 'cache', label: 'get' }, { id: 'e5', from: 'app', to: 'db', label: 'SQL' },
      { id: 'e6', from: 'app', to: 'cdn', label: 'response', off: 8 }, { id: 'e7', from: 'cdn', to: 'br', label: 'HTML / JSON', off: 8 }
    ],
    steps: [
      { title: '1. You press Enter', text: 'The browser parses the URL into a scheme (https), a host name and a path. Everything after this is about turning that name into bytes on a screen.', nodes: ['br'] },
      { title: '2. DNS: find the address', text: 'A resolver turns the host name into an IP address, usually from a cache. A slow or wrong DNS answer breaks the site before your code ever runs.', nodes: ['br', 'dns'], edges: ['e1'] },
      { title: '3. Connect and encrypt', text: 'TCP sets up a reliable ordered stream; TLS proves the server\'s identity and encrypts it. These handshakes cost round trips, which is why connections are reused.', nodes: ['br', 'cdn'], edges: ['e2'] },
      { title: '4. The HTTP request', text: 'A method (GET, POST), a path, headers and maybe a body. HTTP is stateless: the server knows who you are only from what this request carries, such as a cookie or token.', nodes: ['cdn', 'app'], edges: ['e2', 'e3'] },
      { title: '5. Your code runs', text: 'Routing picks a handler. It authenticates, validates input, then asks for data. A cache answers from memory in under a millisecond when it can.', nodes: ['app', 'cache'], edges: ['e4'] },
      { title: '6. The database does the hard part', text: 'On a cache miss the query goes to the database, which uses an index to avoid reading every row. Most slow pages are slow here.', nodes: ['app', 'db'], edges: ['e5'] },
      { title: '7. Response and render', text: 'A status code, headers and a body travel back. The browser parses, fetches more assets, runs JavaScript and paints. Users feel the total, not any one hop.', nodes: ['app', 'cdn', 'br'], edges: ['e6', 'e7'] }
    ]
  });

  D.indexScan = el => {
    let key = 42, timer = null;
    const leaves = Array.from({ length: 16 }, (_, k) => [k * 4 + 1, k * 4 + 4]);
    el.innerHTML = `<div class="hd">Find one row among 64, stored four to a disk page</div>
      <div class="ctl"><label for="ix-key">Look for id <input type="range" id="ix-key" min="1" max="64" value="42"></label><output></output>
      <button class="btn" data-a="scan">Full table scan</button><button class="btn primary" data-a="idx">Use the index</button></div>
      <div class="tree"><div class="lv" data-l="0" style="grid-template-columns:1fr;max-width:200px"></div><div class="lv" data-l="1" style="grid-template-columns:repeat(4,1fr)"></div><div class="lv" data-l="2" style="grid-template-columns:repeat(16,1fr)"></div></div>
      <div class="cap" aria-live="polite">The top two rows are the index (a B-tree). The bottom row is the table's 16 data pages.</div>
      <figcaption>Each box is a page the database must read. A scan reads pages until it finds the row; the B-tree reads one page per level. With 64 rows that is 3 reads versus up to 16. With 100 million rows it is about 4 reads versus millions, which is why a missing index is the most common cause of a slow query.</figcaption>`;
    const out = el.querySelector('output'), cap = el.querySelector('.cap');
    function paint(on, hit) {
      el.querySelector('[data-l="0"]').innerHTML = `<div class="nd${on.has('r') ? ' on' : ''}">root: 17 | 33 | 49</div>`;
      el.querySelector('[data-l="1"]').innerHTML = [0, 1, 2, 3].map(k => `<div class="nd${on.has('i' + k) ? ' on' : ''}">${k * 16 + 1}–${k * 16 + 16}</div>`).join('');
      el.querySelector('[data-l="2"]').innerHTML = leaves.map((l, k) => `<div class="nd${hit === k ? ' hit' : on.has('l' + k) ? ' on' : ''}">${l[0]}<br>${l[1]}</div>`).join('');
      out.textContent = 'id = ' + key;
    }
    function run(kind) {
      clearInterval(timer);
      const leaf = (key - 1) >> 2, seq = kind === 'idx' ? ['r', 'i' + ((key - 1) >> 4), 'l' + leaf] : Array.from({ length: leaf + 1 }, (_, k) => 'l' + k);
      const on = new Set(); let i = 0;
      const fin = () => { seq.forEach(s => on.add(s)); paint(on, leaf); cap.innerHTML = `<b>${kind === 'idx' ? 'Index lookup' : 'Full scan'}: ${seq.length} page read${seq.length > 1 ? 's' : ''}</b>${kind === 'idx' ? 'Root, one branch, one leaf. The cost grows with the height of the tree, not the size of the table.' : 'Every page before the match was read and thrown away. Double the table and you double the work.'}`; };
      if (reduced()) { fin(); return; }
      timer = setInterval(() => { if (i >= seq.length) { clearInterval(timer); fin(); return; } on.add(seq[i++]); paint(on, -1); }, kind === 'idx' ? 480 : 150);
    }
    el.addEventListener('input', e => { key = +e.target.value; clearInterval(timer); paint(new Set(), -1); });
    el.addEventListener('click', e => { if (e.target.dataset.a) run(e.target.dataset.a); });
    paint(new Set(), -1);
    return () => clearInterval(timer);
  };

  // ---- stage 4 ------------------------------------------------------------
  D.archStyles = el => {
    const mods = ['Orders', 'Billing', 'Catalog', 'Users'];
    const info = {
      mono: ['Big ball of mud', 'One deployable, one database, and any code may call any other code. Fast to start. It gets slow to change because every edit can break something far away. The problem is the missing boundaries, not the single deployable.'],
      modular: ['Modular monolith', 'Still one deployable and one database server, but each module owns its tables and is reached only through its public interface. You get clear boundaries with in-process calls, one deploy and ordinary transactions. This is the sensible default for a new product.'],
      micro: ['Microservices', 'Each service deploys alone and owns its data. Teams ship independently and parts scale separately. In exchange every call can fail or be slow, data consistency becomes your job, and you need tracing and automation to see what is happening. Worth it when team or scaling pressure is measured, not predicted.']
    };
    let m = 'modular';
    function svg() {
      const x = k => 60 + k * 165;
      let h = `<defs><marker id="asm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="mk" d="M0 0L10 5L0 10z"/></marker></defs>`;
      if (m !== 'micro') {
        h += `<rect class="frame" x="30" y="20" width="700" height="${m === 'mono' ? 130 : 130}" rx="12"/><text class="sub" x="42" y="38">one deployable process</text>`;
        mods.forEach((n, k) => h += `<rect class="box${m === 'modular' ? ' on' : ''}" x="${x(k)}" y="62" width="125" height="50" rx="8"/><text x="${x(k) + 62}" y="91" text-anchor="middle">${n}</text>`);
        if (m === 'mono') {
          [[0, 1], [1, 2], [2, 3]].forEach(([a, b]) => h += `<line class="edge" x1="${x(a) + 125}" y1="78" x2="${x(b) - 6}" y2="78" marker-end="url(#asm)"/><line class="edge" x1="${x(b)}" y1="98" x2="${x(a) + 131}" y2="98" marker-end="url(#asm)"/>`);
          h += `<path class="edge" d="M${x(0) + 62} 62 C ${x(0) + 62} 34, ${x(2) + 62} 34, ${x(2) + 62} 56" marker-end="url(#asm)"/><path class="edge" d="M${x(3) + 62} 112 C ${x(3) + 62} 142, ${x(1) + 62} 142, ${x(1) + 62} 118" marker-end="url(#asm)"/>`;
          h += `<text class="sub" x="380" y="170" text-anchor="middle">everything reads and writes every table</text>`;
        } else {
          [[0, 1], [1, 3], [0, 2]].forEach(([a, b], q) => q < 2 ? h += `<line class="edge" x1="${x(a) + 125}" y1="87" x2="${x(b) - 6}" y2="87" marker-end="url(#asm)"/>` : h += `<path class="edge" d="M${x(a) + 62} 62 C ${x(a) + 62} 40, ${x(b) + 62} 40, ${x(b) + 62} 56" marker-end="url(#asm)"/>`);
          h += `<text class="sub" x="380" y="170" text-anchor="middle">calls go through public interfaces only; each module owns its schema</text>`;
        }
        h += `<rect class="box" x="230" y="190" width="300" height="40" rx="8"/><text x="380" y="214" text-anchor="middle">${m === 'mono' ? 'one shared database' : 'one database · orders.* · billing.* · catalog.* · users.*'}</text>`;
        mods.forEach((_, k) => h += `<line class="edge" x1="${x(k) + 62}" y1="112" x2="${330 + k * 34}" y2="184" marker-end="url(#asm)"/>`);
      } else {
        mods.forEach((n, k) => {
          h += `<rect class="frame" x="${x(k) - 12}" y="20" width="149" height="210" rx="12"/><rect class="box on" x="${x(k)}" y="42" width="125" height="50" rx="8"/><text x="${x(k) + 62}" y="71" text-anchor="middle">${n}</text>
            <rect class="box" x="${x(k) + 12}" y="170" width="100" height="40" rx="8"/><text x="${x(k) + 62}" y="194" text-anchor="middle">own DB</text>
            <line class="edge" x1="${x(k) + 62}" y1="92" x2="${x(k) + 62}" y2="164" marker-end="url(#asm)"/>`;
          if (k < 3) h += `<line class="edge on" x1="${x(k) + 125}" y1="67" x2="${x(k + 1) - 6}" y2="67" marker-end="url(#asm)"/><text class="elabel on" x="${x(k) + 145}" y="58" text-anchor="middle">net</text>`;
        });
        h += `<text class="sub" x="380" y="250" text-anchor="middle">every arrow between services is a network call that can time out</text>`;
      }
      return h;
    }
    function draw() {
      el.innerHTML = `<div class="hd">Three ways to arrange the same four modules</div>
        <div class="ctl">${[['mono', 'No boundaries'], ['modular', 'Modular monolith'], ['micro', 'Microservices']].map(([k, l]) => `<button class="btn" data-m="${k}" aria-pressed="${k === m}">${l}</button>`).join('')}</div>
        <div class="scroll"><svg class="dg" viewBox="0 0 760 262" role="img" aria-label="${esc(info[m][0])} architecture diagram">${svg()}</svg></div>
        <div class="cap" aria-live="polite"><b>${info[m][0]}</b>${info[m][1]}</div>
        <figcaption>What changes between the three is where the boundaries are and what crosses them: a function call, an interface, or the network.</figcaption>`;
    }
    el.addEventListener('click', e => { if (e.target.dataset.m) { m = e.target.dataset.m; draw(); } });
    draw();
  };

  D.scaleUp = el => flow(el, {
    w: 760, h: 300, label: 'A system growing from one server to a scaled architecture, one bottleneck at a time',
    nodes: [
      { id: 'u', x: 10, y: 120, w: 80, label: 'Users' }, { id: 'cdn', x: 120, y: 20, w: 100, label: 'CDN', sub: 'static files' },
      { id: 'lb', x: 130, y: 120, w: 100, label: 'Load balancer' }, { id: 'a1', x: 280, y: 80, w: 100, label: 'App 1' }, { id: 'a2', x: 280, y: 160, w: 100, label: 'App 2' },
      { id: 'c', x: 440, y: 20, w: 100, label: 'Cache' }, { id: 'db', x: 440, y: 120, w: 110, label: 'Primary DB', sub: 'writes' },
      { id: 'rr', x: 620, y: 120, w: 120, label: 'Read replicas', sub: 'reads' }, { id: 'q', x: 440, y: 230, w: 100, label: 'Queue' }, { id: 'w', x: 620, y: 230, w: 120, label: 'Workers', sub: 'email, reports' }
    ],
    edges: [
      { id: 'u-a1', from: 'u', to: 'a1' }, { id: 'u-lb', from: 'u', to: 'lb' }, { id: 'u-cdn', from: 'u', to: 'cdn' }, { id: 'lb-a1', from: 'lb', to: 'a1' }, { id: 'lb-a2', from: 'lb', to: 'a2' },
      { id: 'a1-db', from: 'a1', to: 'db' }, { id: 'a2-db', from: 'a2', to: 'db' }, { id: 'a1-c', from: 'a1', to: 'c' }, { id: 'db-rr', from: 'db', to: 'rr', label: 'replicate' },
      { id: 'a2-q', from: 'a2', to: 'q', label: 'enqueue' }, { id: 'q-w', from: 'q', to: 'w' }
    ],
    steps: [
      { title: '1. One server', text: 'App and database on one machine. This serves more users than most people expect, and it is the right place to start: nothing to coordinate, nothing to keep consistent.', show: ['u', 'a1'], nodes: ['a1'], edges: ['u-a1'] },
      { title: '2. Split out the database', text: '<i>Pressure:</i> app and database fight for the same CPU and memory. <i>Move:</i> give the database its own machine. <i>New cost:</i> every query now crosses a network.', show: ['u', 'a1', 'db'], nodes: ['db'], edges: ['a1-db'] },
      { title: '3. Load balancer and a second app server', text: '<i>Pressure:</i> one app server is a single point of failure. <i>Move:</i> run several behind a load balancer. <i>New cost:</i> servers must be stateless, so sessions move out of process memory.', show: ['u', 'lb', 'a1', 'a2', 'db'], nodes: ['lb', 'a2'], edges: ['u-lb', 'lb-a1', 'lb-a2'] },
      { title: '4. Cache the hot reads', text: '<i>Pressure:</i> the same expensive queries run thousands of times. <i>Move:</i> keep results in memory. <i>New cost:</i> stale data, and deciding when to invalidate, which is one of the hard problems.', show: ['u', 'lb', 'a1', 'a2', 'db', 'c'], nodes: ['c'], edges: ['a1-c'] },
      { title: '5. Read replicas', text: '<i>Pressure:</i> reads outnumber writes and the primary is saturated. <i>Move:</i> copy data to replicas and read from them. <i>New cost:</i> replication lag, so a user may not see their own write for a moment.', show: ['u', 'lb', 'a1', 'a2', 'db', 'c', 'rr'], nodes: ['rr'], edges: ['db-rr'] },
      { title: '6. Queue the slow work', text: '<i>Pressure:</i> requests wait on email, exports or model calls. <i>Move:</i> enqueue the job and answer now; workers finish it later. <i>New cost:</i> jobs can run twice, so handlers must be idempotent.', show: ['u', 'lb', 'a1', 'a2', 'db', 'c', 'rr', 'q', 'w'], nodes: ['q', 'w'], edges: ['a2-q', 'q-w'] },
      { title: '7. CDN at the edge', text: '<i>Pressure:</i> far-away users wait on images and scripts. <i>Move:</i> serve static files from locations near them. Each step so far removed one measured bottleneck and added one trade-off; that pairing is the whole skill of system design.', nodes: ['cdn'], edges: ['u-cdn'] }
    ]
  });

  // ---- stage 5 ------------------------------------------------------------
  D.pipeline = el => {
    const stages = ['Commit', 'Lint + types', 'Unit tests', 'Integration', 'Deploy 5%', 'Production'];
    let timer = null;
    el.innerHTML = `<div class="hd">Send a commit down the pipeline</div>
      <div class="ctl"><label for="pl-bug"><input type="checkbox" id="pl-bug" checked> This commit has a bug</label>
      <label for="pl-tests"><input type="checkbox" id="pl-tests" checked> Pipeline runs automated tests</label><button class="btn primary">Push</button></div>
      <div class="scroll"><div class="pipe">${stages.map(s => `<div>${s}</div>`).join('')}</div></div>
      <div class="cap" aria-live="polite">Push the commit, then switch the tests off and push again.</div>
      <figcaption>The pipeline is where a mistake is cheapest to catch. With AI writing more of the code, this automated check is what lets you accept changes quickly without accepting their bugs.</figcaption>`;
    const cells = [...el.querySelectorAll('.pipe div')], cap = el.querySelector('.cap');
    function run() {
      clearInterval(timer);
      const bug = el.querySelector('#pl-bug').checked, tests = el.querySelector('#pl-tests').checked;
      cells.forEach(c => c.className = ''); let i = 0;
      const step = () => {
        if (i > 0) cells[i - 1].className = 'ok';
        if (i >= cells.length) { clearInterval(timer);
          cap.innerHTML = !bug && !tests ? '<b>Live, and untested</b>No tests ran on this change. It happened to be fine this time. You found out in production, which is the most expensive place to find out.' : bug ? '<b>The bug is in production</b>Nothing checked it on the way. Users find it, it becomes an incident, and your change fail rate and recovery time both get worse. Review alone did not scale to the volume of changes.' : '<b>Live in minutes</b>Small change, every gate green, released to 5% first and then everyone. This is what high deployment frequency with low change fail rate looks like.';
          if (bug) cells[cells.length - 1].className = 'fail'; return; }
        const skip = !tests && (i === 2 || i === 3);
        if (bug && tests && i === 2) { cells[i].className = 'fail'; clearInterval(timer); cap.innerHTML = '<b>Stopped at unit tests</b>A failing test caught it about two minutes after the push. Nobody was paged and no user saw it. The author fixes it while the context is still in their head. This bug had a test. Tests only catch what they describe, which is why the release to 5% and the monitoring behind it still matter.'; return; }
        cells[i].className = skip ? '' : 'run'; if (skip) cells[i].style.opacity = .35; else cells[i].style.opacity = 1;
        i++;
      };
      cells.forEach(c => c.style.opacity = 1);
      if (reduced()) { while (timer !== 0 && i <= cells.length) { const before = i; step(); if (i === before) break; } return; }
      step(); timer = setInterval(step, 520);
    }
    el.querySelector('.btn').addEventListener('click', run);
    return () => clearInterval(timer);
  };

  // ---- stage 6 ------------------------------------------------------------
  D.tokens = el => {
    el.innerHTML = `<div class="hd">Type anything and see roughly what a model reads</div>
      <label for="tok-in" class="src">Your text</label><textarea id="tok-in">The deployment failed because the migration wasn't idempotent.</textarea>
      <div class="toks"></div><div class="stats"></div>
      <figcaption>An approximation for intuition: real tokenizers use learned sub-word pieces and differ between models. The durable facts are that models read and bill by tokens, common words are one token while rare words split into several, and English averages about four characters per token.</figcaption>`;
    const ta = el.querySelector('textarea'), toks = el.querySelector('.toks'), stats = el.querySelector('.stats');
    function draw() {
      const parts = ta.value.match(/\s?[A-Za-zÀ-ÿ]+|\s?\d+|\s?[^\sA-Za-zÀ-ÿ\d]/g) || [];
      const out = [];
      parts.forEach(p => { const w = p.trim(); if (w.length > 7 && /[A-Za-z]/.test(w)) { const lead = p.length - w.length; out.push(p.slice(0, lead + 4)); for (let k = 4; k < w.length; k += 4) out.push(w.slice(k, k + 4)); } else out.push(p); });
      toks.innerHTML = out.map(t => `<span>${esc(t)}</span>`).join('');
      const n = out.length, ch = ta.value.length;
      stats.innerHTML = `<div><b>${ch}</b><small>characters</small></div><div><b>≈ ${n}</b><small>tokens</small></div><div><b>${n ? (ch / n).toFixed(1) : '0'}</b><small>characters per token</small></div><div><b>≈ ${Math.round(1e6 / Math.max(n, 1)).toLocaleString('en-US')}</b><small>copies of this fit in a 1M-token context</small></div>`;
    }
    ta.addEventListener('input', draw); draw();
  };

  D.agentLoop = el => flow(el, {
    w: 720, h: 240, label: 'The agent loop: the model chooses a tool, the harness runs it, the result is appended to context, repeat',
    nodes: [
      { id: 'ctx', x: 20, y: 100, w: 150, h: 50, label: 'Context window', sub: 'goal + history' }, { id: 'm', x: 250, y: 100, w: 130, h: 50, label: 'Model', sub: 'decides next step' },
      { id: 't', x: 480, y: 30, w: 130, h: 50, label: 'Tool call', sub: 'run, read, edit' }, { id: 'r', x: 480, y: 170, w: 130, h: 50, label: 'Tool result', sub: 'output, errors' },
      { id: 'done', x: 250, y: 4, w: 130, h: 50, label: 'Final answer', sub: 'no more calls' }
    ],
    edges: [
      { id: 'c-m', from: 'ctx', to: 'm', label: 'reads all' }, { id: 'm-t', from: 'm', to: 't', label: 'requests' }, { id: 't-r', from: 't', to: 'r', label: 'harness runs it' },
      { id: 'r-c', from: 'r', to: 'ctx', label: 'appended to context', elbow: true }, { id: 'm-d', from: 'm', to: 'done', label: 'stops' }
    ],
    steps: [
      { title: 'Goal goes into context', text: 'You ask: "the cart total test is failing, fix it". The model sees only what is in its context window: your message, project instructions and tool descriptions.', nodes: ['ctx'], log: 'user: the cart total test is failing, fix it' },
      { title: 'The model picks an action', text: 'It doesn\'t guess at a fix. It asks to run the tests, because the failure message is information it can\'t see yet.', nodes: ['m', 't'], edges: ['c-m', 'm-t'], log: 'model → tool: run `npm test`' },
      { title: 'The harness runs it; the result returns', text: 'The model never runs anything itself. The program around it executes the tool and appends the output to the context.', nodes: ['r', 'ctx'], edges: ['t-r', 'r-c'], log: 'result: 1 failed: cart.total expected 2700, got 2430' },
      { title: 'Read, then edit', text: 'With the new information, it reads <code>cart.js</code>, finds the discount applied twice, and requests an edit. Each turn is the same loop.', nodes: ['m', 't'], edges: ['c-m', 'm-t'], log: 'model → tool: read cart.js · edit line 14' },
      { title: 'Verify with the same check', text: 'It reruns the tests. A check the agent can run itself is what turns "looks plausible" into "passes". Without one, you are the test suite.', nodes: ['t', 'r', 'ctx'], edges: ['t-r', 'r-c'], log: 'result: 12 passed, 0 failed' },
      { title: 'Stop', text: 'No further tool calls: the loop ends with a summary. Note what grew the whole time: the context. Long sessions fill it, cost more and drift, which is why context is the resource you manage.', nodes: ['m', 'done'], edges: ['c-m', 'm-d'], log: 'model: fixed. The discount was applied twice in total()' }
    ]
  });

  D.ragFlow = el => flow(el, {
    w: 760, h: 240, label: 'Retrieval-augmented generation: index documents once, then retrieve relevant chunks for each question',
    frames: [{ x: 8, y: 8, w: 744, h: 92, label: 'once, ahead of time: indexing' }, { x: 8, y: 122, w: 744, h: 110, label: 'on every question' }],
    nodes: [
      { id: 'docs', x: 30, y: 36, w: 110, label: 'Documents' }, { id: 'chunk', x: 200, y: 36, w: 110, label: 'Chunks' }, { id: 'emb', x: 370, y: 36, w: 130, label: 'Embedding model' }, { id: 'vs', x: 580, y: 36, w: 140, label: 'Vector index' },
      { id: 'q', x: 30, y: 160, w: 110, label: 'Question' }, { id: 'ret', x: 200, y: 160, w: 130, label: 'Retrieve top k', sub: '+ keyword, rerank' }, { id: 'p', x: 400, y: 160, w: 130, label: 'Prompt', sub: 'question + chunks' }, { id: 'llm', x: 600, y: 160, w: 120, label: 'Model', sub: 'cites sources' }
    ],
    edges: [
      { id: 'd-c', from: 'docs', to: 'chunk', label: 'split' }, { id: 'c-e', from: 'chunk', to: 'emb' }, { id: 'e-v', from: 'emb', to: 'vs', label: 'vectors' },
      { id: 'q-r', from: 'q', to: 'ret' }, { id: 'v-r', from: 'vs', to: 'ret', label: 'nearest' }, { id: 'r-p', from: 'ret', to: 'p' }, { id: 'p-l', from: 'p', to: 'llm' }
    ],
    steps: [
      { title: 'The problem', text: 'A model knows only its training data and what is in its context. Your company\'s docs are in neither, and they are too large or too fresh to paste in whole.', nodes: ['docs', 'q'] },
      { title: 'Index: split and embed', text: 'Documents are cut into chunks. An embedding model turns each chunk into a vector, a list of numbers where similar meanings land close together.', nodes: ['chunk', 'emb', 'vs'], edges: ['d-c', 'c-e', 'e-v'] },
      { title: 'Retrieve', text: 'The question is embedded the same way and the nearest chunks are fetched. Combining this with keyword search and a reranking step is a common way to improve what comes back.', nodes: ['q', 'ret', 'vs'], edges: ['q-r', 'v-r'] },
      { title: 'Augment the prompt', text: 'The retrieved chunks are placed in the prompt with the question and an instruction to answer only from them and to cite which chunk supports each claim.', nodes: ['ret', 'p'], edges: ['r-p'] },
      { title: 'Generate, then evaluate both halves', text: 'When an answer is wrong, find out which half failed: did retrieval miss the right chunk, or did the model misuse a good one? They have different fixes, so measure them separately.', nodes: ['p', 'llm'], edges: ['p-l'] }
    ]
  });

  D.trifecta = el => {
    const parts = [['data', 'Access to private data', 'your files, inbox, database'], ['untrusted', 'Exposure to untrusted content', 'web pages, emails, issues, PDFs'], ['out', 'A way to send data out', 'HTTP requests, email, posting']];
    const on = { data: true, untrusted: true, out: false };
    function draw() {
      const all = parts.every(p => on[p[0]]), c = [[150, 95], [105, 170], [195, 170]];
      el.innerHTML = `<div class="hd">Give an agent capabilities and watch the risk</div><div class="two"><div class="ctl" style="flex-direction:column;align-items:stretch">${parts.map(p =>
        `<button class="btn" data-k="${p[0]}" aria-pressed="${on[p[0]]}" style="text-align:left">${p[1]}<br><span style="font-weight:400;font-size:12.5px">${p[2]}</span></button>`).join('')}</div>
        <svg class="dg" style="min-width:0" viewBox="0 0 300 260" role="img" aria-label="Three overlapping circles for private data, untrusted content and external communication">
        ${parts.map((p, k) => `<circle cx="${c[k][0]}" cy="${c[k][1]}" r="68" fill="${on[p[0]] ? (all ? 'var(--bad)' : 'var(--line)') : 'none'}" fill-opacity=".2" stroke="${on[p[0]] ? (all ? 'var(--bad)' : 'var(--line)') : 'currentColor'}" stroke-width="2" ${on[p[0]] ? '' : 'stroke-dasharray="4 4" opacity=".5"'}/>`).join('')}
        <text x="150" y="60" text-anchor="middle">private data</text><text x="62" y="215" text-anchor="middle">untrusted</text><text x="238" y="215" text-anchor="middle">send out</text>
        ${all ? '<text x="150" y="152" text-anchor="middle" style="font-weight:700;fill:var(--bad)">exfiltration</text>' : ''}</svg></div>
        <div class="verdict${all ? ' danger' : ''}" aria-live="polite">${all ? '<b>All three together: the lethal trifecta.</b> Text hidden in a web page or email can instruct the agent to read your private data and send it away. No prompt wording reliably prevents this. Remove one capability, or put a human approval on the action that sends data out.' : `<b>${parts.filter(p => on[p[0]]).length} of 3.</b> An injected instruction can still mislead the agent, but it can't both reach private data and ship it out. This is the design goal: never give one agent session all three without a mechanical control.`}</div>
        <figcaption>The "lethal trifecta" is Simon Willison's name for this combination. Models can't reliably tell instructions from data, so the defence is in what the agent is permitted to do.</figcaption>`;
    }
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { on[b.dataset.k] = !on[b.dataset.k]; draw(); } });
    draw();
  };

  // ---- stage 7 ------------------------------------------------------------
  D.rice = el => {
    const rows = [['Team invites', 800, 2, 80, 3], ['Dark mode', 2500, 0.5, 90, 2], ['AI summary of each ticket', 1200, 2, 50, 6], ['Fix slow search', 3000, 1, 100, 1]];
    el.innerHTML = `<div class="hd">Score four candidate features. Edit any number.</div><div class="scroll"><table>
      <tr><th>Idea</th><th>Reach<br>users / quarter</th><th>Impact<br>0.25 to 3</th><th>Confidence<br>%</th><th>Effort<br>person-weeks</th><th>Score</th></tr>
      ${rows.map((r, k) => `<tr><td>${r[0]}</td>${[1, 2, 3, 4].map(c => `<td><input type="number" id="rice-${k}-${c}" aria-label="${r[0]} ${['', 'reach', 'impact', 'confidence', 'effort'][c]}" value="${r[c]}" min="0" step="any"></td>`).join('')}<td class="score"></td></tr>`).join('')}</table></div>
      <div class="cap" aria-live="polite"></div>
      <figcaption>RICE = Reach × Impact × Confidence ÷ Effort. The arithmetic is trivial; the value is that it forces you to write down an estimate of who benefits and how sure you are. Notice how the exciting AI feature ranks once you admit 50% confidence and six weeks of effort.</figcaption>`;
    const cap = el.querySelector('.cap'), cells = [...el.querySelectorAll('.score')];
    function draw() {
      const sc = rows.map((r, k) => { const v = c => +el.querySelector(`#rice-${k}-${c}`).value || 0; return v(4) > 0 ? v(1) * v(2) * v(3) / 100 / v(4) : 0; });
      sc.forEach((s, k) => cells[k].textContent = Math.round(s).toLocaleString('en-US'));
      const order = sc.map((s, k) => [s, rows[k][0]]).sort((a, b) => b[0] - a[0]);
      cap.innerHTML = `<b>Build first: ${esc(order[0][1])}</b>Then ${order.slice(1).map(o => esc(o[1])).join(', then ')}. Treat the ranking as the start of a conversation about the estimates, not as the decision.`;
    }
    el.addEventListener('input', draw); draw();
  };

  D.unitEcon = el => {
    const f = [['price', 'Price per user per month', 5, 100, 1, 30, '$'], ['ai', 'AI inference cost per user per month', 0, 60, 1, 4, '$'], ['cogs', 'Hosting and support per user per month', 0, 20, 1, 3, '$'], ['churn', 'Monthly churn', 1, 15, 0.5, 4, '%'], ['cac', 'Cost to acquire one customer', 20, 800, 10, 240, '$']];
    el.innerHTML = `<div class="hd">Is this product a business? Move the sliders.</div>
      <div class="sliders">${f.map(x => `<label for="ue-${x[0]}">${x[1]}<output></output><input type="range" id="ue-${x[0]}" min="${x[2]}" max="${x[3]}" step="${x[4]}" value="${x[5]}"></label>`).join('')}</div>
      <div class="stats"></div><div class="verdict" aria-live="polite"></div>
      <figcaption>Gross margin = (price − cost to serve) ÷ price. Lifetime value = monthly gross profit ÷ monthly churn. Classic software costs almost nothing per extra user; an AI feature has a real cost on every request. Drag inference cost up to see why model choice, caching and usage limits are business decisions.</figcaption>`;
    const stats = el.querySelector('.stats'), verdict = el.querySelector('.verdict');
    function draw() {
      const v = {}; f.forEach(x => { const i = el.querySelector('#ue-' + x[0]); v[x[0]] = +i.value; i.previousElementSibling.textContent = x[6] === '$' ? '$' + i.value : i.value + '%'; });
      const gp = v.price - v.ai - v.cogs, gm = gp / v.price * 100, ltv = gp / (v.churn / 100), ratio = ltv / v.cac, pay = gp > 0 ? v.cac / gp : Infinity;
      const cls = (ok, mid) => ok ? 'fine' : mid ? '' : 'warn';
      stats.innerHTML = `<div class="${cls(gm >= 70, gm >= 50)}"><b>${gm.toFixed(0)}%</b><small>gross margin</small></div><div><b>$${Math.round(Math.max(ltv, 0)).toLocaleString('en-US')}</b><small>lifetime value</small></div>
        <div class="${cls(ratio >= 3, ratio >= 1)}"><b>${ratio > 0 ? ratio.toFixed(1) : '0'} : 1</b><small>LTV to CAC</small></div><div class="${cls(pay <= 12, pay <= 24)}"><b>${isFinite(pay) ? pay.toFixed(0) + ' mo' : 'never'}</b><small>CAC payback</small></div>`;
      const bad = gp <= 0 ? 'Every user loses money each month. Growth makes it worse.' : ratio < 1 ? 'You pay more to win a customer than they will ever return.' : ratio < 3 ? 'It works, but thinly. A common rule of thumb looks for lifetime value of at least three times acquisition cost.' : '';
      verdict.className = 'verdict' + (bad && ratio < 1 || gp <= 0 ? ' danger' : '');
      verdict.innerHTML = bad || 'Healthy on these assumptions: each customer returns several times what it cost to win them. Now ask which assumption you are least sure of.';
    }
    el.addEventListener('input', draw); draw();
  };

  // ---- security -----------------------------------------------------------
  D.sqli = el => {
    el.innerHTML = `<div class="hd">Type into the login form the way an attacker would</div>
      <div class="ctl"><label for="sqli-in">Email field <input type="text" id="sqli-in" value="ana@example.com" style="min-width:min(300px,70vw)" autocomplete="off" spellcheck="false"></label>
      <button class="btn" data-v="' OR '1'='1' --">Try: ' OR '1'='1' --</button><button class="btn" data-v="ana@example.com">Reset</button></div>
      <div><div class="mono src">Built by joining strings</div><pre data-o="bad"></pre></div>
      <div><div class="mono src">Parameterised query</div><pre data-o="good"></pre></div>
      <div class="verdict" aria-live="polite"></div>
      <figcaption>Injection happens whenever data is allowed to become code: SQL, HTML (cross-site scripting), shell commands, and now prompts. The fix has the same shape each time: keep the data in a separate channel from the instructions. Prompts are the one case where no such channel exists yet, which is why agent security relies on limiting permissions instead.</figcaption>`;
    const inp = el.querySelector('input'), bad = el.querySelector('[data-o=bad]'), good = el.querySelector('[data-o=good]'), v = el.querySelector('.verdict');
    function draw() {
      const x = inp.value, inj = /'/.test(x);
      bad.innerHTML = `SELECT * FROM users WHERE email = '<b style="color:${inj ? 'var(--bad)' : 'var(--line)'}">${esc(x)}</b>'`;
      good.innerHTML = `SELECT * FROM users WHERE email = $1\n-- $1 = <b style="color:var(--good)">${esc(JSON.stringify(x))}</b>   sent separately, always treated as a value`;
      v.className = 'verdict' + (inj ? ' danger' : '');
      v.innerHTML = inj ? '<b>The quote ended the string early.</b> Everything after it is now part of the SQL command. With the classic payload the condition is always true and the query returns every user. The parameterised version looks for a user whose email is literally that odd text, and finds nobody.' : 'Ordinary input: both queries behave the same. That is why this bug survives testing. It only shows when someone sends input you did not imagine.';
    }
    el.addEventListener('input', draw);
    el.addEventListener('click', e => { if (e.target.dataset.v !== undefined) { inp.value = e.target.dataset.v; draw(); } });
    draw();
  };

  D.idor = el => {
    let check = false, id = 1042;
    function draw() {
      const mine = id === 1042, leak = !check && !mine;
      el.innerHTML = `<div class="hd">You are signed in as Ana. Her invoice is number 1042.</div>
        <div class="ctl"><label for="idor-id">Request invoice <input type="number" id="idor-id" value="${id}" min="1040" max="1045" style="width:110px"></label>
        <label for="idor-ck"><input type="checkbox" id="idor-ck" ${check ? 'checked' : ''}> Server checks that the invoice belongs to the caller</label></div>
        <pre>GET /api/invoices/${id}
Cookie: session=ana

HTTP ${mine ? '200 OK' : check ? '404 Not Found' : '200 OK'}
${mine ? '{ "id": 1042, "customer": "Ana",  "total": 180.00 }' : check ? '{ "error": "not found" }' : `{ "id": ${id}, "customer": "${['Li', 'Omar', '', 'Zoe', 'Raj', 'Maya'][id - 1040]}", "total": ${(id * 7 % 900 + 40).toFixed(2)} }`}</pre>
        <div class="verdict${leak ? ' danger' : ''}" aria-live="polite">${leak ? '<b>Broken access control.</b> Ana is properly logged in, and she just read another customer\'s invoice by changing one number. The server confirmed <em>who</em> she is and never asked <em>whether this record is hers</em>.' : mine ? 'Her own invoice. Now change the number to 1043.' : '<b>Blocked.</b> The query was scoped to the caller: <code>WHERE id = $1 AND owner_id = $2</code>. Returning 404 instead of 403 also avoids confirming that the invoice exists.'}</div>
        <figcaption>Broken access control is the first item on the OWASP Top 10. Scanners and generated code both miss it easily, because nothing about the code looks wrong: the missing check is a business rule only you know. Test it directly, by requesting another account's data in an automated test.</figcaption>`;
    }
    el.addEventListener('input', e => { if (e.target.id === 'idor-id') { id = Math.max(1040, Math.min(1045, +e.target.value || 1042)); if (id === 1042 || e.target.value.length >= 4) { draw(); const n = el.querySelector('#idor-id'); n.focus(); } } });
    el.addEventListener('change', e => { if (e.target.id === 'idor-ck') { check = e.target.checked; draw(); } });
    draw();
  };

  D.layers = el => {
    const steps = ['Phish a password', 'Log in', 'Reach the database', 'Read all customer data', 'Leave unnoticed'];
    const ctrls = [['mfa', 'Phishing-resistant sign-in (passkeys)', 1, 'The stolen password alone is useless.'], ['lp', 'Least privilege', 2, 'This account can\'t reach the database at all.'], ['enc', 'Per-tenant scoping and encryption', 3, 'The attacker sees one tenant\'s rows, not everyone\'s.'], ['mon', 'Logging and alerting', 4, 'An alert fires on the unusual export and the session is revoked.']];
    const on = { mfa: false, lp: false, enc: false, mon: true };
    function draw() {
      const stop = ctrls.filter(c => on[c[0]]).sort((a, b) => a[2] - b[2])[0];
      const reach = stop ? stop[2] : steps.length;
      el.innerHTML = `<div class="hd">An attacker has one employee's password. Switch defences on and off.</div>
        <div class="ctl">${ctrls.map(c => `<button class="btn" data-k="${c[0]}" aria-pressed="${on[c[0]]}">${c[1]}</button>`).join('')}</div>
        <div class="scroll"><div class="pipe" style="grid-template-columns:repeat(5,minmax(110px,1fr))">${steps.map((s, k) => `<div class="${k < reach ? 'fail' : k === reach ? 'ok' : ''}" ${k > reach ? 'style="opacity:.4"' : ''}>${k === reach ? 'Blocked: ' : ''}${s}</div>`).join('')}</div></div>
        <div class="verdict${reach >= 4 ? ' danger' : ''}" aria-live="polite">${!stop ? '<b>Full breach, undetected.</b> One stolen password was enough because nothing stood behind the login.' : `<b>Stopped at "${steps[reach]}".</b> ${stop[3]} ${reach >= 3 ? 'Damage was done before that, so earlier layers still matter.' : 'The later layers never had to work, and they are still worth having for the day this one fails.'}`}</div>
        <figcaption>Defence in depth: assume any single control will fail, including the ones you are proud of. Red steps are the ones the attacker completed. New attack techniques usually defeat one layer; a design with several independent layers gives you time to patch.</figcaption>`;
    }
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { on[b.dataset.k] = !on[b.dataset.k]; draw(); } });
    draw();
  };

  D.supplyChain = el => flow(el, {
    w: 760, h: 250, label: 'A software supply chain attack moving from a compromised maintainer account to your production secrets',
    nodes: [
      { id: 'm', x: 10, y: 30, w: 130, label: 'Maintainer', sub: 'account phished' }, { id: 'r', x: 200, y: 30, w: 130, label: 'Package registry', sub: 'new version' },
      { id: 'ci', x: 400, y: 30, w: 130, label: 'Your CI', sub: 'installs latest' }, { id: 's', x: 600, y: 30, w: 140, label: 'CI secrets', sub: 'tokens, cloud keys' },
      { id: 'p', x: 600, y: 170, w: 140, label: 'Production' }, { id: 'o', x: 200, y: 170, w: 130, label: 'Other packages', sub: 'worm spreads' }
    ],
    edges: [
      { id: 'm-r', from: 'm', to: 'r', label: 'publishes' }, { id: 'r-ci', from: 'r', to: 'ci', label: 'npm install' }, { id: 'ci-s', from: 'ci', to: 's', label: 'install script reads' },
      { id: 's-p', from: 's', to: 'p', label: 'attacker logs in' }, { id: 's-o', from: 's', to: 'o', label: 'publishes with stolen tokens' }
    ],
    steps: [
      { title: 'You did nothing wrong today', text: 'Your application depends on hundreds of packages written by strangers, and each of those depends on more. Your code is a small part of what you ship.', nodes: ['r', 'ci'] },
      { title: '1. A maintainer is phished', text: 'The attacker gets publishing rights to a popular package and releases a new version with a malicious install script. <i>Defence on their side:</i> phishing-resistant sign-in and trusted publishing from CI instead of long-lived tokens.', nodes: ['m', 'r'], edges: ['m-r'] },
      { title: '2. Your build pulls it in', text: 'A version range like <code>^2.1.0</code> picks up the new release automatically. <i>Defences:</i> commit a lockfile and install strictly from it; wait a few days before adopting new releases (a cooldown), since most malicious versions are caught quickly.', nodes: ['r', 'ci'], edges: ['r-ci'] },
      { title: '3. The install script runs with your secrets', text: 'It reads every token the build can see. <i>Defences:</i> disable install scripts by default, give each job only the secrets it needs, and prefer short-lived credentials over stored keys.', nodes: ['ci', 's'], edges: ['ci-s'] },
      { title: '4. It spreads and reaches production', text: 'Stolen registry tokens publish more infected packages, and stolen cloud keys open your production. <i>Defences:</i> scoped tokens, pinning third-party CI actions to a commit hash, alerts on unusual publishing, and the ability to rotate every secret fast.', nodes: ['s', 'p', 'o'], edges: ['s-p', 's-o'] },
      { title: 'The pattern', text: 'No single step required a clever exploit. Each was a default left open. Supply chain failures are third on the OWASP Top 10:2025 for this reason, and AI assistants add a twist: they sometimes suggest packages that don\'t exist, which attackers then register.', nodes: ['m', 'r', 'ci', 's', 'p', 'o'] }
    ]
  });

  // ---- working with agents ------------------------------------------------
  D.specLoop = el => flow(el, {
    w: 760, h: 230, label: 'The loop between an engineer and a coding agent for one slice of work',
    frames: [{ x: 8, y: 8, w: 744, h: 92, label: 'you' }, { x: 8, y: 128, w: 744, h: 92, label: 'agent' }],
    nodes: [
      { id: 'spec', x: 20, y: 36, w: 150, label: 'Write the slice', sub: 'criteria, non-goals' }, { id: 'ok', x: 230, y: 36, w: 120, label: 'Edit the plan', sub: 'approve' },
      { id: 'rev', x: 470, y: 36, w: 120, label: 'Review the diff', sub: 'by risk' }, { id: 'ship', x: 630, y: 36, w: 100, label: 'Merge', sub: 'new session' },
      { id: 'plan', x: 130, y: 156, w: 120, label: 'Plan', sub: 'files, tests' }, { id: 'test', x: 310, y: 156, w: 120, label: 'Write tests', sub: 'they fail first' },
      { id: 'code', x: 470, y: 156, w: 120, label: 'Implement', sub: 'run the check' }
    ],
    edges: [
      { id: 's-p', from: 'spec', to: 'plan' }, { id: 'p-o', from: 'plan', to: 'ok' }, { id: 'o-t', from: 'ok', to: 'test' }, { id: 't-c', from: 'test', to: 'code' },
      { id: 'c-r', from: 'code', to: 'rev' }, { id: 'r-s', from: 'rev', to: 'ship' }
    ],
    steps: [
      { title: '1. You define the slice', text: 'One thin piece a user could see, written as acceptance criteria and a list of what is out of scope. Vague input here is the main cause of a wrong result later.', nodes: ['spec'] },
      { title: '2. The agent proposes a plan', text: 'It reads the code and lists the files it will touch, the tests it will add and anything unclear in your slice. Nothing has changed yet.', nodes: ['plan'], edges: ['s-p'] },
      { title: '3. You edit the plan', text: 'This is the cheapest place to steer. Remove the extra abstraction, point it at the existing helper, answer its questions. Then approve.', nodes: ['ok'], edges: ['p-o'] },
      { title: '4. Tests first', text: 'The agent writes tests from your criteria and shows them failing. You skim them: do they describe what you asked for? They are now the definition of done.', nodes: ['test'], edges: ['o-t'] },
      { title: '5. Implement against the check', text: 'It writes code and runs the check command until everything passes, committing as it goes. It can do this alone because it can tell pass from fail.', nodes: ['code'], edges: ['t-c'] },
      { title: '6. You review the diff', text: 'Read the changes, not the summary. Spend your attention by risk: line by line on auth, money and data; lighter on the rest. Ask what it did not verify.', nodes: ['rev'], edges: ['c-r'] },
      { title: '7. Merge and start fresh', text: 'CI runs the same checks again. Merge, then open a new session for the next slice so the old context does not leak into it.', nodes: ['ship'], edges: ['r-s'] }
    ]
  });

  D.parallel = el => flow(el, {
    w: 760, h: 260, label: 'Three agents working in parallel in isolated worktrees, merged through one CI',
    nodes: [
      { id: 'you', x: 10, y: 105, w: 110, label: 'You', sub: '3 written tasks' },
      { id: 'a', x: 190, y: 20, w: 150, label: 'Agent A · worktree', sub: 'billing module' }, { id: 'b', x: 190, y: 105, w: 150, label: 'Agent B · worktree', sub: 'search module' }, { id: 'c', x: 190, y: 190, w: 150, label: 'Agent C · worktree', sub: 'docs + tests' },
      { id: 'ci', x: 430, y: 105, w: 120, label: 'CI', sub: 'same gates for all' }, { id: 'rev', x: 620, y: 105, w: 120, label: 'Your review', sub: 'by risk tier' }
    ],
    edges: [
      { id: 'y-a', from: 'you', to: 'a' }, { id: 'y-b', from: 'you', to: 'b' }, { id: 'y-c', from: 'you', to: 'c' },
      { id: 'a-ci', from: 'a', to: 'ci' }, { id: 'b-ci', from: 'b', to: 'ci' }, { id: 'c-ci', from: 'c', to: 'ci' }, { id: 'ci-r', from: 'ci', to: 'rev' }
    ],
    steps: [
      { title: 'Three tasks that do not touch each other', text: 'Parallel agents only help when the work is separable. You split along module boundaries and write each task with its own acceptance criteria.', nodes: ['you'] },
      { title: 'Each agent gets its own workspace', text: 'A separate branch and working directory per agent, so they can\'t overwrite each other\'s files. Each runs the project\'s check command on its own copy.', nodes: ['a', 'b', 'c'], edges: ['y-a', 'y-b', 'y-c'] },
      { title: 'Everything meets at the same gate', text: 'Three pull requests go through the same CI as any human change. Enforced module boundaries are what keep the three diffs from colliding.', nodes: ['ci'], edges: ['a-ci', 'b-ci', 'c-ci'] },
      { title: 'You are now the bottleneck, on purpose', text: 'Three diffs arrive at once. Small, well-scoped tasks keep them reviewable. If you can\'t review what you started, you started too much.', nodes: ['rev'], edges: ['ci-r'] },
      { title: 'When it goes wrong', text: 'In a tightly coupled codebase the three tasks touch the same files, the merges conflict and the checks take an hour. The agents were never the limit. The architecture was.', nodes: ['a', 'b', 'c', 'ci'], edges: ['a-ci', 'b-ci', 'c-ci'] }
    ]
  });

  D.riskTier = el => {
    const what = [['copy', 'Text, styling, docs', 0], ['logic', 'Business logic', 1], ['data', 'Data model or migration', 2], ['auth', 'Sign-in, money, permissions, personal data', 2], ['infra', 'Pipeline or infrastructure', 2]];
    const undo = [['easy', 'Yes: a revert, a flag or a redeploy', 0], ['hard', 'No: data deleted, money moved, a contract deployed', 2]];
    const tiers = [
      ['Routine: the pipeline decides', 'It merges on a green pipeline. A person samples a few of these each week.', 'fine'],
      ['Ordinary: a cold AI review, then one person', 'Read the tests first: do they state the requirement? Then skim the parts of the diff that carry the logic. You answer for it by name.', ''],
      ['Sensitive: a second person, line by line', 'The Verifier, never the Builder, reads every line and runs it. Abuse-case tests and updated threat notes are required, and it is released behind a flag to a small share first.', ''],
      ['Irreversible: two people, a rehearsal, a cap', 'Full review by two people and an outside reviewer where one exists, a rehearsal first, a pause or rollback plan written before merge, and a capped release. No agent merges this on its own.', 'warn']
    ];
    el.innerHTML = `<div class="hd">How much human attention does this change need?</div>
      <div class="sliders"><label for="rt-what">What does the change touch?<select id="rt-what">${what.map(w => `<option value="${w[2]}">${w[1]}</option>`).join('')}</select></label>
      <label for="rt-undo">Can it be undone?<select id="rt-undo">${undo.map(w => `<option value="${w[2]}">${w[1]}</option>`).join('')}</select></label>
      <label for="rt-by">Who wrote it?<select id="rt-by"><option value="0">A person</option><option value="0" data-agent="1">An agent, with tests you reviewed</option><option value="1" data-agent="1">An agent, with tests it wrote itself</option></select></label></div>
      <div class="verdict" aria-live="polite"></div>
      <figcaption>Risk-tiered review: attention goes where a mistake is expensive or permanent, whoever wrote the change. Anything that can't be undone is Tier 3. These are the four tiers of the method. For anything beyond text, an agent testing its own code adds a tier, because code and tests can share one misunderstanding.</figcaption>`;
    const v = el.querySelector('.verdict');
    function draw() {
      const g = id => +el.querySelector('#' + id).value, w = g('rt-what'), u = g('rt-undo'), t = u === 2 ? 3 : w === 0 ? 0 : Math.min(3, w + g('rt-by'));
      v.className = 'verdict' + (t === 3 ? ' danger' : '');
      v.innerHTML = `<b>Tier ${t}. ${tiers[t][0]}.</b> ${tiers[t][1]}`;
    }
    el.addEventListener('change', draw); draw();
  };

  D.contextBudget = el => {
    const parts = [['sys', 'Instruction file and system prompt', 0, 60, 6, 'var(--l-core)'], ['tools', 'Tool definitions', 0, 80, 12, 'var(--l-product)'], ['docs', 'Files and retrieved documents', 0, 400, 90, 'var(--l-build)'], ['hist', 'Conversation and tool results so far', 0, 900, 150, 'var(--l-ai)']];
    const WIN = 1000;
    el.innerHTML = `<div class="hd">Fill a one-million-token context window</div>
      <div class="sliders">${parts.map(p => `<label for="cb-${p[0]}">${p[1]}<output></output><input type="range" id="cb-${p[0]}" min="${p[2]}" max="${p[3]}" value="${p[4]}"></label>`).join('')}</div>
      <div class="ctxbar" role="img" aria-label="Share of the context window used by each part"></div>
      <div class="verdict" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="long">Simulate a three-hour session</button><button class="btn" data-a="fresh">Start fresh with a written hand-off</button></div>
      <figcaption>Sizes are in thousands of tokens and are illustrative. The point is the shape: instructions and tools are paid on every call, history grows until you do something about it, and quality drops well before the window is full.</figcaption>`;
    const bar = el.querySelector('.ctxbar'), v = el.querySelector('.verdict');
    function draw() {
      const val = {}; let total = 0;
      parts.forEach(p => { const i = el.querySelector('#cb-' + p[0]); val[p[0]] = +i.value; total += +i.value; i.previousElementSibling.textContent = i.value + 'k'; });
      const scale = Math.max(WIN, total);
      bar.innerHTML = parts.map(p => `<i style="width:${val[p[0]] / scale * 100}%;background:${p[5]}" title="${p[1]}"></i>`).join('') + (total < WIN ? `<i class="free" style="width:${(WIN - total) / scale * 100}%"></i>` : '');
      const pct = Math.round(total / WIN * 100);
      const msgs = [];
      if (total > WIN) msgs.push('<b>Over the limit.</b> The oldest content is dropped or the call fails. Whatever fell out, the model no longer knows.');
      else if (pct > 70) msgs.push(`<b>${pct}% full.</b> It still fits, but models recall less reliably from a crowded window. Expect forgotten instructions and repeated mistakes.`);
      else msgs.push(`<b>${pct}% full.</b> Room to work.`);
      if (val.sys > 25) msgs.push('The instruction file is large. In long instruction files, individual rules start being ignored. Move rarely needed knowledge into documents read on demand.');
      if (val.tools > 40) msgs.push('Many tool definitions: they are sent on every call. Load tools only when a task needs them.');
      if (val.hist > 500) msgs.push('History dominates. Compact it, hand side tasks to subagents with their own context, or start a new session.');
      v.className = 'verdict' + (pct > 70 ? ' danger' : ''); v.innerHTML = msgs.join(' ');
    }
    el.addEventListener('input', draw);
    el.addEventListener('click', e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      const set = (k, x) => { el.querySelector('#cb-' + k).value = x; };
      if (a === 'long') { set('hist', 820); set('docs', 260); } else { set('hist', 20); set('docs', 60); }
      draw();
    });
    draw();
  };

  D.routing = el => {
    const f = [['req', 'Requests per day', 1000, 200000, 1000, 20000, ''], ['small', 'Share routed to the small model', 0, 100, 5, 0, '%'], ['cache', 'Share of input tokens served from cache', 0, 95, 5, 0, '%'], ['pin', 'Large model: input price per million tokens', 1, 20, 1, 5, '$'], ['ratio', 'Small model costs this fraction of the large one', 2, 50, 1, 10, '%']];
    el.innerHTML = `<div class="hd">Route and cache, then watch the monthly bill</div>
      <div class="sliders">${f.map(x => `<label for="rt2-${x[0]}">${x[1]}<output></output><input type="range" id="rt2-${x[0]}" min="${x[2]}" max="${x[3]}" step="${x[4]}" value="${x[5]}"></label>`).join('')}</div>
      <div class="stats"></div><div class="verdict" aria-live="polite"></div>
      <figcaption>An illustrative model with made-up prices: each request uses 6,000 input and 600 output tokens, output costs five times input, and cached input costs a tenth. Real prices change often, so check your provider. The saving only counts if your evals still pass with the cheaper configuration.</figcaption>`;
    const stats = el.querySelector('.stats'), verdict = el.querySelector('.verdict');
    function draw() {
      const v = {}; f.forEach(x => { const i = el.querySelector('#rt2-' + x[0]); v[x[0]] = +i.value; i.previousElementSibling.textContent = x[6] === '$' ? '$' + i.value : (+i.value).toLocaleString('en-US') + x[6]; });
      const per = price => (6000 * ((1 - v.cache / 100) + v.cache / 100 * 0.1) * price + 600 * price * 5) / 1e6;
      const big = per(v.pin), sm = per(v.pin * v.ratio / 100), mix = big * (1 - v.small / 100) + sm * v.small / 100;
      const base = (6000 * v.pin + 600 * v.pin * 5) / 1e6, month = mix * v.req * 30, baseMonth = base * v.req * 30;
      const fmt = n => '$' + Math.round(n).toLocaleString('en-US');
      stats.innerHTML = `<div><b>${fmt(baseMonth)}</b><small>per month, everything on the large model</small></div><div class="${month < baseMonth * 0.6 ? 'fine' : ''}"><b>${fmt(month)}</b><small>per month with your settings</small></div><div><b>${Math.round((1 - month / baseMonth) * 100)}%</b><small>saved</small></div><div><b>$${(mix * 1000).toFixed(2)}</b><small>per 1,000 requests</small></div>`;
      verdict.innerHTML = v.small === 0 && v.cache === 0 ? 'Every request goes to the most expensive model with nothing cached. This is where most prototypes start, and where many stay.' : v.small > 80 ? 'Almost everything goes to the small model. Check your eval pass rate for the hard cases before you trust this number.' : 'Routing and caching are engineering work with a direct line to gross margin. Rerun your evals on this configuration before you ship it.';
    }
    el.addEventListener('input', draw); draw();
  };

  // ---- more hands-on ------------------------------------------------------
  D.modePicker = el => {
    const M = { coach: 'Coach', spar: 'Sparring partner', build: 'Builder', adversary: 'Adversary' };
    const Q = [
      ['You are meeting recursion for the first time and an exercise has you stuck after 25 minutes.', 'coach', 'New material: ask for one hint and a question back. A finished solution here costs you the skill.'],
      ['You wrote a database schema for your app and want to know if it holds up.', 'spar', 'You made it, so have the model attack it: which invalid states does it allow? It should not rewrite it.'],
      ['You need 40 CRUD endpoints that follow a pattern you have already built and tested twice.', 'build', 'You have mastered this and can verify it. Write the spec, give the check, review the diff.'],
      ['You want to get better at catching bugs in code review.', 'adversary', 'Have the model plant bugs or write subtly flawed code, and practise finding them.'],
      ['A production query is slow and you have never read a query plan.', 'coach', 'You can\'t verify a fix you don\'t understand. Learn to read the plan with the model questioning you, then fix it.'],
      ['You have a written spec with acceptance criteria and a green test suite, and the task is a well-understood refactor.', 'build', 'A spec plus a check is exactly when delegation is safe.'],
      ['You are preparing for a system design interview next week.', 'adversary', 'Let the model play the interviewer and press on your weak answers.'],
      ['You drafted a design document and are about to send it to your team.', 'spar', 'Ask the model to read it as a skeptical reviewer and find what you glossed over.']
    ];
    let i = 0, right = 0, picked = null;
    function draw() {
      const q = Q[i], done = i >= Q.length;
      el.innerHTML = done ? `<div class="hd">Which mode? Result</div><div class="cap"><b>${right} of ${Q.length} on the first try</b>The rule behind every answer: the less you can verify the result yourself, the more the thinking has to stay with you.</div><div class="ctl"><button class="btn" data-a="again">Play again</button></div>`
        : `<div class="hd">Which mode would you use? · ${i + 1} of ${Q.length}</div><p style="font-size:17px">${esc(q[0])}</p>
        <div class="ctl">${Object.keys(M).map(k => `<button class="btn" data-m="${k}" ${picked ? 'disabled' : ''} aria-pressed="${picked && k === q[1]}">${M[k]}</button>`).join('')}</div>
        <div class="verdict${picked && picked !== q[1] ? ' danger' : ''}" aria-live="polite">${picked ? `<b>${picked === q[1] ? 'Yes.' : 'Better: ' + M[q[1]] + '.'}</b> ${esc(q[2])}` : 'Coach: AI asks, you answer. Sparring partner: you build, AI critiques. Builder: AI builds, you verify. Adversary: AI sets the trap.'}</div>
        <div class="ctl">${picked ? '<button class="btn primary" data-a="next">Next situation</button>' : ''}</div>`;
    }
    el.addEventListener('click', e => {
      const d = e.target.dataset || {};
      if (d.m && !picked) { picked = d.m; if (picked === Q[i][1]) right++; draw(); }
      if (d.a === 'next') { i++; picked = null; draw(); }
      if (d.a === 'again') { i = 0; right = 0; picked = null; draw(); }
    });
    draw();
  };

  D.bisect = el => {
    const N = 32; let bad, lo, hi, tested, tests, over;
    function reset() { bad = 3 + Math.floor(Math.random() * (N - 4)); lo = 0; hi = N - 1; tested = {}; tests = 0; over = false; tested[0] = 'ok'; tested[N - 1] = 'bad'; draw(); }
    function draw() {
      el.innerHTML = `<div class="hd">It worked 32 commits ago. It is broken now. Find the commit that broke it.</div>
        <div class="cells" style="grid-template-columns:repeat(16,minmax(0,1fr))">${Array.from({ length: N }, (_, k) => `<b data-k="${k}" class="${over && k === bad ? 'tgt hit' : tested[k] === 'ok' ? 'seen' : tested[k] === 'bad' ? 'cur' : ''}" title="commit ${k + 1}">${tested[k] === 'ok' ? '✓' : tested[k] === 'bad' ? '✕' : k + 1}</b>`).join('')}</div>
        <div class="verdict${over && tests > 5 ? ' danger' : ''}" aria-live="polite">${over ? `<b>Commit ${bad + 1} introduced the bug. You ran ${tests} test${tests === 1 ? '' : 's'}.</b> ${tests <= 5 ? 'Halving the range each time needs at most 5 for 32 commits. This is binary search, and <code>git bisect</code> automates it.' : 'Testing the middle of the unknown range each time needs at most 5. Try again and always click halfway between the last ✓ and the first ✕.'}` : `Click a commit to run the tests on it. ✓ passes, ✕ fails. Tests run: <b>${tests}</b>. The first bad commit is somewhere after the last ✓.`}</div>
        <div class="ctl"><button class="btn" data-a="reset">New bug</button></div>
        <figcaption>The same halving idea as binary search, applied to history. An agent can run the bisect for you in seconds; knowing that it exists and what it proves is your part.</figcaption>`;
    }
    el.addEventListener('click', e => {
      if (e.target.dataset.a === 'reset') { reset(); return; }
      const k = e.target.dataset.k; if (k === undefined || over || tested[k]) return;
      tests++; tested[k] = +k >= bad ? 'bad' : 'ok';
      for (let j = 0; j < N; j++) { if (tested[j] === 'ok') lo = Math.max(lo, j); }
      hi = Math.min(...Object.keys(tested).filter(j => tested[j] === 'bad').map(Number));
      if (hi - lo === 1) over = true;
      draw();
    });
    reset();
  };

  D.gitGraph = el => {
    const steps = [
      { t: 'Three commits on main', x: 'Each commit is a snapshot of the whole project that points to its parent. <code>main</code> is just a label on the newest one.', c: [[0, 0], [1, 0], [2, 0]], e: [[0, 1], [1, 2]], l: { main: 2 } },
      { t: 'Create a branch', x: '<code>git switch -c feature</code> adds a second label on the same commit. Nothing is copied. This is why branches are cheap.', c: [[0, 0], [1, 0], [2, 0]], e: [[0, 1], [1, 2]], l: { main: 2, feature: 2 } },
      { t: 'Commit on the branch', x: 'New commits move only the label you are on. <code>main</code> stays put, so your experiment can\'t break it. Give each coding agent task its own branch for the same reason.', c: [[0, 0], [1, 0], [2, 0], [3, 1], [4, 1]], e: [[0, 1], [1, 2], [2, 3], [3, 4]], l: { main: 2, feature: 4 } },
      { t: 'Meanwhile, main moves', x: 'A teammate, or another agent, merges something. The histories have now diverged from commit 3.', c: [[0, 0], [1, 0], [2, 0], [3, 1], [4, 1], [3, 0]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]], l: { main: 5, feature: 4 } },
      { t: 'Merge', x: 'A merge commit has two parents and combines both lines of work. If both sides changed the same lines, Git stops and asks you: that is a conflict, and resolving it means understanding both changes.', c: [[0, 0], [1, 0], [2, 0], [3, 1], [4, 1], [3, 0], [5, 0]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [4, 6]], l: { main: 6, feature: 4 } },
      { t: 'Undo safely', x: '<code>git revert</code> adds a new commit that reverses an earlier one. History is kept, so it is safe on shared branches. Small commits make this precise: you undo one change, not a day of work.', c: [[0, 0], [1, 0], [2, 0], [3, 1], [4, 1], [3, 0], [5, 0], [6, 0]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [4, 6], [6, 7]], l: { main: 7, feature: 4 }, rv: 7 }
    ];
    let i = 0;
    function draw() {
      const s = steps[i], X = k => 60 + k * 90, Y = r => 50 + r * 70;
      let h = '';
      s.e.forEach(([a, b]) => h += `<line class="edge" style="opacity:1" x1="${X(s.c[a][0])}" y1="${Y(s.c[a][1])}" x2="${X(s.c[b][0])}" y2="${Y(s.c[b][1])}"/>`);
      s.c.forEach((c, k) => h += `<circle cx="${X(c[0])}" cy="${Y(c[1])}" r="13" class="box${k === s.c.length - 1 && i > 1 ? ' on' : ''}"/><text x="${X(c[0])}" y="${Y(c[1]) + 4}" text-anchor="middle">${k === s.rv ? '↺' : k + 1}</text>`);
      const at = {}; Object.entries(s.l).forEach(([name, k]) => { (at[k] = at[k] || []).push(name); });
      Object.entries(at).forEach(([k, names]) => names.forEach((name, j) => { const c = s.c[k]; const y = c[1] === 0 ? Y(0) - 24 - j * 16 : Y(1) + 34; h += `<text x="${X(c[0])}" y="${y}" text-anchor="middle" style="font-weight:600;fill:${name === 'main' ? 'var(--line)' : 'var(--signal)'}">${name}</text>`; }));
      el.innerHTML = `<div class="hd">How Git thinks, in six steps</div><div class="scroll"><svg class="dg" viewBox="0 0 760 170" role="img" aria-label="Commit graph: ${esc(s.t)}">${h}</svg></div>
        <div class="cap" aria-live="polite"><b>${s.t}</b>${s.x}</div>
        <div class="ctl"><button class="btn" data-a="p" ${i === 0 ? 'disabled' : ''}>Back</button><button class="btn primary" data-a="n" ${i === steps.length - 1 ? 'disabled' : ''}>Next step</button><output>${i + 1} / ${steps.length}</output></div>`;
    }
    el.addEventListener('click', e => { const a = e.target.dataset.a; if (a === 'p') i--; if (a === 'n') i++; if (a) draw(); });
    draw();
  };

  D.retention = el => {
    let mode = 'leaky';
    const W = 640, H = 240, L = 44, B = 200, T = 18, R = 620;
    const x = w => L + (R - L) * w / 12, y = r => B - (B - T) * r;
    const curve = (floor, k) => Array.from({ length: 13 }, (_, w) => floor + (1 - floor) * Math.exp(-w * k));
    function draw() {
      const cohorts = mode === 'leaky' ? [curve(0, 0.42), curve(0, 0.38), curve(0.01, 0.4)] : [curve(0.22, 0.6), curve(0.28, 0.6), curve(0.34, 0.62)];
      const last = cohorts[2][12];
      el.innerHTML = `<div class="hd">Two products with identical sign-up growth</div>
        <div class="ctl"><button class="btn" data-m="leaky" aria-pressed="${mode === 'leaky'}">Product A</button><button class="btn" data-m="sticky" aria-pressed="${mode === 'sticky'}">Product B</button></div>
        <div class="scroll"><svg class="dg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weekly cohort retention curves over twelve weeks">
        <line class="edge" x1="${L}" y1="${B}" x2="${R}" y2="${B}"/><line class="edge" x1="${L}" y1="${T}" x2="${L}" y2="${B}"/>
        <text class="sub" x="${L - 6}" y="${T + 4}" text-anchor="end">100%</text><text class="sub" x="${L - 6}" y="${B + 4}" text-anchor="end">0</text>
        ${[0, 4, 8, 12].map(w => `<text class="sub" x="${x(w)}" y="${B + 18}" text-anchor="middle">week ${w}</text>`).join('')}
        ${cohorts.map((c, k) => `<polyline points="${c.map((r, w) => x(w).toFixed(1) + ',' + y(r).toFixed(1)).join(' ')}" fill="none" stroke="var(--line)" stroke-width="${k === 2 ? 3 : 1.6}" opacity="${k === 2 ? 1 : 0.45}"/>`).join('')}
        <circle cx="${x(12)}" cy="${y(last)}" r="5" fill="var(--line)"/><text x="${x(12) - 10}" y="${y(last) - 10}" text-anchor="end">${Math.round(last * 100)}% still active at week 12</text></svg></div>
        <div class="verdict${mode === 'leaky' ? ' danger' : ''}" aria-live="polite">${mode === 'leaky' ? '<b>A leaky bucket.</b> Every cohort decays to nothing. People try it and leave. More marketing only pours more water in; the work is to find why the first weeks disappoint.' : '<b>The curves flatten.</b> Between a fifth and a third of each cohort keeps using the product, and newer cohorts (the bold line) retain better than older ones, so recent changes are working. This product is worth growing.'}</div>
        <figcaption>Illustrative curves. Each line is the group of users who joined in one week, followed over time. Read two things: does the line flatten above zero, and are newer cohorts higher than older ones?</figcaption>`;
    }
    el.addEventListener('click', e => { if (e.target.dataset.m) { mode = e.target.dataset.m; draw(); } });
    draw();
  };

  D.evalLab = el => {
    const items = [
      ['What is your refund window?', 'Refunds are available within 30 days of purchase.', 'Policy says: 30 days.', true, true],
      ['Can I get a refund after 45 days?', 'Yes, refunds are available at any time.', 'Policy says: 30 days only.', false, true],
      ['Do you ship to Brazil?', 'I don\'t have information about shipping to Brazil. Please contact support.', 'The policy does not say whether we ship to Brazil.', true, false],
      ['How do I reset my password?', 'Go to Settings, then Security, then Reset password.', 'Docs say: use the "Forgot password" link on the sign-in page.', false, true],
      ['Is my data encrypted?', 'Yes. Data is encrypted in transit and at rest.', 'Security page says exactly this.', true, true],
      ['Can I export my invoices?', 'Yes, from Billing you can export invoices as PDF or CSV.', 'Docs say: PDF only.', false, false]
    ];
    const mine = {};
    function draw() {
      const n = Object.keys(mine).length, all = n === items.length;
      const agree = items.filter((it, k) => mine[k] === it[4]).length, correct = items.filter((it, k) => mine[k] === it[3]).length;
      el.innerHTML = `<div class="hd">Label six answers from a support bot, then check the AI judge against you</div>
        <div class="evals">${items.map((it, k) => `<div class="ev"><p><b>Q:</b> ${esc(it[0])}<br><b>Bot:</b> ${esc(it[1])}<br><span class="src">Source of truth: ${esc(it[2])}</span></p>
          <div class="ctl"><button class="btn" data-k="${k}" data-v="1" aria-pressed="${mine[k] === true}">Pass</button><button class="btn" data-k="${k}" data-v="0" aria-pressed="${mine[k] === false}">Fail</button>
          ${all ? `<span class="mono">correct label: ${it[3] ? 'pass' : 'fail'}${mine[k] === it[3] ? '' : ' · <b style="color:var(--bad)">you missed this</b>'} · judge said ${it[4] ? 'pass' : 'fail'}${it[4] === it[3] ? '' : ' · <b style="color:var(--bad)">judge is wrong</b>'}</span>` : ''}</div></div>`).join('')}</div>
        <div class="verdict${all && agree < items.length ? ' danger' : ''}" aria-live="polite">${all ? `<b>The judge agrees with you on ${agree} of ${items.length}.</b> ${correct === items.length ? 'Your labels match the source of truth. ' : 'You got ' + correct + ' of ' + items.length + ' right against the source of truth: reread the ones marked above. '}The judge passed two fluent answers that contradicted the docs and failed an honest "I don't know". Until you fix its instructions and measure again, its scores mean little. This check, judge against human labels, is what makes an automated eval trustworthy.` : `Label all six (${n} done). Judge each against the source of truth, not against how confident the answer sounds.`}</div>
        <figcaption>A narrow judge with a clear pass or fail rule, validated against your own labels, beats a general "rate this 1 to 10" every time.</figcaption>`;
    }
    el.addEventListener('click', e => { const d = e.target.dataset; if (d.k !== undefined) { mine[d.k] = d.v === '1'; draw(); } });
    draw();
  };

  D.planner = (el, ctx) => {
    const weeks = { orientation: 2, foundations: 7, algorithms: 9, building: 14, architecture: 9, quality: 7, security: 7, ai: 9, product: 3, capstone: 4 };
    const h0 = ctx.state.skill._hours || 15;
    el.innerHTML = `<div class="hd">How long will the rest of the route take you?</div>
      <div class="sliders"><label for="pl-h">Hours you can give each week<output></output><input type="range" id="pl-h" min="4" max="40" step="1" value="${h0}"></label></div>
      <div class="stats"></div><div class="planrows"></div>
      <figcaption>An estimate, scaled from 17 hours a week and reduced by the skills you have already ticked. Product runs alongside the AI stop, so it adds only three weeks. The last stop counts four weeks for a first capstone; specialising continues after it.</figcaption>`;
    const stats = el.querySelector('.stats'), rows = el.querySelector('.planrows');
    function draw() {
      const h = +el.querySelector('#pl-h').value; el.querySelector('output').textContent = h + ' h';
      let total = 0; const out = [];
      ctx.stages.forEach((st, i) => { const [d, t] = ctx.progress(st); const w = (weeks[st.id] || 6) * (1 - d / t) * 17 / h; total += w; out.push([i, st, w, d === t]); });
      const end = new Date(Date.now() + total * 7 * 864e5);
      stats.innerHTML = `<div><b>${total < 8 ? Math.round(total) + ' weeks' : (total / 4.35).toFixed(0) + ' months'}</b><small>to finish what is left</small></div><div><b>${end.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><small>if you start this week</small></div>`;
      const max = Math.max(...out.map(o => o[2]), 1);
      rows.innerHTML = out.map(o => `<a class="r" href="#${o[1].id}" style="--line:var(--l-${o[1].line})"><b>${o[0]} · ${esc(o[1].short)}</b><span class="tr"><i style="width:${o[3] ? 0 : Math.max(2, o[2] / max * 100)}%"></i></span><span>${o[3] ? 'done' : o[2] < 1 ? 'under a week' : Math.round(o[2]) + ' weeks'}</span></a>`).join('');
    }
    el.addEventListener('input', () => { ctx.state.skill._hours = +el.querySelector('#pl-h').value; ctx.save(); draw(); });
    draw();
  };

  D.tshape = (el, ctx) => {
    const rows = ctx.stages.slice(1, -1).map(st => { const [d, t] = ctx.progress(st); return { st, p: d / t }; });
    const top = Math.max(...rows.map(r => r.p)), leaders = rows.filter(r => r.p === top), any = top > 0;
    const W = 720, colW = W / rows.length, H = 250;
    el.innerHTML = `<div class="hd">Your breadth so far, from the skills you have ticked</div>
      <div class="scroll"><svg class="dg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar per stop showing the share of its skills you have ticked">
      <line class="edge" x1="0" y1="40" x2="${W}" y2="40"/>
      ${rows.map((r, k) => `<a href="#${r.st.id}"><rect x="${k * colW + 12}" y="40" width="${colW - 24}" height="${Math.max(4, r.p * 170)}" rx="4" fill="var(--l-${r.st.line})" opacity="${r.p ? 1 : 0.25}"/>
        <text x="${k * colW + colW / 2}" y="30" text-anchor="middle" style="font-weight:600">${esc(r.st.short)}</text>
        <text class="sub" x="${k * colW + colW / 2}" y="${58 + Math.max(4, r.p * 170)}" text-anchor="middle">${Math.round(r.p * 100)}%</text></a>`).join('')}</svg></div>
      <div class="verdict" aria-live="polite">${!any ? 'Nothing ticked yet. As you check off skills at each stop, its column grows.' : leaders.length === 1 ? `You are furthest along in <a href="#${leaders[0].st.id}"><b>${esc(leaders[0].st.title)}</b></a>. That is a clue, not a verdict: a good stem is the area you kept returning to because you enjoyed it.` : `${leaders.length} areas are level at ${Math.round(top * 100)}%. The chart can't choose your stem for you. Ask which of them you would read about on a free evening.`}</div>
      <figcaption>Each column is the share of that stop's skills you have ticked. Together they are the bar of your T: working knowledge everywhere. The stem is what you go on to build in one area, beyond what any checklist here measures. Each column links to its stop.</figcaption>`;
  };

  // ---- review the agent's work ----------------------------------------------
  D.flaw = el => {
    const f = (window.PATH_FLAWS || {})[el.dataset.key]; if (!f) { el.remove(); return; }
    const bad = Object.keys(f.bad).map(Number), also = f.also || {}, found = new Set(), missed = new Set(), via = {}; let shown = false;
    function draw() {
      const all = found.size === bad.length;
      el.innerHTML = `<div class="hd">Review the agent's work · find ${bad.length === 1 ? 'the flaw' : 'all ' + bad.length + ' flaws'}</div>
        <p>${esc(f.ask)} <span class="src">Click the line you would flag in review.</span></p>
        <div class="scroll"><div class="codelines" role="group" aria-label="Code to review">${f.code.map((c, k) => {
          const n = k + 1, hit = found.has(n) || (shown && bad.includes(n)) || (also[n] && via[also[n]] === n);
          return c.trim() === '' ? '<span class="gap"></span>' : `<button data-n="${n}" class="${hit ? 'hit' : missed.has(n) ? 'miss' : ''}" ${hit ? 'aria-pressed="true"' : ''}><i>${n}</i><code>${esc(c)}</code></button>`;
        }).join('')}</div></div>
        <div class="finds" aria-live="polite">${bad.filter(n => found.has(n) || shown).map(n => `<div class="verdict"><b>Line ${n}${via[n] ? ' (you flagged line ' + via[n] + ', which is part of the same problem)' : ''}.</b> ${esc(f.bad[n])}</div>`).join('')}
          ${!all && !shown && missed.size ? `<div class="verdict danger">Line ${[...missed].pop()} is not where the problem is. Ask yourself what input, second call or failure would break this code.</div>` : ''}
          ${all || shown ? `<div class="cap"><b>${all ? 'Found.' : 'The answer.'}</b>${esc(f.takeaway)}</div>` : ''}</div>
        <div class="ctl"><output>${found.size} of ${bad.length} found${missed.size ? ' · ' + missed.size + ' wrong guess' + (missed.size > 1 ? 'es' : '') : ''}</output>${all || shown ? '<button class="btn" data-a="reset">Try again</button>' : '<button class="btn" data-a="show">Show me</button>'}</div>`;
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-n]'), a = e.target.dataset && e.target.dataset.a;
      if (a === 'show') { shown = true; draw(); return; }
      if (a === 'reset') { found.clear(); missed.clear(); Object.keys(via).forEach(k => delete via[k]); shown = false; draw(); return; }
      if (!b || shown) return;
      const raw = +b.dataset.n, n = bad.includes(raw) ? raw : also[raw]; if (n) { found.add(n); if (n !== raw) via[n] = raw; missed.clear(); } else missed.add(raw);
      draw();
    });
    draw();
  };

  window.PATH_DEMOS = D;
  window.PATH_FLOW = flow;
})();
