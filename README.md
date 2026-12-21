# GH3 Switch

Instalador web no oficial de **Guitar Hero III: Legends of Rock** para Nintendo Switch (port `gh3-nx`). El navegador procesa los archivos del juego en tu computadora.

**Installer estable 2026.12.21.2.** Permite elegir el idioma del juego al preparar una instalación limpia y usa el mismo NRO estable `0.5.0-69d4437`. El sitio estático identifica el disco compatible, comprueba su inventario y ofrece el conversor de canciones. Para generar un ZIP de instalación o actualización, sirve en privado una copia con el NRO verificado del manifiesto. [Guía de instalación](docs/INSTALL.md) · [Manifiesto](release/manifest.json)

## Instalación y actualización

1. **Game Installer.** Selecciona una ISO compatible o su carpeta extraída con `default.xex` y `DATA/`. Elige inglés, alemán, francés, español o italiano. Descarga `gh3-switch.zip` y extráelo en la raíz de la microSD.
2. **Game Updater.** Selecciona el `default.xex` de la instalación y descarga `gh3-switch-update.zip`. Extrae el ZIP a una carpeta temporal y copia sus tres archivos a la instalación existente. Así conservas el idioma en `gh3.toml`, el juego, las canciones y las partidas.
3. **Custom Song Converter.** Convierte canciones de Clone Hero localmente con Pyodide y WebAssembly. Copia cada carpeta de canción a la ruta de canciones personalizadas de tu instalación. [Rutas y primer arranque](docs/INSTALL.md)

La descarga del ZIP es el método validado. La escritura directa a la microSD sigue siendo experimental hasta probar el selector, los permisos y la recuperación con un lector físico.

| Navegador de escritorio | ZIP de instalación | ZIP de actualización |
|---|---|---|
| Chrome | Validado | Validado |
| Edge | Validado | Pendiente de una prueba específica |
| Firefox | Validado | Validado |
| Safari | Pendiente con ISO real | Pendiente |

Se admite el disco Xbox 360 USA/Europe de cinco idiomas (`default.xex` SHA-256 `dd2ca1ab…9b873e`, 658 archivos en `DATA/`). El instalador rechaza USA Rev 1. [Versiones probadas y limitaciones](docs/INSTALL.md#compatibilidad-y-limitaciones)

## Verificar el candidato

Requiere Node.js, Python, pytest, NumPy, LLVM/LLD con soporte para WebAssembly y ffmpeg.

```bash
npm test
python3 -m pytest -q tests
bash tools/check_no_game_content.sh
python3 tools/build_site.py --out out/pages/gh3-ns-installer
bash tools/check_no_game_content.sh out/pages/gh3-ns-installer
python3 tools/serve.py 8194 out/pages
```

Abre `http://127.0.0.1:8194/gh3-ns-installer/`. Para probar el ZIP en privado, coloca el NRO en la ruta que indica el manifiesto, `release/builds/gh3-nx-0.5.0-69d4437.nro`. Usa otra carpeta de salida y añade `--with-builds`. [Preparación de Pages y publicación](docs/RELEASES.md) · [Cambios](CHANGELOG.md)

`node tools/package_node.mjs <juego|imagen.iso> <salida>` genera el paquete desde Node para compararlo con la salida del navegador.

## Licencias

El instalador se distribuye bajo GPL-3.0, con los avisos de cada dependencia. Usa tu propia copia legal del juego y conserva los paquetes de instalación y actualización para uso personal. [Licencia](LICENSE) · [Avisos](NOTICES.md) · [Inventario de distribución](docs/RELEASES.md#inventario-de-distribución)
