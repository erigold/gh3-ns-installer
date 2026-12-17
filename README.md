# gh3-ns-installer

Instalador web de **Guitar Hero III** para Nintendo Switch (port `gh3-nx`). Corre en el navegador: los archivos del
juego nunca salen de tu computadora.

> Instalador web de Guitar Hero III para Nintendo Switch. Todo se procesa localmente en el navegador; el repositorio
> no contiene el juego ni el port compilado.

**Estado: en desarrollo.** No es un instalador públicamente distribuible todavía (ver `docs/RELEASES.md`).

## Qué hace

1. **Game Installer**: a partir de tu disco (imagen `.iso`, carpeta extraída o `default.xex` + `DATA/`), identifica la
   versión por el SHA-256 de `default.xex`, comprueba cada archivo de `DATA/` contra el inventario del disco validado
   (tamaño y CRC-32) y genera `sdmc:/switch/gh3-nx/` como `.zip` en streaming o escribiéndolo en una carpeta.
2. **Game Updater**: actualiza el port en una instalación existente. El ZIP conserva `gh3.toml` al extraerlo. La escritura directa conserva las preferencias y agrega los valores predeterminados de las propiedades raíz que falten.
3. **Custom Song Converter** (`converter/`): convierte canciones de Clone Hero al formato de GH3. Es el conversor de
   `erigold/gh3-ns`, sin cambios, con Pyodide y WebAssembly.

## Versiones soportadas

| Release | `default.xex` SHA-256 | Estado |
|---|---|---|
| USA/Europe (disco de 5 idiomas) | `dd2ca1ab…9b873e` | soportada (inventario de 658 archivos) |
| USA Rev 1 | — | no soportada: el port no está compilado para ella |

Cualquier otro ejecutable se rechaza. Ver `release/manifest.json`.

## Estructura del paquete

```text
sdmc:/switch/gh3-nx/
  gh3-nx.nro          port (del manifiesto, SHA-256 comprobado)
  gh3.toml            configuración del port
  LICENSES.txt
  README-INSTALL.txt
  game/
    default.xex
    DATA/...
```

Las canciones personalizadas van en `sdmc:/switch/gh3-nx/gh3/0000000000000000/415607F7/00000002/` (una carpeta por
canción); el paquete no la crea, el `README-INSTALL.txt` lo explica.

El NRO, `gh3.toml` y `LICENSES.txt` son idénticos por SHA-256 a los del paquete del Game Builder nativo de `gh3-ns`;
`README-INSTALL.txt` es propio del instalador (texto distinto) y `game/` se copia de tu disco.

## Actualizar desde el navegador

Cierra el juego antes de actualizar. El ZIP de actualización contiene el NRO, las licencias y las instrucciones. Extráelo en la raíz de la microSD. Las preferencias, el juego, las canciones y las partidas permanecen en sus rutas de instalación.

Para escribir directamente, selecciona la raíz de la microSD que contiene la instalación. El navegador prepara las escrituras y conserva temporalmente una copia de los archivos que va a reemplazar. Si se desconecta la tarjeta, vuelve a seleccionarla en el actualizador para recuperar el estado anterior antes de iniciar el juego. La microSD debe tener espacio para las copias y las escrituras temporales. Si el TOML contiene un error, corrígelo antes de reintentar.

## Desarrollo

```bash
npm test                                   # pruebas del instalador (node:test, sin dependencias)
python3 -m venv .venv && .venv/bin/pip install pytest numpy
.venv/bin/python -m pytest -q tests        # pruebas del conversor y equivalencia WebAssembly
bash tools/check_no_game_content.sh        # auditoría: nada del juego en el repositorio
python3 tools/build_site.py --out out/site # sitio estático para GitHub Pages
python3 tools/serve.py 8194 out/site       # servidor local
```

Para probar la descarga completa en local, copia el NRO validado a `release/builds/` (ignorado por Git) y construye con
`--with-builds`. Ese archivo no se publica.

`tools/package_node.mjs <juego|imagen.iso> <salida>` genera el mismo paquete desde Node, con el código de `lib/`, para
comparar con el navegador.

## Licencias

GPL-3.0 (ver `LICENSE` y `NOTICES.md`). Este es un proyecto de fans no afiliado con Activision, Neversoft, Microsoft
ni Nintendo. Usa tu propia copia legal del juego.
