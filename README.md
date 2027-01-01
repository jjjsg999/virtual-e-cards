# Virtual e-cards

A New Year card with one link per person. Tap the star: it flies around the tree, lights it and writes the receiver's name in sparks, with music and baubles that chime.

- **Creation page:** https://virtual-e-cards.jjjsg999.workers.dev/create
- **The card:** https://virtual-e-cards.jjjsg999.workers.dev/#for-... (only from a link that the creation page made)

## The two pages
- **`/create`** is for the sender. Put one name per line, who it is from, a message if wanted, and English or 繁體中文. Each person gets a link with WhatsApp, Share, Copy and Open. The draft stays in that browser.
- **`/`** is what the receiver sees. It is read-only and has no way to the creation page. A card always shows both names: without a receiver and a sender the star does not start, and the page asks for the full link.

The names are in the link itself, after the `#`, so they never reach the server and nothing is stored. Anyone who has a link can read the names in it. A link typed by hand works too, but then the names do reach the server: `/?to=Mia&from=Leo&lang=en&msg=...`

## Turn the receiver's "Make one with names" button back on
In `public/show.js`, change `const INVITE=false` to `true`. It appears at the end of the card and opens `/create`.

## Publish
Push to `main`. Cloudflare publishes it by itself. `wrangler.jsonc` must carry the project's name in Cloudflare.

## Files
- `public/index.html`, `public/show.js`: the card (scene, music, touch)
- `public/create.html`, `public/create.js`: the creation page
- `public/words.js`: the words in both languages, and the names inside a link
- `public/share.jpg`: the picture in WhatsApp's link preview. `public/scene.webp`: the picture on the creation page

The music is the traditional "Auld Lang Syne", arranged for this card and played live by the page. The fonts are free to use; their licences are in `public/fonts/`.

## Test
`npm ci`, `npx wrangler dev --port 8790`, then `python3 tests/phones.py` (every iPhone screen from iPhone 14 on) and `python3 tests/create.py`.
