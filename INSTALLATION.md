# Installation

Open https://revaan-mishra.github.io/backseat/ in Safari, then Share → Add to Home Screen. Allow the first load to finish while online. Reopen or reload when a new version is ready. Local progress remains in browser storage; export it in Settings before clearing website data. Offline mode requires a successful online installation; hosted photos remain online-only.

To run the repository locally (Node 20 or later): `npm install`, then `npm run dev` and open http://127.0.0.1:5173. `npm run build` writes the deployable site to `dist/`; serve it with `npm run preview`. The service worker only installs on the built site.
