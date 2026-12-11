// Nearest-match diagnostic hints, modeled on sandbook's crates/tool/src/near.rs.
// Suggests a close valid name (within ~1/3 of word length, preferring prefix
// matches on ties), or lists valid options when there are few.

function distance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let curr = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a[i - 1];
    for (let j = 1; j <= n; j++) {
      const cost = ca === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

export function nearest(word, candidates) {
  const query = String(word ?? '').toLowerCase();
  if (!query) return null;
  const maxDist = Math.max(2, Math.ceil(query.length / 3));
  let best = null;
  let bestDist = maxDist + 1;
  let bestPrefix = false;
  for (const candidate of candidates) {
    const low = String(candidate).toLowerCase();
    const d = distance(query, low);
    if (d > maxDist || d >= Math.max(query.length, low.length)) continue;
    const prefix = low.startsWith(query) || query.startsWith(low);
    if (d < bestDist || (d === bestDist && prefix && !bestPrefix)) {
      best = candidate;
      bestDist = d;
      bestPrefix = prefix;
    }
  }
  return best;
}

export function hint(word, candidates, { maxList = 8 } = {}) {
  const list = [...candidates];
  const guess = nearest(word, list);
  if (guess) return ` — did you mean \`${guess}\`?`;
  if (list.length > 0 && list.length <= maxList) return ` (expected one of: ${list.join(', ')})`;
  return '';
}
