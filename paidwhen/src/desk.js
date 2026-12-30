/* Paid When: runs many cases at once. Starts threads, moves the day on, wakes what should wake. */
import * as E from './engine.js';

export class Desk {
  constructor(LG, graph, world, { onStep, onCase, limit = 80 } = {}) { Object.assign(this, { LG, graph, world, onStep: onStep || (() => {}), onCase: onCase || (() => {}), limit }); this.busy = new Set(); this.inbox = {}; }
  cfg(id, signal) { return { configurable: { thread_id: id }, recursionLimit: this.limit, streamMode: 'updates', ...(signal ? { signal } : {}) }; }

  async run(id, input, signal) {
    this.busy.add(id); this.onCase(id);
    try {
      for await (const chunk of await this.graph.stream(input, this.cfg(id, signal))) for (const node of Object.keys(chunk)) if (node !== '__interrupt__') await this.onStep(id, node, chunk[node]);
    } finally { this.busy.delete(id); }
    const c = await this.case(id), q = this.inbox[id];
    if (q && q.length && (c.pause === 'sleep' || c.closed)) return this.message(id, q.shift(), signal);
    this.onCase(id, c); return c;
  }

  // Where a case stands, read from its saved checkpoint.
  // A case is finished when no task is left. st.next is not enough: after a crash between a step and its checkpoint,
  // next is empty although the step still has to be committed. test/crash.js found this.
  async case(id) {
    const st = await this.graph.getState(this.cfg(id)); if (!st || !st.values || !st.values.message) return null;
    const it = st.tasks.flatMap(t => t.interrupts || [])[0], v = it && it.value;
    return { id, values: st.values, next: st.next, pause: v ? v.kind : null, until: v && v.until, items: v && v.items, closed: !st.tasks.length, unfinished: st.tasks.length > 0 && !v, checkpoint: st.config.configurable.checkpoint_id };
  }
  open(id, message, brain, signal) { return this.run(id, { message, brain: brain || 'rules' }, signal); }
  // The agent opens a case itself, because the record shows a problem.
  watch(id, invoice, brain, signal) { const p = this.world.payment(invoice), who = this.world.payees.find(x => x.name === p.payee); return this.open(id, { from: { name: who.person, email: who.emails[0] }, text: '', watch: invoice, language: who.language }, brain, signal); }
  resume(id, value, signal) { return this.run(id, new this.LG.Command({ resume: value }), signal); }
  decide(id, answers) { return this.resume(id, answers); }
  carryOn(id, signal) { return this.run(id, null, signal); }                   // after a crash or a closed tab

  async message(id, text, signal) {
    const c = await this.case(id);
    if (c.closed) return this.run(id, { message: { from: c.values.message.from, text } }, signal);
    if (c.pause === 'sleep') return this.resume(id, { type: 'message', text }, signal);
    (this.inbox[id] = this.inbox[id] || []).push(text); this.onCase(id, c); return c;   // it reads this after the decision it is waiting for
  }

  async nextDay(ids, signal) {
    const news = this.world.nextDay(), woke = [];
    await Promise.all(ids.map(async id => {
      const c = await this.case(id); if (!c) return; const inv = c.values.ask && c.values.ask.invoice, mine = news.filter(n => inv && n.invoice === inv);
      const msg = mine.find(n => n.text), ev = [...mine].reverse().find(n => n.event);
      if (msg) { woke.push(id); await this.message(id, msg.text, signal); }
      else if (c.pause === 'sleep' && (ev || c.until <= this.world.now)) { woke.push(id); await this.resume(id, ev ? { type: 'event', event: ev.event } : { type: 'date' }, signal); }
    }));
    return woke;
  }
  async history(id) { const out = []; for await (const h of this.graph.getStateHistory(this.cfg(id))) out.push({ id: h.config.configurable.checkpoint_id, next: h.next, at: h.createdAt }); return out; }
}
