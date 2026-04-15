# 12-Week Running Tracker — PWA

## How to install on Android

### Option A — Host on GitHub Pages (free, recommended)

1. Go to https://github.com and create a free account
2. Create a new repository (e.g. `run10k`)
3. Upload ALL files from this folder:
   - index.html
   - manifest.json
   - sw.js
   - icon-192.png
   - icon-512.png
4. Go to Settings → Pages → set Source to "main" branch → Save
5. Your app will be live at: https://YOUR_USERNAME.github.io/run10k

6. Open that URL in Chrome on your Android phone
7. Tap the 3-dot menu → "Add to Home screen"
   — OR —
   A banner will pop up automatically saying "Add to Home screen"

Done! It now works like a real app with its own icon.

### Option B — Host on Netlify (drag & drop)

1. Go to https://netlify.com and sign up free
2. Drag this entire folder onto the Netlify dashboard
3. You'll get a URL like https://random-name.netlify.app
4. Open in Chrome on Android → Add to Home screen

### Option C — Local testing (advanced)

If you have Python installed:
  python3 -m http.server 8080
Then open http://localhost:8080 in Chrome.
(PWA install won't work over plain localhost without HTTPS,
 but you can test the UI.)

---

## Files in this folder

| File | Purpose |
|------|---------|
| index.html | Main app — all UI and logic |
| manifest.json | Tells Android/Chrome how to install it as an app |
| sw.js | Service worker — enables offline use |
| icon-192.png | App icon (home screen, small) |
| icon-512.png | App icon (splash screen, large) |

## Features

- ✅ Works offline after first load
- ✅ Installs to Android home screen
- ✅ Full-screen (no browser chrome)
- ✅ Your progress saved locally
- ✅ Updates "Today's workout" automatically each day
- ✅ Dark mode support
