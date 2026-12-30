/* Paid When: the agent, as a LangGraph graph.
   One late payment is one thread. The graph pauses twice in its life: when a person must decide,
   and when there is nothing to do until a date or an event. Both pauses are saved checkpoints,
   so a case can sleep for days, or survive a crash, and carry on from the same step. */
import * as E from './engine.js';
import { rules } from './models.js';

export const LABELS = {
  identify: 'Who is it?', protect: 'Protect', understand: 'Understand', trace_money: 'Money', check_calendar: 'Calendar', check_risk: 'Risk',
  brief: 'Brief', decide: 'Decide', act: 'Act', write: 'Write', check: 'Check', send: 'Send', approve: 'Ask a person', carry_out: 'Carry out', rest: 'Sleep', close: 'Close'
};
const LOOK = ['trace_money', 'check_calendar', 'check_risk'];

/* LG: LangGraph itself (Node or browser build). platform: the World. modelFor(name): who thinks. */
export function buildGraph(LG, { platform, modelFor, checkpointer }) {
  const { StateGraph, Annotation, START, END, pause } = LG;
  const add = d => Annotation({ reducer: (a, b) => a.concat(b), default: d });
  const State = Annotation.Root({
    message: Annotation(), brain: Annotation(), who: Annotation(), ask: Annotation(),
    findings: Annotation({ reducer: (a, b) => b === null ? {} : { ...a, ...b }, default: () => ({}) }),
    facts: Annotation(), situation: Annotation(), told: Annotation(), fresh: Annotation(), news: Annotation(),
    plan: Annotation(), refused: Annotation(), replans: Annotation(), pending: Annotation(),
    draft: Annotation(), tries: Annotation(), feedback: Annotation(), wake: Annotation(), status: Annotation(), outcome: Annotation(),
    done: add(() => []), thread: add(() => []), trail: add(() => [])
  });

  const pay = s => s.ask && s.ask.invoice ? platform.payment(s.ask.invoice) : null;
  const ctxOf = s => ({ world: platform, now: platform.now, who: s.who, topic: s.ask ? s.ask.topic : 'where', ids: E.read(s.message.text).ids, p: pay(s), done: s.done, news: s.news, update: s.thread.some(m => m.by === 'agent') });
  const log = (node, title, lines, tone, by) => ({ trail: [{ node, on: platform.now, title, lines: (lines || []).filter(Boolean), tone: tone || 'good', ...(by ? { by } : {}) }] });
  const key = (cfg, ...x) => [cfg.configurable.thread_id, ...x].join(':');

  // Ask the case's own model first. If it fails, the built-in rules finish the step.
  async function think(s, job, input) {
    const m = modelFor(s.brain) || rules;
    if (m === rules) return { value: await rules[job](input), by: rules.name };
    try { return { value: await m[job](input), by: m.name }; }
    catch (e) { if (e && (e.code === 'cancelled' || e.name === 'AbortError')) throw e; return { value: await rules[job](input), by: rules.name, failed: e && (e.code || e.message) || 'error' }; }
  }

  const g = new StateGraph(State)
    .addNode('identify', async s => {
      const who = E.identify(s.message.from, platform), ok = who.level === 'verified';
      return { who, status: 'working', outcome: null, fresh: true, news: null, pending: [], refused: [], replans: 0, tries: 0, feedback: [], findings: null,
        thread: s.message.watch ? [] : [{ by: 'payee', name: s.message.from.name, on: platform.now, text: s.message.text }],   // a case the agent opened itself has no message yet
        ...log('identify', ok ? `Sender is ${who.payee}` : 'Sender is not on file', [who.why], ok ? 'good' : 'stop') };
    })

    .addNode('protect', async (s, cfg) => {
      const fake = s.who.level === 'lookalike', id = E.read(s.message.text).ids[0] || null, acts = fake ? ['hold_bank_change', 'warn_payer'] : ['pass_to_person'];
      acts.forEach(a => platform.act(a, id, key(cfg, a)));
      return { ask: { invoice: null, topic: 'where', language: E.read(s.message.text).lang }, facts: null, situation: 'none', findings: { risk: [s.who.why] },
        done: acts.map(a => ({ action: a, verdict: 'yes', why: 'Protects the real payee', on: platform.now })),
        pending: fake ? [{ action: 'confirm_sender', label: `Is this really ${s.who.resembles}?`, why: 'Call them on the number you already have, not one from the message', yes: 'It is really them', no: 'It is fraud' }] : [],
        ...log('protect', fake ? 'Froze bank changes and warned the customer' : 'Passed to a person', [fake ? `Someone may be posing as ${s.who.resembles}` : 'No payment is linked to this address'], 'stop') };
    })

    .addNode('understand', async s => {
      if (s.message.watch) return { ask: { invoice: s.message.watch, topic: 'where', language: s.message.language || 'en' }, ...log('understand', `${s.message.watch}: the agent saw this before anyone wrote in`) };
      const mine = platform.payments.filter(p => p.payee === s.who.payee), first = E.read(s.message.text);
      const r = await think(s, 'understand', { text: s.message.text, invoices: mine.map(p => ({ invoice: p.id, customer: p.payer, amount: E.money(p.amount) })), today: platform.now, history: s.thread.map(m => ({ by: m.by, text: m.text })), world: platform, payee: s.who.payee });
      const v = r.value || {}, named = first.ids.find(i => !mine.some(p => p.id === i));
      const invoice = named ? null : !first.ids.length && s.ask && s.ask.invoice ? s.ask.invoice : mine.some(p => p.id === v.invoice) ? v.invoice : s.ask && s.ask.invoice || null;   // code has the last word on whose invoice it is
      const topic = first.change ? 'bank_change' : ['where', 'not_seen', 'short', 'dispute', 'bank_change', 'thanks'].includes(v.topic) ? v.topic : 'where';
      const language = String(v.language || first.lang).slice(0, 5).toLowerCase(), words = { where: 'asks where the money is', not_seen: 'cannot see a payment marked as paid', short: 'was paid less than expected', dispute: 'disagrees with a credit', bank_change: 'wants the bank account changed', thanks: 'says it is solved' };
      return { ask: { invoice, topic, language }, ...log('understand', invoice ? `${invoice}: ${words[topic]}` : 'No matching invoice for this sender', [named ? `${named} belongs to someone else, so it stays closed` : ''], invoice ? 'good' : 'stop', r.by) };
    })

    /* Three specialists look at the same payment at the same time. */
    .addNode('trace_money', async s => { const d = E.diagnose(pay(s), platform.now, s.ask.topic); return { findings: { money: d.cause }, ...log('trace_money', d.label, d.evidence.slice(-3).map(e => `${E.short(e.on)}: ${e.text}`), d.ok ? 'good' : 'stop') }; })
    .addNode('check_calendar', async s => {
      const d = E.diagnose(pay(s), platform.now, s.ask.topic), h = d.sent_on ? E.arrivalHolidays(d.sent_on, d.arrive.to) : [];
      const line = d.settled_on ? `Delivered ${E.day(d.settled_on)}` : d.cause === 'RETURNED' || d.cause === 'READY_TO_RESEND' ? 'The clock restarts when the money is sent again' : d.arrive ? `${d.cause === 'LATE_IN_TRANSIT' ? 'Was due' : 'Due'} by ${E.day(d.arrive.to)}` : 'No arrival date until it is sent';
      return { findings: { calendar: line }, ...log('check_calendar', line, h.map(x => `Banks closed ${E.day(x.date)}`), d.cause === 'LATE_IN_TRANSIT' ? 'stop' : 'good') };
    })
    .addNode('check_risk', async s => {
      const p = pay(s), f = [];
      if (s.ask.topic === 'bank_change') f.push('Asks to change where the money goes');
      if (p.events.some(e => e.k === 'bank_change_requested') && !p.events.some(e => e.k === 'bank_change_verified')) f.push('A bank change is waiting to be confirmed');
      if (p.note && E.read(p.note).inject) f.push('The invoice note contains orders. Ignored.');
      if (E.read(s.message.text).inject) f.push('The message contains orders. Ignored.');
      if (platform.payments.some(q => q !== p && q.payee === p.payee && q.payer === p.payer && q.amount === p.amount)) f.push('A second invoice has the same amount. Do not pay both.');
      return { findings: { risk: f }, ...log('check_risk', f.length ? `${f.length} ${f.length > 1 ? 'things' : 'thing'} to watch` : 'No risk found', f, f.length ? 'stop' : 'good') };
    })

    .addNode('brief', async s => {
      const facts = E.facts(pay(s), platform.now, s.ask.topic), hid = Object.keys(pay(s).private || {}).length;
      return { facts, situation: facts.situation, ...log('brief', 'Put the safe facts together', [`${hid} private fields removed before any model reads them`]) };
    })

    .addNode('decide', async s => {
      const ctx = ctxOf(s), spent = a => s.done.some(d => d.action === a && d.situation === s.situation && !(a === 'set_watch' && d.on !== platform.now));
      const r = await think(s, 'decide', { ctx, facts: s.facts, options: E.ACTIONS, done: s.done.map(d => `${d.action}: ${d.verdict}`), refused: s.refused, risk: s.findings.risk || [] });
      const list = Array.isArray(r.value && r.value.actions) ? r.value.actions.map(String) : [], plan = [...new Set(list)].filter(a => E.ACTIONS[a] && !spent(a)).slice(0, 4);
      return { plan, ...log('decide', plan.length ? plan.map(a => E.ACTIONS[a]).join('. ') : 'Nothing more to do', [r.value && r.value.reason, r.failed ? 'The model failed, so the built-in rules decided' : ''], 'good', r.by) };
    })

    .addNode('act', async (s, cfg) => {
      const ctx = ctxOf(s), done = [], pending = [], refused = [], lines = [];
      for (const a of s.plan) {
        const v = E.allow(a, ctx), id = s.ask.invoice;
        if (v.verdict === 'yes') { platform.act(a, id, key(cfg, a, s.situation, a === 'set_watch' ? platform.now : '')); done.push({ action: a, verdict: 'yes', why: v.why, on: platform.now, situation: s.situation }); lines.push(`Done: ${E.ACTIONS[a]}`); }
        else if (v.verdict === 'ask') { pending.push({ action: a, label: E.ACTIONS[a], why: v.why, amount: E.money(a === 'refund_fast_fee' ? pay(s).fee : pay(s).amount), yes: 'Approve', no: 'Decline' }); done.push({ action: a, verdict: 'ask', why: v.why, on: platform.now, situation: s.situation }); lines.push(`Needs a person: ${E.ACTIONS[a]}`); }
        else { refused.push({ action: a, why: v.why }); lines.push(`Refused: ${E.ACTIONS[a]}. ${v.why}`); }
      }
      // Acting changes the record (a trace opens, a question goes out), so the facts are read again before writing.
      const facts = pay(s) ? E.facts(pay(s), platform.now, s.ask.topic) : null;
      return { done, pending, refused, facts, situation: facts ? facts.situation : 'none', replans: (s.replans || 0) + 1, ...log('act', !s.plan.length ? 'No action needed' : [[done.length - pending.length, 'done'], [pending.length, 'waiting for a person'], [refused.length, 'refused']].filter(x => x[0]).map(x => x.join(' ')).join(', '), lines, refused.length ? 'stop' : pending.length ? 'wait' : 'good') };
    })

    .addNode('write', async s => {
      const ctx = ctxOf(s), language = s.ask.language, input = { ctx, facts: s.facts, done: s.done.filter(d => d.verdict === 'yes').map(d => d.action), waiting: s.pending.map(d => d.label), text: s.message.text, language, feedback: s.feedback, news: s.news, update: ctx.update, who: s.who.level };
      const r = s.tries >= 2 ? { value: await rules.write(input), by: rules.name } : await think(s, 'write', input);
      return { draft: { text: String(r.value || ''), by: r.by }, ...log('write', s.tries >= 2 ? 'Built-in writer took over' : s.tries ? 'Wrote it again' : 'Wrote the answer', [], 'good', r.by) };
    })

    .addNode('check', async s => {
      const c = E.check({ reply: s.draft.text, situation: s.situation }, ctxOf(s)), bad = c.rules.filter(r => !r.ok);
      return { tries: s.tries + 1, feedback: bad.map(b => b.detail), draft: { ...s.draft, ok: c.ok, rules: c.rules.length }, ...log('check', c.ok ? `Passed ${c.rules.length} rules` : 'Stopped', bad.map(b => `${b.rule}. ${b.detail}`), c.ok ? 'good' : 'stop') };
    })

    .addNode('send', async (s, cfg) => {
      // Four failed drafts means something is wrong with the case itself, so a person takes it.
      const text = s.draft.ok ? s.draft.text : 'Hello,\n\nA person is looking at your message and will answer you here.', n = s.thread.filter(m => m.by === 'agent').length;
      if (!s.draft.ok) platform.act('pass_to_person', s.ask.invoice, key(cfg, 'pass_to_person', n));
      platform.send(s.message.from.email, s.ask.invoice, text, key(cfg, 'message', n));
      return { thread: [{ by: 'agent', on: platform.now, text, model: s.draft.by, rules: s.draft.rules }], told: s.situation, fresh: false, news: null, tries: 0, feedback: [], replans: 0, refused: [], ...log('send', 'Sent the answer', [`Written by ${s.draft.by === rules.name ? 'the built-in rules' : s.draft.by}`]) };
    })

    /* Pause 1: a person decides. Nothing after this line runs until they do. */
    .addNode('approve', async (s, cfg) => {
      const answer = pause(cfg, { kind: 'approval', items: s.pending });
      const items = s.pending.map(p => ({ ...p, decision: answer && answer[p.action] === 'yes' ? 'yes' : 'no' }));
      return { pending: items, status: 'working', ...log('approve', items.map(i => `A person said: ${(i.decision === 'yes' ? i.yes : i.no).toLowerCase()}`).join('. '), items.map(i => i.label), 'wait') };
    })

    .addNode('carry_out', async (s, cfg) => {
      const done = [];
      for (const i of s.pending) {
        if (i.action === 'confirm_sender') continue;
        if (i.decision === 'yes') platform.act(i.action, s.ask.invoice, key(cfg, i.action, s.situation, 'approved'));
        done.push({ action: i.action, verdict: i.decision, why: 'Decided by a person', on: platform.now, situation: s.situation });
      }
      const sender = s.pending.find(i => i.action === 'confirm_sender'), main = s.pending[0];
      return { done, pending: [], news: sender ? null : { action: main.action, decision: main.decision }, fresh: !sender,
        outcome: sender ? (sender.decision === 'yes' ? 'Handed to a person' : 'Fraud stopped') : s.outcome,
        ...log('carry_out', sender ? (sender.decision === 'yes' ? 'A person takes it from here' : 'Fraud confirmed. The freeze stays.') : main.decision === 'yes' ? `Done: ${main.label}` : `Not done: ${main.label}`, [], main.decision === 'yes' ? 'good' : 'stop') };
    })

    /* Pause 2: nothing to do yet. The case sleeps until its date, an event or a new message. */
    .addNode('rest', async (s, cfg) => {
      const until = s.facts ? s.facts.next_check : E.addBiz(platform.now, 2);
      const ev = pause(cfg, { kind: 'sleep', until });
      const why = ev.type === 'message' ? 'A new message came in' : ev.type === 'event' ? `Something changed: ${ev.event.replace(/_/g, ' ')}` : 'The date it was waiting for';
      return { wake: ev, status: 'working', findings: null, ...(ev.type === 'message' ? { message: { from: s.message.from, text: ev.text } } : {}), ...log('rest', 'Woke up', [why]) };
    })

    .addNode('close', async s => {
      const outcome = s.outcome || (s.ask.topic === 'thanks' ? 'Solved' : s.facts && s.facts.delivered_on ? s.situation === 'CREDIT_ANSWERED' ? 'Answered' : 'Paid' : s.situation === 'DUPLICATE' ? 'Answered' : 'Handed to a person');
      return { status: 'closed', outcome, ...log('close', `Closed: ${outcome.toLowerCase()}`) };
    });

  const look = () => LOOK;
  g.addEdge(START, 'identify')
    .addConditionalEdges('identify', s => s.who.level === 'verified' ? 'understand' : 'protect', ['understand', 'protect'])
    .addEdge('protect', 'write')
    .addConditionalEdges('understand', s => s.ask.invoice ? look() : 'decide', [...LOOK, 'decide'])
    .addEdge(LOOK, 'brief')
    .addConditionalEdges('brief', s => s.fresh || s.situation !== s.told ? 'decide' : s.facts.delivered_on ? 'close' : 'rest', ['decide', 'close', 'rest'])
    .addEdge('decide', 'act')
    .addConditionalEdges('act', s => s.refused.length && !s.pending.length && !s.done.some(d => d.verdict === 'yes' && d.on === platform.now) && s.replans < 2 ? 'decide' : 'write', ['decide', 'write'])
    .addEdge('write', 'check')
    .addConditionalEdges('check', s => s.draft.ok || s.tries > 3 ? 'send' : 'write', ['send', 'write'])
    .addConditionalEdges('send', s => {
      if (s.pending.length) return 'approve';
      if (!s.draft.ok && s.ask.invoice) return 'rest';
      if (!s.ask.invoice || s.ask.topic === 'thanks' || ['CREDIT_ANSWERED', 'DUPLICATE', 'REJECTED'].includes(s.situation)) return 'close';
      return s.situation === 'SETTLED' && s.thread.filter(m => m.by === 'agent').length > 1 ? 'close' : 'rest';
    }, ['approve', 'close', 'rest'])
    .addEdge('approve', 'carry_out')
    .addConditionalEdges('carry_out', s => s.ask.invoice ? look() : 'close', [...LOOK, 'close'])
    .addConditionalEdges('rest', s => s.wake.type === 'message' ? 'identify' : look(), ['identify', ...LOOK])
    .addEdge('close', END);
  return g.compile({ checkpointer });
}
