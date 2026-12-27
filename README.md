# Ball Spotter

A small labelling game: tap the middle of the volleyball. Static website, no build step.

- `index.html` is the app; the `*.dc.html` files are its screens.
- `api.js` is the only file that talks to the server. While `config.js` has no address, `demo-api.js` answers instead with made-up data: **nothing is saved online.**
- `drawings.js` draws the practice pictures.
- To run it here: `py -m http.server` in this folder, then open http://localhost:8000

Never put match pictures, check answers, real helper codes or database passwords in this repository. It is public.
