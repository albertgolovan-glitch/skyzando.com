# skyzando.com

**Skyzando** is a 3D battle royale that runs in the browser. You jump out of a plane onto an island of five worlds
(winter, spring, summer, autumn and desert) and try to be the last of 30 fighters standing. It has cars and planes to
drive, houses to search, a lobby with outfits and quests, and works with keyboard and mouse or by touch.

## Play it on your own computer

You need [Node.js](https://nodejs.org) and Python 3.

```bash
npm install
```

```bash
npm run play
```

Then open <http://localhost:8080>.

## Make the website

```bash
npm run site
```

This makes `build/site` (the whole website, ready for any host that serves plain files) and `build/site.zip` (the same,
packed). To get the right address into the preview picture and the "page not found" page, make it with the site's address:

```bash
python3 site/make.py build/index.html people build/my-site https://example.com
```

## The website on GitHub

The finished website is in the branch `gh-pages`, and GitHub Pages shows it at
<https://albertgolovan-glitch.github.io/skyzando.com/>. A change to the game reaches the website only when the site is made
again and put into that branch:

```bash
python3 site/make.py build/index.html people build/pages https://albertgolovan-glitch.github.io/skyzando.com
```

With an own domain, make it with that address instead.

## The website on Cloudflare

Cloudflare is connected to this repository. After every push to `main` it runs `npx wrangler deploy`, which makes the site and
puts it online as described in `wrangler.jsonc`. To try that without putting anything online:

```bash
npx wrangler deploy --dry-run
```

## What is where

| Folder | What it holds |
| --- | --- |
| `src/` | The game: `game.html` and the parts that `build.py` puts into it |
| `people/` | Bodies, faces, clothes and hair, loaded by the game |
| `site/` | Makes the website: icons, preview picture, fonts, `make.py` |
| `test/` | Tests and picture tools that play the game in a browser |
| `tools/` | Draws the map (`map.js`) and makes the files in `people/` |

`build/` and `node_modules/` are made on your computer and are not saved here.

## Test it

The tests need [Playwright](https://playwright.dev) with Chromium.

```bash
npm test
```

The results are in `build/reg`. To run only some of them, name them: `bash test/all.sh 't1|layout'`.

To visit the real website like a player (`desk`, `phone`, `iphone` or `slow`):

```bash
SITE=https://albertgolovan-glitch.github.io/skyzando.com/ node test/visit.js - iphone
```

## Good to know when changing the game

- The game was called Bonebound at first. Saved progress still uses names such as `bonebound-profile` in the browser.
  Keep them, or players lose their levels.
- `BOT_LEVEL` makes all bots harder or easier.
- `src/stay.js` keeps players in the match on a phone: it catches the back swipe and writes the running match down every few
  seconds, so the lobby can offer "Back to your match". Change `MATCH_KIND` when a kept match no longer fits the game.
- Screens must work with a phone held upright and sideways, so sizes use `cqw`/`cqh` and `@container`.
- The people are already made. To make them again, put the [MakeHuman](https://github.com/makehumancommunity/makehuman)
  source (commit `a8bc2d5`) in `tools/people/makehuman/src` and the unpacked Debian package `makehuman-data` 1.1.1-1 in
  `tools/people/makehuman/deb`. Then, in `tools/people`, run `python3 pack.py` and `node lod.mjs`
  (needs numpy, scipy and Pillow).

## Made with

- [three.js](https://threejs.org) 0.160.1, MIT licence
- [Barlow Condensed](https://github.com/jpt/barlow), SIL Open Font License 1.1
- Bodies, clothes and hair from [MakeHuman](http://www.makehumancommunity.org), CC0

The full licence texts are in the website's `licenses.txt`.
