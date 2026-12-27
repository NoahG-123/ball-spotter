# Ball Spotter

A small labelling game: tap the middle of the volleyball. Static website, no build step.
Live at https://noahg-123.github.io/ball-spotter/ and connected to the real server; you need a personal code to sign in.

- `index.html` is the app; the `*.dc.html` files are its screens.
- `api.js` is the only file that talks to the server. While `config.js` has no address, `demo-api.js` answers instead with made-up data: **nothing is saved online.**
- `session.js` holds the picture queue, unsent answers and Undo (up to 10 answers back).
- `drawings.js` draws the practice pictures. The tutorial's two real pictures come from the server after signing in.
- To run it here: `py -m http.server` in this folder, then open http://localhost:8000. The real server only accepts the live site, so empty the address in
  your copy of `config.js` to get the demo (never push that change).

Never put match pictures, check answers, real helper codes or database passwords in this repository. It is public.
