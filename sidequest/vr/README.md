# Magpye Map VR

A WebXR page for the Meta Quest browser (and any normal browser): `themagpyemap.co.uk/vr/`.

- `vr.js` is the source. `index.html` is the page.
- `vr.bundle.js` is `vr.js` plus three.js, made with esbuild. Rebuild it after changing `vr.js`:

```
npm pack three@0.188.0 && tar xzf three-0.188.0.tgz   # in a scratch folder
NODE_PATH=<scratch>/node_modules npx esbuild vr/vr.js --bundle --minify --format=esm --alias:three=<scratch>/package --outfile=vr/vr.bundle.js
```

- three.js is MIT licensed (see `THREE-LICENSE`).
- `site/build.mjs` copies the page and bundle to `/vr/` and writes `/vr/places.json` (public places within 30 km of Wigan) and `/vr/films.json` (story films we host at `/api/file/...`).
