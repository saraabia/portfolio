/* Bid desk maths. No dependencies; runs in the browser and in Node.
   Tests in ../tests compare every function here with SciPy or with simulation. */
(function (root) {
  'use strict';

  /* ---------- what a member is worth ---------- */

  // Turn the first two renewal rates into a renewal curve (shifted beta-geometric).
  // If the second rate is not higher than the first there is no curve to find, so the rate stays flat.
  function renewalCurve(r1, r2, years) {
    const s = [1];
    if (r2 > r1 + 1e-9) {
      const total = (1 - r2) / (r2 - r1), beta = r1 * total;
      for (let t = 1; t <= years; t++) s.push(s[t - 1] * (beta + t - 1) / (total + t - 1));
    } else {
      for (let t = 1; t <= years; t++) s.push(s[t - 1] * (t === 1 ? r1 : r2));
    }
    return s;
  }
  const keepAfterCosts = (price, c) => price * (1 - c.refund) - price * c.cardPct - c.cardFixed - c.labs - c.care;

  // Contribution from the first n yearly payments, later ones discounted and weighted by survival.
  function memberWorth(a, payments) {
    const s = renewalCurve(a.r1, a.r2, Math.max(1, payments - 1));
    let worth = keepAfterCosts(a.price, a);
    for (let t = 1; t < payments; t++) worth += s[t] * keepAfterCosts(a.renewalPrice, a) / Math.pow(1 + a.discount, t);
    return worth;
  }
  const mostToPay = (a, payments) => Math.max(0, memberWorth(a, payments) * (1 - a.keep));

  /* ---------- statistics ---------- */

  function lnGamma(x) {
    const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
    x -= 1;
    let a = 0.99999999999980993;
    const t = x + 7.5;
    for (let i = 0; i < 8; i++) a += g[i] / (x + i + 1);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  const lnBeta = (a, b) => lnGamma(a) + lnGamma(b) - lnGamma(a + b);
  function betaCdf(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - lnBeta(a, b));
    return x < (a + 1) / (a + b + 2) ? front * fraction(x, a, b) / a : 1 - front * fraction(1 - x, b, a) / b;
  }
  function fraction(x, a, b) {
    const tiny = 1e-300;
    let c = 1, d = 1 - (a + b) * x / (a + 1);
    d = 1 / (Math.abs(d) < tiny ? tiny : d);
    let h = d;
    for (let m = 1; m <= 500; m++) {
      const m2 = 2 * m;
      for (const k of [m * (b - m) * x / ((a + m2 - 1) * (a + m2)), -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1))]) {
        d = 1 + k * d; d = 1 / (Math.abs(d) < tiny ? tiny : d);
        c = 1 + k / c; if (Math.abs(c) < tiny) c = tiny;
        h *= d * c;
        if (k < 0 && Math.abs(d * c - 1) < 1e-13) return h;
      }
    }
    return h;
  }
  function betaQuantile(p, a, b) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (betaCdf(mid, a, b) < p) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  /* ---------- reading thin data ---------- */

  // How alike are the rows? Weighs every prior strength by how likely it makes the report,
  // then averages on the cautious side, so a small report borrows less.
  function priorStrength(rows, mean) {
    const grid = [], scores = [];
    for (let i = 0; i <= 60; i++) {
      const m = 10 * Math.pow(2000, i / 60);
      let score = 0;
      for (const r of rows) { const a = mean(r) * m, b = (1 - mean(r)) * m; score += lnBeta(a + r.members, b + r.clicks - r.members) - lnBeta(a, b); }
      grid.push(m); scores.push(score);
    }
    const top = Math.max(...scores);
    let weight = 0, inverse = 0;
    grid.forEach((m, i) => { const w = Math.exp(scores[i] - top); weight += w; inverse += w / m; });
    return weight / inverse;
  }
  const clampRate = p => Math.min(0.95, Math.max(1e-5, p));

  // Each row borrows from its ad group, and each ad group borrows from the account.
  function estimate(rows) {
    const used = rows.filter(r => r.clicks > 0).map(r => ({ ...r, members: Math.min(r.members, r.clicks) }));
    const sum = (list, k) => list.reduce((t, r) => t + r[k], 0);
    const account = clampRate(sum(used, 'members') / Math.max(1, sum(used, 'clicks')));
    const groups = {};
    for (const r of used) { const k = r.campaign + '\u0000' + r.group; (groups[k] = groups[k] || { clicks: 0, members: 0 }); groups[k].clicks += r.clicks; groups[k].members += r.members; }
    const mg = priorStrength(Object.values(groups), () => account);
    for (const g of Object.values(groups)) g.rate = clampRate((account * mg + g.members) / (mg + g.clicks));
    const keyOf = r => r.campaign + '\u0000' + r.group;
    // Group averages were fitted from these same rows, so correct for the degrees of freedom they used.
    const n = used.length, free = Math.max(0.5, (n - Object.keys(groups).length) / n);
    const mk = priorStrength(used, r => groups[keyOf(r)].rate) * free;
    // What a neighbour can teach: a lot of clicks still only describe one keyword.
    const weight = r => 1 / (1 / mk + 1 / r.clicks);
    return used.map(r => {
      let know = mg, rate = account * mg;
      for (const o of used) if (o !== r && keyOf(o) === keyOf(r)) { know += weight(o); rate += weight(o) * o.members / o.clicks; }
      const start = clampRate(rate / know), lend = 1 / (1 / mk + 1 / know);
      const a = start * lend + r.members, b = (1 - start) * lend + r.clicks - r.members;
      return { ...r, a, b, rate: a / (a + b), cpc: r.cost / r.clicks };
    });
  }

  /* ---------- verdict and next bid ---------- */

  const STEP = 0.2, SURE = 0.8, MOSTLY_CAUSED = 0.5;
  function decide(rows, ceiling, causedShare) {
    return estimate(rows).map(r => {
      const share = causedShare(r), limit = ceiling * share;   // what one platform-reported member may cost
      const pOver = limit > 0 ? betaCdf(r.cpc / limit, r.a, r.b) : 1;
      const low = r.cpc / betaQuantile(0.9, r.a, r.b), high = r.cpc / betaQuantile(0.1, r.a, r.b);
      const verdict = pOver >= SURE ? 'above' : pOver <= 1 - SURE ? 'in' : 'unclear';
      const canPay = r.rate * limit;                     // break-even cost per click
      let next = r.cpc;
      if (verdict === 'above') next = Math.max(canPay, r.cpc * (1 - STEP));
      // Cheap members who would have joined anyway are no reason to bid more.
      const held = verdict === 'in' && share < MOSTLY_CAUSED;
      if (verdict === 'in' && !held) next = Math.max(r.cpc, Math.min(canPay, r.cpc * (1 + STEP)));
      if (verdict === 'above') next = Math.min(next, r.cpc);
      // Paying more than twice the break-even price, with near certainty, is not a bid to trim.
      const pause = pOver >= 0.95 && canPay < r.cpc / 2;
      const move = r.cpc > 0 ? next / r.cpc - 1 : 0;
      return { ...r, share, held, pause, limit, pOver, low, mid: r.cpc / r.rate, high, verdict, canPay, next: Math.round(next * 100) / 100, move,
        nextBudget: r.budget != null ? Math.round(r.budget * (1 + (verdict === 'above' ? -STEP : verdict === 'in' && !held ? STEP : 0))) : null };
    });
  }

  const neededRate = (cpc, limit) => limit > 0 ? cpc / limit : Infinity;

  /* ---------- planning a market test ---------- */

  function normalCdf(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp(-z * z / 2);
    const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? 1 - p : p;
  }
  // Chance that a t-test on df+1 pairs finds an effect sitting d standard errors from zero.
  function tPower(d, df, t) {
    const steps = 400, top = 1 + 8 / Math.sqrt(2 * df), lnC = Math.log(2) + (df / 2) * Math.log(df / 2) - lnGamma(df / 2);
    let sum = 0;
    for (let i = 1; i <= steps; i++) {
      const s = top * i / steps, density = Math.exp(lnC + (df - 1) * Math.log(s) - df * s * s / 2);
      sum += (i === steps ? 1 : i % 2 ? 4 : 2) * density * (1 - normalCdf(t * s - d) + normalCdf(-t * s - d));
    }
    return Math.min(1, sum * top / steps / 3);
  }
  function tQuantile975(df) {
    let lo = 0, hi = 700;
    for (let i = 0; i < 90; i++) { const mid = (lo + hi) / 2, tail = 0.5 * betaCdf(df / (df + mid * mid), df / 2, 0.5); if (tail > 0.025) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  // Matched pairs, before and after, ads changed in one market of each pair.
  // noise = week-to-week wobble of one market that ads do not explain.
  function planTest({ membersPerWeek, pairs, weeks, lift, noise = 0.12, before = 8 }) {
    const perMarket = membersPerWeek / (2 * pairs);
    const varianceOf = w => 2 * (1 / (perMarket * w) + noise * noise / w);
    const se = Math.sqrt((varianceOf(weeks) + varianceOf(before)) / pairs), t = tQuantile975(pairs - 1);
    const chance = l => tPower(Math.log(1 + l) / se, pairs - 1, t);
    let lo = 0, hi = 5;
    for (let i = 0; i < 32; i++) { const mid = (lo + hi) / 2; if (chance(mid) < 0.8) lo = mid; else hi = mid; }
    return { se, chance: chance(lift), smallest: (lo + hi) / 2 };
  }

  /* ---------- reading an export ---------- */

  function splitCsv(text) {
    const first = text.replace(/^\uFEFF/, '');
    const tab = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length, sep = tab ? '\t' : ',';
    const rows = [[]]; let cell = '', quoted = false;
    for (let i = 0; i < first.length; i++) {
      const ch = first[i];
      if (quoted) { if (ch === '"') { if (first[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; }
      else if (ch === '"') quoted = true;
      else if (ch === sep) { rows[rows.length - 1].push(cell); cell = ''; }
      else if (ch === '\n') { rows[rows.length - 1].push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); }
      else cell += ch;
    }
    rows[rows.length - 1].push(cell);
    return rows;
  }
  const number = v => { const n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : 0; };
  const COLUMNS = {
    google: { name: ['keyword', 'search keyword'], clicks: ['clicks'], cost: ['cost'], members: ['conversions'], campaign: ['campaign'], group: ['ad group'], match: ['match type', 'search keyword match type', 'criterion type'] },
    meta: { name: ['ad set name'], clicks: ['link clicks', 'clicks (all)'], cost: ['amount spent (usd)', 'amount spent'], members: ['results', 'purchases'], campaign: ['campaign name'], group: ['campaign name'], budget: ['ad set budget'] },
  };
  function readReport(text) {
    const table = splitCsv(text), norm = s => String(s).trim().toLowerCase();
    for (const [platform, want] of Object.entries(COLUMNS)) {
      for (let h = 0; h < Math.min(table.length, 12); h++) {
        const head = table[h].map(norm), at = {};
        for (const [k, names] of Object.entries(want)) for (const n of names) if (at[k] == null && head.includes(n)) at[k] = head.indexOf(n);
        if (['name', 'clicks', 'cost', 'members'].some(k => at[k] == null)) continue;
        const rows = [];
        for (const r of table.slice(h + 1)) {
          const name = (r[at.name] || '').trim();
          if (!name || name === '--' || /^total/i.test((r[0] || '').trim()) || /^total/i.test(name)) continue;
          const get = k => at[k] == null ? '' : (r[at[k]] || '').trim();
          const item = { name: platform === 'google' ? name.replace(/^[\["+]+|[\]"]+$/g, '') : name, campaign: get('campaign') || 'All', group: get('group') || get('campaign') || 'All', match: get('match').replace(/ match$/i, ''), clicks: number(get('clicks')), cost: number(get('cost')), members: number(get('members')) };
          if (at.budget != null && number(get('budget'))) item.budget = number(get('budget'));
          if (item.clicks > 0) rows.push(item);
        }
        if (rows.length) return { platform, rows };
      }
    }
    throw new Error('missing-columns');
  }

  /* ---------- writing the change file ---------- */

  const quote = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  // Stops a spreadsheet from running a cell that starts like a formula.
  const safe = v => typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
  function bidFile(rows, platform) {
    const changed = rows.filter(r => r.pause || (platform === 'google' ? r.next !== Math.round(r.cpc * 100) / 100 : r.verdict === 'above' || r.verdict === 'in' && !r.held));
    const lines = platform === 'google'
      ? [['Campaign', 'Ad group', 'Keyword', 'Criterion type', 'Max CPC', 'Status'], ...changed.map(r => [r.campaign, r.group, r.name, r.match || 'Broad', r.pause ? '' : r.next.toFixed(2), r.pause ? 'Paused' : 'Enabled'])]
      : [['Campaign name', 'Ad set name', 'Cost per result goal', 'Current daily budget', 'Next daily budget', 'Status'], ...changed.map(r => [r.campaign, r.name, r.limit.toFixed(2), r.budget == null ? '' : r.budget, r.pause || r.nextBudget == null ? '' : r.nextBudget, r.pause ? 'Off' : 'On'])];
    return { count: changed.length, text: lines.map(l => l.map(v => quote(safe(v))).join(',')).join('\r\n') + '\r\n' };
  }

  const API = { renewalCurve, keepAfterCosts, memberWorth, mostToPay, betaCdf, betaQuantile, estimate, decide, neededRate, planTest, tPower, tQuantile975, readReport, bidFile, splitCsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.Desk = API;
})(typeof window !== 'undefined' ? window : globalThis);
