import assert from 'node:assert/strict';
import { matchIntent } from '../src/lib/intentMatcher.js';
import { toDigits } from '../src/lib/numberWords.js';
import { usableServerResult } from '../src/lib/serverResult.js';
import { demoAnswer } from '../src/lib/demoAnswers.js';
import { ALL_TASK_DEFINITIONS, TASK_DEFINITIONS, filterTasks } from '../src/components/TasksHub.jsx';
import { TASK_GUIDES } from '../src/components/TaskCopilot.jsx';

let failed = 0;
function check(name, fn) {
  try { fn(); } catch (e) { failed += 1; console.log(`FAIL  ${name}\n      ${e.message.split('\n')[0]}`); }
}

// [phrase, intent, contact, amount]  (amount null = the app must ask again)
const CASES = [
  ['Ramesh ko paanch sau rupaye bhejo', 'upi', 'Ramesh', 500],
  ['Priya ko do hazaar de do', 'upi', 'Priya', 2000],
  ['Teen sau rupaye Suresh ko bhejne hain', 'upi', 'Suresh', 300],
  ['Ek hazaar Raju ko', 'upi', 'Raju', 1000],
  ['Five hundred to Ramesh', 'upi', 'Ramesh', 500],
  ['Send 300 to Priya', 'upi', 'Priya', 300],
  ['Dus hazaar Ramesh ko bhejo', 'upi', 'Ramesh', 10000],
  ['Ramesh ko tin sau bhejo', 'upi', 'Ramesh', 300],
  ['Ramesh ko pachas rupaye de do', 'upi', 'Ramesh', 50],
  ['Ramesh ko sau rupaye bhej do', 'upi', 'Ramesh', 100],
  ['Ramesh ko 2 hazaar bhejo', 'upi', 'Ramesh', 2000],
  ['Ramesh ko 5 sau bhejo', 'upi', 'Ramesh', 500],
  ['Ramesh ko do sau pachas bhejo', 'upi', 'Ramesh', 250],
  ['Ramesh ko dhai sau bhejo', 'upi', 'Ramesh', 250],
  ['Ramesh ko paanch sau pachas rupaye bhejo', 'upi', 'Ramesh', 550],
  ['Ramesh ko ek hazaar paanch sau bhejo', 'upi', 'Ramesh', 1500],
  ['Ramesh ko ek hazaar aur paanch sau bhejo', 'upi', 'Ramesh', 1500],
  ['Ramesh ko ek baar paanch sau bhejo', 'upi', 'Ramesh', null], // two separate numbers: do not guess
  ['Ramesh ko 500 rupaye 2 baar bhejo', 'upi', 'Ramesh', null],  // two digit groups: do not guess
  ['Ramesh ko bhejo', 'upi', 'Ramesh', null],
  ['Ramesh ko message bhejo kal ana hai', 'whatsapp', 'Ramesh', null],
  ['Priya ko WhatsApp karo', 'whatsapp', 'Priya', null],
  ['YouTube pe bhajans lagao', 'youtube', null, null],
  ['Purani Hindi gaane sunao YouTube pe', 'youtube', null, null],
  ['Google pe aaj ka mausam dekho', 'search', null, null],
  ['Dam mein paani kitna hai', 'search', null, null],
  ['Search karo nearest hospital', 'search', null, null],
  ['Haan', 'confirm', null, null],
  ['Nahi', 'cancel', null, null],
  ['Ruko', 'cancel', null, null],
  ['Cancel karo', 'cancel', null, null],
  ['blabla xyzzy', 'unknown', null, null],
  ['Dawai yaad dilao teen baje', 'unknown', null, null], // reminders were removed from the website prototype
];
for (const [phrase, intent, contact, amount] of CASES) {
  check(phrase, () => {
    const r = matchIntent(phrase);
    assert.equal(r.intent, intent, `intent ${r.intent} != ${intent}`);
    if (intent === 'upi') {
      assert.equal(r.contact, contact, `contact ${r.contact} != ${contact}`);
      assert.equal(r.amount, amount, `amount ${r.amount} != ${amount}`);
    }
  });
}

check('does not treat object prototype words as numbers', () => assert.equal(toDigits('constructor valueof'), null));
check('ambiguous names are offered as a choice', () => assert.ok(matchIntent('Rakes ko 300 bhejo').contacts.length > 1));
check('server result: unavailable falls back', () => assert.equal(usableServerResult({ intent: 'unknown', source: 'unavailable', confidence: 0 }), false));
check('server result: low confidence falls back', () => assert.equal(usableServerResult({ intent: 'upi', confidence: 0.4 }), false));
check('server result: chat without reply falls back', () => assert.equal(usableServerResult({ intent: 'chat', reply: null, confidence: 0.9 }), false));
check('server result: good result is used', () => assert.equal(usableServerResult({ intent: 'upi', contact: 'Ramesh', amount: 500, confidence: 0.9, source: 'groq' }), true));
check('demo answer for dam is labelled demo', () => assert.match(demoAnswer('dam mein paani kitna hai'), /Demo data/));
check('no demo answer for unknown topics', () => assert.equal(demoAnswer('cricket score'), null));

const BANNED_PHRASES = [
  'live prices',
  'lowest-deal badges',
  'seat availability',
  'book tickets',
  '10-15 Min Delivery (MCP)',
  '10-15 Min Delivery',
  'cart khol diya hai',
  'Ctrl+V',
  'Pay 1000 to electricity bill',
];

check('frontend card text contains no banned phrases', () => {
  const hubJson = JSON.stringify(ALL_TASK_DEFINITIONS).toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    assert.ok(!hubJson.includes(phrase.toLowerCase()), `Card definitions contain banned phrase: ${phrase}`);
  }
});

check('frontend guide text contains no banned phrases', () => {
  const guideJson = JSON.stringify(TASK_GUIDES).toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    assert.ok(!guideJson.includes(phrase.toLowerCase()), `Guides contain banned phrase: ${phrase}`);
  }
});

check('VITE_ENABLE_EXTRA_TASKS filters shopping, grocery, and movie tasks', () => {
  const withExtra = filterTasks(ALL_TASK_DEFINITIONS, true);
  assert.equal(withExtra.length, 7);
  assert.ok(withExtra.some((t) => t.id === 'shopping'));
  assert.ok(withExtra.some((t) => t.id === 'grocery'));
  assert.ok(withExtra.some((t) => t.id === 'movie'));

  const withoutExtra = filterTasks(ALL_TASK_DEFINITIONS, false);
  assert.equal(withoutExtra.length, 4);
  assert.ok(!withoutExtra.some((t) => t.id === 'shopping'));
  assert.ok(!withoutExtra.some((t) => t.id === 'grocery'));
  assert.ok(!withoutExtra.some((t) => t.id === 'movie'));
  assert.ok(withoutExtra.some((t) => t.id === 'upi'));
  assert.ok(withoutExtra.some((t) => t.id === 'whatsapp'));
  assert.ok(withoutExtra.some((t) => t.id === 'youtube'));
  assert.ok(withoutExtra.some((t) => t.id === 'general'));
});

const total = CASES.length + 11;
console.log(failed ? `\n${failed} of ${total} checks FAILED` : `All ${total} checks passed`);
process.exit(failed ? 1 : 0);
