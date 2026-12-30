/**
 * The Firebase project that stores encrypted sync copies. These values identify the project; they are not secrets
 * (Firebase web config is public by design). Access is limited by the Firestore rules in /firestore.rules.
 *
 * appId and recaptchaKey turn on App Check, which lets Firestore refuse requests that do not come from this site in
 * a real browser. Both are public too: the reCAPTCHA key works only on the domains listed on it. Empty values leave
 * App Check off, and sync works as before while Firestore does not enforce it.
 */
export const SYNC_CONFIG = {
  projectId: 'secplus-ef9c7',
  apiKey: 'AIzaSyAgyPBkL4d7QidEtUJr44FQf16-v8UE1rs',
  /** The Firebase web app registered in App Check ("1:…:web:…"). */
  appId: '1:802223218234:web:e13ad86e4c4a4221a89f03',
  /** The score-based reCAPTCHA Enterprise key that App Check uses for that app. */
  recaptchaKey: '6LfpGVUuAAAAAJlzp8WxWpS1O07s3JGfdGA7LZfx',
};
