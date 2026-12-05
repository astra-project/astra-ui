# Component catalog

Run `npm ci` and `npm run preview` from the repository root. Open
http://localhost:61000. The catalog imports the public entry points and stylesheet
of the local UI package. The resolved DESI fixture, one figure, one table, and
synthetic reader PDFs ship in the checkout.

Use the index to open a component and select a state. Copy the page URL to share
that state and color scheme. **Open example** displays the same state on its own,
including dialogs and portals. Search also finds smaller exports inside composed examples.

To add an example, export a React component from
a file in `packages/playground/src` and register it in `catalog.ts`. Component names
and state labels form the deep links and screenshot names.

`npm run preview:build` builds the package and writes a static site to
`packages/playground/dist/`. Serve that directory with any static web server.
For visual checks, install Chromium once with `npx playwright install chromium`
and run `npm run preview:screenshots`. The capture visits the catalog's own links
and saves the overview and isolated states in both themes under
`packages/playground/screenshots/catalog/`. `npm run test:pdf` checks the real reader and worker.

GitHub Actions builds non-Markdown PRs and pushes to main. With
`VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`, it deploys the
catalog and updates the PR comment. Otherwise it uploads the static site as a
seven-day artifact. With `ARGOS_TOKEN`, astra-ui sends the screenshots to Argos.
Screenshots are retained as an artifact when Argos is unavailable.
