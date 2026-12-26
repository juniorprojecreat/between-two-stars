# Between Two Stars

A static, mobile-first anniversary experience for Nicho and Liu. It uses a custom WebGL photo-orbit scene and needs no build step or package install.

## Run locally

Open `index.html` in a modern browser. For best results, serve this folder over HTTP (for example, `python -m http.server 4173`) and open `http://localhost:4173`. WebGL and local image loading work most reliably from localhost.

## Customize the memories

1. Put JPG, PNG, or WebP files in `public/images/`.
2. Edit the `photos` array in `content.js`. Each entry has `image`, `caption`, `date`, and `description` fields.
3. Add or remove entries in `milestones` in the same file. The only default milestone is the official start date, 26 April 2026.

The gallery and photobook both read from this data file. Leave `date` as an empty string if a photo date is unknown.

## Add the music

The supplied track is included at `public/audio/1000x.m4a`. To replace it, keep that path and filename. The player starts only after a visitor presses **ENTER OUR UNIVERSE** or the music control. If the file is absent, the page remains usable and the player reports that audio is unavailable.

## Bouquet and galaxy sky

The transparent bouquet artwork is included at `public/images/bouquet.png`. Its entrance and gentle floating motion are animated in CSS without adding a background. The supplied celestial sky at `public/images/dreamy-galaxy-sky.png` is used across the page and in the photo universe.

## Netlify

Deploy this folder (`galaxy-gift-app`) as the site root. No build command or publish subdirectory is needed. The included `netlify.toml` sets the static publish directory to `.`.
