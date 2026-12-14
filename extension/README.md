# Frosty Cards Art (Chrome extension)

Shows the real Gloomhaven 2nd Edition and Mercenary ability card art on
gloomhaven.smigiel.us, in place of the blank placeholder cards. Enhancement
stickers from the campaign stay where they are and line up with the art.

It only changes what your own browser displays. It never sends anything to the
campaign app.

## Install

1. Unzip `Frosty-Cards-Art.zip` into a folder you'll keep (for example
   `Documents\Frosty-Cards-Art`). Chrome loads it from there, so don't delete it.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the unzipped folder (the one that
   contains `manifest.json`).
5. Reload the campaign page.

To turn it off, switch it off on `chrome://extensions`. To update, unzip the
new version over the old folder and click the reload ↻ button on the
extension. Works in Chrome, Edge and other Chromium browsers.

## How it works

The app draws each card as an SVG with a placeholder `<image>` and the card's
name, level and initiative as text. The extension matches the card name to the
art from [gloomhaven-card-browser](https://github.com/cmlenius/gloomhaven-card-browser),
swaps the image, and hides the app's text (the real art already shows it).
Cards it doesn't recognise are left alone.

Using Firefox? See [README-firefox.md](README-firefox.md).

## Building

`card-data.js` is generated. To refresh it after new art is added, then
rebuild both downloads (Chrome zip and Firefox .xpi) into `dist/`:

```
python build_data.py
python package.py
```

Keep the version in `manifest.json` and `manifest.firefox.json` the same.
