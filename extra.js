// Additional lessons: the verified loop, hands-on data structures and algorithms with
// test-first AI kits, and the delivery ecosystem (branches, environments, releases, platform as code).
(function () {
  const P = window.PATH, L = window.PATH_LABS, G = window.PATH_GLOSSARY, S = window.PATH_SESSIONS = window.PATH_SESSIONS || {};
  const stage = id => P.stages.find(s => s.id === id);
  const put = (sid, after, lesson) => { const st = stage(sid), k = after ? st.lessons.findIndex(l => l.id === after) + 1 : st.lessons.length; st.lessons.splice(k, 0, lesson); };
  const more = (sid, lid, figs) => { const l = stage(sid).lessons.find(x => x.id === lid); l.more = (l.more || []).concat(figs); };
  const lab = (k, mode, title, steps, prompt, check) => { L[k] = { mode, title, steps, prompt, check }; };

  // ------------------------------------------------------------ orientation
  put('orientation', null, { id: 'cycle', title: 'The development cycle you are training for', demo: 'aiCycle', body: `
    <p>The older cycle was built around a scarce resource: the time it took a person to type correct code. Plan carefully, code slowly, test at the end, release rarely. That resource is no longer scarce. An agent produces a plausible implementation in minutes, so the scarce thing is now <strong>knowing whether it is right</strong>.</p>
    <p>The cycle below is organised around that. Three ideas hold it together:</p>
    <ul><li><strong>Every stage leaves evidence.</strong> A spec, failing tests, a green pipeline run, a review, a deploy record, a metric. The next stage checks the evidence, not somebody's assurance. That is what lets you say the cycle works, and show it.</li>
    <li><strong>Tests come before code and are locked.</strong> They turn your intent into something a machine can check ten thousand times. An agent that cannot edit them cannot talk its way to done.</li>
    <li><strong>People are placed where judgment is needed.</strong> Deciding what to build, approving the contract, reviewing what could cause harm, and deciding what to do with the result. Everywhere else a person is a slow, inattentive checker, and automation does better.</li></ul>
    <div class="tablewrap"><table class="plan"><tr><th>Stage</th><th>Who</th><th>Why a person is, or is not, needed</th></tr>
    <tr><td><b>Spec</b></td><td>You</td><td>Required. What is wanted is a choice, and a model can only guess at it.</td></tr>
    <tr><td><b>Plan</b></td><td>Agent</td><td>It reads the code faster than you. You read the plan.</td></tr>
    <tr><td><b>Contract</b></td><td>You</td><td>Required. If the tests are wrong, everything after them is confidently wrong.</td></tr>
    <tr><td><b>Build</b></td><td>Agent</td><td>Not needed. Pass and fail are unambiguous.</td></tr>
    <tr><td><b>Gates</b></td><td>Pipeline</td><td>Not needed. Machines do not get tired of running the same checks.</td></tr>
    <tr><td><b>Cold review</b></td><td>Second model</td><td>Not needed. An independent session catches what the author's context hid.</td></tr>
    <tr><td><b>Risk review</b></td><td>You</td><td>Required for sign-in, money, personal data and anything irreversible. Sampled for the rest.</td></tr>
    <tr><td><b>Release, observe</b></td><td>Pipeline</td><td>Not needed minute to minute. You set the thresholds in advance.</td></tr>
    <tr><td><b>Decide</b></td><td>You</td><td>Required. Keep, change or remove, and what rule to add so the same mistake cannot recur.</td></tr></table></div>
    <p>The rest of this route is training for the three human stages and for building the automated ones: the foundations and algorithms stops make you able to write a contract, the delivery stop builds the gates and the release path, and the security, AI and product stops sharpen the review and the decision.</p>` });
  lab('orientation/cycle', 'build', 'Run the whole loop once on something tiny',
    ['Pick a ten-line function, for example "format a duration in seconds as 1h 05m".', 'Write the spec yourself: four checkable statements and one thing out of scope.', 'Use the prompt. Approve the tests before any implementation exists.', 'Afterwards, list which evidence you ended up with for each stage.'],
    `Here is my spec: [paste]. Work in this order and stop after each step for my approval.
1. Plan: files you will create, tests you will write, anything unclear in the spec.
2. Write the tests only. Run them and show me they fail.
3. After I approve, implement until they pass. You may not edit the tests.
4. Tell me what you did not verify.`,
    'You can point to: the spec, the failing test run, the passing run, and one thing the agent said it did not verify. If any of the four is missing, that stage was skipped.');
  stage('orientation').checklist.push(['cycle', 'I can name the stages of the verified loop and say which three need a person and why']);

  // ------------------------------------------------------------ algorithms
  more('algorithms', 'hash', [['kit', 'twosum']]);
  put('algorithms', 'hash', { id: 'structures', title: 'Data structures you can touch', demo: 'dsLab', more: [['kit', 'brackets']], body: `
    <p>A data structure is a decision about what will be cheap and what will be expensive. Nothing is free: an array reads any position instantly and pays for it on insertion, a linked list inserts instantly and pays for it on lookup. Choosing well is mostly knowing which operation your program does a million times.</p>
    <p>Use the lab below before reading further. Insert at index 0 of the array and count the moves. Insert 1 to 5 in order into the search tree and look at its shape. Put seven numbers in the heap and take the smallest out three times.</p>
    <div class="tablewrap"><table class="plan"><tr><th>You need to…</th><th>Reach for</th><th>Because</th></tr>
    <tr><td>Keep things in order and read by position</td><td>Array (list)</td><td>Reading position i is one step</td></tr>
    <tr><td>Find something by a key, fast</td><td>Hash table (dict, map, set)</td><td>Lookup does not depend on size</td></tr>
    <tr><td>Undo, backtrack, match nested things</td><td>Stack</td><td>The most recent item is the one you need</td></tr>
    <tr><td>Process work in arrival order</td><td>Queue</td><td>Fair, and it gives breadth-first search</td></tr>
    <tr><td>Keep data sorted while it changes</td><td>Balanced search tree</td><td>Insert and find in about log n steps</td></tr>
    <tr><td>Always get the smallest or most urgent</td><td>Heap (priority queue)</td><td>The top is free, updates are log n</td></tr>
    <tr><td>Model things connected to things</td><td>Graph</td><td>Routes, dependencies, friendships</td></tr></table></div>
    <p>When an agent writes code for you, the structure it picks is the first thing to check. A list used where a set was needed is the most common reason generated code is correct on ten items and unusable on a hundred thousand.</p>` });
  lab('algorithms/structures', 'spar', 'Pick the structure, then let the model challenge you',
    ['For each scenario in the prompt, write your choice and one sentence of reasoning before sending.', 'Argue back at least once where you disagree.', 'Implement one of them (the stack kit above is a good start) test-first.'],
    `I'm practising choosing data structures. For each scenario I give my choice and my reason. Tell me if a better choice exists and what operation makes the difference. Don't just agree.
1. Recently viewed products, newest first, max 20: [my choice + reason]
2. Has this user id been seen in the last hour, 2 million ids: [my choice + reason]
3. Next job to run, each job has a priority: [my choice + reason]
4. Autocomplete from 300,000 product names: [my choice + reason]
5. Which services break if the auth service goes down: [my choice + reason]`,
    'For each of the five you can state the operation that happens most often and its cost in the structure you chose.');
  more('algorithms', 'search', [['kit', 'bsearch']]);
  put('algorithms', 'search', { id: 'sorting', title: 'Sorting, bar by bar', demo: 'sortViz', more: [['kit', 'mergesort']], body: `
    <p>You will almost never write a sort at work: you call the one in the standard library. You study sorting because it is the clearest place to <em>see</em> the difference between O(n²) and O(n log n), and because "sort it first" unlocks other tricks: binary search, removing duplicates, finding the closest pair, merging two feeds.</p>
    <p>Run each algorithm below on the same shuffle and watch the comparison counter. Then try "Nearly sorted" with insertion sort and "Reversed" with quicksort. The same algorithm can be the best or the worst depending on the input, which is why real libraries combine several.</p>
    <ul><li><strong>Stable</strong> means equal items keep their original order. It matters the moment you sort records instead of numbers: sort orders by date, then by customer, and a stable sort leaves each customer's orders in date order.</li>
    <li><strong>In place</strong> means no second copy of the data. Quicksort is; merge sort is not.</li>
    <li><strong>The practical rule:</strong> use the built-in sort, pass it a key, and know that it is O(n log n). If sorting shows up in a profile, the fix is usually to sort less often or not at all, for example by keeping a heap of the top ten.</li></ul>` });
  lab('algorithms/sorting', 'coach', 'Predict the counts before you press play',
    ['In the animation, pick a shuffle. Before running each algorithm, guess the number of comparisons for 16 bars.', 'Run all four and write the real numbers next to your guesses.', 'Use the prompt to be quizzed on why.'],
    `I ran four sorts on the same 16 items. Comparisons: bubble [n], insertion [n], merge [n], quick [n]. On nearly-sorted input: [numbers]. On reversed input: [numbers].
Ask me, one question at a time, to explain each surprising number. Don't explain it yourself until I've tried. Then ask me what would happen with 16,000 items instead of 16.`,
    'You can explain why insertion sort wins on nearly-sorted data and why quicksort with a last-element pivot collapses on reversed data.');
  put('algorithms', 'sorting', { id: 'window', title: 'Two pointers and sliding windows', demo: 'slideWin', more: [['kit', 'window']], body: `
    <p>Many problems about a sequence ask for "the best stretch": the longest, the shortest, the one with the largest sum. The obvious solution tries every start and every end, which is O(n²). The window technique keeps two markers, moves the right one forward to take items in and the left one forward to throw items out, and never goes backwards. Every item enters once and leaves once: O(n).</p>
    <p>Type your own text into the animation and step through it. Watch what happens to the left edge when a repeat arrives.</p>
    <p>You have already used systems built on this. A rate limiter counts requests in the last sixty seconds. A monitoring alert fires on the error rate over the last five minutes. A chart draws a seven-day moving average. A model's context window drops the oldest messages as new ones arrive.</p>
    <p>The close relative is <strong>two pointers</strong> on sorted data: one marker at each end, moving inwards. It finds a pair with a given sum, merges two sorted lists, and removes duplicates in place, all in one pass.</p>` });
  lab('algorithms/window', 'build', 'A rate limiter, test-first',
    ['Write the cases yourself first: under the limit, exactly at the limit, one over, and a request arriving just after the oldest one expires.', 'Use the prompt. Check that the tests use a fake clock.', 'Run the "abba" kit above to see what a window bug looks like.'],
    `Implement a sliding-window rate limiter: allow(userId, now) returns true if the user has made fewer than 5 requests in the 60 seconds before now, and records the request. Time is passed in, never read from the system clock.
Tests first, using these cases: [paste your cases]. Show them failing. Then implement. Then tell me the memory cost per user and how old entries get removed.`,
    'A request at second 60.001 after five requests at second 0 is allowed, and you can say where in the code the old entries are dropped.');
  more('algorithms', 'graphs', [['kit', 'topk']]);
  put('algorithms', 'graphs', { id: 'paths', title: 'Finding routes: breadth-first search and Dijkstra', demo: 'gridPath', more: [['kit', 'bfs'], ['dijkstra', ''], ['kit', 'dijkstra']], body: `
    <p>"What is the best way from here to there" is one of the most reused questions in software. The places can be squares on a map, pages on a site, accounts in a network, or states of a puzzle. Two algorithms cover most of it.</p>
    <p><strong>Breadth-first search</strong> explores in rings: everything one step away, then two, then three. It uses a queue, and the first time it reaches the goal it has found a route with the fewest steps. Build a maze in the grid below and run it. Then run depth-first on the same maze and compare the route it finds and how much it explored.</p>
    <p><strong>Dijkstra's algorithm</strong> is for when steps have different costs: a motorway and a dirt track, a cheap flight and an expensive one. It replaces the queue with a priority queue (a heap) and always expands the cheapest place reached so far. Step through the second animation and notice that the cheapest route uses more hops than the obvious one. Breadth-first search is Dijkstra with every cost equal to one.</p>
    <p>For very large maps, <strong>A*</strong> adds an estimate of the remaining distance so the search leans towards the goal. You should know it exists and that it is Dijkstra with a hint.</p>` });
  lab('algorithms/paths', 'adversary', 'Catch a search that is not the shortest',
    ['Run the breadth-first kit above and read why the first version fails.', 'Use the prompt to get three more broken variants.', 'For each, write the one test that exposes it before asking for the answer.'],
    `Write three versions of breadth-first shortest path on a grid in [language]. Each must contain exactly one realistic bug of the kind an AI model or a tired engineer writes, and each must still pass a simple "open grid, straight line" test. Don't tell me the bugs. After I send you my failing test for each, tell me if I found the bug you planted.`,
    'For each variant you wrote a test that fails, and you can say in one sentence what the bug was.');
  more('algorithms', 'patterns', [['kit', 'coins']]);
  put('algorithms', 'patterns', { id: 'aitdd', title: 'Make the model prove it: algorithms test-first', demo: 'vTddAi', more: [['kit', 'lru']], body: `
    <p>A model will write any algorithm in this stop in seconds, in any language, and it will look right. Looking right is the problem. Every kit on this page shows a first attempt that reads well and fails a test: a loop that stops one step early, a sort that reorders equal items, a "shortest path" that is not the shortest, a cache that evicts the wrong entry. None of them would be caught by trying one example by hand.</p>
    <p>So the method for algorithmic code is fixed, and it is the same in every language:</p>
    <ol><li><strong>You list the cases.</strong> Empty, one item, duplicates, already sorted, the maximum size, and the trap that belongs to this algorithm. Knowing the trap is what studying the algorithm bought you.</li>
    <li><strong>The model writes the tests first and they fail.</strong> Include a property test: compare the fast version against a slow, obvious one on hundreds of random inputs.</li>
    <li><strong>You approve the tests and lock them.</strong></li>
    <li><strong>The model implements until green.</strong></li>
    <li><strong>You run cases it never saw, and you break the code on purpose</strong> to confirm the tests notice.</li>
    <li><strong>You measure the cost</strong> at three sizes to confirm the complexity you asked for.</li></ol>
    <div class="worked"><h4>The same contract in three languages</h4><ol>
    <li><span>Python</span><code>def test_single(): assert binary_search([4], 4) == 0</code> with pytest, and <code>hypothesis</code> for the property test.</li>
    <li><span>TypeScript</span><code>test('single', () =&gt; expect(binarySearch([4], 4)).toBe(0))</code> with Vitest, and <code>fast-check</code> for properties.</li>
    <li><span>Go</span><code>if got := BinarySearch([]int{4}, 4); got != 0 { t.Fatal(got) }</code> with the standard testing package and its built-in fuzzing.</li></ol></div>
    <p>The test framework changes with the language. The cases do not, and the cases are yours.</p>` });
  lab('algorithms/aitdd', 'build', 'One algorithm, the full loop, in your language',
    ['Choose one: LRU cache, top-k, merge intervals, or a trie for autocomplete.', 'Write your case list before opening the assistant. Keep two cases back.', 'Use the prompt, then run your hidden cases and the mutation step.'],
    `We are implementing [algorithm] in [language] with [test framework], test-first.
My cases: [paste your list, minus the two you are keeping back].
1. Write the tests only, plus one property test against a brute-force version. Run them and show the failures.
2. Wait for my approval. After that the test file is read-only.
3. Implement until green.
4. Make five small wrong edits to the implementation, one at a time, and report which tests caught each. Restore the code after each.
5. Time it at 1,000, 10,000 and 100,000 items and tell me what complexity that suggests.`,
    'Your two hidden cases pass, all five deliberate breaks were caught, and the timings match the complexity you expected.');
  S['algorithms/aitdd'] = {
    mode: 'Builder', title: 'Interval merging, test-first with an agent',
    goal: 'A calendar feature needs overlapping bookings merged into busy blocks. You know the algorithm (sort by start, then sweep). You want it written and proven.',
    turns: [
      { who: 'you', t: 'We need <code>merge_intervals(intervals)</code> in Python. Tests first, pytest. My cases: empty list; one interval; two that overlap; two that only touch at a point (10–12 and 12–14 should merge); one inside another; unsorted input; duplicates. Add a property test against a brute-force version. Show them failing. No implementation yet.' },
      { who: 'ai', t: 'Eight tests written in <code>tests/test_intervals.py</code>.', code: '$ pytest tests/test_intervals.py\n8 failed  (NameError: merge_intervals is not defined)' },
      { who: 'you', t: 'I read them. <code>test_touching</code> expects [[10, 14]], which is what I want. Approved. The test file is read-only from now on. Implement.' },
      { who: 'ai', t: '', code: 'def merge_intervals(xs):\n    out = []\n    for s, e in sorted(xs):\n        if out and s < out[-1][1]:\n            out[-1][1] = max(out[-1][1], e)\n        else:\n            out.append([s, e])\n    return out' },
      { who: 'run', t: '', code: '$ pytest tests/test_intervals.py\n7 passed, 1 failed\nFAILED test_touching: expected [[10, 14]], got [[10, 12], [12, 14]]' },
      { who: 'note', t: 'The code reads perfectly. <code>s &lt; out[-1][1]</code> should be <code>&lt;=</code>. You would not have spotted it by reading, and you did not need to: the case you listed before any code existed caught it.' },
      { who: 'ai', t: 'Fixed the comparison to <code>&lt;=</code>. 8 passed. I did not modify the test file.' },
      { who: 'you', t: 'Now two cases you haven\'t seen: an interval with start equal to end, and 100,000 random intervals in under a second.' },
      { who: 'run', t: '', code: 'zero-length interval [5, 5] with [5, 9]  → [[5, 9]]   ok\n100,000 intervals                         → 0.07 s      ok' },
      { who: 'you', t: 'Last step. Break the implementation five ways, one at a time, and tell me which tests catch each.' },
      { who: 'ai', t: '', code: '1. <= back to <           caught by test_touching\n2. remove sorted()        caught by test_unsorted, property test\n3. max(...) → e           caught by test_inside\n4. out[-1][1] → out[0][1] caught by property test\n5. skip first interval    caught by 6 tests' },
      { who: 'note', t: 'Every deliberate bug turned something red, so the tests would notice a real one. That is the evidence. Merge the function and the tests together.' }
    ],
    takeaway: 'Your contribution was seven cases and two hidden ones. That took five minutes and required understanding the problem. Everything else was delegated, and you can show it works.'
  };
  const al = stage('algorithms');
  al.checklist.push(['ds-pick', 'Given a scenario, I can choose between array, hash table, stack, queue, tree and heap and name the operation that decides it'],
    ['sortwhy', 'I can explain stable and in-place, and why the built-in sort is O(n log n)'], ['windowed', 'I can turn a "best stretch" problem into a single pass with a sliding window'],
    ['dij', 'I can explain when breadth-first search gives the shortest route and when Dijkstra is needed'], ['tddalgo', 'I have taken one algorithm through the full test-first loop with a model, including hidden cases and deliberate breaks']);
  al.quiz.push({ id: 'q4', q: 'A model writes a shortest-path function. It passes your test on an open grid. What is the most useful next test?', opts: ['A larger open grid', 'A grid where a short route and a long route both exist', 'The same grid run twice', 'A grid with no walls and the goal next to the start'], a: 1, why: 'A search that is secretly depth-first still finds a route. Only a case with two routes of different lengths can show that it does not find the shortest.' },
    { id: 'q5', q: 'You insert 1, 2, 3, 4, 5 in that order into a plain binary search tree. What do you get?', opts: ['A balanced tree three levels deep', 'A heap', 'A chain five levels deep, as slow as a linked list', 'An error'], a: 2, why: 'Each value is larger than all before it and goes right. Real libraries use self-balancing trees so that sorted input cannot do this.' },
    { id: 'q6', q: 'Why must the tests be approved and made read-only before the model implements?', opts: ['Tests are slow to write', 'So the model cannot reach a passing result by weakening the tests', 'Because models cannot read test files', 'To save tokens'], a: 1, why: 'An agent optimises for the check. If it can edit the check, green stops meaning correct.' });

  // ------------------------------------------------------------ delivery ecosystem
  put('quality', 'delivery', { id: 'branches', title: 'Feature branches and pull requests', demo: 'branchFlow', body: `
    <p>A team, or one person with three agents, is many hands changing the same code at once. The branch workflow is what stops them from breaking each other, and it rests on a single promise: <strong>main is always releasable</strong>.</p>
    <p>Step through the diagram, then note the four rules that make it work:</p>
    <ul><li><strong>One branch per small change.</strong> Named for what it does (<code>feat/payment-links</code>, <code>fix/sydney-week</code>). When you run agents in parallel, each gets its own branch or worktree so they cannot overwrite one another.</li>
    <li><strong>Short-lived.</strong> Hours to two days. A branch that lives for two weeks ends in a merge nobody can review. This approach is called trunk-based development, and the long-running delivery research (DORA) associates it with teams that ship both faster and more reliably.</li>
    <li><strong>Merged only through a pull request.</strong> The pull request is where the pipeline, the preview environment, the cold AI review and the human review all attach. Branch protection on main enforces it: no direct pushes, required checks, required approval.</li>
    <li><strong>Unfinished work hides behind a flag,</strong> merged but switched off, instead of waiting on a branch.</li></ul>
    <div class="worked"><h4>A pull request description worth reading</h4><ol>
    <li><span>What</span>Mark an invoice paid when a stablecoin transfer to its address is final, for users with the flag on.</li>
    <li><span>Why</span>Bank transfers take four days to arrive. Spec: docs/specs/payment-links.md.</li>
    <li><span>How tested</span>Four new tests (credits once, ignores other tokens, waits for confirmations, survives a restart). Paid one invoice by hand on the test network in the preview.</li>
    <li><span>Risk</span>Credits money to the ledger. Please read watcher/transfers.py line by line.</li>
    <li><span>Not done</span>Payments sent on the wrong network. Tracked in #218.</li></ol></div>` });
  lab('quality/branches', 'build', 'Protect main, then try to break the rule',
    ['On a repository of your own, turn on branch protection for main: require a pull request and a passing check.', 'Ask the agent to make a small change on a branch and open a pull request with the description format above.', 'Try to push directly to main and confirm it is refused.'],
    `Create a branch named for this change: [one-line change]. Make the change with a test. Open a pull request whose description has these sections: What, Why, How tested, Risk, Not done. Keep the diff under 100 lines. Do not merge it.`,
    'A direct push to main is rejected, the pull request shows a required check, and you can explain every line of the description.');
  put('quality', 'branches', { id: 'envs', title: 'Environments: local, preview, staging, production', demo: 'vEnvs', body: `
    <p>An environment is a complete running copy of your system. You need several because the questions "does my change work?", "does it work with everyone else's?", and "does it work for real users?" cannot safely be answered in the same place.</p>
    <div class="tablewrap"><table class="plan"><tr><th></th><th>Local</th><th>Preview</th><th>Staging</th><th>Production</th></tr>
    <tr><td><b>Who uses it</b></td><td>You and your agent</td><td>Reviewers of one pull request</td><td>The whole team</td><td>Customers</td></tr>
    <tr><td><b>Lives for</b></td><td>As long as you like</td><td>The life of the branch</td><td>Permanently</td><td>Permanently</td></tr>
    <tr><td><b>Data</b></td><td>Made-up seed data</td><td>Seed data</td><td>Realistic, anonymised</td><td>Real</td></tr>
    <tr><td><b>Outside services</b></td><td>Fakes</td><td>Sandboxes</td><td>Sandboxes</td><td>Live</td></tr>
    <tr><td><b>Secrets</b></td><td>Throwaway</td><td>Throwaway</td><td>Staging-only</td><td>In a secret manager, readable only by the running service</td></tr>
    <tr><td><b>How code arrives</b></td><td>You save a file</td><td>Pipeline, on every push</td><td>Pipeline, on merge</td><td>Pipeline, staged release</td></tr></table></div>
    <p>Three rules keep the environments honest:</p>
    <ul><li><strong>Build once, promote the same artifact.</strong> The container image that passed in staging is byte for byte the one that goes to production.</li>
    <li><strong>Configuration comes from the environment.</strong> The code reads <code>DATABASE_URL</code>; it never contains it. The same image then runs anywhere.</li>
    <li><strong>Keep them alike.</strong> Same database engine and version everywhere. A test that passes on SQLite locally and fails on Postgres in production has taught you nothing.</li></ul>
    <p>Agents raise the stakes here. An agent working locally should have a database it can wreck and credentials that open nothing important. If your local setup needs a production key to run, fix that before you give an agent a terminal.</p>` });
  lab('quality/envs', 'build', 'One command to a working local environment',
    ['Ask the agent to make the project start with a single command, including a database and seed data.', 'Delete your local clone, clone again, and run only that command.', 'Add a preview deploy per pull request on your host (most have this built in).'],
    `Make this project start locally with one command (\`make dev\` or \`docker compose up\`). It must start the app and a [Postgres] database, run migrations, and load seed data with at least three realistic users. All configuration comes from environment variables with safe defaults in .env.example. No real secrets anywhere. Add a "Run it locally" section to the README with that one command. Then tell me anything that still requires a manual step.`,
    'From a fresh clone, one command gives you a running app with data, and searching the repository for your real API keys finds nothing.');
  put('quality', 'envs', { id: 'deploys', title: 'Releasing without fear: rolling, blue-green, canary, flags', demo: 'deployViz', body: `
    <p>CI answers "is this change good enough to merge?" Continuous delivery answers "how does it reach users without hurting them?" The honest assumption is that some releases will be bad whatever you do, so the design goal is a small blast radius and a fast way back.</p>
    <p>Pick each strategy below, then tick "The new version has a bug" and play it again. Compare how many users are affected and how recovery happens.</p>
    <ul><li><strong>Rolling</strong> is the sensible default: no extra cost, no downtime.</li>
    <li><strong>Blue-green</strong> gives an instant switch back, at the price of double capacity and everyone being exposed at once.</li>
    <li><strong>Canary</strong> exposes a few percent first and promotes automatically on healthy metrics. It needs good monitoring, which is why observability comes in this same stop.</li>
    <li><strong>Feature flags</strong> separate deploying code from releasing a feature. You can ship daily and switch things on when ready, for some users, and off again in seconds.</li></ul>
    <p>The hard part of every strategy is the <strong>database</strong>, because old and new code run at the same moment. Change the schema in steps that both versions tolerate: add the new column, deploy code that writes both, backfill, switch reads, and only then remove the old column. This is called expand and contract. An agent asked to "rename the column" will do it in one migration and take the site down during the rollout unless you ask for the steps.</p>
    <p>Decide before the release what number means "roll back", and let the pipeline act on it. A person watching a dashboard at 5 p.m. on a Friday is a weak safeguard.</p>` });
  lab('quality/deploys', 'adversary', 'Rehearse a bad release',
    ['Put one small feature behind a flag and deploy it switched off.', 'Use the prompt to get a migration plan for a column rename.', 'Deliberately deploy a broken build to your preview or staging and time how long it takes you to get back.'],
    `I need to rename the column users.fullname to users.display_name in a Postgres database with live traffic and rolling deploys. Give me the expand-and-contract plan as separate deploys. For each step: the migration, the code change, what happens if we stop after this step, and how to roll it back. Then tell me which step is the dangerous one.`,
    'You have measured your own time from "bad version live" to "good version back", and your rename plan never has a moment where running code expects a column that does not exist.');
  put('quality', 'deploys', { id: 'platform', title: 'Your ecosystem as code', demo: 'vIac', body: `
    <p>Put the last three lessons together and you have a development ecosystem: branches, a pipeline, several environments, a release path. The final step is making all of it reproducible by writing it down as files in the repository.</p>
    <div class="tablewrap"><table class="plan"><tr><th>File</th><th>Describes</th><th>Typical tools</th></tr>
    <tr><td><code>Dockerfile</code>, <code>compose.yaml</code></td><td>How the app is built and what it needs to run</td><td>Docker, Podman</td></tr>
    <tr><td><code>.github/workflows/*.yml</code></td><td>What is checked on every push and how deploys happen</td><td>GitHub Actions, GitLab CI</td></tr>
    <tr><td><code>infra/*.tf</code></td><td>Servers, databases, networks, DNS, permissions</td><td>Terraform, OpenTofu, Pulumi</td></tr>
    <tr><td><code>.env.example</code></td><td>Every setting the app reads, with safe defaults</td><td>plus a secret manager for the real values</td></tr>
    <tr><td><code>AGENTS.md</code></td><td>How an agent builds, tests and behaves in this repository</td><td>any coding agent</td></tr>
    <tr><td><code>RUNBOOK.md</code></td><td>How to deploy, roll back, and what to do when it breaks</td><td>plain text</td></tr></table></div>
    <p>For a first product you do not need all of it on day one. A platform service (Vercel, Render, Fly, Railway, Cloud Run) gives you the pipeline, preview environments and rolling deploys from a single config file. Start there. Reach for infrastructure code when you have more than one service, or when someone asks "can we recreate this if the account is lost?" and the answer is no.</p>
    <p>What does not change with scale is who holds the keys. Developers and agents propose changes through pull requests. The pipeline, with its own narrowly scoped credentials, is the only thing that applies them to production.</p>
    <div class="worked"><h4>A minimum ecosystem for one developer and an agent</h4><ol>
    <li><span>Day 1</span>Repository, protected main, one-command local start, <code>AGENTS.md</code> with the test command.</li>
    <li><span>Day 2</span>Pipeline on every pull request: lint, types, tests, build. Prove it can fail.</li>
    <li><span>Day 3</span>Preview deploy per pull request. Production deploys on merge to main.</li>
    <li><span>Week 2</span>Error tracking and one alert. A feature-flag library. A written rollback step you have practised.</li>
    <li><span>Later</span>Staging, infrastructure code, canary releases, as the cost of a bad release grows.</li></ol></div>` });
  lab('quality/platform', 'build', 'Have an agent audit your ecosystem',
    ['Run the prompt in a repository of yours with the agent in read-only mode.', 'Pick the two cheapest gaps and close them this week.', 'Add what you learned to AGENTS.md.'],
    `Read-only. Audit this repository's delivery ecosystem. For each item say present, partial or missing, with the file that proves it:
1. One-command local start with seed data
2. Pipeline on every pull request (lint, types, tests, build)
3. Protected main branch (tell me what you can and cannot see)
4. Preview environment per pull request
5. Configuration from environment variables, no secrets in the repo (search for them)
6. A deploy that needs no manual steps
7. A documented, tested rollback
8. Error tracking and at least one alert
9. An instruction file for agents
Then rank the missing items by (damage if absent) ÷ (effort to add).`,
    'You opened each file the agent cited and it says what the agent claimed. Two gaps are closed and the pipeline is still green.');
  S['quality/platform'] = {
    mode: 'Builder', title: 'From empty repository to a working ecosystem in one sitting',
    goal: 'You have a small web app that runs on your laptop and nothing else. You want branches, a pipeline, previews and production deploys before writing the next feature.',
    turns: [
      { who: 'you', t: 'Plan only, no changes yet. I want: one-command local start with Postgres, a pipeline on every pull request, a preview per pull request, and deploy to production on merge to main. I\'m on GitHub and Render. List the files you would add and what I must do by hand.' },
      { who: 'ai', t: '', code: 'I will add:\n  Dockerfile, compose.yaml, .env.example\n  .github/workflows/ci.yml   (lint, types, test, build)\n  render.yaml                (web service, database, previews on)\n  AGENTS.md, RUNBOOK.md\nYou must do by hand:\n  1. connect the repository in Render\n  2. set production secrets in Render (I must not see them)\n  3. enable branch protection on main' },
      { who: 'note', t: 'The plan separates what the agent may do from what only you may do. Production secrets and repository settings are yours. A plan that offered to handle those would be a warning sign.' },
      { who: 'you', t: 'Go, on a branch called chore/ecosystem. One commit per file group.' },
      { who: 'run', t: '', code: '$ docker compose up\n db   | ready to accept connections\n app  | migrations applied (4)\n app  | seeded 3 users\n app  | listening on :8000' },
      { who: 'you', t: 'Local works from a fresh clone. I opened the pull request. Pipeline is green and Render posted a preview link. Now I\'m going to break a test on this branch to see the pipeline stop me.' },
      { who: 'run', t: '', code: '✗ ci / test   FAILED tests/test_signup.py::test_duplicate_email\n  Merge blocked: 1 required check failing' },
      { who: 'you', t: 'Good. Reverted. Merged. Production deployed from main in four minutes. Last thing: write the rollback steps into RUNBOOK.md, then I\'ll do them once for real.' },
      { who: 'ai', t: 'Added. Rollback is "Render → service → Deploys → previous deploy → Rollback", about 40 seconds. Note: it does not undo database migrations. Migration 4 is additive, so the previous version runs fine against it.' },
      { who: 'note', t: 'It volunteered the one thing a rollback does not cover. You then performed the rollback yourself, because a procedure nobody has run is a guess.' }
    ],
    takeaway: 'An afternoon, most of it the agent typing. What you supplied: the shape you wanted, the secrets, the repository settings, and two deliberate failures to prove the safety net holds.'
  };
  const q = stage('quality');
  q.checklist.push(['branchpr', 'I work on short-lived branches and main is protected by required checks'], ['envs4', 'I can explain what differs between local, preview, staging and production, and what must not'],
    ['rollout', 'I can choose between rolling, blue-green, canary and a feature flag for a given release and say how each rolls back'], ['iac1', 'My project starts locally with one command and deploys with none'], ['rollback', 'I have performed a real rollback on my own project and timed it']);
  q.quiz.push({ id: 'q5', q: 'Why promote the same built image from staging to production instead of rebuilding it?', opts: ['Rebuilding is slow', 'So that what you tested is exactly what you ship', 'Images cannot be rebuilt', 'To save storage'], a: 1, why: 'A rebuild can pull a newer dependency or differ in some small way. Then the thing in production was never tested.' },
    { id: 'q6', q: 'A release goes to 5% of users, errors rise, and it is withdrawn automatically. Which strategy is this?', opts: ['Blue-green', 'Rolling', 'Canary', 'Big bang'], a: 2, why: 'A canary exposes a small share first and compares its health with the rest before widening.' },
    { id: 'q7', q: 'An agent is asked to rename a database column and writes a single migration that renames it. What goes wrong during a rolling deploy?', opts: ['Nothing', 'Old code still running expects the old name and fails', 'The migration is too slow', 'The tests fail'], a: 1, why: 'For a few minutes both versions run. The change has to be made in steps each version can tolerate: expand, migrate, contract.' });

  // ------------------------------------------------------------ glossary
  [['Verified loop', 'A development cycle where every stage leaves evidence that the next stage checks: spec, locked tests, pipeline run, review, deploy record, metric.', 'orientation'],
    ['Stack', 'A collection where the last item added is the first removed. Used for undo, nested structures and the call stack.', 'algorithms'],
    ['Queue', 'A collection where the first item added is the first removed. Used for jobs, requests and breadth-first search.', 'algorithms'],
    ['Linked list', 'Items chained by pointers. Cheap to insert and remove at the ends, slow to search.', 'algorithms'],
    ['Stable sort', 'A sort that keeps equal items in their original order.', 'algorithms'],
    ['Sliding window', 'A technique that scans a sequence once with a moving start and end, instead of trying every stretch.', 'algorithms'],
    ['Dijkstra\'s algorithm', 'Finds the cheapest route in a graph whose edges have non-negative costs, using a priority queue.', 'algorithms'],
    ['Property test', 'A test that checks a rule on many generated inputs, often by comparing against a slow, obviously correct version.', 'algorithms'],
    ['LRU cache', 'A cache with a size limit that discards the entry used least recently.', 'algorithms'],
    ['Feature branch', 'A short-lived line of work for one change, merged into main through a pull request.', 'quality'],
    ['Trunk-based development', 'Working in small branches that merge into main within a day or two, so main is always releasable.', 'quality'],
    ['Preview environment', 'A temporary running copy of the app created for one pull request.', 'quality'],
    ['Staging', 'A long-lived environment shaped like production, used to rehearse releases.', 'quality'],
    ['Blue-green deployment', 'Running the new version beside the old one and switching all traffic at once, with an instant way back.', 'quality'],
    ['Canary release', 'Sending a small share of traffic to a new version and widening only if its metrics stay healthy.', 'quality'],
    ['Expand and contract', 'Changing a database schema in steps that both the old and the new code can run against.', 'quality'],
    ['Infrastructure as code', 'Describing servers, databases and networks in files that are reviewed and applied by a pipeline.', 'quality'],
    ['Container', 'A package holding an application and everything it needs, so it runs the same everywhere.', 'quality']
  ].forEach(g => { if (!G.some(x => x[0].toLowerCase() === g[0].toLowerCase())) G.push(g); });
  G.sort((a, b) => a[0].toLowerCase().localeCompare(b[0].toLowerCase()));
})();
