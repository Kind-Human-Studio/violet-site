// Where the Violet app lives. The site links there to sign in and sign up,
// and the ad checker (checker.js) sends uploads there.
//
// On your own computer (localhost) the site talks to the app's dev server, so
// you can try the checker end to end. Everywhere else it uses production.

const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);

export const APP_URL = LOCAL
  ? "http://localhost:3001"
  : "https://app.checkviolet.com";

// Clerk's hosted sign-up page for the app (Clerk handles accounts).
export const SIGN_UP_URL = LOCAL
  ? "https://relevant-clam-33.accounts.dev/sign-up"
  : "https://accounts.checkviolet.com/sign-up";

// After signing in or up, the app moves any ads this visitor checked as a
// guest into their new account, then continues to the page after next=.
export const SIGN_IN_LINK = `${APP_URL}/api/guest/claim?next=/`;
export const SIGN_UP_LINK = `${SIGN_UP_URL}?redirect_url=${encodeURIComponent(
  `${APP_URL}/api/guest/claim?next=/programmagic/upgrade`,
)}`;

// Free checks a visitor gets per day without an account. Must match the app.
export const DAILY_FREE_CHECKS = 3;

// Cookies the app needs to read are shared with app.checkviolet.com.
export const COOKIE_DOMAIN = location.hostname.endsWith("checkviolet.com")
  ? ".checkviolet.com"
  : null;
