/**
 * Whether a caller with this `Origin` header may redeem (ADR-0010, amended for the mobile app).
 * The app sends no `Origin` at all. Browsers always send one on a cross-origin POST, so any value
 * that isn't a listed site, including "null" and an empty one, is still another site and refused.
 */
export function mayRedeemFrom(
  origin: string | null,
  isListed: (origin: string | null) => boolean,
): boolean {
  return origin === null || isListed(origin);
}
