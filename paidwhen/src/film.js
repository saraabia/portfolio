/* Paid When: the 60-second demo. The agent runs one real case first, then the film plays what it recorded.
   Every frame depends only on the time, so the page and the video file show the same thing. */
import * as E from './engine.js';
import { World } from './world.js';
import { buildGraph, LABELS } from './graph.js';
import { Desk } from './desk.js';
import { rules } from './models.js';
import { messages } from './sample.js';

export const LENGTH = 60;
export async function record(LG) {
  const world = new World(), desk = new Desk(LG, buildGraph(LG, { platform: world, modelFor: () => rules, checkpointer: new LG.MemorySaver() }), world), m = messages.find(x => x.id === 'fee'), days = [];
  const snap = c => days.push({ on: world.now, c: { closed: c.closed, pause: c.pause, items: c.items, until: c.until }, trail: c.values.trail.length, thread: c.values.thread.length, facts: c.values.facts, next: E.nextAction(c) });
  let c = await desk.open('f', { from: m.from, text: m.text }); snap(c); c = await desk.decide('f', { refund_fast_fee: 'yes' }); snap(c);
  while (!c.closed && days.length < 9) { await desk.nextDay(['f']); c = await desk.case('f'); snap(c); }
  return { ask: m, days, trail: c.values.trail, thread: c.values.thread, bill: structuredClone(world.payment('AR-031')), end: E.nextAction(c) };
}

const C = { ink: '#14110f', soft: '#5a5f6e', rule: '#d9dce5', wash: '#f1f3f8', blue: '#1d2bd8', red: '#bf2c17' }, SERIF = 'Spectral, Georgia, serif', SANS = 'Inter, system-ui, sans-serif', MONO = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => 1 - Math.pow(1 - clamp(x), 3), mix = (a, b, x) => a + (b - a) * x;
const AT = { identify: [84, 100], understand: [262, 100], trace_money: [450, 30], check_calendar: [450, 100], check_risk: [450, 170], brief: [640, 100], decide: [810, 100], act: [965, 100], write: [1120, 100], check: [1280, 100], send: [1425, 100], approve: [1604, 100] };

export function makeFilm(stage, d) {
  stage.replaceChildren(); Object.assign(stage.style, { position: 'relative', width: '1920px', height: '1080px', background: '#fff', color: C.ink, fontFamily: SANS, overflow: 'hidden' });
  const acts = [], box = (p, s, text) => { const n = document.createElement('div'); Object.assign(n.style, { position: 'absolute' }, s); if (text != null) n.textContent = text; p.append(n); return n; };
  const NS = 'http://www.w3.org/2000/svg', svg = (p, w, h, s) => { const n = document.createElementNS(NS, 'svg'); n.setAttribute('viewBox', `0 0 ${w} ${h}`); n.setAttribute('width', w); n.setAttribute('height', h); Object.assign(n.style, { position: 'absolute', overflow: 'visible' }, s); p.append(n); return n; }, sv = (p, t, a, x) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (x != null) n.textContent = x; p.append(n); return n; };
  // on(node, a, b): visible from second a to second b, with a short rise and fade.
  const on = (n, a, b, dy = 28) => { acts.push(t => { const x = ease((t - a) / .55) * (1 - ease((t - b + .35) / .35)); n.style.opacity = x; n.style.transform = `translateY(${(1 - ease((t - a) / .55)) * dy}px)`; n.style.visibility = x < .003 ? 'hidden' : 'visible'; }); return n; };
  const head = (text, a, b, s) => on(box(stage, { left: '110px', top: '150px', width: '1700px', font: `500 92px/1.08 ${SERIF}`, letterSpacing: '-.01em', ...s }, text), a, b);
  const first = d.days[0], ada = d.ask.from.name.split(' ')[0], agent = d.thread.filter(m => m.by === 'agent');

  box(stage, { left: '110px', top: '62px', font: `500 34px/1 ${SERIF}` }, 'Paid When');
  const clock = box(stage, { right: '110px', top: '62px', font: `500 30px/1 ${SANS}`, color: C.soft });
  const dayAt = t => t < 42.5 ? d.days[0].on : t < 48.5 ? d.days[2].on : d.days[3].on; acts.push(t => { clock.textContent = E.day(dayAt(t)); });

  /* 1. The message */
  const q = on(box(stage, { left: '110px', top: '250px', width: '1650px', font: `500 84px/1.25 ${SERIF}` }), 0.05, 7.4, 0), words = d.ask.text.split(' ').map((w, i) => { const s = document.createElement('span'); s.textContent = w + ' '; q.append(s); return s; });
  acts.push(t => words.forEach((s, i) => { s.style.opacity = ease((t - .25 - i * .11) / .3); }));
  on(box(stage, { left: '110px', top: '800px', font: `400 38px/1.5 ${SANS}`, color: C.soft }, `${d.ask.from.name}, contractor. Waiting for ${E.money(d.bill.amount)}.`), 4.3, 7.4);

  /* 2. The empty field */
  head('The status says late. It does not say who must act.', 7.6, 14.1);
  const card = on(box(stage, { left: '110px', top: '470px', width: '1700px', height: '250px', background: C.wash, borderRadius: '16px', font: `400 66px/250px ${MONO}`, paddingLeft: '64px', boxSizing: 'border-box' }), 9, 14.1); card.append('{ "next_action_required": '); const nul = document.createElement('b'); nul.textContent = 'null'; nul.style.color = C.red; card.append(nul, ' }');
  on(box(stage, { left: '110px', top: '770px', width: '1700px', font: `400 38px/1.5 ${SANS}`, color: C.soft }, "Ramp's documentation for its bill status tool says this field is always null."), 10.4, 14.1);

  /* 3. The graph */
  head('Paid When takes the case.', 14.3, 27.2);
  const G = svg(on(box(stage, { left: '110px', top: '360px', width: '1700px', height: '210px' }), 14.7, 27.2), 1710, 210, {}), wire = (a, b) => sv(G, 'line', { x1: AT[a][0], y1: AT[a][1], x2: AT[b][0], y2: AT[b][1], stroke: C.rule, 'stroke-width': 4 }), L3 = ['trace_money', 'check_calendar', 'check_risk'];
  const chain = [['identify', 'understand'], ...L3.map(x => ['understand', x]), ...L3.map(x => [x, 'brief']), ['brief', 'decide'], ['decide', 'act'], ['act', 'write'], ['write', 'check'], ['check', 'send'], ['send', 'approve']].map(([a, b]) => ({ b, n: wire(a, b) }));
  const nodes = Object.keys(AT).map(k => { const [x, y] = AT[k], w = LABELS[k].length * 12.4 + 40, r = sv(G, 'rect', { x: x - w / 2, y: y - 25, width: w, height: 50, rx: 25, fill: '#fff', stroke: C.rule, 'stroke-width': 3 }), tx = sv(G, 'text', { x, y: y + 8, 'text-anchor': 'middle', 'font-size': 23, 'font-weight': 500, fill: C.soft, 'font-family': SANS }, LABELS[k]); return { k, r, tx }; });
  const day1 = d.trail.slice(0, first.trail), get = n => day1.find(x => x.node === n), say = n => { const e = get(n); return [e.title, ...e.lines]; };
  const beats = [[15.4, ['identify'], say('identify')], [16.5, ['understand'], say('understand')], [17.6, L3, null], [20.4, ['brief'], say('brief')], [21.9, ['decide'], [`It decides: ${get('decide').title.split('. ').join(', ').toLowerCase()}`]], [23.6, ['act'], get('act').lines], [24.9, ['write'], say('write')], [25.5, ['check'], say('check')], [26.1, ['send'], ['Sent the answer']]], when = {}; beats.forEach(b => b[1].forEach(k => { when[k] = b[0]; })); when.approve = 26.6;
  acts.push(t => { nodes.forEach(({ k, r, tx }) => { const lit = t >= when[k], now = lit && t < when[k] + 1.1 && k !== 'approve'; r.setAttribute('stroke', lit ? k === 'approve' ? C.red : C.blue : C.rule); r.setAttribute('fill', k === 'approve' && lit ? C.red : now ? C.blue : '#fff'); tx.setAttribute('fill', now || k === 'approve' && lit ? '#fff' : lit ? C.ink : C.soft); }); chain.forEach(c => c.n.setAttribute('stroke', t >= when[c.b] ? C.blue : C.rule)); });
  beats.forEach(([a, , lines], i) => { if (!lines) return; const b = beats[i + 1] ? beats[i + 1][0] : 27.2, n = on(box(stage, { left: '110px', top: '690px', width: '1700px' }), a, b + .2, 14); lines.slice(0, 3).forEach((x, j) => { const p = document.createElement('div'); p.textContent = x; p.style.font = j && beats[i][1][0] !== 'act' ? `400 38px/1.5 ${SANS}` : `500 52px/1.35 ${SANS}`; if (j && beats[i][1][0] !== 'act') p.style.color = C.soft; n.append(p); }); });
  L3.forEach((k, i) => { const e = get(k), n = on(box(stage, { left: `${110 + i * 575}px`, top: '680px', width: '540px' }), 17.7 + i * .2, 20.6, 14), h = document.createElement('div'), p = document.createElement('div'); h.textContent = LABELS[k]; h.style.cssText = `font:400 32px/1.5 ${SANS};color:${C.soft}`; p.textContent = e.title; p.style.cssText = `font:500 46px/1.3 ${SANS};color:${e.tone === 'stop' ? C.red : C.ink}`; n.append(h, p); });

  /* 4. The person */
  head('It stops before any money moves.', 27.4, 34.4); const it = first.c.items[0];
  const S = on(box(stage, { left: '110px', top: '410px', width: '1180px', border: `5px solid ${C.red}`, borderRadius: '18px', padding: '56px 60px', boxSizing: 'border-box' }), 28.2, 34.4); [[it.label, `500 50px/1.3 ${SANS}`, C.ink], [`${it.why}. Amount: ${it.amount}.`, `400 38px/1.6 ${SANS}`, C.soft]].forEach(([x, f, c]) => { const p = document.createElement('div'); p.textContent = x; p.style.font = f; p.style.color = c; S.append(p); });
  const btn = document.createElement('div'); btn.style.cssText = `margin-top:34px;display:inline-block;background:${C.blue};color:#fff;border-radius:12px;padding:20px 48px;font:600 40px/1.2 ${SANS}`; S.append(btn);
  const ptr = svg(stage, 60, 70, { left: 0, top: 0 }); sv(ptr, 'path', { d: 'M4 2 L4 50 L16 39 L25 60 L35 56 L26 36 L43 35 Z', fill: C.ink, stroke: '#fff', 'stroke-width': 4 });
  acts.push(t => { const x = ease((t - 29.9) / 1.3), hit = t > 31.7; ptr.style.opacity = clamp((t - 29.8) / .3) * (1 - clamp((t - 34) / .3)); ptr.style.left = mix(1500, 330, x) + 'px'; ptr.style.top = mix(960, 706, x) + 'px'; btn.style.transform = `scale(${t > 31.5 && t < 31.75 ? .95 : 1})`; btn.textContent = hit ? 'Approved' : it.yes; btn.style.background = hit ? C.ink : C.blue; });

  /* 5. The answer */
  head(`${ada} gets a straight answer.`, 34.6, 41.9);
  const letter = on(box(stage, { left: '110px', top: '370px', width: '1700px', background: C.wash, borderRadius: '18px', padding: '52px 60px', boxSizing: 'border-box', font: `400 46px/1.45 ${SANS}`, whiteSpace: 'pre-line' }, agent[1].text), 35.3, 41.9);
  on(box(stage, { left: '110px', top: '945px', font: `400 36px/1.5 ${SANS}`, color: C.soft }, `Checked against ${agent[1].rules} rules before it was sent. Every date and amount must match the record.`), 36.6, 41.9);

  /* 6 and 7. Days pass */
  head('Then it sleeps, and wakes when something changes.', 42.1, 48.4); head('It closes only when the bank confirms.', 48.6, 54.6);
  const T = svg(on(box(stage, { left: '110px', top: '500px', width: '1700px', height: '200px' }), 42.6, 54.6), 1700, 200, {}), X = i => 40 + 540 * i; sv(T, 'line', { x1: X(0), x2: X(3), y1: 90, y2: 90, stroke: C.rule, 'stroke-width': 16, 'stroke-linecap': 'round' }); const run = sv(T, 'line', { x1: X(0), x2: X(2), y1: 90, y2: 90, stroke: C.blue, 'stroke-width': 16, 'stroke-linecap': 'round' });
  ['Received', 'Approved', 'Sent', 'At the bank'].forEach((x, i) => { sv(T, 'circle', { cx: X(i), cy: 90, r: 18, fill: '#fff', stroke: i < 3 ? C.blue : C.rule, 'stroke-width': 9 }); sv(T, 'text', { x: i === 3 ? X(3) + 20 : i ? X(i) : 20, y: 158, 'text-anchor': i === 3 ? 'end' : i ? 'middle' : 'start', 'font-size': 34, 'font-weight': 500, fill: C.ink, 'font-family': SANS }, x); });
  const dot = sv(T, 'circle', { cy: 90, r: 27, fill: C.red }), lab = sv(T, 'text', { y: 30, 'text-anchor': 'middle', 'font-size': 38, 'font-weight': 600, 'font-family': SANS });
  acts.push(t => { const go = ease((t - 49.6) / 1.6), x = mix(X(2.5), X(3), go), found = t > 44; dot.setAttribute('cx', x); run.setAttribute('x2', x); const c = found ? C.blue : C.red; dot.setAttribute('fill', c); lab.setAttribute('fill', c); lab.textContent = go > .95 ? 'Delivered' : found ? 'Found' : 'Late'; lab.setAttribute('x', Math.min(x, X(3) - 60)); });
  const say2 = (text, a, b) => on(box(stage, { left: '110px', top: '790px', width: '1700px', font: `400 46px/1.5 ${SANS}` }, text), a, b);
  const f3 = d.days[2].facts, f4 = d.days[3].facts; say2(`Nobody asked. It saw the trace come back: ${f3.found_reason}.`, 44.6, 48.4); say2(`${f4.amount} delivered on ${E.day(f4.delivered_on)}. Trace ID ${f4.trace_id}.`, 51.2, 54.6);

  /* 8. The end */
  const end = on(box(stage, { left: '110px', top: '190px', width: '1700px', height: '330px', background: C.wash, borderRadius: '16px', font: `400 56px/1.6 ${MONO}`, padding: '34px 64px', boxSizing: 'border-box', whiteSpace: 'pre' }), 54.9, 61); end.append('{ "next_action_required": '); [`${d.end.next_action_required}`, `,\n  "resolved": `, `${d.end.resolved}`, `,\n  "outcome": `, JSON.stringify(d.end.outcome)].forEach((x, i) => { if (i % 2) return end.append(x); const b = document.createElement('b'); b.style.color = C.blue; b.textContent = x; end.append(b); }); end.append(' }');
  on(box(stage, { left: '110px', top: '590px', width: '1700px', font: `500 92px/1.12 ${SERIF}` }, 'It keeps a late payment until the money arrives.'), 55.6, 61);
  on(box(stage, { left: '110px', top: '840px', width: '1700px', font: `400 40px/1.5 ${SANS}` }, `${d.thread.filter(m => m.by === 'payee').length} message from ${ada}. ${agent.length} answers. 1 decision by a person.`), 56.5, 61);
  on(box(stage, { left: '110px', top: '940px', width: '1700px', font: `400 32px/1.5 ${SANS}`, color: C.soft }, 'Prototype by Sara Abia, built with LangGraph. Payments are simulated. Not connected to Ramp.'), 57.1, 61);

  const bar = box(stage, { left: 0, bottom: 0, height: '8px', background: C.blue }); acts.push(t => { bar.style.width = `${clamp(t / LENGTH) * 1920}px`; });
  // The same story in words, for small screens and screen readers.
  const captions = [[0, `${d.ask.from.name} writes: ${d.ask.text}`], [7.5, "The status says late. It does not say who must act. In Ramp's documented bill status tool, that field is always null."], [14.2, 'Paid When takes the case. It checks who is writing, where the money is, the calendar and the risk.'], [21.9, `${beats[4][2][0]}.`], [27.3, `It stops before any money moves. A person approves the ${it.amount} refund.`], [34.5, `${ada} gets a straight answer: the fee is refunded and the payment is being traced.`], [42, `Then it sleeps, and wakes when something changes. Nobody asked. It saw the trace come back: ${f3.found_reason}.`], [48.5, `It closes only when the bank confirms. ${f4.amount} delivered on ${E.day(f4.delivered_on)}.`], [54.75, `It keeps a late payment until the money arrives. ${d.thread.filter(m => m.by === 'payee').length} message from ${ada}, ${agent.length} answers, 1 decision by a person.`]];
  const seek = t => acts.forEach(f => f(t)); seek(0); return { seek, length: LENGTH, caption: t => captions.filter(c => c[0] <= t + .001).pop()[1] };
}
