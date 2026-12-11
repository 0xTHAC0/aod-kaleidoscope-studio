# AOD Kaleidoscope Studio

An interactive, dependency-free canvas study of how a small sampling aperture can become an always-on-display kaleidoscope.

## Run it

Open `index.html` in a modern browser, or serve the directory with any static-file server:

```bash
npx serve .
```

## What it does

- Seven supplied image textures (`assets/A.png` through `assets/G.png`), loaded on demand, with procedural fallbacks
- Alternating mirrored radial wedges for seamless kaleidoscope symmetry
- Drag, scroll, and slider controls for the source aperture
- Custom image upload and drag/drop
- A canvas inspector that makes the sample coordinates visible

No build step or external texture pack is required.

## License

MIT
