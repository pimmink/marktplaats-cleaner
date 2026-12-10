# Marktplaats Cleaner

Hide unwanted listings on [Marktplaats](https://www.marktplaats.nl/) with a
small userscript. No account or build step is required.

## Features

- Hide listings containing a **Bezoek website** link, a common indicator of a
  business advertisement.
- Hide **Topadvertentie** listings and older promotional listing formats.
- Block seller names and title keywords, one per line. Matching is
  case-insensitive and matches part of the name or title.
- Enable or disable each built-in filter independently, pause all filtering,
  see the number of hidden listings, and reset settings to their defaults.
- Filter results added or changed after the page loads. Listings are restored
  when they no longer match or filtering is paused.

Website links, top ads, and older promotional formats are hidden by default;
the seller and keyword lists start empty.

## Installation

1. Install a userscript manager such as
   [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/), or
   [Greasemonkey](https://www.greasespot.net/) in a supported browser.
2. Open [the userscript](https://github.com/pimmink/marktplaats-cleaner/raw/refs/heads/main/marktplaats-cleaner.user.js)
   and confirm the installation in your manager. Alternatively, create a new
   userscript in the manager and paste the contents of
   [`marktplaats-cleaner.user.js`](marktplaats-cleaner.user.js).
3. Visit or reload a Marktplaats search-results page. Open **Marktplaats
   Cleaner** in the bottom-right corner to change the filters.

The script uses standard browser APIs and `@grant none`, rather than
manager-specific APIs, and is intended to work with the managers above.
Compatibility with every browser and manager version has not been verified.
Depending on your browser and extension, you may need to enable userscripts or
allow the extension to run on Marktplaats in its settings.

## Settings and privacy

Settings are stored in the browser's local storage for the Marktplaats origin,
not in an account. They persist across visits in the same browser profile and
are shared between tabs on that origin. Clearing site data removes them; other
origins and browser profiles have separate settings. If storage is unavailable,
settings work only until the page is reloaded. The site can access its own local
storage. The script does not send settings or listing data to an external
service.

## Limitations

The script uses the site's Dutch labels and listing markup as signals. A
business without a website link may remain visible, and a private listing with a
website link or a top-ad label may be hidden. Seller and keyword filters can
also hide unintended matches. Site changes can break detection. Listings are
hidden in the page, not removed from Marktplaats or your account.

If the panel is missing, check that your manager and this script are enabled
for Marktplaats, then reload the page. If a listing is incorrectly hidden,
adjust the filters in the panel or pause filtering. Please report changed
markup or other problems through the repository's issue tracker.

## Development

No dependencies or build step are needed. To run the browser checks, serve the
repository from its root:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/tests/browser.html` in a browser and check for
`PASS`. The fixture covers the current and older listing formats, settings,
restoring listings, and dynamic changes. It does not replace a smoke test with
a userscript manager on the live site.
