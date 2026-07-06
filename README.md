# Dev-Walls

A responsive, high-quality wallpaper discovery experience built with plain HTML, CSS, and JavaScript.

## Run locally

Open `index.html` directly, or serve the folder with any static server:

```powershell
npx serve .
```

## Production data

The demo uses curated Unsplash image URLs. For a continuously updated catalog, replace the `wallpapers` array in `app.js` with a backend endpoint that aggregates licensed provider APIs (for example Unsplash, Pexels, and Pixabay). Keep provider API keys on the server, normalize attribution/license metadata, cache responses, and proxy downloads where each provider's terms permit it.

Features include full-text search, category and device filters, sorting, saved wallpapers persisted locally, dark mode, a responsive masonry-inspired gallery, resolution selection, image details, and high-resolution downloads.
