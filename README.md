# Violet marketing site

The homepage at checkviolet.com. It's plain HTML and CSS with no build step:
what's in this folder is exactly what gets published.

## Where things are

| To change | Edit |
|---|---|
| Any text on the page | `index.html` |
| Colors, fonts, spacing, layout | `assets/styles.css` (colors and fonts are the variables at the top) |
| Images | `assets/img/` |
| Where sign-in and sign-up links go | `assets/config.js` |
| How the ad checker works | `assets/checker.js` (see below) |

## Previewing changes

Open a terminal in this folder and run:

```bash
python3 -m http.server 4123
```

Then open http://localhost:4123. Opening `index.html` straight from the file
browser won't run the scripts, so use the command above.

The ad checker only works in a preview when the Violet app is also running on
your computer (`npm run dev` in the app's repo). Without it, the checker shows
"Could not load your checks." The rest of the page works either way.

## The ad checker: handle with care

`assets/checker.js` uploads ads to the Violet app, so a mistake there can stop
visitors from checking ads. The checker's text is in `index.html` like
everything else, so wording changes never need to touch `checker.js`.

Changes to `checker.js` or `assets/config.js` should be reviewed by Stephen
before they're merged.

## Publishing

Changes merged into `main` are published automatically by GitHub Pages.
