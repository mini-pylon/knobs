// A preset is a patch. A snapshot replaces the full design, including
// controls still at their defaults when the snapshot was taken.
export function applyValues(store, values, { replace = false } = {}) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return false;
  const entries = {};
  if (replace) {
    for (const [path, control] of store.byPath) entries[path] = control.default;
  }
  for (const [path, value] of Object.entries(values)) {
    if (!store.byPath.has(path)) return false;
    entries[path] = value;
  }
  return store.batch(entries);
}

export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch { return false; }
  }
  const previous = document.activeElement;
  const ta = document.createElement('textarea');
  try {
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(ta);
    ta.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    ta.remove();
    previous?.focus({ preventScroll: true });
  }
}

export function decisions(store, notes) {
  const changes = Object.entries(store.changed()).map(([path, chosen]) => {
    const { group, default: original, source } = store.byPath.get(path);
    return { path, original, chosen, source, rationale: notes[path] || notes[group] || '' };
  });
  return { changes, notes: { ...notes } };
}

export function decisionMarkdown({ changes, notes }) {
  const cell = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/\|/g, '&#124;').replace(/`/g, '&#96;').replace(/\r?\n/g, '<br>');
  const parts = [];
  if (changes.length) {
    parts.push('| Control | Default | Chosen | Read in | Rationale |\n|---|---|---|---|---|\n'
      + changes.map(({ path, original, chosen, source, rationale }) =>
        '| ' + [path, original, chosen, source, rationale].map(cell).join(' | ') + ' |').join('\n'));
  }
  for (const [key, text] of Object.entries(notes)) {
    if (!text.trim() || changes.some(row => row.path === key)) continue;
    parts.push(key === '*' ? text : '**' + key + '** — ' + text);
  }
  return parts.join('\n\n') || 'No changes or notes yet.';
}
