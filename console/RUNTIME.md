# Native console runtime

`native-player.mjs` is the tree-shaken JavaScript from the MIT-licensed Nexus
Engine revision `491677d17082ef5567eb3368b629e4f5b2468bfd`. It contains the
configured-scene browser player, not the Engine generation or editor tools.
Three.js 0.186.1 remains a pinned external browser dependency. The console
loads this module only after a compatible native package passes installation.

To reproduce, use esbuild 0.28.2. Point a temporary ESM module at the exact
checkout, re-exporting only `mountGame` and `gameMessage` from
`kits/simulation/configured-scene-runtime-kit/browser/player.js`. Then:

```sh
esbuild /path/to/entry.mjs --bundle --format=esm --platform=browser \
  --target=es2022 --external:three --minify --legal-comments=inline \
  --outfile=console/native-player.mjs
```

Bundle SHA-256: `ea138cdd9e63ef5afeccfb804eb0fe11acd7de9528ef1a0384c0eb7bbf0121c6`.
See `LICENSE` for the Luminary Labs MIT notice.
