(function () {
  'use strict';
  const D = window.Desk, $ = id => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
  const usd = (n, d = 0) => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n, d = 0) => (n * 100).toFixed(d) + '%';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const count = n => Math.round(n).toLocaleString('en-US');

  const state = { price: 199, payments: 1, platform: 'google', show: 'all', own: null, file: '', shares: { ...DATA.sample.causedShare } };
  let labsTouched = false;

  /* ---------- inputs ---------- */
  const val = (id, lo, hi) => Math.min(hi, Math.max(lo, parseFloat($(id).value) || 0));
  function assumptions(price = state.price) {
    return { price, renewalPrice: price === 399 ? 399 : 199, refund: 0, cardPct: .029, cardFixed: .3, labs: val('labs', 0, 400), care: val('care', 0, 400), r1: val('r1', 1, 99) / 100, r2: val('r2', 1, 99) / 100, discount: .1, keep: val('keep', 0, 90) / 100 };
  }
  const ceiling = () => D.mostToPay(assumptions(), state.payments);

  function shareFor(r) {
    const text = (r.campaign + ' ' + r.group + ' ' + r.name).toLowerCase(), s = state.shares;
    if (state.platform === 'meta') return /retarget|remarket|visitor|cart|abandon|warm/.test(text) ? s['Meta retargeting'] : s['Meta prospecting'];
    return /superpower/.test(r.name.toLowerCase()) || /\bbrand(ed)?\b/.test(r.campaign.toLowerCase()) && !/non.?brand/.test(r.campaign.toLowerCase()) ? s['Google brand'] : s['Google other'];
  }

  /* ---------- what a member is worth ---------- */
  const LABEL = { 1: 'The first payment', 2: 'One renewal', 3: 'Two renewals' };
  function drawPayoff() {
    const a = assumptions();
    $('payoff').innerHTML = [1, 2, 3].map(n => `<tr class="${n === state.payments ? 'on' : ''}"><td><label><input type="radio" name="payments" value="${n}" ${n === state.payments ? 'checked' : ''}><span>${LABEL[n]}</span></label></td><td class="worth">${usd(D.memberWorth(a, n))}</td><td class="pay">${usd(D.mostToPay(a, n))}</td></tr>`).join('');
    const full = D.mostToPay(assumptions(199), state.payments), offer = D.mostToPay(assumptions(179), state.payments);
    if (state.price === 399) $('offer').textContent = `A New York or New Jersey member supports ${usd(ceiling())}. Everywhere else it is ${usd(D.mostToPay({ ...assumptions(199), labs: labsTouched ? a.labs : 77 }, state.payments))}, so those two states need their own campaigns and targets.`;
    else $('offer').textContent = offer > 0 ? `The $20 New Year offer takes the limit from ${usd(full)} to ${usd(offer)}. To break even on the same clicks, ${pct(full / offer - 1)} more of them have to join.` : 'At these costs the New Year offer leaves nothing to spend on ads.';
  }

  function drawSplit() {
    const a = assumptions(), card = a.price * a.cardPct + a.cardFixed, worth = D.memberWorth(a, 1), ads = Math.max(0, worth * (1 - a.keep)), kept = Math.max(0, worth - ads);
    $('splitTitle').textContent = worth > 0 ? `Where the first ${usd(a.price)} goes` : `The first ${usd(a.price)} does not cover the cost of serving a member`;
    const parts = [['Labs', a.labs, '#93A8B5'], ['Care and card fees', a.care + card, '#C0CED5'], ['Kept', kept, '#56707F'], ['Ads', ads, '#17705E']].filter(p => p[1] > 0);
    $('split').innerHTML = `<div class="bars">${parts.map(([, v, c]) => `<i style="flex:${v.toFixed(2)} 1 0;background:${c}"></i>`).join('')}</div><div class="keys">${parts.map(([t, v, c]) => `<span><i style="background:${c}"></i>${t} <b>${usd(v)}</b></span>`).join('')}</div>`;
  }

  /* ---------- click prices ---------- */
  function drawClicks() {
    const limit = ceiling() * state.shares['Google other'], rows = DATA.clicks.rows.map(r => ({ ...r, need: D.neededRate(r.cpc, limit) })), top = Math.max(...rows.map(r => r.need));
    const hi = rows[0], lo = rows[rows.length - 1];
    $('searchLead').textContent = Number.isFinite(top) ? `“${hi.name}” has to convert ${(hi.cpc / lo.cpc).toFixed(1)} times as well as “${lo.name}” to cost the same per member. At a ${usd(ceiling())} limit that is ${pct(hi.need, 1)} of clicks against ${pct(lo.need, 1)}.` : 'At these costs no click price pays for itself.';
    $('clickNote').textContent = `Share of clicks that must become members for the search to pay for itself, counting ${pct(state.shares['Google other'])} of members as caused by the ad. Click prices: Serpstat, US average, read January 2, 2027.`;
    $('clickChart').innerHTML = rows.map(r => `<div class="r"><span>${esc(r.name)}</span><span class="cpc">${usd(r.cpc, 2)}</span><span class="bar">${Number.isFinite(r.need) ? `<i style="width:${(r.need / top * 84).toFixed(1)}%"></i>${pct(r.need, 1)}` : 'None'}</span></div>`).join('');
  }

  /* ---------- the panel ---------- */
  const TAG = {
    above: ['Too costly', '<path d="M6 1 11.5 11H.5z" fill="currentColor"/>'],
    in: ['In range', '<circle cx="6" cy="6" r="5" fill="currentColor"/>'],
    unclear: ['Too early', '<circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/>'],
  };
  const INK = { above: '#B3382A', in: '#17705E', unclear: '#75580D' };
  let current = [];
  const nice = n => { const p = Math.pow(10, Math.floor(Math.log10(n))); return [1, 2, 2.5, 4, 5, 10].map(k => k * p).find(k => k >= n); };
  function rangeSvg(r, max) {
    const W = 360, x = v => Math.min(W, v / max * W), cut = r.high > max, gone = r.low > max;
    return `<svg viewBox="0 0 ${W} 30" preserveAspectRatio="none" role="img" aria-label="${esc(sentence(r))}" tabindex="0"><rect x="0" y="3" width="${Math.max(1, x(r.limit)).toFixed(1)}" height="24" fill="#CDE9E1"/><line x1="0" x2="${W}" y1="29.5" y2="29.5" stroke="none"/>` +
      (gone ? `<path d="M${W - 11} 8 L${W - 1} 15 L${W - 11} 22z" fill="${INK[r.verdict]}"/>` : `<line x1="${x(r.low).toFixed(1)}" x2="${Math.max(x(r.low) + 2, x(r.high)).toFixed(1)}" y1="15" y2="15" stroke="${INK[r.verdict]}" stroke-width="3" vector-effect="non-scaling-stroke"/>` + (cut && r.mid < max * .95 ? `<path d="M${W - 9} 9 L${W} 15 L${W - 9} 21z" fill="${INK[r.verdict]}"/>` : '') + (r.mid <= max ? `<ellipse cx="${x(r.mid).toFixed(1)}" cy="15" rx="7" ry="6" fill="${INK[r.verdict]}" stroke="#fff" stroke-width="2"/>` : '')) + '</svg>';
  }
  function sentence(r) {
    return `${r.name}: most likely ${usd(r.mid)} per member, probably between ${usd(r.low)} and ${usd(r.high)}. The limit is ${usd(r.limit)}. ${count(r.members)} members from ${count(r.clicks)} clicks.` + (r.held ? ' Cheap, but most of these people were already coming, so the bid stays.' : '');
  }
  function drawPanel() {
    const google = state.platform === 'google', source = state.own || DATA.sample[state.platform];
    current = D.decide(source, ceiling(), shareFor).sort((a, b) => b.cost - a.cost);
    const n = k => current.filter(r => r.verdict === k).length, noun = google ? 'keywords' : 'ad sets';
    $('reading').textContent = state.own ? `${state.file}: ${count(current.length)} ${noun}. It has not left your browser.` : `Sample account, invented. ${current.length} ${noun}, 90 days.`;
    $('filters').innerHTML = [['all', `All ${current.length}`], ['above', `Too costly ${n('above')}`], ['in', `In range ${n('in')}`], ['unclear', `Too early ${n('unclear')}`]].map(([k, t]) => `<button type="button" data-show="${k}" aria-pressed="${state.show === k}">${t}</button>`).join('');
    const limit = Math.max(1, ...current.map(r => r.limit)), max = nice(limit * 2.6), ticks = [0, .25, .5, .75, 1].map(t => t * max);
    $('rows').tHead.innerHTML = `<tr><th scope="col">${google ? 'Keyword' : 'Ad set'}</th><th scope="col">Clicks</th><th scope="col">Members</th><th scope="col" class="chart"><span>Cost per member</span><span style="display:flex;justify-content:space-between;margin-top:4px">${ticks.map(t => `<span>${usd(t)}</span>`).join('')}</span></th>${google ? '<th scope="col">Paid per click</th><th scope="col">Break-even</th><th scope="col">Next bid</th>' : '<th scope="col">Cost limit</th><th scope="col">Daily budget</th><th scope="col">Next budget</th>'}<th scope="col">Result</th></tr>`;
    const shown = current.filter(r => state.show === 'all' || r.verdict === state.show).slice(0, 300);
    $('rows').tBodies[0].innerHTML = shown.map(r => {
      const sub = google ? [r.group, r.match].filter(Boolean).join(', ') : r.campaign, t = TAG[r.verdict];
      const cells = google ? `<td class="hide">${usd(r.cpc, 2)}</td><td data-l="Break-even">${usd(r.canPay, 2)}</td><td class="next" data-l="Next bid">${r.pause ? 'Pause' : r.next === Math.round(r.cpc * 100) / 100 ? '<span class="hold">Hold</span>' : usd(r.next, 2)}</td>` : `<td class="hide">${usd(r.limit)}</td><td class="hide">${r.budget == null ? 'Not given' : usd(r.budget)}</td><td class="next" data-l="Next budget">${r.pause ? 'Turn off' : r.verdict === 'unclear' || r.held ? '<span class="hold">Hold</span>' : r.nextBudget == null ? (r.verdict === 'above' ? 'Cut 20%' : 'Raise 20%') : usd(r.nextBudget)}</td>`;
      return `<tr><td><b>${esc(r.name)}</b><small>${esc(sub)}</small></td><td class="hide">${count(r.clicks)}</td><td class="hide">${count(r.members)}</td><td class="chart">${rangeSvg(r, max)}</td>${cells}<td><span class="tag ${r.verdict}"><svg viewBox="0 0 12 12" aria-hidden="true">${t[1]}</svg>${t[0]}</span></td></tr>`;
    }).join('') || `<tr><td colspan="8">No ${noun} with this result.</td></tr>`;
    const file = D.bidFile(current, state.platform);
    $('download').disabled = !file.count;
    $('download').textContent = file.count ? `Download ${file.count} change${file.count === 1 ? '' : 's'}` : 'No changes';
  }

  /* ---------- who gets the credit ---------- */
  function drawCredit() {
    const c = DATA.sample.reconciliation, rows = [['Google and Meta together say', c.platforms_total], ['Google says', c.google_says], ['Meta says', c.meta_says], ['Paid orders after an ad click', c.paid_orders_after_a_click], ['Members the ads caused', c.caused_by_ads]];
    $('creditChart').innerHTML = rows.map(([t, n], i) => `<div class="credit ${i === rows.length - 1 ? 'last' : ''}"><span><span>${t}</span><span>${count(n)}</span></span><i style="width:${n / rows[0][1] * 100}%"></i></div>`).join('') + `<p class="aside">Sample account, invented. Spend divided by what platforms report gives ${usd(c.spend_usd / c.platforms_total)} a member. Divided by what the ads caused, it is ${usd(c.spend_usd / c.caused_by_ads)}.</p>`;
    all('[data-share]').forEach(i => { i.value = Math.round(state.shares[i.dataset.share] * 100); });
  }

  /* ---------- renewals ---------- */
  function lineChart(r) {
    const W = 520, H = 280, L = 40, R = 84, T = 12, B = 30, x = t => L + t / 12 * (W - L - R), y = v => T + (1 - v / 100) * (H - T - B), k = r.renewals_seen;
    const path = (v, from) => v.slice(from).map((n, i) => `${i ? 'L' : 'M'}${x(i + from).toFixed(1)} ${y(n).toFixed(1)}`).join('');
    const ends = [['Real', r.actual[12], '#13212B'], ['Forecast', r.model[12], '#1F5FA8'], ['Flat rate', r.flat[12], '#C9622A']].sort((a, b) => b[1] - a[1]).map(e => ({ t: e[0], y: y(e[1]), c: e[2] }));
    for (let i = 1; i < ends.length; i++) ends[i].ly = Math.max(ends[i].y, (ends[i - 1].ly ?? ends[i - 1].y) + 17);
    const shift = Math.max(0, (ends[2].ly ?? ends[2].y) - (H - B + 2)); ends.forEach(e => { e.ly = (e.ly ?? e.y) - shift; });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Members remaining each year. After 12 years ${r.actual[12]} of 100 remain. The forecast said ${Math.round(r.model[12])} and the flat rate said ${Math.round(r.flat[12])}.">
      <rect x="${x(0)}" y="${T}" width="${x(k) - x(0)}" height="${H - T - B}" fill="#EAF0F2"/>
      ${[0, 25, 50, 75, 100].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#D2DBE0"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
      ${[0, 4, 8, 12].map(t => `<text x="${x(t)}" y="${H - 8}" text-anchor="middle">${t ? 'Year ' + t : 'Join'}</text>`).join('')}
      <path d="${path(r.flat, k)}" fill="none" stroke="#C9622A" stroke-width="2"/><path d="${path(r.model, k)}" fill="none" stroke="#1F5FA8" stroke-width="2"/>
      <path d="${path(r.actual, 0)}" fill="none" stroke="#13212B" stroke-width="2"/>${r.actual.map((v, t) => `<circle cx="${x(t)}" cy="${y(v)}" r="4" fill="#13212B" stroke="#fff" stroke-width="2"/><rect data-tip="Year ${t}: ${v} of 100 stayed${t > k ? `. Forecast ${Math.round(r.model[t])}, flat rate ${Math.round(r.flat[t])}` : ''}" x="${x(t) - 15}" y="${T}" width="30" height="${H - T - B}" fill="transparent"/>`).join('')}
      ${ends.map(e => `<circle cx="${W - R + 10}" cy="${e.ly}" r="4" fill="${e.c}"/><text class="end" x="${W - R + 18}" y="${e.ly + 4}">${e.t}</text>`).join('')}</svg>`;
  }
  const off = e => Math.abs(e) < .5 ? 'matches' : `is ${Math.abs(Math.round(e))}% too ${e < 0 ? 'low' : 'high'}`;
  function drawRenewals() {
    const k = Number($('seen').value); $('seenOut').textContent = k;
    $('renewalCharts').innerHTML = ['regular', 'highend'].map((c, i) => {
      const r = DATA.renewals.find(x => x.cohort === c && x.renewals_seen === k);
      return `<figure><figcaption><b>Group ${i ? 'B' : 'A'}: the forecast ${off(r.model_error_pct)}</b>A flat renewal rate ${off(r.flat_error_pct)}. Both judged on the payments still to come.</figcaption>${lineChart(r)}</figure>`;
    }).join('');
  }

  /* ---------- test planner ---------- */
  function drawPlan() {
    const f = $('plan'), g = k => Number(f.elements[k].value), lift = g('lift') / 100;
    all('output', f).forEach(o => { const i = o.closest('label').querySelector('input'); o.textContent = i.name === 'lift' ? i.value + '%' : count(i.value); });
    const r = D.planTest({ membersPerWeek: g('membersPerWeek'), pairs: g('pairs'), weeks: g('weeks'), lift });
    $('planSays').innerHTML = `This test has a <b>${r.chance > .99 ? '99%' : pct(r.chance)} chance</b> of seeing a ${pct(lift)} lift. ${r.chance >= .8 ? 'It is ready to run.' : `To be caught 8 times in 10, the lift has to be <b>${pct(r.smallest)}</b>.`}`;
  }

  function drawMoney() { drawPayoff(); drawSplit(); drawClicks(); drawPanel(); }

  /* ---------- events ---------- */
  $('inputs').addEventListener('input', e => {
    if (e.target.name === 'price') { state.price = Number(e.target.value); if (!labsTouched) $('labs').value = state.price === 399 ? 155 : 77; }
    if (e.target.id === 'labs') labsTouched = true;
    drawMoney();
  });
  $('payoff').addEventListener('change', e => { state.payments = Number(e.target.value); drawMoney(); $('payoff').querySelector('input:checked').focus(); });
  $('shares').addEventListener('input', e => { const k = e.target.dataset.share; if (k) { state.shares[k] = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)) / 100; drawClicks(); drawPanel(); } });
  $('seen').addEventListener('input', drawRenewals);
  $('plan').addEventListener('input', drawPlan);
  $('filters').addEventListener('click', e => { const k = e.target.dataset.show; if (k) { state.show = k; drawPanel(); $('filters').querySelector(`[data-show=${k}]`).focus(); } });
  const pick = p => { state.platform = p; state.show = 'all'; all('[data-platform]').forEach(b => b.setAttribute('aria-pressed', b.dataset.platform === p)); };
  all('[data-platform]').forEach(b => b.addEventListener('click', () => { state.own = null; pick(b.dataset.platform); drawPanel(); }));
  async function open(file) {
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer(), head = new Uint8Array(buffer.slice(0, 2));
      const text = new TextDecoder(head[0] === 0xFF && head[1] === 0xFE ? 'utf-16le' : 'utf-8').decode(buffer), got = D.readReport(text);
      state.own = got.rows; state.file = file.name; pick(got.platform); drawPanel();
    } catch (err) {
      $('reading').textContent = `${file.name} could not be read. Export the Search keywords report from Google Ads, or the Ad sets table from Meta, as a CSV with names, clicks, cost and conversions.`;
    }
  }
  $('file').addEventListener('change', e => { open(e.target.files[0]); e.target.value = ''; });
  $('panel').addEventListener('dragover', e => e.preventDefault());
  $('panel').addEventListener('drop', e => { e.preventDefault(); open(e.dataTransfer.files[0]); });
  $('download').addEventListener('click', () => {
    const f = D.bidFile(current, state.platform), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([f.text], { type: 'text/csv' })); a.download = state.platform === 'google' ? 'google-ads-editor-bids.csv' : 'meta-ad-set-changes.csv';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const tip = $('tip');
  function showTip(el, x, y) { const svg = el.closest('.rows svg'), t = el.dataset && el.dataset.tip || svg && svg.getAttribute('aria-label'); if (!t) { tip.hidden = true; return; } tip.textContent = t; tip.hidden = false; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 10, x + 14)) + 'px'; tip.style.top = (y + 18 + tip.offsetHeight > innerHeight ? y - tip.offsetHeight - 12 : y + 18) + 'px'; }
  document.addEventListener('pointermove', e => { if (e.target.closest && e.target.closest('.rows svg,[data-tip]')) showTip(e.target, e.clientX, e.clientY); else tip.hidden = true; });
  document.addEventListener('focusin', e => { const s = e.target.closest('.rows svg'); if (s) { const b = s.getBoundingClientRect(); showTip(s, b.left, b.bottom - 10); } else tip.hidden = true; });
  addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  drawMoney(); drawCredit(); drawRenewals(); drawPlan();
})();
