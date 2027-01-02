/** Somebody may come back soon, for example for another round. */
const LINGER_MS = 60_000;

/**
 * Looks after something heavy that several parts of the page share. Each calls `hold` and gets a function that lets go again.
 * Some time after the last one has let go, `clean` throws it away.
 */
export function keeper(clean: () => void, linger = LINGER_MS) {
  let users = 0, timer: ReturnType<typeof setTimeout> | undefined;
  return function hold() {
    let held = true;
    users++;
    clearTimeout(timer);
    return () => {
      if (!held) return;
      held = false;
      if (!--users) timer = setTimeout(clean, linger);
    };
  };
}
