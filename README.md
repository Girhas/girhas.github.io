# Irhas Gill — academic portfolio

A buildless portfolio inspired by the compact layout, typography, blue links, and news-first structure of [Ravi Hammond’s website](https://ravihammond.com/). Works at both a domain root and a GitHub Pages project subpath.

Live site: **https://girhas.github.io/**

## Publishing

The `main` branch of `Girhas/girhas.github.io` publishes from the repository root using GitHub Pages. Push changes to `main` to update the site. `.nojekyll` keeps the HTML and assets unchanged during publishing. No framework build or dependency installation is needed.

## Local preview

From this directory, run `python -m http.server 4173 --bind 127.0.0.1`, then open http://127.0.0.1:4173/. No package install or build is required. Styles, fonts, photos, and the CV are local.

## Editing

- `index.html`: biography, news, publications, experience, community, links.
- `base.css`, `designs.css` and `portrait.css` define the layout and themes.
- `news.js` toggles older news. Summaries use native HTML details.
- `portrait.js` handles the theme, navigation and interactive pose editor. The model in `assets/portrait-model.js` runs in the browser.
- `assets/` also contains photos, research figures, self-hosted Roboto and the CV.

The old React portfolio was retired separately in `Girhas/react-gh-pages`. This repository contains the approved replacement.

Content follows the supplied resume and approved edits. The AUCPL thumbnail is the video's opening frame and the seminar links start at 0:00. Roboto is licensed under the SIL Open Font License; see `assets/OFL.txt`.
