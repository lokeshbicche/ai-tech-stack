# AI Tech Stack

An interactive guide to the AI engineering tech stack, from first line of code to enterprise production.

**Live site:** https://lokeshbicche.github.io/ai-tech-stack/

## How it is built

A static site served by GitHub Pages. Content and code are kept apart:

```
index.html          the stack guide
tools.html          the AI tools directory (a tool's page is tools.html#tool-<id>)
css/site.css        look and layout
js/app.js           loads the data and renders the guide
js/directory.js     renders the directory and tool pages
data/               all content, one JSON file per subject
  technologies.json   master catalog: every tool and technique, with licence, hosting, cost and readiness where classified
  categories.json     the 56 categories in 9 learning stages
  stages.json, sdlc.json, roles.json, ai-types.json, projects.json,
  architecture-patterns.json, industries.json, learning.json,
  governance.json, pricing.json, glossary.json, global-stack.json,
  references.json, changelog.json
tests/validate.mjs  checks every data file and that each tool named anywhere exists in the catalog
```

## Editing content

1. Edit the JSON file for the section you want to change.
2. If you name a new tool anywhere, add it to `data/technologies.json` too.
3. Run `node tests/validate.mjs` and fix anything it reports.
4. Add a line to `data/changelog.json`.

To preview locally, run `python3 -m http.server` in this folder and open http://localhost:8000 (the page loads its data with `fetch`, so opening the file directly won't work).
