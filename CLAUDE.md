# Virtual e-cards: working notes

Read `README.md` first.

- No real names in code, tests, notes or commit messages.
- `main` is the live site. Links that people already have must keep opening: never change how `words.js` reads a link, only add to it.
- The receiver's page stays read-only and has no link to `/create` while `INVITE` is false.
- Every card shows both names, the receiver's and the sender's.
- Sizes of words are measured from the letters on the page and fitted again when the lettering arrives or the screen changes (`place()` in `show.js`). Never size words from a guess: on iPhones the lettering can arrive after the first tap.
- Sound may only start from a click (iPhone rule).
- Run `tests/phones.py` after any change to the layout.
