let activeRelease: (() => void) | null = null;

/** Release an active double-tap guard immediately when the guarded action fails and asks the user to retry. */
export function releaseCommitGuard() {
  activeRelease?.();
}

/** A committed action can replace its button under the pointer before the second tap.
 * Block only the follow-up press in that spot. Keyboard and adjacent controls stay live. */
export function protectCommit(first: MouseEvent, replacement: string) {
  if (!first.detail || first.button !== 0) return;
  const {clientX, clientY, timeStamp} = first;
  function intercept(next: MouseEvent) {
    if (!next.detail || next.button !== 0 || next.timeStamp - timeStamp > 320 ||
        Math.hypot(next.clientX - clientX, next.clientY - clientY) > 16 ||
        !(next.target instanceof Element) || !next.target.closest(replacement)) return;
    next.preventDefault();
    next.stopImmediatePropagation();
  }
  const release = () => {
    window.removeEventListener('click', intercept, true);
    clearTimeout(timer);
    if (activeRelease === release) activeRelease = null;
  };
  activeRelease?.();
  activeRelease = release;
  window.addEventListener('click', intercept, true);
  const timer = window.setTimeout(release, 340);
}
