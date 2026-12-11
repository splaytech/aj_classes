/** The gold ring the guided tour puts round the part it is talking about. */
export function tourRing(active: boolean) {
  return active
    ? { outline: '4px solid var(--color-secondary)', outlineOffset: '3px', borderRadius: 1 }
    : {};
}
