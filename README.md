# Virtual e-cards

Interactive greeting cards with one link per person.
- Christmas: tap the star, it flies around the tree, lights it and writes the receiver's name in sparks, with music and baubles that chime.
- Chinese New Year, 三羊開泰: three sheep sleep at dusk. Tap to wake them and the sun rises. Then the sheep jump and baa, the lanterns show blessings, the flowers burst into petals and the sky has fireworks.

Live: https://virtual-e-cards.jjjsg999.workers.dev

## The pages
| Address | For | What it does |
|---|---|---|
| `/christmas/#for-...`, `/chinese-new-year/#for-...` | receivers, anybody with the link | One card, read-only. It has no way to the creation page. |
| `/create/` | people with a private link | Step 1: choose a card. Step 2, `/create/names?card=...`: names, message, language, then WhatsApp, Share or Copy for each person. |
| `/create/people` | the owner | Add a person, send them their private link, correct a name, remove them. The name on this list is filled in as the sender, and can be changed on each card. Each person can have an extra sentence of their own, which goes into their WhatsApp messages before the link. |

A card always shows both names. Without a receiver and a sender it does not start, and the page asks for the full link.

Links without a card's name, `/#for-...`, were made before there was more than one card. They open the Christmas card (`public/_redirects`).

## Who can make cards
Each person has a private link, `/create#key.<key>`. Opening it once lets that browser in for 400 days. Removing the person shuts it at once; the cards they have sent keep working. Anybody else sees "This page is private", with a sample card to play. The games library (repository `j-games-library`) shows everybody a card that leads here. The check is made by the server (`src/worker.js`) for the page and for every file of it.

The owner's key is not in this repository, only its SHA-256, as `OWNER` in `wrangler.jsonc`. For a new key, make 26 random characters (a-z, 0-9) and put their SHA-256 there; the old link stops working.

What is stored: the names, keys and extra sentences on the owner's list, and the owner's own name, in Cloudflare. The names on cards are not stored and never reach the server: they are in the link itself, after the `#`. Anybody who has a card's link can read the names in it.

## Add a card
Each card is a folder of its own, so a new one cannot break a card that has been sent. The next ones planned are in `public/create/cards.js` and already stand under "Coming soon".
1. Make `public/<id>/`, with the `id` from `cards.js`. Copying `public/christmas/` is a good start:
   - `index.html` and its scripts: the card. Use `readCard()` from `/shared/link.js` for the names, and do not start unless `card.ok`. Give it its own title and link preview (`og:` lines).
   - `words.js`: exports `TXT` with `en` and `zh`, each with `hello`, `msg`, `sign(from)` and `occasion`. The creation page uses these. `occasion` goes into the WhatsApp message: ……送份[新年]賀卡畀你。
   - `scene.webp`, 1000 x 625, with room for words on the left: the picture on the creation page.
   - `share.jpg`, 1200 x 630: the picture in WhatsApp's link preview.
2. In `public/create/cards.js`, add `ready: true` to its line, and `bright: true` if its picture is a light one that needs dark words. A card that is not in the list yet also needs a line, and while it is not ready a picture `public/create/soon/<id>.svg`.
3. In `wrangler.jsonc`, add `"!/<id>/*"` to `run_worker_first`, so that visits don't use the daily allowance.
4. Run the tests, with `CARD=<id>` for `tests/phones.py`, and push. What the tests read from a card is at the end of its `show.js` (`window.card`).

## Publish
Push to `main`. Cloudflare publishes it by itself. `wrangler.jsonc` must carry the project's name in Cloudflare.

## Music and fonts
The Christmas card's music is the traditional "Auld Lang Syne", arranged for it and played live by the page. The Chinese New Year card's is the traditional Cantonese piece 旱天雷; its melody is written out in `public/chinese-new-year/music.js`, with an accompaniment made for the card. The fonts are free to use; their licences are in `public/fonts/`. `card-brush.woff2` holds only the characters that the Chinese New Year card uses for its title and blessings: a new blessing needs its characters added from Yuji Boku.

## Test
`npm ci`, `npm run dev` (with a test key for the owner), then `python3 tests/create.py` (access, choosing, names, links, old links) and `python3 tests/phones.py` (every iPhone screen from iPhone 14 on; `CARD=chinese-new-year` for that card).
