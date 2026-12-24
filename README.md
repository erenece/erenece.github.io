# Ece Eren — Portfolio

Personal portfolio of Ece Eren, Full Stack & AI Developer.

**Live:** https://erenece.github.io

## Stack
- Plain HTML and CSS, no framework and no build step
- Two small JavaScript files, no libraries: the draggable work showcase and a few helpers
- Turkish (`/`) and English (`/en/`) versions
- Hosted on GitHub Pages

## Structure
```
index.html              Home (TR)
en/index.html           Home (EN)
projeler/*.html         Project pages (TR)
en/projects/*.html      Project pages (EN)
assets/css/style.css    All styles
assets/js/flow.js       Work showcase (drag, arrow keys, spring motion)
assets/js/site.js       Copy e-mail, sticky phone, mobile menu
assets/work             Project images and share image
assets/video, cv        Demo videos, resumes
```

## Run locally
Paths start from the site root (`/assets/...`), so open it through a local server:

```bash
python -m http.server 5500
```

Then visit http://localhost:5500
