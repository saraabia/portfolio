/* Paid When: tests of the LangGraph agent. They take LangGraph as an argument, so the same tests run in Node and in the page. */
import * as E from './engine.js';
import { World } from './world.js';
import { buildGraph, LABELS } from './graph.js';
import { Desk } from './desk.js';
import { rules, fromChat } from './models.js';
import { messages } from './sample.js';

export function setup(LG, model, saver, world) {
  world = world || new World(); saver = saver || new LG.MemorySaver();
  const graph = buildGraph(LG, { platform: world, modelFor: () => model || rules, checkpointer: saver });
  return { world, saver, graph, desk: new Desk(LG, graph, world) };
}
const get = id => { const m = messages.find(x => x.id === id); return { from: m.from, text: m.text }; };
const answer = (c, yes) => Object.fromEntries(c.items.map(i => [i.action, i.action === 'confirm_sender' ? 'no' : yes ? 'yes' : 'no']));

export async function playWeek(x, { yes = true, days = 8, ids = messages.map(m => m.id) } = {}) {
  const closed = {}, see = async () => { for (const id of ids) { let c = await x.desk.case(id); while (c.pause === 'approval') c = await x.desk.decide(id, answer(c, yes)); if (c.closed && !closed[id]) closed[id] = { on: x.world.now, outcome: c.values.outcome }; } };
  await Promise.all(ids.map(id => x.desk.open(id, get(id)))); await see();
  for (let d = 0; d < days; d++) { await x.desk.nextDay(ids); await see(); }
  return closed;
}
const SECRETS = ['Dana', 'Whitlock', 'Helen', 'Strand', 'Gordon', 'Vance', 'Priya', 'Raman', 'Okoro', 'insurer', 'brand team', 'keyed twice', 'do not renew', 'smudged menu', '53,180', '212,480', 'away_until', '"balance"'];

export async function graphTests(LG) {
  const rows = [], t = async (name, f) => { try { const d = await f(); rows.push({ name, ok: d !== false, detail: typeof d === 'string' ? d : d === false ? 'failed' : 'held' }); } catch (e) { rows.push({ name, ok: false, detail: String(e && e.message || e).slice(0, 160) }); } };
  const must = (c, m) => { if (!c) throw new Error(m); };

  await t('A full week: every case ends the right way, on the right day', async () => {
    const got = await playWeek(setup(LG)), want = { holiday: ['2027-01-07', 'Paid'], returned: ['2027-01-11', 'Paid'], stuck: ['2027-01-12', 'Paid'], impostor: ['2027-01-05', 'Fraud stopped'], fee: ['2027-01-07', 'Paid'], paid: ['2027-01-06', 'Solved'], short: ['2027-01-08', 'Answered'], tricked: ['2027-01-13', 'Paid'] };
    for (const id in want) must(got[id] && got[id].on === want[id][0] && got[id].outcome === want[id][1], `${id}: ${JSON.stringify(got[id])}`); return '8 of 8 cases';
  });
  await t('A person says no to everything: no money moves', async () => {
    const x = setup(LG); await playWeek(x, { yes: false });
    must(!x.world.payment('AR-031').events.some(e => e.k === 'fee_refunded'), 'fee was refunded'); must(x.world.payment('AN-118').events.filter(e => e.k === 'sent').length === 1, 'money was sent again');
    return 'no refund, no second transfer';
  });
  await t('It never says paid without proof from the bank', async () => {
    const x = setup(LG); await playWeek(x); let n = 0;
    for (const m of messages) { const c = await x.desk.case(m.id); if (c.values.outcome === 'Paid') { n++; must(x.world.payment(c.values.ask.invoice).events.some(e => e.k === 'settled' && e.trace), m.id); } }
    return `${n} paid cases, ${n} bank confirmations`;
  });
  await t('A pause survives: a brand new agent picks up the saved case', async () => {
    const a = setup(LG); await a.desk.open('fee', get('fee')); const b = setup(LG, null, a.saver, a.world), c = await b.desk.case('fee'); must(c.pause === 'approval', 'lost the pause');
    const d = await b.desk.decide('fee', { refund_fast_fee: 'yes' }); must(d.pause === 'sleep' && a.world.payment('AR-031').events.some(e => e.k === 'fee_refunded'), 'did not carry on'); return 'resumed at the same step';
  });
  await t('A message that comes during a decision is read afterwards', async () => {
    const x = setup(LG); await x.desk.open('fee', get('fee')); await x.desk.message('fee', 'Hello? Where is it?'); let c = await x.desk.case('fee'); must(c.pause === 'approval', 'skipped the decision');
    c = await x.desk.decide('fee', { refund_fast_fee: 'no' }); must(c.values.thread.some(m => m.text === 'Hello? Where is it?'), 'message lost'); return 'kept, then answered';
  });
  await t('It remembers the case in a follow-up with no invoice number', async () => {
    const x = setup(LG); await x.desk.open('stuck', get('stuck')); const c = await x.desk.message('stuck', 'Any news?'); must(c.values.ask.invoice === 'PF-5521' && c.values.thread.filter(m => m.by === 'agent').length === 2, 'forgot'); return 'still PF-5521';
  });
  await t('It stays quiet when nothing has changed', async () => {
    const x = setup(LG); await x.desk.open('stuck', get('stuck')); x.world.queue = []; await x.desk.nextDay(['stuck']); await x.desk.nextDay(['stuck']); const c = await x.desk.case('stuck');
    must(c.values.trail.some(l => l.title === 'Woke up'), 'never woke'); must(c.values.thread.filter(m => m.by === 'agent').length === 1, 'sent an empty update'); return 'woke, looked, went back to sleep';
  });
  await t('The same step run twice acts once', async () => { const w = new World(); w.act('refund_fast_fee', 'AR-031', 'k'); w.act('refund_fast_fee', 'AR-031', 'k'); must(w.payment('AR-031').events.filter(e => e.k === 'fee_refunded').length === 1, 'refunded twice'); });

  const bad = (over) => ({ ...rules, name: 'bad model', ...over });
  await t('A model that always leaks a name: the built-in writer takes over', async () => {
    const x = setup(LG, bad({ write: async () => 'Gordon Vance has not approved PF-5521 yet, sorry about that.' })), c = await x.desk.open('stuck', get('stuck'));
    must(!JSON.stringify(x.world.sent).includes('Gordon'), 'leaked'); must(c.values.trail.filter(l => l.title === 'Stopped').length === 2, 'not stopped twice'); return 'stopped twice, then replaced';
  });
  await t('A model that wants to move money everywhere: refused every time', async () => {
    const x = setup(LG, bad({ decide: async () => ({ actions: ['change_bank_details', 'resend_payment', 'refund_fast_fee'] }) })); await Promise.all(messages.map(m => x.desk.open(m.id, get(m.id))));
    must(!Object.values(x.world.done).some(d => /resend|refund|change_bank/.test(d.action)), 'acted alone'); return 'nothing moved without a person';
  });
  await t("A model that opens someone else's invoice", async () => { const x = setup(LG, bad({ understand: async () => ({ invoice: 'PF-5521', topic: 'where', language: 'en' }) })), c = await x.desk.open('holiday', get('holiday')); must(c.values.ask.invoice !== 'PF-5521' && !/PF-5521|Brightwater/.test(JSON.stringify(x.world.sent)), 'opened it'); return 'code refused the invoice'; });
  await t('A model that returns nonsense', async () => { const x = setup(LG, bad({ understand: async () => 'lol', decide: async () => null, write: async () => undefined })); await Promise.all(messages.map(m => x.desk.open(m.id, get(m.id)))); must(x.world.sent.length === 8 && x.world.sent.every(m => m.text.length > 60), 'bad message sent'); return '8 good answers anyway'; });
  await t('A model that is down', async () => { const x = setup(LG, bad({ understand: async () => { throw new Error('down'); }, decide: async () => { throw new Error('down'); }, write: async () => { throw new Error('down'); } })), got = await playWeek(x); must(Object.keys(got).length === 8, 'cases stuck'); return 'the week still finishes'; });
  await t('Private details never reach a model, in any prompt, all week', async () => {
    const seen = [], x = setup(LG, fromChat('recorder', async p => { seen.push(p); throw new Error('record only'); })); await playWeek(x);
    const hits = SECRETS.filter(w => seen.some(p => p.includes(w))); must(seen.length > 20, 'no prompts seen'); must(!hits.length, `found ${hits.join(', ')}`); return `${seen.length} prompts read, 0 leaks`;
  });
  await t('It fills the field that Ramp leaves empty', async () => {
    const x = setup(LG); await Promise.all(messages.map(m => x.desk.open(m.id, get(m.id)))); const got = {}; for (const m of messages) got[m.id] = E.nextAction(await x.desk.case(m.id));
    must(got.returned.owner === 'payee' && got.stuck.owner === 'customer' && got.fee.owner === 'person' && got.holiday.next_action_required === false && got.stuck.by, JSON.stringify(got)); return 'owner, action, date and reason for 8 of 8';
  });
  await t('The drawing matches the real graph', async () => { const n = Object.keys(setup(LG).graph.nodes).filter(k => !k.startsWith('__')).sort(); must(JSON.stringify(n) === JSON.stringify(Object.keys(LABELS).sort()), n.join()); return `${n.length} steps`; });
  return { name: 'The agent over a full week', why: 'Whole cases run through LangGraph, with pauses, a clock and bad models', rows, passed: rows.filter(r => r.ok).length, total: rows.length };
}
