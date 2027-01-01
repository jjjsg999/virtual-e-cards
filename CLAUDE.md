# Virtual e-cards: working notes

Read `README.md` first.

- The repository is public: no keys, no private links and no real names in code, tests, notes or commit messages.
- `main` is the live site. Links that people already have must keep opening, `/#for-...` and `/<card>/#for-...`: never change how `public/shared/link.js` reads a link, only add to it.
- Each card is a folder of its own. Work on one card must not change another that has been sent. Two exceptions: the two Chinese New Year cards share `public/chinese-new-year/`, and the four birthday cards share `public/birthday/`, so test them all after any change there.
- Their games are for people in their 60s and 70s with no experience of games: very simple, about five seconds, nobody can lose, and 30 seconds without a touch before the sheep help. The sheep have light faces. The owner asked for all of this.
- The birthday cards: one touch is enough, 30 seconds without a touch before a card goes on by itself, the candles stay lit, no ages. The owner asked for all of this. Their music is the birthday song in four styles.
- The creation page is for selected people only. Everything that belongs to it goes under `public/create/`, which `src/worker.js` guards. Never put `/create` among the exceptions in `run_worker_first`.
- The games library calls `Library` in `src/worker.js` (`welcome`, `farewell`, `pass`). Keep those names and what they return. Its own test of both sites together is `tests/makers.py` in `j-games-library`.
- A receiver's page is read-only and never links to or mentions the creation page.
- Never use "surprise" or 驚喜 in messages, link previews or cards: receivers took it for a scam. The WhatsApp message is ……送份[occasion]賀卡畀你。, the same for every card (`public/create/names.js`).
- Every card shows both names, the receiver's and the sender's.
- The Christmas tree stands still; the owner asked for that.
- Sizes of words are measured from the letters on the page and fitted again when the lettering arrives or the screen changes (`place()` in `show.js`). Never size words from a guess: on iPhones the lettering can arrive after the first tap.
- Sound may only start from a click (iPhone rule). The owner had the sound turned down by 30%: keep every card about as loud as the Christmas card (-20.6 dB on average).
- Run both tests in `tests/` before pushing, `tests/phones.py` once for each card (`CARD=<id>`), `tests/sheep.py` for the Chinese New Year games and `tests/birthday.py` for the birthday cards.
