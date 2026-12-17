# Validation record

## Historical host runs

The hardware checkpoint and the release candidate checks are recorded separately. [Phase 6 and 6.1 validation](VALIDATION-RC.md)

Host tests only. **No run on a Nintendo Switch is recorded here**: HARDWARE PASS and GAMEPLAY PASS for packages made by
this installer are PENDING. Date of the runs: 2026-12-17, macOS arm64, local test server (`tools/serve.py`), NRO
`3c562b4a…efd` (the one with hardware PASS in `gh3-ns`, `docs/sessions/2026-12-14-portable-game-builder.md`).

## Installer (real game files, 3.41 GB, 663 files in the package)

| Check | Result |
|---|---|
| Package from the extracted folder (Node) | CONFIRMED. 658/658 inventory files matched; `DATA/` identical to the source (only `$SYSTEMUPDATE` and `.DS_Store` excluded, by design). |
| NRO, `gh3.toml`, `LICENSES.txt` against the native Game Builder package | CONFIRMED identical (SHA-256). `README-INSTALL.txt` differs (own text). |
| Zip from Node, `unzip -t` and `zipfile.testzip` | CONFIRMED. Extracted tree identical to the folder package. |
| Package from a disc image | CONFIRMED on a **synthetic** XDVDFS image made from the real files (`tools/make_xiso.mjs`), identical to the folder package. Not a real Redump/Xbox disc. |
| Zip downloaded in Chrome 158 (service worker) | CONFIRMED. `unzip -t` clean, extracted tree identical to the Node package. |
| Zip downloaded in Playwright Firefox (build 1466) and Playwright WebKit 18.2 | CONFIRMED for size, `unzip -t` and the per-entry CRC list, equal to Chrome's. Playwright builds, not release Firefox/Safari. |
| Write to a folder (File System Access API) in Chrome | CONFIRMED against an OPFS directory handle standing in for `showDirectoryPicker()`: 663 files, 3.663.611.365 bytes. The real picker and a real SD card were not used. |
| Updater (`default.xex` + installed NRO) | CONFIRMED: recognises the installed NRO as the current build; the update zip holds the NRO, `gh3.toml`, `LICENSES.txt`, `README-INSTALL.txt` and no game files. |

Writing to a folder in headless Chrome failed once with `exceed its storage quota` before the run above: the OPFS quota
of a default headless context was too small for 3.4 GB. A persistent profile (10 GB quota) passed. The page reports the
error; it is a limit of the stand-in, not of the real picker.

### Time and memory (one run each, same Mac, not a benchmark)

| Path | Time | Peak memory |
|---|---|---|
| Node, folder output | 4 s | 164 MB RSS (script), 451 MB max resident (`time -l`) |
| Node, zip output | 6.6 s | 228 MB RSS, 487 MB max resident |
| Node, from the synthetic ISO | 5 s | 380 MB RSS |
| Chrome, zip download | ~10 s | ~1.03 GB, sum of all Chrome processes sampled once a second |
| Firefox / WebKit, zip download | 18 s / 8 s | not measured |

Memory stays far below the package size, so the package is streamed, not held in memory.

## Custom Song Converter in the browser (Pyodide 0.27.5 + `xma1.wasm`, Chrome)

Synthetic songs only (sine-wave stems, the test chart of `tests/test_gh3_converter.py`).

- CONFIRMED: loads, previews the song, converts and offers a zip with the 9 files the CLI produces, with the same names.
  5 s song: 0.46 s; 40 s song: 1.54 s.
- CONFIRMED: 7 of 9 files are byte-identical to the Python/ffmpeg CLI (all `.pak.xen`, the chart/QB side).
- **Not identical: `<id>.fsb.xen` and `<id>.dat.xen` (the audio).** Decoded from the encrypted FSB headers:

  | Stream (40 s song) | Browser | CLI |
  |---|---|---|
  | preview, samples | 1.323.000 (30 s) | 1.102.500 (25 s) |
  | song, samples | 1.896.300 | 1.896.300 |
  | song / guitar XMA bytes | 456.704 / 491.520 | 456.704 / 491.520 |
  | rhythm XMA bytes | 389.120 | 387.072 |

  Two causes are visible in the code, not in this repository's changes: the browser builds a 30 s preview
  (`audio_browser.js`, `buildPreviewI16(..., 30.0)`) and the CLI a 25 s one (`audio.py`); and the browser decodes with
  WebAudio while the CLI uses ffmpeg. The converter's own test (`test_web_poc_build_and_9_of_9_bit_exact_equivalence`)
  only promises that the *same PCM* gives identical output through WASM and the native encoder, and it still passes.
  Whether a browser-converted song plays correctly in GH3 on a Switch is **PENDING**; the converter was left unchanged.

## Not done

- Any run on a Switch: installing a package made here, Application Mode boot, menus, an original song, a converted custom
  song, audio/controls/Star Power, score persistence. PENDING (physical steps).
- Safari and Firefox releases, Edge, and the real folder picker on a removable drive.
- Resuming an interrupted browser write to a folder (files already complete are kept; the package is rewritten from the start).
