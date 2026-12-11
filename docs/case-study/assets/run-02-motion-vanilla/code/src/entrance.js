// The entrance's timing curve. The page hands these points to CSS, and the
// drawer's picture solves the same points, so the two cannot drift apart.

/**
 * @param {number} overshoot
 * @returns {[number, number, number, number]}
 */
export function entranceBezier(overshoot) {
  return [0.22, overshoot, 0.36, 1];
}

/** @param {readonly number[]} points */
export function cssBezier(points) {
  return `cubic-bezier(${points.join(', ')})`;
}

/**
 * @param {number} s
 * @param {number} a
 * @param {number} b
 */
function along(s, a, b) {
  const r = 1 - s;
  return 3 * r * r * s * a + 3 * r * s * s * b + s * s * s;
}

// Progress at time t, both as fractions, the way CSS reads a cubic-bezier:
// find the curve parameter whose x is t, and return its y.
/**
 * @param {readonly [number, number, number, number]} points
 * @param {number} t
 */
export function bezierProgress([x1, y1, x2, y2], t) {
  const u = Math.min(1, Math.max(0, t));
  let low = 0;
  let high = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (low + high) / 2;
    if (along(mid, x1, x2) < u) low = mid;
    else high = mid;
  }
  return along((low + high) / 2, y1, y2);
}
