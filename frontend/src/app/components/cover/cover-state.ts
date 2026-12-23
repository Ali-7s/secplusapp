/** The sessionStorage key that keeps the cover up through a reload of this tab. */
export const COVER_KEY = 'sp-cover';

/** Whether the cover is up in this tab (it stays up through a reload). */
export function coverIsOn(): boolean {
  try { return sessionStorage.getItem(COVER_KEY) === '1'; } catch { return false; }
}
