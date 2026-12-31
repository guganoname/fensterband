# Lucy: Quellcode

- `build/dog.py`, `build/critters.py`: erzeugen Lucys und die Tiermodelle nach `src/gen/` (Python mit numpy und scikit-image)
- `src/lucy.js`: Posen, Gangarten, Mimik. `src/home.js`: Zuhause. `src/world.js`: Spaziergang. `src/games/`: die 30 Minispiele
- `src/icons.js`, `src/ui.js`, `src/hud.js`: gemaltes Interface

Bauen: `npm install`, dann `python3 build/pack.py safari11,ios11,chrome61 --min --pages`. Die entstandene `pages.html` ist die `index.html` im Ordner darüber. Danach in `src/pages/sw.js` die Cache-Nummer erhöhen und die Datei ebenfalls hochkopieren.

Tests: ohne `--pages` bauen, dann `python3 tests/bot.py` (Zufallseingaben) und `python3 tests/pilot.py` (geübter Spieler).
