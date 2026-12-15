// The free ad check in the hero. A visitor picks an image and checks it; once
// it's uploaded they go to the app's /checks page to watch it process and read
// the result. Their checks move into their account when they sign up.
//
// This file talks to the Violet app, so a mistake here can stop people from
// checking ads. The text the checker shows lives in index.html; change it
// there. See README.md before changing this file.
import { upload } from "https://esm.sh/@vercel/blob@0.24.1/client";
import FingerprintJS from "https://esm.sh/@fingerprintjs/fingerprintjs@4.6.2";
import { APP_URL, COOKIE_DOMAIN } from "./config.js";

const TYPES = ["image/png", "image/jpeg"];
// Uploads must use this name prefix; the app refuses anything else.
const UPLOAD_PREFIX = "uploaded-ads/";
// The app recognizes a guest by a cookie; this header is the fallback for
// browsers that won't share the cookie (e.g. the github.io preview).
const GUEST_HEADER = "x-violet-guest";
const GUEST_KEY = "violet-guest-id";

const root = document.querySelector("[data-checker]");
const part = (name) => root.querySelector(`[data-checker-${name}]`);
const form = part("form");
const limit = part("limit");
const drop = part("drop");
const input = part("input");
const empty = part("empty");
const chosen = part("chosen");
const preview = part("preview");
const filename = part("filename");
const checkButton = part("check");
const error = part("error");
const note = part("note");

let file = null;
let uploading = false;

// --- Talking to the app -----------------------------------------------------

function savedGuestId() {
  try {
    return localStorage.getItem(GUEST_KEY);
  } catch {
    return null;
  }
}
function saveGuestId(id) {
  try {
    localStorage.setItem(GUEST_KEY, id);
  } catch {
    // Private windows may refuse storage; the cookie still works.
  }
}

/** A request to the app's guest ad API, with this visitor's guest id. */
function guestFetch(path, init = {}) {
  const id = savedGuestId();
  return fetch(`${APP_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { ...init.headers, ...(id ? { [GUEST_HEADER]: id } : {}) },
  });
}

/** Counts this browser toward the free limit even after cookies are cleared. */
async function setFingerprintCookie() {
  const agent = await FingerprintJS.load();
  const { visitorId } = await agent.get();
  const domain = COOKIE_DOMAIN ? `; domain=${COOKIE_DOMAIN}` : "";
  document.cookie = `device_fingerprint=${visitorId}; max-age=${365 * 24 * 60 * 60}; path=/; SameSite=Lax${domain}`;
}

async function loadRemaining() {
  const response = await guestFetch("/api/guest/ads");
  const data = await response.json();
  if (!response.ok || data.remaining == null) {
    throw new Error(data.error || "Could not load your checks.");
  }
  return data.remaining;
}

/** Uploads the file, registers it as a guest ad, and returns the ad's id. */
async function uploadAd(ad) {
  const safeName = ad.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const blob = await upload(
    `${UPLOAD_PREFIX}${Date.now()}-${crypto.randomUUID()}-${safeName}`,
    ad,
    {
      access: "public",
      handleUploadUrl: `${APP_URL}/api/blob/ad-upload`,
      contentType: ad.type,
    },
  );
  const response = await guestFetch("/api/guest/ads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      blobUrl: blob.url,
      fileName: ad.name,
      contentType: ad.type,
    }),
  });
  const data = await response.json();
  if (response.status === 429) return null;
  if (!response.ok || !data.ad) {
    throw new Error(data.error || "Could not add the ad.");
  }
  if (data.guestId) saveGuestId(data.guestId);
  return data.ad.id;
}

// --- What the visitor sees --------------------------------------------------

function showError(message) {
  error.textContent = message;
  error.hidden = false;
}

function showRemaining(remaining) {
  if (remaining === 0) {
    form.hidden = true;
    limit.hidden = false;
    return;
  }
  part("remaining").textContent = remaining;
  note.hidden = false;
}

function choose(next) {
  error.hidden = true;
  if (!next) return;
  if (!TYPES.includes(next.type)) {
    showError("Upload a PNG or JPG image.");
    return;
  }
  if (preview.src) URL.revokeObjectURL(preview.src);
  file = next;
  preview.src = URL.createObjectURL(next);
  filename.textContent = next.name;
  empty.hidden = true;
  chosen.hidden = false;
  checkButton.disabled = false;
}

async function check() {
  if (!file || uploading) return;
  uploading = true;
  checkButton.disabled = true;
  checkButton.textContent = "Checking…";
  error.hidden = true;
  try {
    const adId = await uploadAd(file);
    if (adId === null) {
      showRemaining(0);
      return;
    }
    // Keep "Checking…" up until the app page replaces this one.
    window.location.assign(`${APP_URL}/checks?ad=${encodeURIComponent(adId)}`);
  } catch (e) {
    showError(e instanceof Error ? e.message : "Could not check the ad.");
    uploading = false;
    checkButton.disabled = false;
    checkButton.textContent = "Check Violet";
  }
}

drop.addEventListener("click", () => input.click());
part("choose").addEventListener("click", () => input.click());
input.addEventListener("change", () => {
  choose(input.files[0] ?? null);
  input.value = "";
});
part("sample").addEventListener("click", async () => {
  const response = await fetch("assets/img/sample-ad.jpg");
  if (!response.ok) {
    showError("Could not load the sample ad.");
    return;
  }
  const blob = await response.blob();
  choose(new File([blob], "sample-ad.jpg", { type: "image/jpeg" }));
});
checkButton.addEventListener("click", check);

// Drag and drop. While a file is anywhere over the page, the dropzone is
// spotlighted (styles.css: .is-page-dragging) so it's clear where to drop.
let dragDepth = 0;
const hasFiles = (event) => event.dataTransfer?.types.includes("Files");
const endPageDrag = () => {
  dragDepth = 0;
  root.classList.remove("is-page-dragging");
  drop.classList.remove("is-over");
};
window.addEventListener("dragenter", (event) => {
  if (!hasFiles(event) || form.hidden) return;
  if (dragDepth++ === 0) {
    root.classList.add("is-page-dragging");
    const box = drop.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      drop.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }
});
window.addEventListener("dragleave", (event) => {
  if (hasFiles(event) && --dragDepth <= 0) endPageDrag();
});
// Dropping outside the dropzone would otherwise open the file in the tab.
window.addEventListener("dragover", (event) => {
  if (hasFiles(event)) event.preventDefault();
});
window.addEventListener("drop", (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  endPageDrag();
});
drop.addEventListener("dragover", () => drop.classList.add("is-over"));
drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
drop.addEventListener("drop", (event) => {
  event.preventDefault();
  endPageDrag();
  choose(event.dataTransfer.files[0] ?? null);
});

// --- Start -------------------------------------------------------------------

setFingerprintCookie().catch(() => {
  // Only used to count free checks; the IP still counts if this fails.
});
loadRemaining()
  .then(showRemaining)
  .catch((e) =>
    showError(e instanceof Error ? e.message : "Could not load your checks."),
  );
