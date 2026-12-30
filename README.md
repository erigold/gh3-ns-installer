# GH3 Switch — Web Installer (`2026.12.29.1`)

Instalador web no oficial de **Guitar Hero III: Legends of Rock** para Nintendo Switch (port `gh3-nx` / **GH3-NS `0.7.0`**). Todo se procesa localmente en tu navegador; tus archivos originales del juego nunca se suben a ningún servidor.

**Installer estable `2026.12.29.1` (mantenimiento).** Empaqueta **GH3-NS `0.7.0`** (multijugador local de dos jugadores, Change Grip/Order nativo, sensores Joy-Con independientes por jugador, caché híbrida de shaders/pipelines + recuperación SPIR-V, guardados unificados en 5 idiomas, exportación de logros `names.toml`, modalidades `Controller`, `Guitar Strumming` y `Guitar Tap`), sirve el manifiesto de actualizaciones de **GH3-NS Launcher `1.0.1`** e incluye secciones de Features y FAQ en la web. El sitio estático público valida tu disco, comprueba su inventario y ofrece el conversor de canciones personalizadas (`public_binaries_authorized: false`: la generación del ZIP con NRO requiere una copia local privada con el NRO verificado). [Guía de instalación](docs/INSTALL.md) · [Manifiesto](release/manifest.json)

## Requisitos (archivos originales del usuario)

- Copia personal del disco Xbox 360 **USA/Europe Multi5** (`default.xex` SHA-256 `dd2ca1ab1452c69d06484653fac43d5b3efe5c4bfa87655bf8dddfa6429b873e`, `10,858,496` bytes, y los 658 archivos de `DATA/`).
- El instalador rechaza `USA Rev 1` y dumps modificados o incompletos.

## Instalación limpia y actualización

1. **Game Installer (instalación limpia):** Selecciona tu `.iso` o carpeta extraída (`default.xex` + `DATA/`), elige idioma inicial (`English`, `Deutsch`, `Français`, `Español`, `Italiano`), descarga `gh3-switch.zip` y extráelo en la raíz de la microSD (`sdmc:/switch/gh3-nx/`). Por defecto queda en modalidad **Controller** y frecuencias stock a 720p portátil.
2. **Game Updater (actualización preservando datos):** Selecciona el `default.xex` de tu instalación y descarga `gh3-switch-update.zip`.
   - El ZIP de actualización conserva intacto tu `gh3.toml` existente, modalidad de control (incluido el fallback histórico `input_guitar_alt = true` si `input_control_mode` está ausente), idioma, partidas guardadas, perfiles, logros y canciones personalizadas.
   - En modo carpeta (experimental), el actualizador añade solo las claves nuevas faltantes sin sobrescribir preferencias personalizadas ni inyectar `input_control_mode` sobre `input_guitar_alt`.
3. **GH3-NS Launcher (opcional):** Puedes descargar [GH3-NS Launcher `1.0.1`](https://github.com/erigold/gh3-ns-launcher/releases/latest) para gestionar controles (`Controller` / `Guitar Strumming` / `Guitar Tap`), sensibilidades, idioma, canciones por Wi-Fi, logros, backups y actualizaciones. GH3-NS funciona de forma independiente sin el launcher.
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
