/**
 * Calculates how many cards fit in a shelf grid, reserving room for an optional
 * trailing action (such as "See all"). Shared by shelf rows and responsive paging
 * so both layouts use the actual rendered card size, CSS gap, and grid padding.
 */
export function measureShelfFit(
  grid: HTMLElement | null,
  card: HTMLElement | null,
  action: HTMLElement | null = null,
  itemCount = Number.POSITIVE_INFINITY,
): number {
  // Until layout elements are measurable, show at most one item to avoid overfilling.
  if (!grid || !card) return Math.min(1, itemCount);

  const gridStyles = getComputedStyle(grid);
  const gap = Number.parseFloat(gridStyles.columnGap) || Number.parseFloat(gridStyles.gap) || 0;
  const padding = (Number.parseFloat(gridStyles.paddingLeft) || 0)
    + (Number.parseFloat(gridStyles.paddingRight) || 0);
  const availableWidth = Math.max(0, grid.clientWidth - padding);
  const cardWidth = card.getBoundingClientRect().width;
  // A hidden or not-yet-laid-out card has no usable measured width.
  if (!cardWidth) return Math.min(1, itemCount);

  const maxWithoutAction = Math.floor((availableWidth + gap) / (cardWidth + gap));
  if (maxWithoutAction >= itemCount) return itemCount;

  const actionWidth = action?.getBoundingClientRect().width ?? 0;
  // Reserve one grid gap and the action width when the full set does not fit alone.
  const fitCount = actionWidth
    ? Math.floor((availableWidth + gap - actionWidth) / (cardWidth + gap))
    : maxWithoutAction;

  return Math.min(itemCount, Math.max(1, fitCount));
}
