# Unit Converter

Convert any unit and any currency. One screen, on phone and computer.

- **43 categories, about 590 units and currencies**: money, length, weight, temperature, volume, speed, fuel, data,
  pressure, torque, blood sugar and more
- **Official exchange rates**, fetched each time the app opens. They are the daily reference rates that central banks
  publish, collected by [Frankfurter](https://frankfurter.dev). Offline, the app uses the last rates and says so
- **Favorites**: save any pair. Every favorite shows your amount converted as you type; tap one to use it
- **Search everything**: "japan" finds the yen, "pound" finds the weight and the currency
- Star units in the picker to keep them at the top
- Installable, works offline, light and dark themes
- No account, no server, no tracking: everything stays in the browser (`localStorage`)

No build step, no dependencies: plain HTML, CSS and JavaScript modules.

## Run it locally

```bash
npm start
```

Then open http://localhost:8017.

## Tests

```bash
npm test
```

## Deploy

Every push to `main` runs the tests and publishes `site/` to GitHub Pages (`.github/workflows/pages.yml`).
Set it up once in Settings → Pages → Source: GitHub Actions.

## Add a unit

Add a line to its category in `site/js/units.js`. The factor is how many base units one of it is.

## App icon

`python3 tools/make_icons.py` (needs Pillow) draws every icon file.
