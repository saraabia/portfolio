// Cite check: compares every citation and quotation in a memo with the official text of 17 CFR 275.206(4)-1.
// Works in the browser (window.CiteCheck) and in Node (module.exports) for the tests.
(function (g) {
  const norm = s => s.toLowerCase().replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();
  const words = s => norm(s).replace(/[^a-z0-9$,.%'\-\s]/g, ' ').split(' ').filter(Boolean).map(w => w.replace(/[.,;:]+$/, ''));
  const money = s => (s.match(/\$[\d,]+(?:\.\d+)?/g) || []).map(m => m.replace(/\.00$/, ''));

  function make(RULE) {
    const ids = new Set(RULE.map(p => p.id));
    const under = id => RULE.filter(p => !id || p.id === id || p.id.startsWith(id)).map(p => p.text).join(' ');
    const label = id => id ? `paragraph ${id}` : 'the opening paragraph';

    // Where else in the rule does this exact quote appear?
    const whereExact = q => RULE.filter(p => norm(p.text).includes(q)).map(p => p.id);

    // Closest wording in the whole rule, with a word-by-word diff.
    function closest(quote) {
      const q = words(quote); let best = { score: -1 };
      for (const p of RULE) {
        const t = words(p.text);
        for (let s = 0; s <= Math.max(0, t.length - q.length); s++) {
          const w = t.slice(s, s + q.length + 2), m = lcs(q, w), score = m / Math.max(q.length, 1);
          if (score > best.score) best = { score, id: p.id, w: t.slice(s, s + q.length + 2) };
        }
      }
      if (best.score < 0.5) return null;
      return { id: best.id, score: best.score, diff: diff(q, trim(q, best.w)) };
    }
    const trim = (q, w) => { let e = w.length; while (e > 0 && !q.includes(w[e - 1])) e--; let s = 0; while (s < e && !q.includes(w[s])) s++; return w.slice(s, e); };
    function lcs(a, b) { const d = Array(b.length + 1).fill(0); for (const x of a) { let prev = 0; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = x === b[j - 1] ? prev + 1 : Math.max(d[j], d[j - 1]); prev = t; } } return d[b.length]; }
    function diff(a, b) {
      const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
      const out = []; let i = 0, j = 0;
      while (i < n || j < m) {
        if (i < n && j < m && a[i] === b[j]) { out.push({ w: a[i], op: 'same' }); i++; j++; }
        else if (j < m && (i >= n || T[i][j + 1] >= T[i + 1][j])) { out.push({ w: b[j], op: 'source' }); j++; }
        else { out.push({ w: a[i], op: 'memo' }); i++; }
      }
      return out;
    }

    // Judge one citation, with the quotes and dollar amounts found in its sentence.
    function judge(c) {
      const f = { ...c, status: 'ok', notes: [], source: null, diff: null };
      if (c.rule === 'statute') { f.status = 'check'; f.notes.push('This cites the Advisers Act itself, which is outside this tool\u2019s library. Check it against the statute.'); return f; }
      if (c.rule === '3') { f.status = 'wrong'; f.kind = 'Rescinded rule'; f.notes.push('Rule 206(4)-3, the cash solicitation rule, was rescinded when the Marketing Rule was adopted. Compliance with the Marketing Rule became mandatory on November 4, 2022. Paid testimonials and endorsements now fall under paragraph (b) of Rule 206(4)-1.'); f.source = { id: '(b)', text: under('(b)') }; return f; }
      if (c.rule !== '1') { f.status = 'check'; f.notes.push(`Rule 206(4)-${c.rule} is outside this tool\u2019s library. Check it by hand.`); return f; }
      if (c.pin && !ids.has(c.pin)) {
        let parent = c.pin; while (parent && !ids.has(parent)) parent = parent.replace(/\([^)]*\)$/, '');
        const kids = RULE.filter(p => p.id.startsWith(parent) && p.id !== parent && p.id.slice(parent.length).match(/^\([^)]*\)$/)).map(p => p.id);
        f.status = 'wrong'; f.kind = 'No such paragraph';
        f.notes.push(`Rule 206(4)-1 has no ${label(c.pin)}.${kids.length ? ` ${parent ? `Paragraph ${parent} runs` : 'The rule\u2019s paragraphs run'} from ${kids[0]} to ${kids[kids.length - 1]}.` : ''}`);
        const w = c.quotes.map(q => whereExact(norm(q).replace(/[.,;]+$/, ''))).flat();
        const near = w.length ? { id: w[0] } : closest(c.claim.replace(c.text, ''));
        if (near) { f.notes.push(`${w.length ? 'The quoted words are' : 'Similar wording is'} in ${label(near.id)}.`); f.source = { id: near.id, text: under(near.id) }; }
        return f;
      }
      const text = under(c.pin), src = norm(text);
      f.source = { id: c.pin, text };
      for (const quote of c.quotes) {
        const q = norm(quote).replace(/[.,;]+$/, '');
        if (src.includes(q)) { f.notes.push('Quote matches the official text word for word.'); continue; }
        const elsewhere = whereExact(q);
        if (elsewhere.length) { f.status = 'wrong'; f.kind = 'Wrong paragraph'; f.notes.push(`The quote is real, but it is in ${label(elsewhere[0])}, not ${label(c.pin)}.`); f.source = { id: elsewhere[0], text: under(elsewhere[0]) }; continue; }
        const near = closest(quote);
        f.status = 'wrong'; f.kind = 'Misquoted';
        if (near) { f.diff = near.diff; f.notes.push(`The rule does not say this. The closest wording is in ${label(near.id)}.`); if (near.id !== c.pin) f.source = { id: near.id, text: under(near.id) }; }
        else f.notes.push('No wording like this appears anywhere in the rule.');
      }
      const said = money(c.claim), has = money(text);
      const missing = said.filter(m => !has.includes(m));
      if (missing.length) { f.status = 'wrong'; f.kind = f.kind || 'Wrong number'; f.notes.push(`The memo says ${missing.join(', ')}; ${has.length ? `the rule says ${has.join(', ')}` : 'the cited text gives no dollar figure'}.`); }
      // A prohibition described as a permission: the cited paragraph or the one above it says "may not", the memo says it allows.
      const chain = RULE.filter(p => c.pin.startsWith(p.id) && p.id).map(p => norm(p.text)).join(' ');
      if (/\bmay not\b/.test(chain) && /\b(permit|permits|permitted|allows|allowed|may (also )?(state|include|show))\b/i.test(c.sentence.replace(/[\u201c"][^\u201d"]*[\u201d"]/g, ''))) {
        f.status = 'wrong'; f.kind = 'Reverses the rule'; f.notes.push(`The memo describes this as allowed, but ${label(c.pin)} sits under a prohibition: it lists what an advertisement may not include.`);
        f.source = { id: c.pin.replace(/(\([^)]*\))$/, ''), text: under(c.pin.replace(/(\([^)]*\))$/, '')).split(/ \(\d+\) /)[0] + ' ... ' + under(c.pin) };
      }
      if (!c.quotes.length && !missing.length && f.status === 'ok') { f.status = 'check'; f.notes.push('The paragraph exists, but the memo paraphrases it. Read the text below against the memo\u2019s claim.'); }
      if (f.status === 'ok' && !f.notes.length) f.notes.push('Verified.');
      return f;
    }

    // Find every citation in a memo, with the quotes and claims in its sentence.
    function check(memo) {
      const found = [], re = /(?:Rule\s+|\u00a7\s*275\.)206\(4\)-(\d+)((?:\((?:[ivx]{1,4}|[a-z]|\d{1,2}|[A-Z])\))*)|Section\s+206\(4\)(?!-)|paragraph\s+((?:\((?:[ivx]{1,4}|[a-z]|\d{1,2}|[A-Z])\))+)/g;
      // Split into sentences, never inside a quotation.
      const sentences = []; let from = 0, open = false;
      for (let k = 0; k < memo.length; k++) {
        const ch = memo[k];
        if (ch === '\u201c') open = true; else if (ch === '\u201d') open = false; else if (ch === '"') open = !open;
        const end = /[.!?]/.test(ch) && !open && /^["\u201d]?\s+[A-Z0-9\u201c"(]/.test(memo.slice(k + 1, k + 4)) || ch === '\n' && memo[k + 1] === '\n';
        if (end || k === memo.length - 1) { sentences.push({ s: memo.slice(from, k + 1), i: from }); from = k + 1; open = false; }
      }
      for (const { s, i } of sentences) {
        const cites = [...s.matchAll(re)], quotes = [...s.matchAll(/[\u201c"]([^\u201d"]{8,})[\u201d"]/g)];
        cites.forEach((m, k) => {
          const next = cites[k + 1]?.index ?? s.length, prevEnd = m.index;
          const mine = quotes.filter(q => q.index > prevEnd && q.index < next).map(q => q[1]);
          if (!mine.length && k === 0) mine.push(...quotes.filter(q => q.index < m.index).map(q => q[1]));
          const claim = s.slice(m.index, next).replace(/[\u201c"][^\u201d"]*[\u201d"]/g, '');
          found.push(judge({ text: m[0], start: i + m.index, end: i + m.index + m[0].length, rule: m[1] ?? (m[3] ? '1' : 'statute'), pin: m[2] ?? m[3] ?? '', quotes: mine, claim, sentence: s }));
        });
      }
      return found.map((f, n) => ({ ...f, n: n + 1 }));
    }
    return { check, under };
  }
  const api = { make };
  if (typeof module !== 'undefined') module.exports = api; else g.CiteCheck = api;
})(this);
