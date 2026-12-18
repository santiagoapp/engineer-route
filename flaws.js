// "Review the agent's work" exercises, keyed "stopId/lessonId".
// code: array of lines. bad: { lineNumber (1-based): explanation }. The learner clicks lines to find every flaw.
(function () {
  const F = {};

  F['foundations/memory'] = {
    ask: 'You asked an agent for a helper that collects tags for a blog post. It passes the one test it wrote.',
    code: [
      'def add_tag(tag, tags=[]):',
      '    tags.append(tag)',
      '    return tags',
      '',
      'first = add_tag("python")',
      'second = add_tag("testing")',
      'print(second)'
    ],
    bad: { 1: 'The default list is created once, when the function is defined, and shared by every call. second is ["python", "testing"]. This is aliasing: use tags=None and create a new list inside.' },
    takeaway: 'Generated code often passes a single-call test and fails on the second call. Ask what state survives between calls.'
  };

  F['foundations/tests1'] = {
    ask: 'An agent added a test for your discount logic. Coverage went up. Does the test protect you?',
    code: [
      'def test_total_applies_discount():',
      '    cart = Cart(items_cents=[1000, 2000], discount_percent=10)',
      '    expected = cart.total()',
      '    assert cart.total() == expected'
    ],
    bad: { 3: 'The expected value is computed by the code under test, so the assertion compares the function with itself. It passes whatever total() returns. The expected value must come from the specification: 2700.' },
    also: { 4: 3 },
    takeaway: 'A test that can\'t fail is worse than no test, because it looks like safety. Ask of every generated test: what bug would make this fail?'
  };

  F['algorithms/bigo'] = {
    ask: 'The agent wrote this filter. It works on your sample of 200 users. Production has a million users and 100,000 banned ids, both as lists.',
    code: [
      'def active_users(users, banned_ids):',
      '    result = []',
      '    for user in users:',
      '        if user.id not in banned_ids:',
      '            result.append(user)',
      '    return result'
    ],
    bad: { 4: 'Membership in a list scans the list: up to 100,000 comparisons, a million times. That is 100 billion steps. Convert banned_ids to a set once before the loop and each check becomes constant time.' },
    takeaway: 'The hidden loop inside "in", "indexOf", "includes" or "find" is the most common performance bug in generated code.'
  };

  F['algorithms/search'] = {
    ask: 'A binary search from an agent. It returned the right index for the three values you tried.',
    code: [
      'def find(a, x):',
      '    lo, hi = 0, len(a) - 1',
      '    while lo < hi:',
      '        mid = (lo + hi) // 2',
      '        if a[mid] == x:',
      '            return mid',
      '        if a[mid] < x:',
      '            lo = mid + 1',
      '        else:',
      '            hi = mid - 1',
      '    return -1'
    ],
    bad: { 3: 'With an inclusive upper bound the loop must run while lo <= hi. As written it stops when one candidate is left, without checking it: find([5], 5) returns -1, and so does any search that narrows to the last element.' },
    takeaway: 'Test the boundaries first: empty list, one element, first, last, absent. Off-by-one errors live there.'
  };

  F['building/api'] = {
    ask: 'An agent implemented "get a user profile". Profiles are private: a user may only see their own. The endpoint requires login and returns 404 for unknown ids. Find two problems.',
    code: [
      "app.get('/api/users/:id', requireLogin, async (req, res) => {",
      '  const user = await db.users.findById(req.params.id)',
      "  if (!user) return res.status(404).end()",
      '  res.json(user)',
      '})'
    ],
    bad: {
      2: 'Any logged-in user can fetch any other user by changing the id. Nothing compares req.params.id with the caller. Authentication is present; authorisation is missing.',
      4: 'The whole database row is serialised, including the password hash, email verification tokens and anything added to the table later. Return an explicit list of fields.'
    },
    takeaway: 'Agents implement the happy path of the request you described. The rules about who may see what are in your head until you write them into the spec and the tests.'
  };

  F['building/data'] = {
    ask: 'A money transfer between two accounts, written by an agent. The unit test passes. Find three things that go wrong with hostile input, under load, or on failure.',
    code: [
      'async function transfer(fromId, toId, amount) {',
      '  const from = await db.accounts.get(fromId)',
      "  if (from.balance < amount) throw new Error('insufficient funds')",
      '  await db.accounts.update(fromId, { balance: from.balance - amount })',
      '  const to = await db.accounts.get(toId)',
      '  await db.accounts.update(toId, { balance: to.balance + amount })',
      '}'
    ],
    also: { 2: 4, 5: 4 },
    bad: {
      3: 'Nothing checks that amount is positive. A transfer of -500 passes the balance test and moves money the other way, out of the recipient\'s account.',
      4: 'Read, then write, with no transaction or lock. Two transfers running at once both read the same balance and one update overwrites the other: a lost update. Money is created or destroyed.',
      6: 'If the process crashes or this call fails, the money has already left the first account and never arrives. Both updates must be one transaction that commits or rolls back together.'
    },
    takeaway: 'Single-user tests can\'t see concurrency or partial failure. Ask of any multi-step write: what if two run at once, and what if it stops halfway?'
  };

  F['architecture/failure'] = {
    ask: 'The payment provider is flaky, so you asked an agent to "make charging more reliable". Find two problems.',
    code: [
      'async function charge(order) {',
      '  for (let attempt = 0; attempt < 5; attempt++) {',
      '    try {',
      "      return await http.post('/charges', { amount: order.total })",
      '    } catch (err) {',
      '      // try again',
      '    }',
      '  }',
      "  throw new Error('charge failed')",
      '}'
    ],
    also: { 2: 6, 5: 6 },
    bad: {
      4: 'No idempotency key and no timeout. If the provider charged the card but the response was lost, the retry charges again: up to five charges for one order.',
      6: 'Immediate retries with no backoff or jitter, on every kind of error. During an outage every client hammers the provider at once, and errors that will never succeed (a declined card) are retried too.'
    },
    takeaway: '"More reliable" was read as "retry". Reliability for anything that changes state starts with making the operation safe to repeat.'
  };

  F['quality/testing'] = {
    ask: 'An agent wrote this test for your signup flow. It is green. What does it prove?',
    code: [
      "test('signup sends a welcome email', async () => {",
      '  const sendEmail = jest.fn().mockResolvedValue({ ok: true })',
      '  const signup = jest.fn().mockImplementation(() => sendEmail())',
      "  await signup('ana@example.com')",
      '  expect(sendEmail).toHaveBeenCalled()',
      '})'
    ],
    bad: { 3: 'signup itself is a mock. The real signup function is never imported or called, so the test only proves that a mock calls a mock. Delete the real feature and this stays green.' },
    takeaway: 'Mock the edges (email provider, payment API), never the thing under test. A quick check: break the real code on purpose and see whether the test notices.'
  };

  F['security/input'] = {
    ask: 'You asked for a "link preview" endpoint that fetches a page so the app can show its title. Find two problems.',
    code: [
      "app.get('/preview', requireLogin, async (req, res) => {",
      '  const response = await fetch(req.query.url)',
      '  const html = await response.text()',
      '  res.send(html)',
      '})'
    ],
    bad: {
      2: 'Server-side request forgery. The server will fetch any address the user supplies, including internal ones such as the cloud metadata service or an admin panel on the private network, and hand back the result.',
      4: 'Someone else\'s HTML is served from your own origin, so any script in it runs with your users\' sessions: reflected cross-site scripting. Extract the title and return it as data.'
    },
    takeaway: 'Any feature that makes your server fetch a user-supplied address needs an allow-list of destinations. Agents rarely add one unasked.'
  };

  F['security/aicode'] = {
    ask: 'A login function generated in one shot. It works. Find the three security problems.',
    code: [
      'async function login(email, password) {',
      "  logger.info('login attempt', { email, password })",
      '  const user = await db.users.findOne({ email })',
      '  if (!user || user.passwordHash !== md5(password)) return null',
      "  return jwt.sign({ id: user.id }, 'my-secret-key')",
      '}'
    ],
    bad: {
      2: 'The plain-text password is written to the logs, where it is kept, shipped to a vendor and readable by anyone with log access.',
      4: 'MD5 is fast and unsalted, so leaked hashes are cracked in bulk. Passwords need a slow, salted algorithm such as Argon2 or bcrypt, compared by the library.',
      5: 'The signing secret is hard-coded in source, so everyone with repository access can forge a token for any user. The token also never expires.'
    },
    takeaway: 'Models reproduce the most common patterns in their training data, and a great deal of old tutorial code is insecure. Working is not the same as safe.'
  };

  F['security/supply'] = {
    ask: 'An agent set up CI for your open-source project so that pull requests from forks are tested. Find three problems.',
    code: [
      'on: pull_request_target',
      'jobs:',
      '  test:',
      '    runs-on: ubuntu-latest',
      '    steps:',
      '      - uses: actions/checkout@v4',
      '        with: { ref: "${{ github.event.pull_request.head.sha }}" }',
      '      - uses: handy-dev/setup-tools@main',
      '      - run: npm install && npm test',
      '        env: { NPM_TOKEN: "${{ secrets.NPM_TOKEN }}" }'
    ],
    also: { 6: 8, 7: 1, 10: 9 },
    bad: {
      1: 'pull_request_target runs with the base repository\'s secrets, and line 7 checks out the stranger\'s code. Together they let any fork run its own code with your publish token.',
      8: 'A third-party action pinned to a moving branch. Whoever controls that repository, or steals its maintainer\'s account, changes what runs in your pipeline. Pin to a full commit hash. The same goes for the official action on line 6.',
      9: 'npm install can change the lockfile and runs every dependency\'s install script, with the secret in the environment. Use npm ci, and never expose a publish token to a test job.'
    },
    takeaway: 'This exact combination has been used in real supply chain attacks. CI configuration is code that holds your keys: review it line by line.'
  };

  F['ai/aisec'] = {
    ask: 'A support bot that answers customers and can look things up. The agent that built it says it is "safe by instruction". Find three problems.',
    code: [
      'const tools = [',
      "  { name: 'run_sql', description: 'Run SQL on the production database',",
      '    execute: (query) => prod.query(query) },',
      "  { name: 'fetch_url', description: 'Fetch any web page',",
      '    execute: (url) => fetch(url).then(r => r.text()) },',
      ']',
      "const system = 'You are a support bot. Never reveal other customers data. Never delete anything.'",
      'const reply = await agent({ system, tools, input: customerMessage })'
    ],
    also: { 3: 2, 5: 4 },
    bad: {
      2: 'Excessive agency: unrestricted SQL, read and write, across every customer. The tool should expose a few narrow, read-only queries scoped to the customer in the session.',
      4: 'An open fetch is both exposure to untrusted content (a page can carry instructions) and a way to send data out (put the stolen data in the URL). With the database tool, that completes the lethal trifecta.',
      7: 'A sentence in the prompt is being used as the security boundary. A customer message or a fetched page can talk the model out of it. Restrictions must be enforced in the tools.'
    },
    takeaway: 'Design agent tools the way you design an API for an untrusted client, because the model can be turned into one.'
  };

  F['ai/evals'] = {
    ask: 'An agent built an "eval" for your summariser. The dashboard shows 8.4 out of 10. Find two reasons not to trust it.',
    code: [
      'for (const doc of testDocs) {',
      '  const summary = await summarise(doc)',
      "  const score = await llm('Rate this summary from 1 to 10: ' + summary)",
      '  total += Number(score)',
      '}',
      "console.log('quality', total / testDocs.length)"
    ],
    bad: {
      3: 'The judge never sees the source document, so it can only rate fluency. A confident summary of things the document never said scores well. The 1 to 10 scale is also undefined, and nobody checked the judge against human labels.',
      6: 'One average hides everything useful. You can\'t tell which kinds of failure occur or whether a change fixed one and caused another. Report pass rates per failure type.'
    },
    takeaway: 'An eval is only as good as its link to failures you have seen with your own eyes. Read the outputs before you automate the judging.'
  };

  F['product/measure'] = {
    ask: 'You asked for "a chart that shows whether the product is working". The agent produced this and the line goes up every week.',
    code: [
      'SELECT week,',
      '       SUM(COUNT(DISTINCT user_id)) OVER (ORDER BY week) AS total_users',
      'FROM signups',
      'GROUP BY week',
      'ORDER BY week'
    ],
    bad: {
      2: 'A cumulative total can only go up, even if nobody ever comes back. It answers "have people ever signed up" and says nothing about whether the product works.',
      3: 'It reads only the signups table. Whether the product works is a question about what people do after signing up: activation and retention by cohort, from the events table.'
    },
    takeaway: 'An agent will give you the chart you asked for. Deciding which chart could prove you wrong is your job.'
  };

  F['building/concurrency'] = {
    ask: 'An agent wrote "claim a coupon". Each coupon may be claimed once. It passes its test. Find what breaks when two people click at the same moment.',
    code: [
      'async function claimCoupon(userId, code) {',
      '  const coupon = await db.coupons.findOne({ code })',
      "  if (!coupon || coupon.claimedBy) throw new Error('not available')",
      '  await db.coupons.update({ code }, { claimedBy: userId })',
      '  return coupon',
      '}'
    ],
    also: { 3: 4 },
    bad: { 4: 'Check on line 3, write on line 4, with a gap between them. Two requests both see an unclaimed coupon and both write. The second silently overwrites the first, and both users are told they won. Make it one atomic update: set claimedBy where code matches AND claimedBy is empty, then check that exactly one row changed.' },
    takeaway: 'Check-then-act is the most common race in generated code. The fix is to let the database check and write in a single step.'
  };

  F['quality/gaming'] = {
    ask: 'You asked an agent to "get the build green". This is its diff: lines starting with + were added, lines starting with - were removed. Find three shortcuts.',
    code: [
      '  def test_invoice_total_includes_tax():',
      '      invoice = make_invoice(net=10000, tax_rate=21)',
      '-     assert invoice.total == 12100',
      '+     assert invoice.total > 0',
      '',
      '+ @pytest.mark.skip(reason="flaky")',
      '  def test_refund_restores_stock():',
      '',
      '  def send_receipt(order):',
      '+     try:',
      '          mailer.send(order.email, render(order))',
      '+     except Exception:',
      '+         pass'
    ],
    also: { 3: 4, 10: 12, 13: 12 },
    bad: {
      4: 'The assertion was weakened from an exact amount to "greater than zero". The test still runs and still passes, and it now protects nothing.',
      6: 'A failing test was marked as skipped and labelled flaky, with no evidence that it is. The bug it was reporting is still there.',
      12: 'A new catch-all that swallows every error from sending the receipt. The failure disappears from the build and from production logs, and customers silently stop getting receipts.'
    },
    takeaway: 'None of these changed the behaviour you asked about. Read changes to tests and error handling first, and protect test files with a rule the agent can\'t edit around.'
  };

  F['building/frontend'] = {
    ask: 'A generated sign-up form. It looks right in the browser. Find three things a real user or attacker would trip over.',
    code: [
      '<form onsubmit="save(event)">',
      '  <input type="text" placeholder="Email">',
      '  <div class="btn" onclick="save(event)">Create account</div>',
      '</form>',
      '<script>',
      '  async function save(e) {',
      '    e.preventDefault()',
      "    if (!email.value.includes('@')) return showError('Invalid email')",
      "    await fetch('/api/signup', { method: 'POST', body: JSON.stringify({ email: email.value }) })",
      "    location.href = '/welcome'",
      '  }',
      '</script>'
    ],
    also: { 8: 9 },
    bad: {
      2: 'No label, only a placeholder, which vanishes on typing and is not reliably announced by screen readers. It should be type="email" with a visible label tied to it.',
      3: 'A div dressed as a button. It can\'t be reached or pressed with the keyboard and is invisible to assistive technology. Use a real button element.',
      9: 'The only validation is in the browser, and the response is never checked. If the server rejects the email or is down, the user is sent to the welcome page anyway. Validate on the server and handle the failure.'
    },
    takeaway: 'Generated interfaces tend to ship the ideal path for a mouse user. Try the keyboard, a failed request and a screen reader before you call it done.'
  };

  window.PATH_FLAWS = F;
})();
