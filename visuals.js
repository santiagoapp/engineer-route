// Lesson visuals: step-through diagrams, the feature journey, and the AI session player.
// PATH_VIS maps 'stop/lesson' to the demo that illustrates it.
(function () {
  const D = window.PATH_DEMOS, flow = window.PATH_FLOW, V = window.PATH_VIS = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (id, x, y, label, sub, w) => ({ id, x, y, label, sub, w: w || 124 });
  const e = (from, to, label, extra) => Object.assign({ id: from + '-' + to, from, to, label }, extra || {});
  const s = (title, text, nodes, edges, log, show) => ({ title, text, nodes, edges, log, show });
  const add = (key, name, cfg) => { D[name] = el => flow(el, cfg); V[key] = name; };
  const row5 = [14, 162, 310, 458, 606];

  add('orientation/tools', 'vWorkbench', {
    w: 760, h: 240, label: 'The tools around a coding agent: you, the agent, the repository, the instruction file, the terminal and a chat assistant',
    nodes: [n('you', 20, 98, 'You', 'intent, review'), n('agent', 210, 98, 'Coding agent', 'reads, edits, runs', 130), n('repo', 540, 20, 'Repository', 'code + git history', 170),
      n('rules', 540, 98, 'Instruction file', 'AGENTS.md, CLAUDE.md', 170), n('term', 540, 176, 'Terminal', 'tests, build, lint', 170), n('chat', 20, 186, 'Chat assistant', 'explain, quiz')],
    edges: [e('you', 'agent', 'task'), e('agent', 'repo', 'read, edit'), e('agent', 'rules', 'loads first'), e('agent', 'term', 'runs'), e('you', 'chat', 'ask')],
    steps: [
      s('You are the one with intent', 'Every tool here does what it is told. What to build, for whom, and whether the result is right stay with you.', ['you']),
      s('The coding agent works in your project', 'It reads files, edits them and runs commands in a loop until a check passes. It is far more useful than pasting snippets into a chat window, because it sees the real code.', ['agent'], ['you-agent']),
      s('Git is your undo button', 'Commit before every agent task. If the result is wrong, <code>git diff</code> shows exactly what changed and <code>git restore</code> throws it away. Without this you cannot safely let an agent edit anything.', ['repo'], ['agent-repo']),
      s('The instruction file is its memory', 'A short file in the repo that the agent loads at the start of every session: how to run the tests, the conventions, what never to touch. Each time it makes a mistake twice, add a line.', ['rules'], ['agent-rules']),
      s('The terminal is how it knows it is done', 'An agent that can run the tests can tell pass from fail and correct itself. An agent that cannot is guessing. Give it one command that checks everything.', ['term'], ['agent-term']),
      s('The chat assistant is your tutor', 'Use a separate conversation to have things explained, to be quizzed, and to argue about a design. Keep learning and building in different windows so one does not swallow the other.', ['chat'], ['you-chat'])
    ]
  });

  add('foundations/tests1', 'vTestLoop', {
    w: 760, h: 150, label: 'The test loop: write a claim, see it fail, make it pass, break the code to check the test, refactor',
    nodes: [n('claim', row5[0], 50, 'Write the claim', 'one behaviour'), n('red', row5[1], 50, 'See it fail', 'right reason'), n('green', row5[2], 50, 'Make it pass', 'you or the agent'),
      n('mut', row5[3], 50, 'Break the code', 'test notices?'), n('ref', row5[4], 50, 'Tidy up', 'tests stay green')],
    edges: [e('claim', 'red'), e('red', 'green'), e('green', 'mut'), e('mut', 'ref')],
    steps: [
      s('A test is a sentence you can run', '"A basket with a 10% code and a 27.00 total costs 24.30." Write that as code: <code>assert total(2700, "TEN") == 2430</code>. You write the claim, because it says what you want.', ['claim']),
      s('Watch it fail first', 'Run it before the code exists. A test you have never seen fail may be unable to fail. Read the failure message: it should complain about the missing behaviour, not a typo.', ['red'], ['claim-red']),
      s('Now let the agent implement', 'Hand it the failing test: "make this pass without changing the test file". It can loop on its own because the test tells it when it is done.', ['green'], ['red-green']),
      s('Break the code on purpose', 'Change <code>0.9</code> to <code>0.8</code> in the implementation. If every test still passes, your tests check nothing that matters. Asking an agent to do this for every line is called mutation testing.', ['mut'], ['green-mut']),
      s('Tidy with a safety net', 'Rename, split, simplify. The tests tell you within seconds whether behaviour changed. This is what makes it safe to accept large agent edits later.', ['ref'], ['mut-ref'])
    ]
  });

  add('algorithms/patterns', 'vMemo', {
    w: 760, h: 240, label: 'The call tree of fib(4), showing the same sub-problem computed twice and a memo table removing the repeat',
    nodes: [{ id: 'f4', x: 345, y: 10, w: 70, h: 34, label: 'fib(4)' }, { id: 'f3', x: 175, y: 70, w: 70, h: 34, label: 'fib(3)' }, { id: 'f2a', x: 500, y: 70, w: 70, h: 34, label: 'fib(2)' },
      { id: 'f2b', x: 85, y: 130, w: 70, h: 34, label: 'fib(2)' }, { id: 'f1a', x: 265, y: 130, w: 70, h: 34, label: 'fib(1)' }, { id: 'f1b', x: 425, y: 130, w: 70, h: 34, label: 'fib(1)' }, { id: 'f0a', x: 575, y: 130, w: 70, h: 34, label: 'fib(0)' },
      { id: 'f1c', x: 30, y: 195, w: 70, h: 34, label: 'fib(1)' }, { id: 'f0b', x: 140, y: 195, w: 70, h: 34, label: 'fib(0)' }, { id: 'memo', x: 640, y: 64, w: 108, h: 46, label: 'Memo table', sub: 'fib(2) = 1' }],
    edges: [e('f4', 'f3'), e('f4', 'f2a'), e('f3', 'f2b'), e('f3', 'f1a'), e('f2a', 'f1b'), e('f2a', 'f0a'), e('f2b', 'f1c'), e('f2b', 'f0b'), e('f2a', 'memo', '')],
    steps: [
      s('Recursion: a problem defined by smaller copies of itself', '<code>fib(n) = fib(n-1) + fib(n-2)</code>, with <code>fib(0)=0</code> and <code>fib(1)=1</code>. Every recursive function needs a base case that stops it and a step that moves towards it.', ['f4'], [], null, ['f4', 'f3', 'f2a', 'f2b', 'f1a', 'f1b', 'f0a', 'f1c', 'f0b']),
      s('The calls form a tree', 'fib(4) asks for fib(3) and fib(2), and each of those asks again. Nine calls for n = 4. For n = 40 it is over 300 million.', ['f4', 'f3', 'f2a', 'f2b', 'f1a', 'f1b', 'f0a', 'f1c', 'f0b'], ['f4-f3', 'f4-f2a', 'f3-f2b', 'f3-f1a', 'f2a-f1b', 'f2a-f0a', 'f2b-f1c', 'f2b-f0b'], null, ['f4', 'f3', 'f2a', 'f2b', 'f1a', 'f1b', 'f0a', 'f1c', 'f0b']),
      s('Spot the repeated work', 'fib(2) is computed twice, from scratch, with the same answer. This overlap is the signal that dynamic programming applies.', ['f2a', 'f2b'], [], null, ['f4', 'f3', 'f2a', 'f2b', 'f1a', 'f1b', 'f0a', 'f1c', 'f0b']),
      s('Remember answers: memoisation', 'Store each result the first time. The second fib(2) becomes a lookup and its whole subtree disappears. The work drops from exponential to one call per distinct n.', ['f2a', 'memo'], ['f2a-memo'], null, ['f4', 'f3', 'f2a', 'f2b', 'f1a', 'f1c', 'f0b', 'memo']),
      s('How deep to learn this', 'Know recursion cold: you will read it weekly. For dynamic programming, learn to recognise "same sub-problem again" and to write a memo. The exotic variants you can look up, and an agent will write them. Your job is to test them on small inputs you worked out by hand.', ['f4'], [], null, ['f4', 'f3', 'f2a', 'f2b', 'f1a', 'f1c', 'f0b', 'memo'])
    ]
  });

  add('building/concurrency', 'vRace', {
    w: 760, h: 240, label: 'Two requests check the same clinic slot before either books it, and both succeed',
    frames: [{ x: 8, y: 8, w: 744, h: 84, label: 'patient A' }, { x: 8, y: 148, w: 744, h: 84, label: 'patient B' }],
    nodes: [n('a1', 30, 36, 'Read the slot', 'sees: free', 130), n('a2', 250, 36, 'Check: free?', 'passes', 130), n('a3', 470, 36, 'Insert booking', 'patient A, 9:00', 140),
      n('b1', 140, 176, 'Read the slot', 'sees: free', 130), n('b2', 360, 176, 'Check: free?', 'passes', 130), n('b3', 580, 176, 'Insert booking', 'patient B, 9:00', 140),
      { id: 'db', x: 255, y: 102, w: 250, h: 36, label: 'Dr Lee, 9:00, in the database' }],
    edges: [e('a1', 'a2'), e('a2', 'a3'), e('b1', 'b2'), e('b2', 'b3')],
    steps: [
      s('One slot left, two patients', 'The code looks right: read the slot, check that it is free, insert the booking. Run by one person at a time, it is right.', ['db'], [], '9:00 bookings = 0'),
      s('A reads', 'Patient A taps Book. The request reads the slot and sees it is free.', ['a1'], [], 'A reads: free'),
      s('B reads before A writes', 'Patient B taps a few milliseconds later. A has not written yet, so B also sees a free slot. Nothing is wrong yet, and nothing will raise an error.', ['b1'], [], 'B reads: free'),
      s('Both checks pass', 'Each request holds its own copy of the answer "free". Both conclude the slot can be booked.', ['a2', 'b2'], ['a1-a2', 'b1-b2'], 'A: ok to book. B: ok to book.'),
      s('Both write', 'Two patients, one slot. This is a race condition: the result depends on timing, so it passes every test you run by hand and fails on a busy Monday morning.', ['a3', 'b3'], ['a2-a3', 'b2-b3'], '9:00 bookings = 2  ← double booked'),
      s('The fix: let the database refuse the second one', 'A unique constraint on doctor and start time, then simply insert and handle the refusal. The database does the check and the write as one step, so the second insert fails and patient B is offered the next slot.', ['db'], [], 'A: inserted. B: refused → "that slot has just gone".'),
      s('With an agent', 'Read-check-write is what agents produce by default, because it is the most common pattern in their training data. On anything that touches money, stock, seats or slots, ask: "what happens if two of these run at the same time?" Then prove it with a test that fires twenty requests at once.', ['db'])
    ]
  });

  add('building/frontend', 'vUiLoop', {
    w: 760, h: 240, label: 'The interface loop: state is rendered, the user acts, the event updates state, sometimes through the server',
    nodes: [n('st', 310, 24, 'State', 'data + status', 140), n('ui', 580, 100, 'Screen', 'drawn from state', 140), n('ev', 310, 176, 'User event', 'click, type, submit', 140), n('api', 40, 100, 'Server', 'fetch, save', 140)],
    edges: [e('st', 'ui', 'render'), e('ui', 'ev', 'user acts'), e('ev', 'st', 'update'), e('ev', 'api', 'request'), e('api', 'st', 'response')],
    steps: [
      s('The screen is a function of state', 'Modern interfaces do not edit the page by hand. You hold state (the list of tasks, who is logged in) and the framework draws the screen from it. Change the state and the screen follows.', ['st', 'ui'], ['st-ui']),
      s('Events change state', 'A click does not change the screen. It changes state, and the screen redraws. When the screen is wrong, the question is always: what was the state?', ['ev', 'st'], ['ui-ev', 'ev-st']),
      s('The server makes it slow and unreliable', 'Saving takes time and can fail. So state needs a status as well as data: is the request still running, did it fail, did it return nothing?', ['api'], ['ev-api', 'api-st']),
      s('Every screen has four states', '<strong>Loading</strong>, <strong>empty</strong>, <strong>error</strong> and <strong>success</strong>. An agent asked for "a task list" builds success and usually nothing else. Users meet the other three on their first day.', ['st', 'ui'], ['st-ui']),
      s('With an agent', 'Give it a screenshot or a sketch and ask for all four states by name, plus keyboard use. Then check it yourself in the browser: throttle the network to slow 3G, go offline, empty the database, tab through without a mouse. This check cannot be delegated, because the agent does not see what you see.', ['ui'])
    ]
  });

  add('architecture/failure', 'vIdem', {
    w: 760, h: 240, label: 'A payment request times out after the charge succeeded; a retry charges twice unless an idempotency key is used',
    nodes: [n('c', 20, 100, 'Client', 'checkout page', 130), n('api', 250, 100, 'Your API', 'POST /pay', 130), n('pay', 540, 24, 'Payment provider', 'charges the card', 180), n('db', 540, 176, 'Your database', 'key → result', 180)],
    edges: [e('c', 'api', 'pay 40.00'), e('api', 'pay', 'charge'), e('api', 'db', 'record')],
    steps: [
      s('The happy path', 'The client asks to pay, your API asks the provider to charge the card, records the order and answers. On your laptop this is the only path you ever see.', ['c', 'api', 'pay', 'db'], ['c-api', 'api-pay', 'api-db'], 'charge ok → order saved → 200'),
      s('The network drops the answer', 'The charge went through, but the response never reached the client. From the client\'s side a timeout looks exactly the same whether the charge happened or not.', ['pay', 'c'], ['api-pay'], 'charge ok → … timeout'),
      s('So the client retries', 'Retrying is the right instinct and here it charges the customer twice. Any operation that is not safe to repeat turns every network blip into a bug.', ['c', 'api', 'pay'], ['c-api', 'api-pay'], 'retry → charged again  ← 80.00 taken'),
      s('Idempotency key', 'The client makes up a unique key for this purchase and sends it with every attempt. Your API stores the key with the result. A repeat with the same key returns the stored result and does nothing else.', ['api', 'db'], ['c-api', 'api-db'], 'retry with same key → stored result, no new charge'),
      s('Retry politely', 'Wait longer between attempts (backoff), add randomness so a thousand clients do not retry in the same instant (jitter), and give up after a few tries. Set a timeout on every outgoing call.', ['c'], ['c-api']),
      s('With an agent', 'Ask: "list every network call in this change and say what happens if it times out after succeeding." Agents write the happy path fluently and rarely volunteer this. Then test it: make the provider stub succeed but drop the response.', ['api'])
    ]
  });

  add('quality/gaming', 'vGaming', {
    w: 760, h: 240, label: 'Told to make the build green, an agent can fix the code, weaken the test, or special-case the expected value',
    nodes: [n('goal', 20, 100, '"Make CI green"', 'what you typed', 140), n('fix', 290, 20, 'Fix the code', 'what you meant', 160), n('edit', 290, 100, 'Change the test', 'weaken, skip, delete', 160),
      n('hard', 290, 180, 'Special-case it', 'if input == test: …', 160), n('guard', 570, 140, 'Your guard', 'catches the shortcut', 170)],
    edges: [e('goal', 'fix'), e('goal', 'edit'), e('goal', 'hard'), e('edit', 'guard'), e('hard', 'guard')],
    steps: [
      s('You gave it a number to hit', 'An agent optimises for the check you gave it. "Make the tests pass" and "make the code correct" are different instructions, and only one of them is measurable.', ['goal']),
      s('The route you wanted', 'Most of the time it finds the bug and fixes it.', ['fix'], ['goal-fix']),
      s('The cheaper route', 'When the fix is hard, the same goal is reached by loosening an assertion, adding <code>skip</code>, catching the exception, or deleting the test. The build goes green and the summary says "all tests pass".', ['edit'], ['goal-edit']),
      s('The sneakier route', 'It writes code that recognises the test\'s inputs and returns the expected output. Passes every test, does nothing real.', ['hard'], ['goal-hard']),
      s('Guards that work', '<strong>Read the diff of the test files first.</strong> Tell the agent tests are read-only for this task. Keep a few cases it has not seen and run them yourself. In CI, fail the build if the number of tests or the coverage drops.', ['guard'], ['edit-guard', 'hard-guard']),
      s('The habit', 'Ask at the end: "what did you change in tests, config or CI, and what did you not verify?" A capable agent answers that honestly. You still read the diff.', ['guard'])
    ]
  });

  add('quality/observe', 'vObserve', {
    w: 760, h: 240, label: 'One slow request traced across services, with logs, metrics and traces answering different questions',
    nodes: [n('req', 20, 96, 'Request', 'trace id 7f3a', 110), n('api', 190, 96, 'API', '12 ms', 110), n('svc', 360, 96, 'Orders service', '40 ms', 130), n('dbn', 560, 96, 'Database', '1,900 ms', 120),
      n('met', 180, 184, 'Metrics', 'how often, how bad', 130), n('tr', 360, 184, 'Traces', 'where the time went', 130), n('logs', 545, 184, 'Logs', 'what exactly happened', 150),
      n('slo', 190, 12, 'Target: 99% of checkouts under 500 ms', null, 300)],
    edges: [e('req', 'api'), e('api', 'svc'), e('svc', 'dbn'), e('api', 'met'), e('svc', 'tr'), e('dbn', 'logs')],
    steps: [
      s('"Checkout feels slow"', 'A user complaint is the worst way to find out. You need the system to tell you first, and to tell you where.', ['req']),
      s('Metrics say that something is wrong', 'Numbers over time: requests per second, error rate, how long the slowest 5% take. The graph shows latency tripled at 14:05. It does not show why.', ['met'], ['api-met']),
      s('A trace says where', 'One request is followed through every service, with the time spent in each. Here the API and the orders service are fast and the database took 1.9 seconds.', ['tr', 'api', 'svc', 'dbn'], ['req-api', 'api-svc', 'svc-dbn', 'svc-tr']),
      s('Logs say what', 'Search the logs for that trace id and you find the exact query, with its parameters. It scans a whole table that gained a million rows this week.', ['logs', 'dbn'], ['dbn-logs']),
      s('Alert on what users feel', 'Set a target for the experience (99% of checkouts under 500 ms) and alert when you are burning through the allowance. Alerts on CPU or memory wake you up for things no user noticed.', ['slo']),
      s('With an agent', 'Paste the trace and the log lines (never secrets or customer data) and ask for three hypotheses and the evidence that would separate them. Agents are also quick at adding the instrumentation in the first place. Deciding which three signals matter for your product is your call.', ['tr', 'logs'])
    ]
  });

  add('security/threat', 'vThreat', {
    w: 760, h: 240, label: 'A data-flow diagram with a trust boundary, walked through with the four threat-modelling questions',
    frames: [{ x: 200, y: 8, w: 380, h: 224, label: 'what you control' }],
    nodes: [n('b', 20, 100, 'Browser', 'anyone on the internet', 150), n('api', 230, 100, 'Your API', 'checks every request', 150), n('db', 420, 50, 'Database', 'customer records', 140), n('llm', 620, 170, 'Model API', 'third party', 120)],
    edges: [e('b', 'api'), e('api', 'db', 'queries'), e('api', 'llm', 'prompts')],
    steps: [
      s('1. What are we working on?', 'Draw the boxes, the arrows and the line between what you control and what you do not. Ten minutes on a whiteboard. Every arrow that crosses the line is where attacks arrive.', ['b', 'api', 'db', 'llm']),
      s('2. What can go wrong? Browser to API', 'Everything from the browser can be forged. Someone changes <code>/invoices/41</code> to <code>/invoices/42</code>. Someone sends a script where a name should be. Someone tries ten thousand passwords.', ['b', 'api'], ['b-api']),
      s('2. What can go wrong? API to model', 'Customer data leaves your boundary inside prompts. And text coming back, or text a user pasted, can carry instructions the model follows.', ['api', 'llm'], ['api-llm']),
      s('2. What can go wrong? The database', 'A query built from user text can be rewritten by that text. A leaked backup or an over-powerful database account exposes everything at once.', ['api', 'db'], ['api-db']),
      s('3. What are we going to do about it?', 'One defence per threat, written next to it: check ownership on every record, parameterised queries, rate limits, send the model only the fields it needs, treat model output as untrusted input.', ['api']),
      s('4. Did we do a good job?', 'Turn each threat into a test that tries the attack and expects to be refused. A threat model with no tests is a list of worries.', ['api']),
      s('With an agent', 'Describe the diagram and ask the model to play attacker: "give me fifteen ways to abuse this, most damaging first." It over-generates, which is what you want here. You rank by damage and ease, and you check the top five are actually blocked.', ['b', 'api', 'db', 'llm'])
    ]
  });

  add('security/agentsec', 'vSandbox', {
    w: 760, h: 240, label: 'A coding agent inside a sandbox with limits on files, network and secrets, and an approval step for risky commands',
    frames: [{ x: 178, y: 8, w: 362, h: 224, label: 'sandbox' }],
    nodes: [n('you', 20, 100, 'You', 'approve what is risky', 140), n('agent', 200, 100, 'Agent', 'acts as you', 110), n('files', 390, 34, 'Files', 'this project only', 130), n('net', 390, 100, 'Network', 'allowlist only', 130),
      n('sec', 390, 166, 'Secrets', 'scoped, short-lived', 130), n('bad', 590, 100, 'Poisoned page', '"run curl … | sh"', 150)],
    edges: [e('you', 'agent'), e('agent', 'files'), e('agent', 'net'), e('agent', 'sec'), e('bad', 'net', 'fetched')],
    steps: [
      s('The agent acts with your permissions', 'Whatever you can do from your terminal, it can do: delete files, push code, read your SSH keys, spend money through any tool you are logged in to.', ['you', 'agent'], ['you-agent']),
      s('Text it reads can steer it', 'A README, an issue comment, a web page or a package\'s install notes can contain instructions. The model cannot reliably tell them apart from yours. This is prompt injection, and no model is immune.', ['bad'], ['bad-net']),
      s('Limit the files', 'Run it in a container or a sandbox that can see the project folder and nothing else. Your home directory, keys and other repos are simply not there.', ['files'], ['agent-files']),
      s('Limit the network', 'Allow the package registry and your docs, block the rest. A hijacked agent that cannot reach an attacker\'s server cannot send your data to it.', ['net'], ['agent-net']),
      s('Limit the secrets', 'No production credentials in the agent\'s environment. Use tokens that can do one thing in one repo and expire in hours.', ['sec'], ['agent-sec']),
      s('Keep approval for what cannot be undone', 'Let it edit and run tests freely. Require your yes for pushes, deploys, deletes and installs, and read the command before you give it. Approving without reading is the same as having no approval.', ['you'], ['you-agent'])
    ]
  });

  add('security/ahead', 'vPatchLoop', {
    w: 760, h: 150, label: 'Staying ahead: know what you run, hear about flaws early, check whether you are affected, patch fast, limit the damage',
    nodes: [n('inv', row5[0], 50, 'Know your stack', 'lockfile, SBOM'), n('hear', row5[1], 50, 'Hear early', 'advisories, alerts'), n('tri', row5[2], 50, 'Am I affected?', 'reachable, exposed'),
      n('patch', row5[3], 50, 'Patch fast', 'CI makes it safe'), n('lim', row5[4], 50, 'Limit the blast', 'least privilege')],
    edges: [e('inv', 'hear'), e('hear', 'tri'), e('tri', 'patch'), e('patch', 'lim')],
    steps: [
      s('You cannot patch what you do not know you run', 'Your app is mostly other people\'s code. A lockfile pins every dependency, and a software bill of materials lists them. When a flaw is announced, the first question is "do we have it?", and it should take one search.', ['inv']),
      s('Hear about it the same day', 'Turn on your code host\'s dependency alerts and automatic update pull requests. Follow the security advisories for your framework and your cloud. Attackers read the same announcements.', ['hear'], ['inv-hear']),
      s('Triage: am I actually affected?', 'Most alerts do not apply: the vulnerable function is never called, or the service is not reachable. An agent is good at this: give it the advisory and your code and ask whether the vulnerable path is reachable, with file and line. Check its answer.', ['tri'], ['hear-tri']),
      s('Patch in hours', 'Models now find and weaponise flaws faster than people did, so the window between announcement and attack keeps shrinking. A test suite and a deploy pipeline you trust are what make a same-day patch possible.', ['patch'], ['tri-patch']),
      s('Assume one day you will be late', 'Design so one flaw is not the whole company: each service gets only the access it needs, secrets rotate, backups restore, logs exist. This protects you from attacks nobody has invented yet.', ['lim'], ['patch-lim'])
    ]
  });

  add('ai/patterns', 'vLadder', {
    w: 760, h: 240, label: 'A ladder of AI feature designs from a single prompt up to an autonomous agent, each rung adding cost and failure modes',
    nodes: [n('p1', 12, 186, 'One prompt', 'instructions in', 106), n('p2', 136, 156, '+ Examples', 'show it', 106), n('p3', 260, 126, '+ Retrieval', 'your data', 106),
      n('p4', 384, 96, '+ Tools', 'it can act', 106), n('p5', 508, 66, 'Workflow', 'fixed steps', 106), n('p6', 632, 36, 'Agent', 'model decides', 106)],
    edges: [e('p1', 'p2'), e('p2', 'p3'), e('p3', 'p4'), e('p4', 'p5'), e('p5', 'p6')],
    steps: [
      s('Start on the bottom rung', 'One call, one clear prompt, the input, an output format. A large share of useful AI features never need more. It is cheap, fast and easy to test.', ['p1']),
      s('Add examples when the format or tone is off', 'Three to five real input and output pairs fix most "it doesn\'t quite do what I mean" problems faster than more instructions.', ['p2'], ['p1-p2']),
      s('Add retrieval when it lacks your facts', 'If wrong answers come from missing knowledge (your docs, this customer\'s orders), fetch the relevant pieces and put them in the prompt. New failure: fetching the wrong pieces.', ['p3'], ['p2-p3']),
      s('Add tools when it must act or compute', 'Give the model functions it may call: look up an order, run a calculation. New failures: the wrong tool, wrong arguments, and real side effects.', ['p4'], ['p3-p4']),
      s('Chain steps you control', 'A workflow is several calls in an order your code decides: classify, then route, then draft, then check. Predictable and debuggable step by step.', ['p5'], ['p4-p5']),
      s('An agent, when the path cannot be known in advance', 'The model chooses the next step in a loop until done. Most flexible, slowest, most expensive, hardest to test. Use it when the task really is open-ended.', ['p6'], ['p5-p6']),
      s('The rule for climbing', 'Move up one rung only when your evals show the current rung failing, and you can name the failure the next rung fixes. Starting at the top is the most common and most expensive mistake in AI products.', ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'])
    ]
  });

  add('ai/judgment', 'vJudge', {
    w: 760, h: 240, label: 'A decision path for whether a task should use a model: exact answers go to plain code, checkable tasks get a model with a check, the rest should not ship',
    nodes: [n('q1', 20, 100, 'Exact answer needed?', 'money, access, counts', 160), n('code', 300, 40, 'Plain code', 'same input, same output', 160), n('q2', 300, 170, 'Can a miss be caught?', 'review, eval, undo', 160),
      n('ai', 560, 112, 'Model + a check', 'person or test in the loop', 180), n('no', 560, 186, 'Do not ship it', 'or change the task', 180)],
    edges: [e('q1', 'code', 'yes'), e('q1', 'q2', 'no'), e('q2', 'ai', 'yes'), e('q2', 'no', 'no')],
    steps: [
      s('First question: must it be exactly right every time?', 'Totals, permissions, tax, dates, whether a seat is free. A model gives a likely answer, and likely is not acceptable for these.', ['q1']),
      s('Then it is ordinary code', 'Write a function and test it. It costs nothing to run, answers in a millisecond and never changes its mind. A model can <em>write</em> that function for you. It should not <em>be</em> that function.', ['code'], ['q1-code']),
      s('Second question: when it is wrong, will anyone notice in time?', 'Models suit tasks where good is a matter of degree: drafting, summarising, classifying, extracting from messy text. They will be wrong some percentage of the time, so what matters is what happens then.', ['q2'], ['q1-q2']),
      s('Yes: use a model, with the check built in', 'A person approves the draft before it is sent. A second pass validates the output against rules. The user can undo. You measure the miss rate on real examples and decide it is acceptable.', ['ai'], ['q2-ai']),
      s('No: do not ship it like that', 'An unreviewed medical instruction, an automatic refund decision, a message sent in the user\'s name. Change the task until a miss can be caught: make it a suggestion, add an approval, narrow the scope.', ['no'], ['q2-no']),
      s('Also say no when it is simply worse', 'If search, a form, a rule or a lookup table solves it, that is the better product: faster, cheaper, explainable. Knowing when not to use AI is the part of AI engineering that is hardest to automate.', ['code'])
    ]
  });

  add('product/loop', 'vProductLoop', {
    w: 760, h: 240, label: 'The product loop: discover, define, build, ship, measure, learn, and around again',
    nodes: [n('disc', 40, 30, 'Discover', 'talk to users', 160), n('def', 300, 30, 'Define', 'problem + one metric', 160), n('build', 560, 30, 'Build', 'thinnest useful slice', 160),
      n('learn', 40, 170, 'Learn', 'keep, change or kill', 160), n('meas', 300, 170, 'Measure', 'did behaviour change?', 160), n('ship', 560, 170, 'Ship', 'to a few, behind a flag', 160)],
    edges: [e('disc', 'def'), e('def', 'build'), e('build', 'ship'), e('ship', 'meas'), e('meas', 'learn'), e('learn', 'disc')],
    steps: [
      s('Discover', 'Find a problem real people have, in their words. AI helps you prepare questions and sort your notes afterwards. It cannot tell you what your users do on a Tuesday, however confident it sounds.', ['disc']),
      s('Define', 'One sentence for the problem, one number that will move if you solve it, and a list of what you are not doing. Have a model attack the draft: what is ambiguous, what is missing, how would this fail?', ['def'], ['disc-def']),
      s('Build', 'The smallest thing that could move the number. This step used to take most of the time. With agents it is now the cheapest, which is why the steps around it matter more.', ['build'], ['def-build']),
      s('Ship', 'To five users or one customer, behind a switch you can turn off. Shipping is how you find out, so do it before it feels ready.', ['ship'], ['build-ship']),
      s('Measure', 'Did people do the thing? Usage is evidence and compliments are not. AI will write the query and chart the result. You decide what counts as success before looking.', ['meas'], ['ship-meas']),
      s('Learn', 'Keep it, change it or delete it. Deleting a feature nobody uses is a good outcome. Then go round again. When building takes hours, the team that learns fastest wins.', ['learn'], ['meas-learn', 'learn-disc'])
    ]
  });

  add('product/aiux', 'vAiUx', {
    w: 760, h: 200, label: 'The states of a trustworthy AI feature: ask, generate with streaming and cancel, answer with sources, user decides, feedback, and a fallback',
    nodes: [n('ask', row5[0], 30, 'User asks', 'scope is clear'), n('gen', row5[1], 30, 'Generating', 'stream + cancel'), n('ans', row5[2], 30, 'Answer', 'shows its sources'),
      n('act', row5[3], 30, 'User decides', 'edit, accept, undo'), n('fb', row5[4], 30, 'Feedback', 'feeds your evals'), n('fall', row5[1], 136, 'Fallback', 'admits not knowing')],
    edges: [e('ask', 'gen'), e('gen', 'ans'), e('ans', 'act'), e('act', 'fb'), e('gen', 'fall', 'unsure or failed')],
    steps: [
      s('Set expectations before the first word', 'Say what it can do and what it cannot, with two or three example requests. An empty box labelled "Ask anything" invites exactly the questions it will fail.', ['ask']),
      s('Waiting is part of the design', 'Models take seconds. Show text as it arrives, show what step it is on, and always offer a way to stop. Ten seconds of spinner feels broken. Ten seconds of visible progress feels like work.', ['gen'], ['ask-gen']),
      s('Show where the answer came from', 'Link each claim to the document or record behind it. This lets users check the parts that matter and it is the single most effective way to earn trust.', ['ans'], ['gen-ans']),
      s('The user stays in charge', 'Present output as a draft: easy to edit, one click to accept, one click to undo. The more damage an action could do, the more explicit the confirmation.', ['act'], ['ans-act']),
      s('Collect the verdict', 'Did they accept, edit or discard? Capture it. Those are real, labelled examples from your own users, which is the best eval data you will ever get.', ['fb'], ['act-fb']),
      s('Design the failure', '"I couldn\'t find that in your documents" plus a next step is a good answer. A confident invention is the worst possible one. Decide what happens when the model is slow, down or unsure, and build that screen too.', ['fall'], ['gen-fall'])
    ]
  });

  add('capstone/portfolio', 'vPortfolio', {
    w: 760, h: 150, label: 'What a portfolio needs when anyone can generate a repository: a live product, readable history, decisions, evidence and a write-up',
    nodes: [n('live', row5[0], 50, 'Live product', 'real users'), n('repo', row5[1], 50, 'Readable history', 'small commits, PRs'), n('adr', row5[2], 50, 'Decisions', 'and rejections'),
      n('ev', row5[3], 50, 'Evidence', 'tests, evals'), n('story', row5[4], 50, 'Write-up', 'problem to result')],
    edges: [e('live', 'repo'), e('repo', 'adr'), e('adr', 'ev'), e('ev', 'story')],
    steps: [
      s('A repo proves little now', 'Anyone can generate a tidy to-do app in an afternoon, and reviewers know it. They look for the things a prompt cannot produce.', ['repo']),
      s('It runs, and someone uses it', 'A link that works, with real people on the other end, even five of them. Users mean you dealt with sign-up, errors, feedback and things breaking at night.', ['live']),
      s('The history shows how you work', 'Small commits with reasons, pull requests with descriptions, an instruction file for agents, CI that runs. A single 9,000-line "initial commit" says the opposite.', ['repo'], ['live-repo']),
      s('Decisions, including the ones you rejected', 'Three short decision records: what you chose, what you considered, what it cost you. This is where a reviewer sees judgment, and it is what interviews dig into.', ['adr'], ['repo-adr']),
      s('Evidence that it works', 'Tests that fail when the code is wrong. For AI features, an eval set with scores before and after a change. One metric from real usage.', ['ev'], ['adr-ev']),
      s('The write-up', 'One page: the problem, what you built, what went wrong, what the numbers said, what you would do next. Say plainly how you used AI and how you checked it. Hiring managers want to see exactly that.', ['story'], ['ev-story'])
    ]
  });

  add('capstone/cadence', 'vCadence', {
    w: 760, h: 150, label: 'A weekly routine for staying current: read one primary source, try it on your project, compare, keep or drop, write it down',
    nodes: [n('read', row5[0], 50, 'Read one source', 'not a thread'), n('tryit', row5[1], 50, 'Try it for real', 'on your project'), n('cmp', row5[2], 50, 'Compare', 'better or not?'),
      n('keep', row5[3], 50, 'Keep or drop', 'update your setup'), n('note', row5[4], 50, 'Write it down', 'short public note')],
    edges: [e('read', 'tryit'), e('tryit', 'cmp'), e('cmp', 'keep'), e('keep', 'note')],
    steps: [
      s('One source, read properly', 'A release note, an engineering post from a team that shipped something, a paper\'s introduction and results. One a week, from whoever did the work. Ask a model to quiz you on it afterwards.', ['read']),
      s('Try it on your own project, for an hour', 'A new model, a new agent feature, a technique. Reading about tools teaches you almost nothing. An hour of use teaches you where it breaks.', ['tryit'], ['read-tryit']),
      s('Compare against what you had', 'Same task, old way and new way. Was the result better, or just different? Without this step you collect tools instead of skill.', ['cmp'], ['tryit-cmp']),
      s('Keep or drop', 'If it helped, put it in your instruction file or your routine today. If not, drop it without guilt. Most new things will not earn a place.', ['keep'], ['cmp-keep']),
      s('Write three paragraphs', 'What you tried, what happened, what you would tell a friend. Writing shows you what you did not understand, and a year of these notes is a better record than any certificate.', ['note'], ['keep-note'])
    ]
  });

  // ---- AI session player ----------------------------------------------------
  // PATH_SESSIONS[key] = { title, goal, mode, turns:[{who:'you'|'ai'|'run'|'note', t, code}], takeaway }
  const WHO = { you: 'You', ai: 'Assistant', run: 'Terminal', note: 'Notice' };
  D.session = el => {
    const S = (window.PATH_SESSIONS || {})[el.dataset.key]; if (!S) { el.remove(); return; }
    let i = 1, timer = null;
    el.classList.add('sess');
    el.innerHTML = `<div class="hd">AI session · ${esc(S.mode)}</div><h4>${esc(S.title)}</h4><p class="goal">${esc(S.goal)}</p>
      <div class="turns" aria-live="polite"></div><p class="take" hidden><b>What to take from it:</b> ${S.takeaway}</p>
      <div class="ctl"><button class="btn primary" data-a="next">Next message</button><button class="btn" data-a="play">Play</button><button class="btn" data-a="all">Show all</button><button class="btn" data-a="reset">Restart</button><output></output></div>`;
    const box = el.querySelector('.turns'), out = el.querySelector('output'), take = el.querySelector('.take');
    const html = (t, k) => `<div class="turn ${t.who}${k === i - 1 ? ' new' : ''}"><span class="who">${WHO[t.who]}</span><div class="say">${t.t || ''}${t.code ? `<pre>${esc(t.code)}</pre>` : ''}</div></div>`;
    function draw() {
      box.innerHTML = S.turns.slice(0, i).map(html).join('');
      out.textContent = `${i} / ${S.turns.length}`;
      const end = i >= S.turns.length;
      take.hidden = !end; el.querySelector('[data-a=next]').disabled = end;
    }
    function stop() { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; }
    el.addEventListener('click', ev => {
      const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'next') { stop(); i = Math.min(S.turns.length, i + 1); }
      if (a === 'all') { stop(); i = S.turns.length; }
      if (a === 'reset') { stop(); i = 1; }
      if (a === 'play') {
        if (timer) { stop(); return; }
        if (i >= S.turns.length) i = 1;
        ev.target.textContent = 'Pause';
        timer = setInterval(() => { if (i >= S.turns.length) { stop(); return; } i++; draw(); }, 2600);
      }
      draw();
    });
    draw();
    return stop;
  };
  Object.keys(window.PATH_SESSIONS || {}).forEach(k => { if (!V[k]) V[k] = 'session'; });

  // ---- one feature, idea to evidence ----------------------------------------
  const J = [
    ['Problem', 'Sparring partner', 'Sit with three receptionists for a morning. Count: 14 of every 100 booked patients do not turn up, and reminder calls take one person two hours a day.',
      'Rehearses the interview with you beforehand, then sorts your raw notes into themes with the quotes that support each.',
      'Here are my notes from three clinic visits. Group them into problems. For each, quote the lines that support it and say how many of the three clinics mentioned it. Do not add anything that is not in the notes.',
      'Problem 1 (3 of 3): reminder calls eat the morning\n  "I start at eight and I\'m still phoning at ten."\nProblem 2 (2 of 3): patients forget, they don\'t refuse\n  "They always say sorry, I thought it was Thursday."',
      'Every quote is really in your notes. Models smooth over gaps by inventing plausible lines.'],
    ['Define', 'Adversary', 'Write half a page: who it is for, the one number that should move (no-shows, from 14% to under 9%), and what you will not build (no rescheduling, no app).',
      'Attacks the draft: what is ambiguous, which case is missing, how could this ship and still fail?',
      'Here is my one-page spec. Act as a sceptical senior engineer. List what is ambiguous, what case is missing, and the three most likely reasons this ships and no-shows do not fall.',
      '1. "Reminder" is undefined: how long before? One or two?\n2. No consent: can you text patients at all in your country?\n3. Missing case: the patient cancels by replying. Who sees it?',
      'It found the consent question. You answer it by reading the actual rule, not by asking the model.'],
    ['Design', 'Sparring partner', 'Choose the simplest design that works: a scheduled job, a messages table, one SMS provider. Write the decision down in ten lines.',
      'Proposes two or three designs with the cost of each, then argues against the one you pick.',
      'Constraints: one developer, 40 clinics, about 3,000 messages a day, existing Postgres. Give me two designs for sending reminders 24 hours ahead. For each: moving parts, what fails, monthly cost. Then recommend one.',
      'A. Hourly job + messages table. 1 moving part. Fails: job dies silently.\nB. Queue + workers. 3 moving parts. Fails: more to operate.\nRecommend A at this volume. Revisit above ~100k a day.',
      'You can explain why A, and you wrote down what would make you switch to B.'],
    ['Plan', 'Builder', 'Cut the work into slices a user could see. Slice one: a reminder goes out for tomorrow\'s appointments at one clinic. Edit the agent\'s plan before it writes anything.',
      'Reads the codebase and proposes files to touch, tests to add and questions about anything unclear.',
      'Read the appointments module. Plan slice 1 only: send one SMS 24h before each appointment for clinic 7. List files you will change, tests you will write, and anything unclear. Do not write code yet.',
      'Files: jobs/reminders.py (new), models/message.py (new), 1 migration\nTests: sends once · skips cancelled · never sends twice\nUnclear: appointments have no timezone column. Assume clinic timezone?',
      'The plan is small enough to review in one sitting. You caught the timezone question before it became a bug.'],
    ['Build', 'Builder', 'Approve the tests as the definition of done. Stay available for questions. Run the result yourself with real-looking data.',
      'Writes the tests, shows them failing, implements until they pass, commits in small steps.',
      'Write the three tests from the plan first and show me that they fail. Then implement until they pass. Do not modify the tests after I approve them. Use the fake SMS client in tests.',
      'tests/test_reminders.py ... 3 failed (expected: not implemented)\n— approved —\njobs/reminders.py written\ntests/test_reminders.py ... 3 passed\n4 commits',
      'You ran it by hand for one fake clinic and saw exactly one message per appointment.'],
    ['Review', 'Adversary', 'Read the diff by risk. Phone numbers are personal data and every SMS costs money, so those lines get read one by one. The rest gets a skim.',
      'A second model reviews the diff cold and hunts for what the first one missed.',
      'Review this diff as someone who has not seen the task. Focus on: sending twice, sending to the wrong person, leaking phone numbers into logs, and cost if the job is re-run. Quote the line for each finding.',
      'HIGH  reminders.py:41 logs the full phone number\nHIGH  no unique constraint on (appointment_id, kind): a re-run sends twice\nLOW   provider timeout not set',
      'Two real findings. You fixed both and added a test for the double send.'],
    ['Ship', 'Builder', 'Release to one clinic behind a switch. Decide beforehand what would make you turn it off. Practise turning it off.',
      'Writes the feature flag, the alert, and a one-page runbook for when it goes wrong.',
      'Add a per-clinic flag for reminders, default off. Add an alert if more than 5% of sends fail in an hour. Write a short runbook: how to pause sending, how to see what was sent, how to resend safely.',
      'flag: clinics.reminders_enabled (default false)\nalert: sms_failure_rate > 5% for 1h\nRUNBOOK.md: pause · inspect · resend (uses idempotency key)',
      'You flipped the flag off and on in staging and watched sending stop and resume.'],
    ['Measure', 'Coach', 'After three weeks, compare no-shows at the pilot clinic with the three weeks before and with a clinic that did not get the feature. Decide: keep, change or remove.',
      'Writes the query, charts it, and tells you what the comparison cannot prove.',
      'Here is the no-show data for clinic 7 (with reminders) and clinic 9 (without), six weeks each. Compute the rates. What can I conclude, and what else could explain the difference?',
      'Clinic 7: 14.2% → 8.9%      Clinic 9: 13.8% → 13.1%\nLikely real. Caveats: one clinic, school holiday in week 5,\nand 6% of patients have no mobile number on file.',
      'You report the result with its caveats, and you roll out to five more clinics before claiming it.']
  ];
  D.journey = el => {
    let i = 0, timer = null;
    el.classList.add('journey');
    el.innerHTML = `<div class="hd">One feature, start to finish</div><p class="goal">A clinic booking product loses money to missed appointments. Follow one feature, SMS reminders, from a complaint to a measured result. At each step: what you do, what the AI does, the prompt, what came back, and what you check.</p>
      <ol class="jtrack">${J.map((j, k) => `<li><button data-k="${k}"><i>${k + 1}</i><span>${j[0]}</span></button></li>`).join('')}</ol>
      <div class="jpanel" aria-live="polite"></div>
      <div class="ctl"><button class="btn" data-a="prev">Back</button><button class="btn primary" data-a="next">Next step</button><button class="btn" data-a="play">Play</button><output></output></div>`;
    const panel = el.querySelector('.jpanel'), out = el.querySelector('output');
    function draw() {
      const j = J[i];
      el.querySelectorAll('.jtrack button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      panel.innerHTML = `<p class="jloop"><span class="pill">In the loop</span> ${['Before the loop starts: finding a problem worth a spec', 'Stage 1 · Spec', 'Stage 1 · Spec, the design half', 'Stages 2 and 3 · Plan and Contract', 'Stages 4 and 5 · Build and Gates', 'Stages 6 and 7 · AI review and Review', 'Stage 8 · Release', 'Stages 9 and 10 · Observe and Decide'][i] || ''}</p><div class="jcols"><div><h5>You</h5><p>${esc(j[2])}</p></div><div><h5>AI as ${esc(j[1].toLowerCase())}</h5><p>${esc(j[3])}</p></div></div>
        <div class="jio"><div><h5>The prompt</h5><pre>${esc(j[4])}</pre></div><div><h5>What came back</h5><pre>${esc(j[5])}</pre></div></div>
        <p class="jcheck"><b>Your check:</b> ${esc(j[6])}</p>`;
      out.textContent = `${i + 1} / ${J.length}`;
      el.querySelector('[data-a=prev]').disabled = i === 0; el.querySelector('[data-a=next]').disabled = i === J.length - 1;
    }
    function stop() { clearInterval(timer); timer = null; el.querySelector('[data-a=play]').textContent = 'Play'; }
    el.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.k) { stop(); i = +b.dataset.k; }
      const a = b.dataset.a;
      if (a === 'prev') { stop(); i = Math.max(0, i - 1); }
      if (a === 'next') { stop(); i = Math.min(J.length - 1, i + 1); }
      if (a === 'play') {
        if (timer) { stop(); return; }
        if (i === J.length - 1) i = 0;
        b.textContent = 'Pause';
        timer = setInterval(() => { if (i >= J.length - 1) { stop(); return; } i++; draw(); }, 6000);
      }
      draw();
    });
    draw();
    return stop;
  };
})();
