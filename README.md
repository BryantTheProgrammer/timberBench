# Timberbench

Timberbench is a furniture planner and tool inventory for woodworking. The site
runs in the browser using plain HTML, CSS and JavaScript.

## Run locally

From the repository root, serve the site with Python 3.

```sh
python -m http.server 8000 --directory docs
```

Open `http://localhost:8000/`. Run the automated estimate and tool inventory
tests with `npm test` or `node --test` from the repository root. Installation
and compilation are unnecessary.

## Publish with GitHub Pages

1. Push `main` to the intended GitHub repository.
2. In **Settings → Pages**, set **Source** to **Deploy from a branch**.
3. Select **main** and **/docs**, then save.

The `docs/.nojekyll` marker lets Pages serve the files directly. Assets and
internal links use relative URLs so the site works under a repository path.

GitHub Pages controls who can visit the site. Timberbench itself uses browser
storage for planner settings, shopping checklists and tool inventory. Data
saved on the original site stays with its original address. A Pages deployment
starts with its own browser storage.
