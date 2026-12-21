# Installer estable 2026.12.21.2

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

### Pendientes para el lanzamiento

1. Autorizar el despliegue del sitio estático con el identificador de juegos y el conversor, incluido su WASM, manteniendo el NRO privado.
2. Habilitar GitHub Pages con **Settings → Pages → Source → GitHub Actions** en `erigold/gh3-ns-installer` y ejecutar el workflow aprobado desde `main` con `publish=true`.
3. Verificar navegación, alcance del service worker, manifiestos, licencias y conversión en el sitio público `https://erigold.github.io/gh3-ns-installer/` antes de decidir el destino del portal anterior `https://erigold.github.io/gh3-ns/`.
4. Para ofrecer el ZIP desde el sitio público, confirmar los derechos de distribución del binario correspondiente o definir una forma de construirlo o aportarlo localmente. Validar después los componentes, sus hashes, las URLs resultantes y el flujo de descarga de extremo a extremo. La aprobación de Pages cubre el sitio estático.
5. Para promover la escritura directa a método soportado, comprobar en un lector físico los permisos, cancelación, espacio disponible y recuperación. La validación de Safari con ISO real queda pendiente antes de anunciarlo como navegador compatible.
