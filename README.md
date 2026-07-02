# Magic Wheelchair Line Art

This repo contains two static explorations:

- `index.html`: the Three.js line-art chair scene.
- `2DLineArt_Experiment/index.html`: the 2D hand-drawn interaction prototype.

## GitHub Pages

The included GitHub Actions workflow publishes `2DLineArt_Experiment` as the GitHub Pages site.

To enable it:

1. Push this folder to a GitHub repository.
2. In GitHub, open `Settings -> Pages`.
3. Set `Build and deployment` to `GitHub Actions`.
4. Push to the `main` branch, or run `Deploy 2D Line Art to GitHub Pages` manually from the Actions tab.

The deployed page will serve `2DLineArt_Experiment/index.html` as the site root.

## Local Check

Run:

```sh
npm run check
```

This verifies the JavaScript files parse cleanly before publishing.
