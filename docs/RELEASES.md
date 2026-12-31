# Installer estable 2026.12.31.1 (GH3-NS 0.7.2)

Game Installer y Game Updater seleccionan **GH3-NS `0.7.2`** (`65 075 254` bytes, SHA-256 `249ade86cdc435a750d279f10d6699099d22589d4c0ef982324efa631ef7c722`) para Multi5, corrigiendo la corrupción gráfica intermitente al reanudar tras pausas prolongadas y sustituyendo el workaround `0ab30a6` de `0.7.1`. GitHub Pages sirve el NRO publicado en GitHub Releases tras comprobar su tamaño y SHA-256. **GH3-NS Launcher `1.0.2`** permanece sin cambios. [Release de GH3-NS](https://github.com/erigold/gh3-ns/releases/tag/v0.7.2) · [Manifiesto](../release/manifest.json)

---

# Installer estable 2026.12.30.2 (GH3-NS Launcher 1.0.2)

El manifiesto del Launcher ofrece `1.0.2` mediante Update Manager y verifica el NRO de GitHub Releases de 10 360 498 bytes con SHA-256 `59c43dd1d3cce47bc8dac9aadd184962f9e7c3bada9c7ec7a00ea67b1cf2af42`. El instalador sigue sirviendo GH3-NS `0.7.1` para Multi5. [Release del Launcher](https://github.com/erigold/gh3-ns-launcher/releases/tag/v1.0.2) · [Manifiesto del Launcher](../release/launcher-manifest.json)

---

# Installer estable 2026.12.30.1 (GH3-NS 0.7.1)

Game Installer y Game Updater seleccionan GH3-NS `0.7.1` para Multi5. GitHub Pages sirve el mismo NRO de GitHub Releases tras comprobar el tamaño y SHA-256 del manifiesto. Game Updater genera un ZIP con el NRO, los avisos de licencia y las instrucciones de instalación. [Release de GH3-NS](https://github.com/erigold/gh3-ns/releases/tag/v0.7.1) · [Manifiesto](../release/manifest.json)

---

# Installer estable 2026.12.29.1 (GH3-NS 0.7.0 & Launcher 1.0.1 — Mantenimiento)

La versión `2026.12.29.1` selecciona por defecto **GH3-NS `0.7.0`** (multijugador local de dos jugadores, soporte nativo Change Grip/Order, entradas independientes en las tres modalidades de control y sensores Joy-Con independientes por jugador), actualiza `release/launcher-manifest.json` a **GH3-NS Launcher `1.0.1`** (icono oficial, soporte de arranque para compilaciones estructuralmente válidas de GH3-NS con SHA-256 desconocido y entrada de catálogo `0.7.0`), e incorpora las secciones de Features y FAQ en la web estática. [Guía de instalación](INSTALL.md) · [Manifiesto GH3-NS](../release/manifest.json) · [Manifiesto Launcher](../release/launcher-manifest.json)

- `public_binaries_authorized` permanece en **`false`** para GH3-NS (`0.7.0`); el NRO del juego no se distribuye públicamente en GitHub Pages ni en GitHub Releases.
- La plantilla `release/gh3.toml` (`7.568` bytes, SHA-256 `4ab10fedacc26915b4f4b76757116aeb3be9c137a2934cf33b0ae54df71417c7`) permanece sin cambios respecto a `2026.12.28.1`.

| Componente | Bytes | SHA-256 |
|---|---:|---|
| `builds/gh3-nx-0.7.0.nro` (privado) | 65.075.254 | `27975200e72f7b7598016e0472b4c96ebd21160b034dd1e2cf171ca9a6527358` |
| `gh3.toml` (sin cambios, esquema v1) | 7.568 | `4ab10fedacc26915b4f4b76757116aeb3be9c137a2934cf33b0ae54df71417c7` |
| `gh3-ns-launcher.nro` `1.0.1` (GitHub Releases autorizado) | 10.380.978 | `32cbd3893d66cdca1259448df774d50c9a738eb428e154e2ef6cc222c3d028b0` |

### Rollback a 2026.12.28.1

Para volver en consola a `0.6.0`, cierra GH3-NS y sustituye `switch/gh3-nx/gh3-nx.nro` por la copia privada de `0.6.0` (`234146193d5708a07f863a7abaa740578b7a5b598591b9dc0f7540b0fac53598`). Para restaurar GitHub Pages, despliega desde el tag `v2026.12.28.1`.

---

# Installer estable 2026.12.28.1 (candidato Phase 9)

La versión `2026.12.28.1` selecciona por defecto el candidato consolidado **`0.6.0`** de GH3-NS (Phase 8.1 Shader & Pipeline Cache Preparation + recuperación SPIR-V, Phase 8.2 modalidades de control y sensibilidad independiente de Whammy/Star Power, y Phase 8.2.1 modo **Guitar Tap** + corrección de fusión 6-DOF Joy-Con R) y publica el manifiesto independiente del **GH3-NS Launcher `1.0.0`** en `release/launcher-manifest.json`. [Guía de instalación](INSTALL.md) · [Manifiesto GH3-NS](../release/manifest.json) · [Manifiesto Launcher](../release/launcher-manifest.json)

- `public_binaries_authorized` permanece en **`false`** para GH3-NS (`0.6.0`); el NRO del juego no se distribuye públicamente en GitHub Pages ni en GitHub Releases.
- La plantilla `release/gh3.toml` (`7.568` bytes, SHA-256 `4ab10fedacc26915b4f4b76757116aeb3be9c137a2934cf33b0ae54df71417c7`) documenta `input_control_mode`, `input_guitar_motion_whammy_sensitivity` y `input_guitar_motion_star_power_sensitivity` manteniendo `Controller` como predeterminado para instalaciones limpias y conservando el fallback automático de `input_guitar_alt` en actualizaciones sin sobrescribir preferencias existentes.
- El archivo `release/gh3-2026.12.21.2.toml` archiva la plantilla anterior (`6.211` bytes, SHA-256 `5864845f2dbee1925bf257acad0d3e8e940ed4e1908ac0ac89d65d5e9afb674e`) para rollback.

| Componente | Bytes | SHA-256 |
|---|---:|---|
| `builds/gh3-nx-0.6.0.nro` (privado) | 65.853.494 | `234146193d5708a07f863a7abaa740578b7a5b598591b9dc0f7540b0fac53598` |
| `gh3.toml` (`2026.12.28.1`, modos de control + sensibilidad) | 7.568 | `4ab10fedacc26915b4f4b76757116aeb3be9c137a2934cf33b0ae54df71417c7` |
| `gh3-ns-launcher.nro` `1.0.0` (GitHub Releases autorizado) | 10.354.744 | `ceed67d450ca6df8817aa1bed8a44659663907d2dea600c3a8730058ac960846` |

### Rollback a 2026.12.21.2

Para volver en consola a `0.5.0-69d4437`, cierra GH3-NS y sustituye `switch/gh3-nx/gh3-nx.nro` por la copia privada de `0.5.0-69d4437` (`cdc70107d79b70643365ddf0d8527a2b7cbca4c5e99371ada88fcbad76d976d7`). Conserva `gh3.toml`, partidas, logros y canciones personalizadas. Para restaurar GitHub Pages, despliega desde el tag `v2026.12.21.2`.

---

# Historial de 2026.12.21.2

El selector escribe el idioma elegido en el TOML del paquete de instalación limpia. El actualizador conserva el idioma existente. El instalador usa el NRO estable de `2026.12.21.1`, `0.5.0-69d4437`. [Guía de instalación](INSTALL.md) · [Validación de idiomas](VALIDATION-LANGUAGE.md)

Para regresar al installer anterior en Pages, usa como referencia el tag `v2026.12.21.1` y vuelve a desplegar su contenido desde `main`. Los dos installers usan el mismo NRO. [Tag de rollback](https://github.com/erigold/gh3-ns-installer/tree/v2026.12.21.1)

## Historial de 2026.12.21.1

El build `0.5.0-69d4437` incorpora la Fase 7.2 de movimiento Joy-Con y los seis defaults de rendimiento de Switch. Los controles de movimiento son opt-in. Los umbrales físicos de 25° para Star Power y 30° para Whammy máximo se ajustan en `gh3.toml`. La propiedad NACP acredita a `Guillerme Manhaes (original) / erigold (GH3-NS)`. [Configuración](../release/gh3.toml) · [Manifiesto](../release/manifest.json)

| Componente | Bytes | SHA-256 |
|---|---:|---|
| `builds/gh3-nx-0.5.0-69d4437.nro` (privado) | 65.734.710 | `cdc70107d79b70643365ddf0d8527a2b7cbca4c5e99371ada88fcbad76d976d7` |

### Rollback a 2026.12.20.1

Para volver en la consola, cierra el juego y sustituye `switch/gh3-nx/gh3-nx.nro` por la copia privada de `0.5.0-a2d52a3` con el SHA-256 de la tabla histórica. Conserva el TOML y las partidas. Si tu TOML es anterior al perfil stock, completa las claves de rendimiento ausentes desde la plantilla archivada y conserva tus asignaciones explícitas. El manifiesto conserva la entrada anterior y su plantilla exacta.

Para restaurar Pages, revierte el commit de publicación del instalador y ejecuta el workflow de Pages desde `main`. El tag `v2026.12.20.1` identifica el árbol publicado anterior. [Plantilla archivada](../release/gh3-2026.12.20.1.toml) · [Tag de rollback](https://github.com/erigold/gh3-ns-installer/tree/v2026.12.20.1)

## Historial de 2026.12.20.1

La versión estable del instalador web selecciona por defecto el build `0.5.0-a2d52a3` (optimizaciones D1–D6 para frecuencias stock a 720p portátil + corrección `f242b80` de micropantallazos negros) y conserva `0.5.0-78d777e` (RC `2026.12.17.3`) como referencia de rollback. El estado del manifiesto es `stable` y `public_binaries_authorized` sigue en `false`. [Manifiesto](../release/manifest.json)

## Manifiesto y componentes

El esquema de manifiesto es 1. La revisión `x360-multi5` selecciona el build por defecto `0.5.0-69d4437`. El SHA-256 de `default.xex` determina la compatibilidad y los CRC-32 del inventario se verifican al empaquetar. El encabezado de USA Rev 1 sirve para identificar una edición no admitida. El esquema TOML 1 acepta los archivos existentes sin marca de versión y completa valores predeterminados faltantes en actualizaciones de carpeta conservando las preferencias personalizadas. `known_installations` y `updates_installations` registran las huellas de los NRO reconocidos o ensayados, incluido el RC anterior `0.5.0-78d777e`. La edición del XEX determina el build de actualización.

| Componente | Bytes | SHA-256 |
|---|---:|---|
| `builds/gh3-nx-0.5.0-a2d52a3.nro` (privado, estable anterior) | 65.706.038 | `2eefc6099493c88182e77ff4fb2f1a5a4a2582f592d14b6420600233da521c4a` |
| `builds/gh3-nx-0.5.0-78d777e.nro` (privado, rollback RC `2026.12.17.3`) | 65.599.542 | `3c562b4a471c0d83c4c97c0c62307abe9cc29cebd2f902ed48ed680c46732efd` |
| `gh3.toml` (incluye 6 flags PERF PASS y opciones Joy-Con) | 6.211 | `5864845f2dbee1925bf257acad0d3e8e940ed4e1908ac0ac89d65d5e9afb674e` |
| `gh3-2026.12.20.1.toml` (plantilla archivada) | 5.879 | `242814ad8c23e3e779dd041ccc4e1d54d4acb5cc4a194062aa1aac939324f7f1` |
| `LICENSES.txt` | 63.157 | `6f64e9a8005f52b30cfe4c71deb4699ccff0b31b150166072b0f9013a0eb62c5` |
| `default.xex` (aportado por el usuario) | 10.858.496 | `dd2ca1ab1452c69d06484653fac43d5b3efe5c4bfa87655bf8dddfa6429b873e` |

Las rutas de componentes se resuelven dentro de `/gh3-ns-installer/release/` con el SHA-256 en la consulta. El worker exige tamaño y hash correctos antes de usar una descarga o una entrada de caché. El NRO del manifiesto sólo existe en la copia privada y devuelve HTTP 404 en la copia estática. Si se aprueba una vía de distribución desde otro origen, valida que el navegador pueda leer la respuesta final mediante CORS, incluidas las redirecciones. El manifiesto actual carece de URL pública para el NRO. [Descarga y verificación](../lib/release.js)

El build `0.5.0-a2d52a3` se compiló directamente desde `erigold/gh3-ns` commit `a2d52a3a9486f1fcab4c9e44d60bd83eb385d931` con ELF bit-idéntico (`c9a6c5f5…fc2ca`) al candidato `f242b80` validado en Nintendo Switch OLED física a frecuencias stock (`1020 / 460,8 / 1331,2 MHz`), 720p portátil (`combined4`: `29,899` y `29,891 FPS` con *Slow Ride* en Backyard Bash, `0` huecos `≥ 100 ms`, `0,00 ms` drift, `0` micropantallazos negros). [Procedencia del port](https://github.com/erigold/gh3-ns/tree/a2d52a3a9486f1fcab4c9e44d60bd83eb385d931) · [Sesión de validación](https://github.com/erigold/gh3-ns/blob/main/docs/sessions/2026-12-20-stock-30fps-release.md)

## Inventario de distribución

| Artefacto | Condiciones y destino |
|---|---|
| Instalador y conversor estáticos, documentación y scripts de construcción | GPL-3.0 del proyecto y componentes GPL-3.0-or-later donde lo indican. Conservan atribuciones y fuentes públicas. La copia vendorizada de smol-toml 1.9.1 incluye su aviso BSD-3-Clause. |
| Manifiesto, inventario de disco, `gh3.toml` y `LICENSES.txt` | Incluidos en el sitio. El inventario registra sólo rutas, tamaños y CRC-32. La plantilla conserva los avisos de origen y el paquete lleva los textos de licencia del port. |
| `converter/core_bundle.zip`, `converter/xma1.wasm` y `converter/build-manifest.json` | Aptos para el sitio después de aprobar el despliegue. El ZIP contiene fuentes Python. El WASM se compila desde Onyx y el shim bajo GPL-3.0 / GPL-3.0-or-later. Conserva los avisos de las tablas FFmpeg LGPL-2.1-or-later y el enlace a la fuente correspondiente con su script de construcción. El manifiesto del conversor registra tamaño y SHA-256 de cada salida de esa compilación. |
| Pyodide 0.27.5 | El worker lo carga de jsDelivr bajo las licencias de Pyodide y sus componentes, entre ellas MPL-2.0, PSF-2.0 y MIT/NCSA. El sitio de Pages sirve sus propios archivos estáticos. |
| Runtime SDK | Artefacto local fuera de este despliegue. Su documentación registra licencias y fuentes del renderer, ReXGlue y Mesa/NVK, y la auditoría de ausencia de código guest. Cualquier distribución del SDK debe respetar esas condiciones y la fuente correspondiente. |
| NRO, código guest generado y paquetes ZIP del instalador o actualizador | Uso privado. El NRO incorpora código recompilado del juego. El ZIP de instalación también incorpora el XEX y `DATA/` del usuario. |
| ISO, XEX, `DATA/`, partidas y canciones personales | Los aporta o genera el usuario en su equipo. El paquete de Pages contiene el conversor, su fuente y sus avisos. |

[Avisos y textos de licencia](../NOTICES.md) · [Condiciones del port](https://github.com/erigold/gh3-ns/blob/443b3dc/NOTICE) · [Código fuente correspondiente del conversor](https://github.com/erigold/gh3-ns-installer/tree/84edb10f35de9b5918b163671b4a0f25820ba8bc/tools/gh3_converter)

## Validación del candidato

| Verificación | Resultado |
|---|---|
| Host | 57 pruebas Node, 8 pruebas Python y auditorías de contenido del repositorio y del sitio estático. La auditoría rechazó la copia privada con el NRO. |
| Copia privada bajo `/gh3-ns-installer/` | Chrome 159 descargó el ZIP de la ISO original y el ZIP de actualización. Se leyeron las 663 entradas del ZIP de instalación y se verificaron sus CRC y SHA-256. Sólo cambió `README-INSTALL.txt` respecto a la fase 6.1. El ZIP de actualización contiene los tres archivos previstos. |
| Copia estática bajo `/gh3-ns-installer/` | Chrome 159 comprobó el alcance del service worker, los avisos, el manifiesto y la identificación del XEX. El NRO privado devolvió 404. El conversor generó los mismos nueve archivos de la canción sintética que el ensayo anterior en navegador. |
| Switch física | Se conserva la validación previa del NRO y de la actualización ZIP. La escritura directa a una microSD física sigue experimental. |

[Comparación de navegador y CLI](VALIDATION.md#custom-song-converter-in-the-browser-pyodide-0275--xma1wasm-chrome) · [Pruebas previas en Switch](VALIDATION-UPDATER.md)

## GitHub Pages

El workflow manual ejecuta las suites Node y Python, verifica el conversor, construye el sitio y audita el repositorio y el árbol estático. Con `publish=false` la ejecución termina tras validar. Con `publish=true` desde `main`, el workflow carga el árbol de Pages y lo despliega con el entorno `github-pages`. La construcción de Pages usa el modo que excluye `release/builds/`. [Workflow](../.github/workflows/pages.yml)

El despliegue de `2026.12.21.2` sirvió el manifiesto, los scripts y el selector esperados. Chrome verificó el alcance del service worker y la identificación del XEX. El NRO privado devolvió HTTP 404 y la generación de ZIP se validó desde la copia privada del installer. [Sitio publicado](https://erigold.github.io/gh3-ns-installer/) · [Ejecución de Pages](https://github.com/erigold/gh3-ns-installer/actions/runs/50888310800)

La escritura directa sigue experimental con microSD física. La validación de Safari con una ISO real queda pendiente. [Matriz de compatibilidad](INSTALL.md#compatibilidad-y-limitaciones)
