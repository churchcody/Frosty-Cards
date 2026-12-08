# Frosty Cards

A simple ability-card hand manager for **Gloomhaven 2nd Edition** classes and the **Mercenary** classes, for use at the table.

## Features

- **Choose your hand:** pick your class and level, then choose cards from levels 1, X and any level you've unlocked, up to your hand size.
- **Play a round:** tap two cards (the first one leads initiative), play them, then send each to Discard, Lost or Active.
- **Rest:**
  - Short rest loses a random discard. You can redraw once by suffering 1 damage.
  - Long rest lets you choose which card to lose.
- **Undo** any move, and tap 🔍 on any card to see it full size or move it to another pile.
- **Exhaustion warning** when you can't play two cards or rest.

Characters are saved in your browser's local storage, so each player uses their own device.

## Data

Card names, levels, initiatives and art load at runtime from the public [gloomhaven-card-browser](https://github.com/cmlenius/gloomhaven-card-browser) project (the data behind [gloomhavencards.com](https://gloomhavencards.com)). Card art is © Cephalofair Games. This repo contains no card images.

## Running locally

It's a static site with no build step:

```sh
python -m http.server 8000
# open http://localhost:8000
```
