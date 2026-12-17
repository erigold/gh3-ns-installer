# Third-party notices

| Component | Where | Licence |
|---|---|---|
| [nfsmw-nx-installer](https://github.com/StevensND/nfsmw-nx-installer) by StevensND, commit 915a9d4 | `lib/iso.js` and `lib/zip.js` (unchanged), `sw.js`, `worker.js`, `app.js` (adapted; each file says so at the top) | GPL-3.0 |
| [the-simpsons-game-nx-installer](https://github.com/R-drg/the-simpsons-game-nx-installer) by R-drg, commit 6ef7407 | `lib/installer.js` (structure and helpers), `tools/serve.py` (test server) | GPL-3.0 |
| [gh3-ns](https://github.com/erigold/gh3-ns) | `lib/xex.js` (JavaScript port of `tools/check_xex.py`), `tools/gh3_converter/`, `tools/web_converter/`, `tools/check_no_game_content.sh`, `.github/workflows/pages.yml` | GPL-3.0 |
| [smol-toml 1.9.1](https://github.com/squirrelchat/smol-toml) | Parser and serializer in `lib/vendor/smol-toml` | [BSD-3-Clause](lib/vendor/smol-toml/LICENSE) |
| [Pyodide v0.27.5](https://github.com/pyodide/pyodide/tree/0.27.5) | Loaded at run time from jsDelivr by `converter/worker.js` | MPL-2.0 for Pyodide, PSF-2.0 for CPython, MIT/NCSA for Emscripten |
| [Onyx Music Game Toolkit](https://github.com/mtolly/onyx), XMA1 encoder | `tools/gh3_converter/xma/` (compiled to `converter/xma1.wasm`) | [GPL-3.0](LICENSE) |
| [FFmpeg WMA Pro tables](https://github.com/FFmpeg/FFmpeg/blob/n7.1/libavcodec/wmaprodata.h) | `tools/gh3_converter/xma/xma_tables.h` (included in the WASM) | [LGPL-2.1-or-later](docs/licenses/COPYING.LGPLv2.1) |

The FFmpeg tables carry copyright © 2007 Baptiste Coudurier, Benjamin Larsson and Ulion, and © 2008–2009 Sascha Sommer. The complete source and build script for the WASM, and the Python source for the converter ZIP, are available at the source revision used by this candidate. [Corresponding source](https://github.com/erigold/gh3-ns-installer/tree/84edb10f35de9b5918b163671b4a0f25820ba8bc/tools/gh3_converter)

`release/LICENSES.txt` carries the port's license texts and attributions. The NRO remains a private build because it contains recompiled game code. The browser reads the original game files from the user's computer. Guitar Hero III and associated marks belong to their owners. This is an unofficial fan project. [Port source and notices](https://github.com/erigold/gh3-ns)
