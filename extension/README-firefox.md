# Frosty Cards Art for Firefox

Shows the real Gloomhaven 2nd Edition and Mercenary ability card art on
gloomhaven.smigiel.us, in place of the blank placeholder cards, on the
character pages and in the play view. Enhancement stickers from the campaign
stay where they are and line up with the art.

It only changes what your own browser displays. It never sends anything to the
campaign app.

## Install

Firefox only installs add-ons permanently once Mozilla has signed them. This
one isn't signed, so pick one of these:

### Option A: any Firefox (until you close Firefox)

1. Download `Frosty-Cards-Art-Firefox.xpi` and save it somewhere you'll keep.
   If Firefox offers to install it straight from the link and then says it
   "could not be verified", that's expected: use the steps below instead.
2. Open `about:debugging#/runtime/this-firefox` in the address bar.
3. Click **Load Temporary Add-on…** and choose the `.xpi` file.
4. Reload the campaign page.

Firefox removes temporary add-ons when it closes, so repeat steps 2–3 each
time you start Firefox for a session.

### Option B: stays installed (Firefox Developer Edition, Nightly or ESR)

These versions of Firefox can install unsigned add-ons. Regular Firefox can't.

1. Open `about:config`, accept the warning, search for
   `xpinstall.signatures.required` and set it to **false**.
2. Open `about:addons`, click the gear icon ⚙ and choose
   **Install Add-on From File…**, then pick `Frosty-Cards-Art-Firefox.xpi`.
3. Click **Add**, then reload the campaign page.

To turn it off or remove it, use `about:addons`.

## Updating

Download the new `.xpi` and load it the same way. With Option B, installing
the new file replaces the old version.
