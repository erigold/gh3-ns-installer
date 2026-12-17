# Releases and manifest

`release/manifest.json` is the single place that names versions, files, hashes and sizes. The page, the worker and the
tests read it; no URL or version is written anywhere else.

## What a build entry says

| Field | Meaning |
|---|---|
| `revisions[]` | Game releases. `xex_sha256` is the identity; the header (title id, media id, entry point) only names an unsupported release for the error message. A revision without `supported: true` never gets a build. |
| `builds[].revision` | The revision the port was recompiled from. One build per executable: generated code belongs to exactly one `default.xex`. |
| `builds[].files.{nro,config,licenses}` | `file` (relative to `release/`, or `url` for another host), `sha256`, `size`. Checked after download, before anything is packaged. |
| `builds[].source` | Repository, Runtime SDK hash and builder that made the NRO, so the build can be traced and rebuilt. |
| `builds[].updates_installations` | NRO SHA-256 values of installations the updater may replace. Anything else is reported as "not recognised". |
| `default_build` | Which build each revision installs. |
| `distribution` | `status` and `public_binaries_authorized`. While it is not `public`, the page says it is a development version and `test/manifest.test.mjs` keeps authorisation `false`. |

The SHA-256 is appended to every download URL, so a copy kept by the browser is never confused with another version.

## Development (now)

`release/builds/*.nro` is **git-ignored** and exists only on a developer machine. `tools/build_site.py` leaves it out of
the site unless `--with-builds` is given (local testing only). A site built without it identifies the game and checks
the files, but cannot finish a package: the port binary is missing, so the download fails with "downloadFailed". The
Pages workflow never adds it.

## Public distribution (not authorised yet)

Publishing an NRO (recompiled game code) is a decision that has not been taken. When it is:

1. Record the decision and its scope in `distribution` (`status: "public"`, `public_binaries_authorized: true`).
2. Attach `gh3-nx-<version>.nro` to a GitHub Release of this repository, or `erigold/gh3-ns`.
3. Point `files.nro.url` at the release asset and keep `sha256` and `size`. GitHub release assets do not send CORS
   headers for browsers; check that the chosen URL can be fetched from the Pages origin (or host the asset on Pages) and
   update `sw.js` and `lib/release.js` if it cannot.
4. Add a build entry for each new port version and move `default_build`. List older NRO hashes in
   `updates_installations`.
5. Run `npm test` and `pytest -q tests`; run `bash tools/check_no_game_content.sh out/site`.

Other projects having public binaries is not authorisation for ours.
