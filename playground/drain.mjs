// Closing a localhost socket while the client is still writing can turn a
// rejection into ECONNRESET. Discard in-flight bytes without buffering them,
// but don't wait indefinitely for a slow or incomplete request.
export function drainBeforeClose(req, reply) {
  const timer = setTimeout(finish, 1000);
  timer.unref();
  function finish() {
    clearTimeout(timer);
    req.off('end', finish);
    if (!req.destroyed || req.complete) reply();
  }
  req.once('end', finish);
  req.once('close', () => clearTimeout(timer));
  req.resume();
}
