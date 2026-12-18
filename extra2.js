// Algorithm lessons taught by animation, without code: what it does, what it costs, when to choose it.
(function () {
  const P = window.PATH, L = window.PATH_LABS, G = window.PATH_GLOSSARY;
  const st = P.stages.find(s => s.id === 'algorithms');
  const put = (after, lesson) => { const k = after ? st.lessons.findIndex(l => l.id === after) + 1 : 0; st.lessons.splice(k, 0, lesson); };
  const lab = (k, mode, title, steps, prompt, check) => { L['algorithms/' + k] = { mode, title, steps, prompt, check }; };
  const card = (name, does, cost, yes, no) => `<div class="acard"><h4>${name}</h4><dl><dt>What it does</dt><dd>${does}</dd><dt>Cost</dt><dd class="mono">${cost}</dd><dt>Choose it when</dt><dd>${yes}</dd><dt>Look elsewhere when</dt><dd>${no}</dd></dl></div>`;

  put('bigo', { id: 'choose', title: 'Your real job: choosing, not typing', demo: 'chooser', body: `
    <p>An agent will write any algorithm on this page correctly enough, in any language, in seconds. What it will not do reliably is notice that your product needs one. Ask for "a function that checks whether a username is taken" and you get a loop over a list. It works on your laptop with fifty users. Nobody told the agent there would be forty million.</p>
    <p>So the skill that keeps its value is a map in your head: <strong>what each algorithm does, what it costs as the data grows, and which situation calls for it</strong>. With that map you can read a plan and say "that is a linear scan, use a trie" or "this will reshuffle the whole cache when we add a server". Without it you can only watch the tests pass.</p>
    <p>That changes how this stop is taught. Most lessons here contain no code at all. Each one gives you an animation to play with until you can predict what it will do, and a card with four lines: what it does, the cost, when to choose it, and when not to. Where you want proof that generated code is right, the test-first kits later in the stop show how to get it.</p>
    <p>Start with the chooser below. Pick a need and see what answers it. Come back to it whenever you are specifying a feature.</p>
    <div class="worked"><h4>What "knowing an algorithm" means now</h4><ol>
    <li><span>Recognise</span>Spot the situation in a product requirement: "as the user types" means prefix search.</li>
    <li><span>Name</span>Say the name, because the name is the prompt: "use a trie", "use union-find".</li>
    <li><span>Price</span>State the cost and what it means at your scale: 20 steps or 20 million.</li>
    <li><span>Limit</span>Know the catch: needs sorted input, cannot delete, approximate, no negative costs.</li>
    <li><span>Verify</span>Know which test would expose a wrong or slow implementation.</li></ol></div>` });
  lab('choose', 'coach', 'Name the algorithm from the requirement',
    ['Open the chooser and read through all twenty needs once.', 'Close it. Use the prompt and answer from memory.', 'For every miss, open that lesson\'s animation and play with it for two minutes.'],
    `Quiz me on choosing algorithms. Give me one product requirement at a time, written the way a product manager would write it (no technical hints), for example "show suggestions as the user types a city name". I answer with: the algorithm or data structure, its cost, and one catch. Tell me if I'm right, then give the next one. Ten rounds, getting harder. Include two where the right answer is "a plain loop is fine at this size".`,
    'Eight of ten right, and you correctly said "a plain loop is fine" at least once. Knowing when not to reach for something clever is part of the skill.');

  put('window', { id: 'strings', title: 'Words and text: tries and edit distance', demo: 'trie', more: [['editDist', '']], body: `
    <p>Text has its own two questions: "what starts with this?" and "what is close to this?" They sit behind every search box you have used.</p>
    ${card('Trie (prefix tree)', 'Stores words as paths of letters from a shared root, so words with the same beginning share nodes.', 'find or insert: O(length of the word), whatever the number of words stored', 'Autocomplete, search-as-you-type, spell-check dictionaries, routing by URL or IP prefix, "does any banned word start here?"', 'You only ever need exact matches (a hash table is simpler and smaller), or memory is very tight.')}
    <p>Type a prefix in the animation and watch the path light up. Add your own words and notice that the walk never gets longer when the dictionary does.</p>
    ${card('Edit distance', 'Counts the fewest single-character insertions, deletions and replacements that turn one string into another, and can list them.', 'O(n × m) for strings of length n and m', '"Did you mean…?", fuzzy matching of names, diff tools, comparing DNA, scoring how far a model\'s output is from the expected text.', 'You must compare one string against millions: narrow the candidates first with a trie, an index or a vector search, then run edit distance on the few that remain.')}
    <p>Step through the table and you are also watching <strong>dynamic programming</strong> in its plainest form: every cell is computed from three smaller answers that are already there.</p>
    <p>The two combine well: a trie narrows "starts with <em>san</em>" to a few hundred cities, and edit distance then forgives the typo in "san fransisco".</p>` });
  lab('strings', 'spar', 'Specify a search box, then defend the design',
    ['Write a half-page spec for search-as-you-type over 200,000 product names: what happens on each keystroke, on a typo, and on no match.', 'Name the structure for each part and its cost.', 'Use the prompt to have it attacked.'],
    `Here is my design for search-as-you-type over 200,000 product names: [paste]. Challenge it. Where will it be slow? What happens with a typo in the first letter? With a 1-letter prefix that matches 30,000 names? With names in other alphabets? Don't write code. For each problem, name the technique that fixes it and what it costs.`,
    'You can state, for each keystroke, roughly how many steps the system takes, and what it does when the first letter is wrong.');

  put('paths', { id: 'sets', title: 'Groups and networks: union-find and spanning trees', demo: 'unionFind', more: [['mst', '']], body: `
    <p>Some data is about membership: which things belong together. The links arrive one at a time ("these two accounts share a phone number", "these two servers are now connected") and you keep being asked whether two things are in the same group.</p>
    ${card('Union-find (disjoint sets)', 'Keeps items in groups. Two operations: merge the groups of A and B, and ask whether A and B are in the same group.', 'nearly O(1) per operation, for any number of items', 'Detecting duplicate customers from shared details, finding clusters in a network, checking whether adding a link creates a loop, grouping pixels into regions, "are these two users connected at all?"', 'Links can also be removed (it cannot split groups), or you need the actual route between two items (use a graph search).')}
    <p>Press "Play an example" in the animation, then try your own pairs. Watch two things: groups merging by hanging one tree under another, and long chains being flattened after a lookup. Those two tricks are the whole algorithm.</p>
    ${card('Minimum spanning tree', 'Given things and the cost of linking each pair, picks the set of links that connects everything for the lowest total cost.', 'O(E log E), dominated by sorting the links', 'Laying cable, pipes or roads; designing a network backbone; clustering similar items (drop the most expensive links and the groups fall apart naturally).', 'You need the shortest route between two particular points. A spanning tree minimises the total, not any single journey.')}
    <p>The second animation is Kruskal's method, and it uses union-find for its one question: "are these two already connected?" That is typical. The algorithms in this stop are parts that get assembled.</p>` });
  lab('sets', 'build', 'Spot the union-find problem in a ticket',
    ['Read the scenario in the prompt and decide your approach before sending.', 'Ask for a plan only, and check whether the agent chose something that re-searches on every new link.', 'If it did, name the structure and ask for the plan again.'],
    `Plan only, no code. We have 5 million customer records. Two records are the same person if they share an email, a phone number or a payment card. New records arrive continuously. We need, at any moment, to answer "are record A and record B the same person?" and "how many distinct people do we have?".
Describe the data structures, the cost of handling one new record, and the cost of each query. Then tell me what breaks if a customer asks us to delete one of their records.`,
    'The plan handles a new record in near-constant time, and you can explain why deletion is the hard part.');

  put('sets', { id: 'order', title: 'Order and constraints: topological sort, greedy, backtracking', demo: 'topo', more: [['intervals', ''], ['queens', '']], body: `
    <p>A large family of problems is about arranging things under rules: what must come first, what cannot overlap, what combination is allowed. Three approaches cover most of them, from cheapest to most expensive.</p>
    ${card('Topological sort', 'Puts tasks in an order where everything comes after the things it depends on. Reports a cycle if no such order exists.', 'O(V + E): each task and each dependency once', 'Build systems, package installation order, pipeline job ordering, database migration order, spreadsheet recalculation, course prerequisites.', 'Dependencies can be circular by design, or tasks have durations and deadlines to optimise (that is scheduling, a harder problem).')}
    <p>The first animation orders six pipeline jobs. Notice the moment three jobs become free together: that is where a pipeline runs in parallel.</p>
    ${card('Greedy method', 'Makes the choice that looks best right now and never reconsiders.', 'usually one sort and one pass: O(n log n)', 'A rule has been proven optimal for the problem: earliest finish for booking a room, cheapest safe link for a spanning tree, largest coin first for ordinary currency.', 'Nobody has proven the rule. A greedy answer always looks reasonable, which makes a wrong one hard to notice.')}
    <p>The second animation books one room. The rule "take whatever finishes earliest" wins; "take whatever starts earliest" does not, and both sound sensible. That is the lesson about greedy methods, and about reviewing an agent's plan that uses one.</p>
    ${card('Backtracking', 'Builds a solution one choice at a time and undoes the last choice as soon as a rule is broken.', 'exponential in the worst case; far less when wrong choices fail early', 'Puzzles and games, timetables and rosters, seating plans, resolving package version conflicts, matching patterns.', 'The problem is large and loosely constrained. Then describe the rules to a constraint or SAT solver instead of searching by hand.')}
    <p>Press Play on the third animation and watch the counters: a few hundred placements instead of 46,656 boards. Then remember that the ratio gets worse, not better, as the board grows.</p>` });
  lab('order', 'adversary', 'Is this greedy rule actually right?',
    ['Take the problem in the prompt and think of a greedy rule yourself first.', 'Ask the model to attack your rule with a counterexample.', 'If it finds one, ask which approach is safe and what it costs.'],
    `Problem: a delivery van has 8 hours. Each job has a duration and a payment. We want the most money.
My greedy rule: [for example "take the best-paid job first" or "best payment per hour first"].
Find the smallest example where my rule gives a worse result than the best possible. Show both schedules. Then tell me what kind of problem this really is, which method is guaranteed correct, and its cost.`,
    'You have a concrete counterexample to at least one plausible rule, and you can say why "it looks reasonable" is not evidence.');

  put('order', { id: 'scale', title: 'Algorithms inside large systems and AI products', demo: 'bloom', more: [['ring', ''], ['merkle', ''], ['knn', '']], body: `
    <p>Four ideas turn up again and again once a product has real traffic or an AI feature. You will rarely build any of them. You will often choose a database, a cache or a vector store because of them, and you need to know what you are getting.</p>
    ${card('Bloom filter', 'Answers "have I seen this?" using a few bits per item. "No" is always correct. "Yes" is occasionally wrong.', 'O(k) hash calculations per question, about 10 bits per item for a 1% error rate', 'Avoiding an expensive lookup for things that are mostly absent: is this username taken, has this URL been crawled, could this key be in this file on disk.', 'A false "yes" is unacceptable and cannot be double-checked, or items need to be removed.')}
    ${card('Consistent hashing', 'Assigns keys to servers so that adding or removing one server moves only a small share of the keys.', 'O(log n) to find a key\'s server', 'Distributed caches, sharded databases, load balancers that should send the same user to the same server.', 'There is one server, or the data set is small enough to move in full.')}
    ${card('Merkle tree', 'Summarises a large dataset as one fingerprint, built from fingerprints of its parts, so any change is detectable and locatable.', 'O(log n) to update or to prove one item belongs', 'Version control (git), verifying downloads and packages, syncing replicas while sending only what differs, tamper-evident logs.', 'The data is small enough to compare directly.')}
    ${card('Vector index (nearest neighbours)', 'Finds the stored items whose embeddings are closest to a query\'s, without comparing against all of them.', 'about O(log n) per query, approximate; exact search is O(n)', 'Semantic search, retrieval for AI answers (RAG), recommendations, finding near-duplicates, clustering support tickets.', 'You need exact matches or filters on fields (use an ordinary index), or you have a few thousand items (exact search is fast enough and never misses).')}
    <p>Each has an animation below. In the Bloom filter, hunt for a false alarm. On the ring, add a server and compare the number of keys that moved with what "key mod server count" would have done. In the Merkle tree, change one block and count the fingerprints that update. In the vector search, switch the index on and move the question near a region boundary until it misses a true neighbour: that miss is what "approximate" costs, and it is the first thing to measure when an AI feature retrieves the wrong document.</p>` });
  lab('scale', 'coach', 'Read a product\'s documentation for the algorithm underneath',
    ['Pick two products you use or might use: for example Redis, Postgres, Cassandra, S3, pgvector, Pinecone, git.', 'For each, find in its documentation which of this stop\'s ideas it is built on.', 'Use the prompt to check your reading.'],
    `I think [product] uses [algorithm or structure from: B-tree, hash table, Bloom filter, consistent hashing, Merkle tree, LSM tree, HNSW, heap] for [purpose]. Here is the sentence from its documentation that made me think so: [paste].
Tell me if I've read it correctly. Then ask me two questions about what that choice means for me as a user of the product: what will be fast, what will be slow, and what setting I might need to tune.`,
    'For both products you can name one behaviour you would expect as a user because of the algorithm underneath.');

  st.checklist.push(['map20', 'Given a plain-language requirement, I can name a fitting algorithm, its cost and one catch'], ['trieuf', 'I can explain what a trie and union-find each do and give a real use for each'],
    ['greedyproof', 'I can give an example where a reasonable-sounding greedy rule is wrong'], ['approx', 'I can explain what a Bloom filter and a vector index give up in exchange for speed']);
  st.quiz.push({ id: 'q7', q: 'Suggestions must appear as the user types, from 300,000 product names. What decides how long each keystroke takes with a trie?', opts: ['The number of products', 'The length of what has been typed', 'The length of the longest product name', 'The number of users'], a: 1, why: 'A trie walks one node per typed letter. The size of the dictionary does not enter into it.' },
    { id: 'q8', q: 'Records arrive saying "A and B are the same customer". You must answer "are X and Y the same customer?" at any time. Which fits?', opts: ['Sort the records', 'Union-find', 'A Bloom filter', 'Binary search'], a: 1, why: 'Union-find merges groups as links arrive and answers membership in near-constant time, without searching the links again.' },
    { id: 'q9', q: 'A Bloom filter says an item is "not present". How sure can you be?', opts: ['Completely', 'About 99%', 'It depends on the hash function', 'Not at all'], a: 0, why: 'It can give a false "yes" but never a false "no". That asymmetry is what makes it useful in front of an expensive lookup.' },
    { id: 'q10', q: 'An agent proposes "always pick the option that looks best right now" for a scheduling feature. What should you ask?', opts: ['Whether it is fast', 'Whether that rule has been proven optimal for this problem, or for a counterexample', 'Whether it uses recursion', 'Nothing; greedy is always fine'], a: 1, why: 'Greedy methods are correct only for problems where the rule is provably optimal. A plausible greedy rule can be quietly wrong.' });

  [['Trie', 'A tree of characters in which each path from the root spells a stored word. Lookup time depends on the word\'s length.', 'algorithms'],
    ['Union-find', 'A structure that tracks which items are in the same group and merges groups in near-constant time.', 'algorithms'],
    ['Topological sort', 'An ordering of tasks in which each comes after everything it depends on.', 'algorithms'],
    ['Minimum spanning tree', 'The cheapest set of links that connects every item in a network.', 'algorithms'],
    ['Greedy algorithm', 'A method that makes the locally best choice at each step and never revisits it.', 'algorithms'],
    ['Backtracking', 'Building a solution choice by choice and undoing the latest choice when a rule is broken.', 'algorithms'],
    ['Edit distance', 'The fewest single-character edits that turn one string into another.', 'algorithms'],
    ['Bloom filter', 'A compact structure that answers "possibly present" or "definitely absent".', 'algorithms'],
    ['Consistent hashing', 'A way of assigning keys to servers so that changing the set of servers moves few keys.', 'algorithms'],
    ['Merkle tree', 'A tree of hashes whose root summarises a whole dataset, so changes can be detected and located quickly.', 'algorithms'],
    ['Vector index', 'An index that finds the embeddings closest to a query without comparing against every one. Usually approximate.', 'algorithms']
  ].forEach(g => { if (!G.some(x => x[0].toLowerCase() === g[0].toLowerCase())) G.push(g); });
  G.sort((a, b) => a[0].toLowerCase().localeCompare(b[0].toLowerCase()));
})();
