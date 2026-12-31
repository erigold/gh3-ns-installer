# GH3 Switch — Web Installer (`2026.12.31.1`)

Instalador web no oficial de **Guitar Hero III: Legends of Rock** para Nintendo Switch (port `gh3-nx` / **GH3-NS `0.7.2`**). El navegador procesa tus archivos originales del juego de forma local.

**Installer estable `2026.12.31.1`.** El instalador y el actualizador empaquetan el NRO verificado de **GH3-NS `0.7.2`** (corrección de corrupción gráfica al reanudar tras pausas prolongadas y cobertura completa de *Downloaded Songs*) y ofrecen **Launcher `1.0.2`** como aplicación complementaria. El sitio valida tu copia del juego y ofrece el conversor de canciones personalizadas. [Guía de instalación](docs/INSTALL.md) · [Manifiesto](release/manifest.json)

## Requisitos (archivos originales del usuario)

- Copia personal del disco Xbox 360 **USA/Europe Multi5** (`default.xex` SHA-256 `dd2ca1ab1452c69d06484653fac43d5b3efe5c4bfa87655bf8dddfa6429b873e`, `10,858,496` bytes, y los 658 archivos de `DATA/`).
- El instalador rechaza `USA Rev 1` y dumps modificados o incompletos.

## Instalación limpia y actualización

1. **Game Installer (instalación limpia):** Selecciona tu `.iso` o carpeta extraída (`default.xex` + `DATA/`), elige idioma inicial (`English`, `Deutsch`, `Français`, `Español`, `Italiano`), descarga `gh3-switch.zip` y extráelo en la raíz de la microSD (`sdmc:/switch/gh3-nx/`). Por defecto queda en modalidad **Controller** y frecuencias stock a 720p portátil.
2. **Game Updater (actualización preservando datos):** Selecciona el `default.xex` de tu instalación y descarga `gh3-switch-update.zip`.
   - El ZIP de actualización conserva intacto tu `gh3.toml` existente, modalidad de control (incluido el fallback histórico `input_guitar_alt = true` si `input_control_mode` está ausente), idioma, partidas guardadas, perfiles, logros y canciones personalizadas.
   - En modo carpeta (experimental), el actualizador añade solo las claves nuevas faltantes sin sobrescribir preferencias personalizadas ni inyectar `input_control_mode` sobre `input_guitar_alt`.
3. **GH3-NS Launcher (opcional).** Puedes descargar la versión `1.0.2` para gestionar controles (`Controller` / `Guitar Strumming` / `Guitar Tap`), efectos y sensibilidades de Joy-Con, canciones por Wi-Fi, logros, backups y actualizaciones. [GH3-NS Launcher 1.0.2](https://github.com/erigold/gh3-ns-launcher/releases/tag/v1.0.2)
4. **Custom Song Converter:** Convierte carpetas de Clone Hero localmente con Pyodide y WebAssembly y cópialas a `sdmc:/switch/gh3-nx/gh3/0000000000000000/415607F7/00000002/`.

La descarga de `.zip` es el método validado; la escritura directa a la microSD continúa marcada como experimental.

## Verificación en host

```bash
npm test
python3 -m pytest -q tests
bash tools/check_no_game_content.sh
python3 tools/build_site.py --out out/site
bash tools/check_no_game_content.sh out/site
```

## Licencias

Distribuido bajo **GPL-3.0** con avisos completos en [LICENSE](LICENSE) y [NOTICES.md](NOTICES.md). Utiliza exclusivamente tu propia copia legal del juego.
