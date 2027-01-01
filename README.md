# Virtual e-cards

Interactive greeting cards with one link per person.
- Christmas: tap the star, it flies around the tree, lights it and writes the receiver's name in sparks, with music and baubles that chime.
- Chinese New Year, 三羊啓泰, as two cards. Three sheep sleep at dusk. Tap to wake them, play a game of about five seconds, and the sun rises on the greeting. Then the sheep jump and baa, the lanterns show blessings, the flowers burst into petals and the sky has fireworks.
  - 年獸, `/chinese-new-year/`: the Nian bites the cloud with the receiver's name. Three taps on the sheep and he lets go. He gets a 年糕 and stays as a guest.
  - 剪羊毛, `/chinese-new-year-wool/`: the wool comes off under a finger and becomes the cloud with the name. The shorn sheep gets a red jumper.
- Birthday, as four cards. One touch sets everything off, and afterwards everything on the screen can be touched.
  - 靈猴獻桃, `/birthday-monkeys/`: the peach drops into the monkeys' cloth, they toss it up, and it opens with the name on it.
  - 生日蛋糕, `/birthday-cake/`: every touch lights a candle, and each candle sings the next part of the birthday song. Then the room goes dim and the name is piped on the cake.
  - 霓虹燈, `/birthday-neon/`: one switch lights an old Hong Kong street, sign by sign. A tram brings the sender's name.
  - 食糊, `/birthday-mahjong/`: turn over one tile, and the winning hand spells 生日快樂 and the name.

Live: https://virtual-e-cards.jjjsg999.workers.dev

## The pages
| Address | For | What it does |
|---|---|---|
| `/christmas/#for-...`, `/chinese-new-year/#for-...`, `/chinese-new-year-wool/#for-...` | receivers, anybody with the link | One card, read-only. It has no way to the creation page. |
| `/create/` | people with a private link | Step 1: choose a card. Step 2, `/create/names?card=...`: names, message, language, then WhatsApp, Share or Copy for each person. |
| `/create/people` | the owner | Add a person, send them their private link, correct a name, remove them. The name on this list is filled in as the sender, and can be changed on each card. Each person can have an extra sentence of their own, which goes into their WhatsApp messages before the link. |

A card always shows both names. Without a receiver and a sender it does not start, and the page asks for the full link.

Links without a card's name, `/#for-...`, were made before there was more than one card. They open the Christmas card (`public/_redirects`).

## Who can make cards
Each person has a private link, `/create#key.<key>`. Opening it once lets that browser in for 400 days. Removing the person shuts it at once; the cards they have sent keep working. Anybody else sees "This page is private", with a sample card to play. The games library (repository `j-games-library`) shows everybody a card that leads here. The check is made by the server (`src/worker.js`) for the page and for every file of it.

**From the games library** (repository `j-games-library`) nobody needs their private link. The owner gives a person in a group there a name for their cards; `welcome` in `src/worker.js` ties that person to the one with the same name on the list here, or adds them. A tap on E-cards in the library then asks for a pass and opens `/create/#pass.<pass>`. A pass works once, for five minutes. It travels with the tap, so it also works where a browser has never seen the private link, such as a Home Screen icon on an iPhone. Whoever has the group's link can choose any name that has one. Removing the person here ends it; so does emptying the name in the library. The library sends a fingerprint of the person, never the group's key. `Library` in `src/worker.js` must be published before a library that uses it.

If the owner's own browser opens a pass, it becomes that person but keeps the owner's list.

The owner's key is not in this repository, only its SHA-256, as `OWNER` in `wrangler.jsonc`. For a new key, make 26 random characters (a-z, 0-9) and put their SHA-256 there; the old link stops working.

What is stored: the names, keys and extra sentences on the owner's list, and the owner's own name, in Cloudflare. The names on cards are not stored and never reach the server: they are in the link itself, after the `#`. Anybody who has a card's link can read the names in it.

## Add a card
Each card is a folder of its own, so a new one cannot break a card that has been sent. The next ones planned are in `public/create/cards.js` and already stand under "Coming soon".
1. Make `public/<id>/`, with the `id` from `cards.js`. Copying `public/christmas/` is a good start:
   - `index.html` and its scripts: the card. Use `readCard()` from `/shared/link.js` for the names, and do not start unless `card.ok`. Give it its own title and link preview (`og:` lines).
   - `words.js`: exports `TXT` with `en` and `zh`, each with `hello`, `msg`, `sign(from)` and `occasion`. The creation page uses these. `occasion` goes into the WhatsApp message: ……送份[新年]賀卡畀你。
   - `scene.webp`, 1000 x 625, with room for words on the left: the picture on the creation page.
   - `share.jpg`, 1200 x 630: the picture in WhatsApp's link preview.
2. In `public/create/cards.js`, add `ready: true` to its line, `bright: true` if its picture is a light one that needs dark words, and `kind` if there are two cards for the same occasion. A card that is not in the list yet also needs a line, and while it is not ready a picture `public/create/soon/<id>.svg`.
3. In `wrangler.jsonc`, add `"!/<id>/*"` to `run_worker_first`, so that visits don't use the daily allowance.
4. Run the tests, with `CARD=<id>` for `tests/phones.py`, and push. What the tests read from a card is at the end of its `show.js` (`window.card`).

## The two Chinese New Year cards
They share everything in `public/chinese-new-year/`: the scene and the touches (`show.js`), the games (`games.js`), the music, the words, the look (`card.css`) and the drawings. Each card's own `index.html` names its game in `data-game`, and its own folder holds its pictures. A change in the shared files changes both cards, also those already sent.

The games are for people in their 60s and 70s who have never played one: one thing to do, every touch helps wherever it lands, and nobody can lose. If nobody touches the screen for 30 seconds (`WAIT` in `games.js`), the sheep finish by themselves.

Cards sent on 1 January 2027, before there were two, open the 年獸 card.

## The four birthday cards
They share `public/birthday/`: `engine.js` (names, letters that fit, the first tap, the wait, sparks, the order of events), `music.js`, `card.css` and `words.js`. Each card is a scene of its own in `public/birthday-<name>/`: `scene.js` (where things stand, what the tap sets off, what a touch does), `look.css`, `words.js`, its drawings and its pictures. A change in the shared folder changes all four, also those already sent.

- If nobody touches the card for 30 seconds (`WAIT` in `engine.js`) it goes on by itself. A phone allows no sound before the first tap, so it then plays without music, and the hint says how to get it.
- The candles stay lit, and no card shows an age: the owner chose both.
- On the mahjong card a name gets one tile for each letter while that stays easy to read, otherwise one long tile (`deal` in its `scene.js`).

## Publish
Push to `main`. Cloudflare publishes it by itself. `wrangler.jsonc` must carry the project's name in Cloudflare.

## Music and fonts
The Christmas card's music is the traditional "Auld Lang Syne", arranged for it and played live by the page. The Chinese New Year card's is the traditional Cantonese piece 旱天雷; its melody is written out in `public/chinese-new-year/music.js`, with an accompaniment made for the card. The birthday cards play the traditional birthday song (1893, in the public domain) in four arrangements written for them, with a tune of their own in between: Chinese strings and flute, a music box, 1980s pop, and a street band with a whistling sparrow. The fonts are free to use; their licences are in `public/fonts/`. `birthday-brush.woff2` holds only 福壽安康食糊！. `card-brush-2.woff2` holds only the characters that the Chinese New Year card uses for its title and blessings: a new blessing needs its characters added from Yuji Boku. Phones keep fonts for a long time, so a changed font file needs a new name.

## Test
`npm ci`, `npm run dev` (with a test key for the owner), then `python3 tests/create.py` (access, choosing, names, links, old links) and `python3 tests/phones.py` (every iPhone screen from iPhone 14 on; `CARD=chinese-new-year` and `CARD=chinese-new-year-wool` for those cards), `python3 tests/sheep.py` (the two games) and `python3 tests/birthday.py` (the four birthday cards, played to the end on every screen; about 15 minutes, `CARD=birthday-cake` for one of them).
