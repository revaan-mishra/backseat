// A tab left open on a phone never navigates, so the browser may not look for a new
// version for a day. Look every time the app comes back to the foreground.
export function checkOnReturn(registration, doc) {
  if (!registration) return;
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'visible') registration.update().catch(() => {}); // offline: try next time
  });
}
