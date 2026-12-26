function focusElement(element: HTMLElement) {
  if (!element.matches("button, a[href], input, select, textarea")) element.tabIndex = -1;
  element.focus();
}

/** Moves focus to a stable element after the focused item was deleted or moved away. */
export function focusAfterRemoval(selector: string) {
  // Runs after the dialog has closed and returned focus to the removed item.
  window.setTimeout(() => {
    const main = document.getElementById("main-content");
    const target = document.querySelector<HTMLElement>(selector) ?? main;
    if (!target) return;
    focusElement(target);
    // A hidden element (collapsed sidebar) cannot take focus.
    if (document.activeElement !== target && main) focusElement(main);
  }, 0);
}