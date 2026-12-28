# Hosting the TrainCartsLogic documentation

The documentation site is plain static HTML/CSS/JavaScript. The Markdown files in this directory remain the single source of truth; the browser loads and renders them at runtime. There is no MkDocs, Node build or server function.

## Vercel

1. Import this repository into Vercel.
2. Set **Root Directory** to `docs`.
3. Select **Other** as the framework preset.
4. Leave the Build Command empty.
5. Set **Output Directory** to `.` (the docs directory itself).
6. Deploy. The site entry point is `/index.html`.

## GitHub Pages

1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. Merge or push documentation changes to `master`. The `Deploy documentation` workflow publishes the contents of `docs/` directly, including `index.html` and its assets.
4. Open the Pages URL shown in the workflow deployment.

If Pages is currently configured for **Deploy from a branch**, change the source to **GitHub Actions** so the workflow can publish the standalone site. An owner must enable Pages in repository settings; repository code cannot enable the setting itself.

## Local preview

Run any static file server from the repository root, for example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/docs/`. Do not open the HTML as a `file://` URL: browsers block the Markdown fetch in that mode.

## Notes

- `site-assets/app.js` contains the navigation manifest. Add new Markdown pages there when adding docs.
- The Markdown renderer (Marked) and HTML sanitizer (DOMPurify) are loaded from jsDelivr. If you need a fully offline/self-contained deployment, vendor those two browser libraries locally.
- The renderer sanitizes generated HTML before inserting it into the page.
- Internal Markdown links are routed inside the documentation app; external links open in a new tab.
