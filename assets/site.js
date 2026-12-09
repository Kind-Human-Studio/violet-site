// Page behavior that isn't the ad checker: sign-in links and scroll reveals.
import { SIGN_IN_LINK, SIGN_UP_LINK } from "./config.js";

// Links marked data-link="sign-in" or data-link="sign-up" go to the app.
document.querySelectorAll("[data-link]").forEach((link) => {
  link.href = link.dataset.link === "sign-in" ? SIGN_IN_LINK : SIGN_UP_LINK;
});

// Fades in every [data-reveal] element as it scrolls into view (styles.css
// reacts to data-visible). Headings first, text a beat later.
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.setAttribute("data-visible", "");
      observer.unobserve(entry.target);
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
);
document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
