/* Paid When: the payments platform the agent works on, simulated.
   Time moves one business day at a time, and what the agent does has consequences later:
   ask the backup approver today and the money leaves in two days. Ask nobody and it waits.
   A real deployment replaces this file with calls to the payments platform. */
import * as E from './engine.js';
import { NOW, payees, payments } from './sample.js';

const later = (from, n) => E.addBiz(from, n);

// What happens if nobody does anything.
const SCRIPT = [
  { on: '2027-01-07', invoice: 'OS-2207', event: { k: 'settled', trace: '999900010004702' } },
  { on: '2027-01-08', invoice: 'KA-440', event: { k: 'sent', rail: 'ach' } },
  { on: '2027-01-12', invoice: 'PF-5521', event: { k: 'approved' }, unless: 'approved' },
  { on: '2027-01-12', invoice: 'PF-5521', event: { k: 'sent', rail: 'ach' }, unless: 'sent' }
];

// What happens because the agent, or a person, did something.
const EFFECTS = {
  route_to_backup: (w, p) => { w.plan(later(w.now, 1), p.id, { k: 'approved' }); w.plan(later(w.now, 2), p.id, { k: 'sent', rail: 'ach' }); },
  remind_payer: (w, p) => { if (p.events.some(e => e.k === 'accepted')) { w.plan(later(w.now, 2), p.id, { k: 'approved' }); w.plan(later(w.now, 3), p.id, { k: 'sent', rail: 'ach' }); } else w.plan(later(w.now, 1), p.id, { k: 'accepted' }); p.reminded = w.now; },
  send_details_link: (w, p) => w.plan(later(w.now, 1), p.id, { k: 'details_confirmed' }),
  resend_payment: (w, p) => w.happen(p.id, { k: 'sent', rail: 'ach' }),
  open_trace: (w, p) => { w.happen(p.id, { k: 'trace_opened' }); w.plan(later(w.now, 1), p.id, { k: 'trace_result', reason: 'the receiving bank paused it for a routine check', release_by: later(w.now, 2) }); w.plan(later(w.now, 2), p.id, { k: 'settled', trace: '999900010005120' }); },
  refund_fast_fee: (w, p) => w.happen(p.id, { k: 'fee_refunded' }),
  send_trace_packet: (w, p) => p.id === 'NC-0904' && w.say(later(w.now, 1), p.id, 'Our bank found it with the trace ID. All good, thank you!'),
  raise_dispute: (w, p) => { w.happen(p.id, { k: 'dispute_raised' }); w.plan(later(w.now, 2), p.id, { k: 'credit_answer', reason: 'part of the order arrived smudged, and a 10 percent credit was agreed by phone' }); }
};

export class World {
  constructor(saved, onChange) {
    const s = saved || { now: NOW, payees, payments, queue: SCRIPT.map(x => ({ ...x })), done: {}, sent: [], people: [], cases: [] };
    Object.assign(this, structuredClone(s)); this.onChange = onChange || (() => {});
    if (!saved) this.say('2027-01-06', 'MP-7710', 'I never agreed to a credit. Who decided that?', 'SHORT_PAID');
  }
  save() { const { now, payees, payments, queue, done, sent, people, cases } = this; return structuredClone({ now, payees, payments, queue, done, sent, people, cases }); }
  payment(id) { return this.payments.find(p => p.id === id) || null; }
  plan(on, invoice, event) { this.queue.push({ on, invoice, event }); }
  say(on, invoice, text, needs) { this.queue.push({ on, invoice, text, needs }); }
  happen(invoice, event) { this.payment(invoice).events.push({ on: this.now, ...event }); }

  // Every action carries a key. If the agent crashes and repeats a step, the key stops it from happening twice.
  act(action, invoice, key) {
    if (this.done[key]) return { repeated: true };
    this.done[key] = { on: this.now, action, invoice };
    const p = this.payment(invoice);
    if (p && EFFECTS[action]) EFFECTS[action](this, p);
    if (action === 'pass_to_person') this.people.push({ on: this.now, invoice });
    this.onChange(this); return { repeated: false };
  }
  send(to, invoice, text, key) {
    if (this.done[key]) return { repeated: true };
    this.done[key] = { on: this.now, action: 'message', invoice };
    this.sent.push({ on: this.now, to, invoice, text }); this.onChange(this); return { repeated: false };
  }
  // One business day passes. Returns what happened, so sleeping cases can wake.
  nextDay() {
    this.now = E.addBiz(this.now, 1);
    const due = this.queue.filter(q => q.on <= this.now), out = [];
    this.queue = this.queue.filter(q => q.on > this.now);
    for (const q of due.sort((a, b) => a.on < b.on ? -1 : a.on > b.on ? 1 : 0)) {
      const p = this.payment(q.invoice);
      if (q.text) { out.push({ invoice: q.invoice, text: q.text, from: this.payees.find(x => x.name === p.payee) }); continue; }
      if (q.unless && p.events.some(e => e.k === q.unless)) continue;
      p.events.push({ on: q.on, ...q.event }); out.push({ invoice: q.invoice, event: q.event.k });
    }
    // A standard transfer that nobody scripted settles after 3 business days.
    for (const p of this.payments) {
      const sent = [...p.events].reverse().find(e => e.k === 'sent'); if (!sent || sent.rail !== 'ach') continue;
      const after = p.events.slice(p.events.indexOf(sent) + 1).some(e => ['settled', 'returned'].includes(e.k));
      if (!after && sent.on >= NOW && this.now >= E.addBiz(sent.on, 3)) { p.events.push({ on: this.now, k: 'settled', trace: '99990001000' + (5200 + this.payments.indexOf(p)) }); out.push({ invoice: p.id, event: 'settled' }); }
    }
    this.onChange(this); return out;
  }
}
