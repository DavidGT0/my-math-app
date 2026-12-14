// Open dialogs register here, so the Android back button closes the top one
// instead of leaving the screen behind it.
// Order: a dialog opened from inside another one registers after it (its effect runs later),
// so it is on top and closes first; closing it unregisters it and uncovers the one below.
const handlers = [];

/** Registers `close` while a dialog is open; returns the function that unregisters it. */
export function onBackWhileOpen(close) {
  handlers.push(close);
  return () => {
    const i = handlers.lastIndexOf(close);
    if (i >= 0) handlers.splice(i, 1);
  };
}

/** Closes the most recently opened dialog. Returns false when none is open. */
export function closeTopDialog() {
  const close = handlers[handlers.length - 1];
  if (!close) return false;
  close();
  return true;
}
