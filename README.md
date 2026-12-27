# PocketAngband

PocketAngband brings the classic single-player dungeon roguelike [Angband](https://github.com/angband/angband) to iPhone and Android. It runs the original Angband 4.2.6 engine in the browser with a portrait layout, touch controls, and a choice of ASCII or tiles. Download the game once and play offline.

PocketAngband’s ideas were inspired by [PocketZot](https://github.com/pocketzot/pocketzot).

<p>
  <a href="screenshots/hello.webp"><img src="screenshots/hello.webp" width="280" alt="The player and Morgoth trade spells on the PocketAngband welcome screen in the dark Atlas theme."></a>
  <a href="screenshots/ascii.png"><img src="screenshots/ascii.png" width="280" alt="Elenor, a level 50 mage with all 30 spells learned, fights Sauron at 4,950 feet as he summons ringwraiths. The ASCII map and touch controls appear in both Atlas themes, split diagonally with dark on the left and light on the right."></a>
</p>

## Play on GitHub Pages

1. [Open PocketAngband](https://eugene-lesnov.github.io/pocketangband/) on your phone and wait for the first download to finish.
2. Start a new game or select an existing character. You can also add PocketAngband to your home screen from the browser menu or share sheet.
3. Use **Menu → Save and quit** to save your progress. Saves are stored in your browser, so keep the site's data when clearing browsing history.

## Run a release locally

Download `pocketangband-web.zip` from [GitHub Releases](https://github.com/eugene-lesnov/pocketangband/releases) and run these commands with Python 3 from the download directory. Use an empty or absent `dist/`.

```sh
python3 -m zipfile -e pocketangband-web.zip dist
python3 -m http.server 8749 --bind 127.0.0.1 --directory dist
```

## Build and run locally

On Linux, you'll need Git, Bash, GNU Make, GNU tar, Python 3.10 or newer, and Emscripten 4.0.7. Activate that SDK version in your build shell, or use Docker: when `emcc` 4.0.7 is not active, `build.sh` reruns itself in the `emscripten/emsdk:4.0.7` image, so no separate SDK installation is needed. [Emscripten setup instructions](https://emscripten.org/docs/tools_reference/emsdk.html#how-do-i-install-a-specific-version)

```sh
git clone https://github.com/eugene-lesnov/pocketangband.git
cd pocketangband
bash build.sh
python3 serve.py
```

`build.sh` caches the pinned Angband tag in `.cache/angband` and verifies its commit, so later builds reuse the checkout instead of downloading it again. For an offline build or another source, pass a local checkout containing that commit with `bash build.sh /path/to/angband`.

The release's `pocketangband-source.tar.gz` already includes Angband. Run `bash build.sh` from the extracted source directory, then use the `http.server` command above to serve `dist/`.

Build into an empty or absent `dist/`, then [open PocketAngband locally](http://127.0.0.1:8749/).
