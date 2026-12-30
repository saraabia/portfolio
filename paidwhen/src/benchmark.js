/* Paid When: the same payments, with and without the agent.
   People and banks take exactly as long to respond in both. The agent gets no credit for making anyone faster.
   It can only win by noticing sooner, and by asking the right party without a round of messages.
   Every number in DEFAULTS is an assumption, not a measurement of Ramp. Days are business days. */
import * as E from './engine.js';
import { World } from './world.js';
import { NOW } from './sample.js';

export const DEFAULTS = {
  n: 2000, seed: 11,
  approval: 40, returned: 15, late: 15, asking: 30,   // what goes wrong, out of 100 cases
  notice: 2.5,        // average days until the payee writes in
  reply: 1.5,         // average days until a person at the customer reads and acts
  nudge: 1.5,         // average days until an approver acts once reminded
  alone: 10,          // chance in 100 that an approver acts on any day without a reminder
  fix: 1.5,           // average days until the payee corrects bank details
  trace: 2,           // average days until a trace gets the money moving again
  chase: 3,           // the payee writes again after this many days without a result
  handoff: 10,        // cases in 100 that the agent gives to a person
  minMessage: 8, minTicket: 15, minDecision: 2, cost: 40, run: .05, volume: 1000
};
export const LABELS = { approval: 'Stuck waiting for approval', returned: 'Sent back by the bank', late: 'Late in transit', asking: 'On time, but the payee is worried' };
const TRANSIT = 3;

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// A whole number of days around an average: 0 up to twice the average, evenly.
const around = (mean, u) => { const x = u * (2 * mean + 1) - .5; return Math.max(0, Math.round(x)); };

/* One set of people and events per case, drawn once and used in both arms. */
export function draw(p) {
  const r = rng(p.seed), kinds = ['approval', 'returned', 'late', 'asking'], total = kinds.reduce((s, k) => s + p[k], 0) || 1, out = [];
  for (let i = 0; i < p.n; i++) {
    let u = r() * total, kind = kinds[3]; for (const k of kinds) { if (u < p[k]) { kind = k; break; } u -= p[k]; }
    const u1 = r(), u2 = r(), u3 = r(), u4 = r(), u5 = r(), u6 = r(), u7 = r(), q = Math.min(.95, p.alone / 100);
    out.push({ i, kind, notice: around(p.notice, u1), reply: around(p.reply, u2), nudge: around(p.nudge, u3), alone: q > 0 ? Math.floor(Math.log(1 - u4) / Math.log(1 - q)) + 1 : 999, fix: around(p.fix, u5), trace: Math.max(1, around(p.trace, u6)), handoff: u7 * 100 < p.handoff });
  }
  return out;
}

/* Day 0 is the day something is wrong, or the day a worried payee writes. */
function today(c, p) {
  let solved, tickets = 0, messages, decisions = 0;
  if (c.kind === 'approval') solved = Math.min(c.alone, c.notice + c.reply + c.nudge) + TRANSIT;
  if (c.kind === 'returned') { solved = c.fix + c.reply + TRANSIT; decisions = 1; }      // Ramp already emails payees about some of these; assume it always does, on day 0
  if (c.kind === 'late') { solved = c.notice + c.reply + c.trace; tickets = 1; }          // only the customer can ask Ramp to look
  if (c.kind === 'asking') return { solved: c.reply, messages: 1, tickets: 0, decisions: 0 };
  const first = c.kind === 'returned' ? c.fix + p.chase : c.notice;
  messages = first >= solved ? 0 : 1 + Math.floor((solved - 1 - first) / p.chase);
  return { solved, messages, tickets, decisions };
}
function agent(c, p) {
  if (c.handoff) { const t = today({ ...c, notice: 0 }, p); return { ...t, messages: Math.max(1, t.messages), handed: true }; }   // a person starts on day 0 and works as today
  if (c.kind === 'approval') return { solved: Math.min(c.alone, c.nudge) + TRANSIT, messages: 0, tickets: 0, decisions: 0 };
  if (c.kind === 'returned') return { solved: c.fix + c.reply + TRANSIT, messages: 0, tickets: 0, decisions: 1 };
  if (c.kind === 'late') return { solved: c.trace, messages: 0, tickets: 0, decisions: 0 };
  return { solved: 0, messages: 0, tickets: 0, decisions: 0 };
}

const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0, pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)] : 0; };
export function benchmark(over) {
  const p = { ...DEFAULTS, ...over }, cases = draw(p).map(c => ({ ...c, today: today(c, p), agent: agent(c, p) })), stuck = cases.filter(c => c.kind !== 'asking');
  const sum = (arm, list) => { const d = list.map(c => c[arm].solved); return { mean: mean(d), median: pct(d, .5), p90: pct(d, .9), messages: mean(list.map(c => c[arm].messages)), tickets: mean(list.map(c => c[arm].tickets)), decisions: mean(list.map(c => c[arm].decisions)) }; };
  const arms = { today: sum('today', cases), agent: sum('agent', cases) }, hours = a => (a.messages * p.minMessage + a.tickets * p.minTicket + a.decisions * p.minDecision) / 60 * p.volume;
  const kinds = Object.keys(LABELS).map(k => { const l = cases.filter(c => c.kind === k); return { kind: k, label: LABELS[k], n: l.length, today: sum('today', l), agent: sum('agent', l) }; }).filter(k => k.n);
  const money = { today: sum('today', stuck), agent: sum('agent', stuck) };
  const impact = { days: money.today.mean - money.agent.mean, messages: (arms.today.messages - arms.agent.messages) * p.volume, tickets: (arms.today.tickets - arms.agent.tickets) * p.volume, hoursToday: hours(arms.today), hoursAgent: hours(arms.agent) };
  impact.hours = impact.hoursToday - impact.hoursAgent; impact.dollars = impact.hours * p.cost; impact.running = p.run * p.volume; impact.net = impact.dollars - impact.running;
  // How much the gain depends on luck: the same sum on 200 reshuffled copies of the cases.
  const r = rng(p.seed + 1), gain = stuck.map(c => c.today.solved - c.agent.solved), boot = Array.from({ length: 200 }, () => { let s = 0; for (let i = 0; i < gain.length; i++) s += gain[Math.floor(r() * gain.length)]; return s / (gain.length || 1); });
  impact.range = [pct(boot, .025), pct(boot, .975)]; impact.worse = stuck.filter(c => c.agent.solved > c.today.solved).length;
  // Share of stuck payments solved by the end of each day.
  const last = Math.min(30, Math.max(6, pct(stuck.map(c => c.today.solved), .99))), curve = arm => Array.from({ length: last + 1 }, (_, d) => stuck.filter(c => c[arm].solved <= d).length / (stuck.length || 1));
  return { p, cases, arms, money, kinds, impact, stuck: stuck.length, curve: { today: curve('today'), agent: curve('agent') } };
}
/* Move one assumption at a time from low to high and see what happens to the days saved. */
export const SWEEP = [['notice', 'Days until the payee writes in', 0, 5], ['reply', 'Days until the customer replies', 0, 4], ['alone', 'Approvers who act without a reminder, per day', 0, 40], ['nudge', 'Days until a reminded approver acts', 0, 4], ['trace', 'Days for a trace', 1, 5], ['handoff', 'Cases the agent hands to a person', 0, 50], ['fix', 'Days until the payee fixes details', 0, 4]];
export function sensitivity(over) { const n = 1200; return SWEEP.map(([key, label, lo, hi]) => ({ key, label, lo, hi, low: benchmark({ ...over, n, [key]: lo }).impact.days, high: benchmark({ ...over, n, [key]: hi }).impact.days })).sort((a, b) => Math.abs(b.high - b.low) - Math.abs(a.high - a.low)); }

/* ---------- The real agent, on the same draws ---------- */
const PAYEE = { name: 'Bench Payee', person: 'Bench Payee', emails: ['pay@benchpayee.example'] };
const START = { approval: [{ on: '2026-12-14', k: 'accepted' }, { on: '2026-12-15', k: 'approval_requested' }], returned: [{ on: '2026-12-14', k: 'accepted' }, { on: '2026-12-28', k: 'sent', rail: 'ach' }, { on: NOW, k: 'returned', code: 'R04' }], late: [{ on: '2026-12-14', k: 'accepted' }, { on: '2026-12-24', k: 'sent', rail: 'ach' }], asking: [{ on: '2026-12-14', k: 'accepted' }, { on: '2027-01-04', k: 'sent', rail: 'ach' }] };
const TOUCH = { remind_payer: (w, c) => w.at(c.nudge, () => { if (!w.has('approved')) { w.ev({ k: 'approved' }); w.ev({ k: 'sent', rail: 'ach' }); } }), send_details_link: (w, c) => w.at(c.fix, () => w.ev({ k: 'details_confirmed' })), resend_payment: w => w.ev({ k: 'sent', rail: 'ach' }), open_trace: (w, c) => { w.ev({ k: 'trace_opened' }); w.at(c.trace, () => w.ev({ k: 'settled', trace: '999900010009999' })); } };
class BenchWorld extends World {
  constructor(c) { super({ now: NOW, payees: [PAYEE], payments: [{ id: 'BP-1000', payee: PAYEE.name, payer: 'Bench Customer', amount: 100000, due: '2026-12-31', rail: 'ach', private: {}, events: START[c.kind].map(e => ({ ...e })) }], queue: [], done: {}, sent: [], people: [], cases: [] }); this.c = c; this.day = 0; this.todo = []; if (c.kind === 'approval') this.at(c.alone, () => { if (!this.has('approved')) { this.ev({ k: 'approved' }); this.ev({ k: 'sent', rail: 'ach' }); } }); }
  get bill() { return this.payments[0]; } has(k) { return this.bill.events.some(e => e.k === k); } ev(e) { this.bill.events.push({ on: this.now, ...e }); if (e.k === 'sent') this.at(TRANSIT, () => this.ev({ k: 'settled', trace: '999900010008888' })); if (e.k === 'settled' && this.solved == null) this.solved = this.day; this.news.push({ invoice: 'BP-1000', event: e.k }); }
  at(d, f) { this.todo.push([this.day + d, f]); } news = [];
  // Whatever is due today happens now, including things that take zero days.
  settle() { let n = 0; for (let i = 0; i < this.todo.length; i++) if (this.todo[i] && this.todo[i][0] <= this.day) { const f = this.todo[i][1]; this.todo[i] = null; f(); n++; } return n; }
  act(a, id, key) { if (this.done[key]) return { repeated: true }; this.done[key] = { on: this.now, action: a }; if (TOUCH[a]) TOUCH[a](this, this.c); return { repeated: false }; }
  nextDay() { this.now = E.addBiz(this.now, 1); this.day++; this.settle(); const n = this.news; this.news = []; return n; }
}
/* Runs whole cases through the LangGraph agent and returns the day each one was solved. */
export async function runAgent(LG, { buildGraph, Desk, rules }, cases) {
  const out = [];
  for (const c of cases) {
    const w = new BenchWorld(c), d = new Desk(LG, buildGraph(LG, { platform: w, modelFor: () => rules, checkpointer: new LG.MemorySaver() }), w); let asked = null, answered = null, decisions = 0;
    let s = c.kind === 'asking' ? await d.open('b', { from: { name: PAYEE.person, email: PAYEE.emails[0] }, text: 'Where is my money for BP-1000?' }) : await d.watch('b', 'BP-1000');
    for (let guard = 0; guard < 80; guard++) {
      if (answered == null && s.values.thread.some(m => m.by === 'agent')) answered = w.day;
      if (s.pause === 'approval') { if (asked == null) asked = w.day; if (w.day - asked >= c.reply) { decisions++; asked = null; s = await d.decide('b', Object.fromEntries(s.items.map(i => [i.action, 'yes']))); continue; } }
      if (w.settle()) { const n = w.news; w.news = []; if (s.pause === 'sleep') { s = await d.resume('b', { type: 'event', event: n[n.length - 1].event }); continue; } }
      if (c.kind === 'asking' ? answered != null : w.solved != null) break;
      await d.nextDay(['b']); s = await d.case('b');
    }
    out.push({ i: c.i, kind: c.kind, solved: c.kind === 'asking' ? answered : w.solved, messages: s.values.thread.filter(m => m.by === 'agent').length, decisions });
  }
  return out;
}

/* The growth idea is a separate question with its own test. This says how many people each group needs:
   two-sided 5% error, 80% power. from and to are percentages of payees who open an account. */
export function groupSize(from, to) { const a = from / 100, b = to / 100, d = b - a; return d ? Math.ceil((1.959964 + .841621) ** 2 * (a * (1 - a) + b * (1 - b)) / (d * d)) : Infinity; }
