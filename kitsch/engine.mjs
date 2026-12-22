export const METRICS = ['saves', 'shares', 'comments'];

export function parseCSV(text) {
  if (text.length > 150000) throw new Error('Keep the CSV under 150 KB for this prototype.');
  const rows = []; let row = [], field = '', quoted = false, closed = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') { quoted = false; closed = true; }
      else field += c;
    } else if (c === '"') {
      if (field !== '' || closed) throw new Error('A quoted CSV field must start immediately after a comma.');
      quoted = true;
    } else if (c === ',' || c === '\n' || c === '\r') {
      row.push(field); field = ''; closed = false;
      if (c !== ',') {
        if (c === '\r' && input[i + 1] === '\n') i++;
        if (row.some(v => v.trim())) rows.push(row);
        row = [];
      }
    } else {
      if (closed && c.trim()) throw new Error('Unexpected text after a closing quote.');
      if (!closed) field += c;
    }
  }
  if (quoted) throw new Error('A quoted CSV field is missing its closing quote.');
  row.push(field);
  if (row.some(v => v.trim())) rows.push(row);
  if (rows.length < 2) throw new Error('Include a header and at least one post.');
  if (rows.length > 301) throw new Error('Import up to 300 posts at a time.');
  const headers = rows.shift().map(v => v.trim().toLowerCase());
  if (new Set(headers).size !== headers.length) throw new Error('Column headers must be unique.');
  for (const key of ['title', 'platform', 'views', ...METRICS]) {
    if (!headers.includes(key)) throw new Error(`Missing column: ${key}. Use the template headers.`);
  }
  return rows.map((values, index) => {
    if (values.length !== headers.length) throw new Error(`Row ${index + 2} has the wrong number of columns.`);
    const raw = Object.fromEntries(headers.map((key, i) => [key, values[i].trim()]));
    const title = raw.title;
    if (!title || title.length > 120) throw new Error(`Row ${index + 2}: use a title between 1 and 120 characters.`);
    const platform = {tiktok:'TikTok', instagram:'Instagram'}[raw.platform.toLowerCase()];
    if (!platform) throw new Error(`Row ${index + 2}: platform must be TikTok or Instagram.`);
    const counts = {};
    for (const key of ['views', ...METRICS]) {
      if (raw[key] === '' || /^(n\/a|na|null)$/i.test(raw[key])) counts[key] = null;
      else if (!/^\d+$/.test(raw[key]) || !Number.isSafeInteger(Number(raw[key]))) throw new Error(`Row ${index + 2}: ${key} must be a whole non-negative number or blank.`);
      else counts[key] = Number(raw[key]);
    }
    return {id:`import-${index}`, title, platform, format: raw.format || 'Unspecified', ...counts};
  });
}

export function rate(post, metric) {
  if (!METRICS.includes(metric)) throw new Error('Unsupported metric.');
  if (post.views == null || post.views <= 0 || post[metric] == null) return null;
  return post[metric] / post.views * 1000;
}

export function eligibility(post, metric, minimum = 5000) {
  if (!METRICS.includes(metric)) throw new Error('Unsupported metric.');
  if (!Number.isFinite(minimum) || minimum < 0) throw new Error('Minimum views must be non-negative.');
  if (post.views == null) return 'Missing views';
  if (post.views === 0) return 'No views yet';
  if (post[metric] == null) return 'Metric missing';
  if (post.views < minimum) return 'Below view minimum';
  return 'Eligible';
}

export function rankPosts(posts, platform, metric, minimum) {
  return posts.filter(p => p.platform === platform && eligibility(p, metric, minimum) === 'Eligible')
    .slice().sort((a,b) => rate(b,metric) - rate(a,metric) || b.views - a.views || a.title.localeCompare(b.title));
}

export function csvCell(value) {
  if (value == null) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"','""') + '"' : text;
}

export function exportCSV(posts, metric, minimum) {
  const headers = ['title','platform','format','views','saves','shares','comments','review_metric','actions_per_1000_views','review_status'];
  const lines = [headers.join(',')];
  for (const p of posts) lines.push([...headers.slice(0,7).map(k=>p[k]),metric,rate(p,metric),eligibility(p,metric,minimum)].map(csvCell).join(','));
  return lines.join('\r\n');
}
