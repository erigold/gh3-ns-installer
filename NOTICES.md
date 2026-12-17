# Third-party notices

| Component | Where | Licence |
|---|---|---|
| [nfsmw-nx-installer](https://github.com/StevensND/nfsmw-nx-installer) by StevensND, commit 915a9d4 | `lib/iso.js` and `lib/zip.js` (unchanged), `sw.js`, `worker.js`, `app.js` (adapted; each file says so at the top) | GPL-3.0 |
| [the-simpsons-game-nx-installer](https://github.com/R-drg/the-simpsons-game-nx-installer) by R-drg, commit 6ef7407 | `lib/installer.js` (structure and helpers), `tools/serve.py` (test server) | GPL-3.0 |
| [gh3-ns](https://github.com/erigold/gh3-ns) | `lib/xex.js` (JavaScript port of `tools/check_xex.py`), `tools/gh3_converter/`, `tools/web_converter/`, `tools/check_no_game_content.sh`, `.github/workflows/pages.yml` | GPL-3.0 |
| [smol-toml 1.9.1](https://github.com/squirrelchat/smol-toml) | TOML parser and serializer in lib/vendor/smol-toml | BSD-3-Clause |
| Pyodide v0.27.5 (loaded at run time from jsDelivr) | `converter/worker.js` | MPL-2.0 / PSF-2.0 / MIT |
| Onyx Music Game Toolkit, XMA1 encoder | `tools/gh3_converter/xma/` (compiled to `converter/xma1.wasm`) | GPL-3.0 |

Not included in this repository and not redistributed by it:

- The port itself (`release/builds/*.nro`, git-ignored) and its licences (`release/LICENSES.txt`, from
  https://github.com/erigold/gh3-ns). Its source is at that repository.
- The game. Nothing from the disc is in this repository (`tools/check_no_game_content.sh` enforces it).
- Guitar Hero III is a trademark of its owners. This is an unofficial fan project, not affiliated with Activision,
  Neversoft, Microsoft or Nintendo.
