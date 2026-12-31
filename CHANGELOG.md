# Historial de cambios

## 2026.12.31.1 · GH3-NS 0.7.2

- Selecciona **GH3-NS `0.7.2`** (SHA-256 `249ade86…ef7c722`, `65,075,254` bytes) para instalaciones y actualizaciones Multi5, corrigiendo la corrupción gráfica intermitente del HUD, medidor ROCK y pista al reanudar tras pausas prolongadas ([incidencia #2](https://github.com/erigold/gh3-ns/issues/2)) y sustituyendo de raíz el workaround de `0.7.1`. [Release de GH3-NS](https://github.com/erigold/gh3-ns/releases/tag/v0.7.2) · [Manifiesto del juego](release/manifest.json)
- Mantiene **GH3-NS Launcher `1.0.2`** sin cambios en Update Manager.

## 2026.12.30.2 · GH3-NS Launcher 1.0.2

- Ofrece Launcher `1.0.2` mediante Update Manager. La versión corrige los ajustes de movimiento y sensibilidad, conserva Guitar Tap al cambiar efectos compatibles y permite iniciar compilaciones compatibles sin registrar su huella. [Release del Launcher](https://github.com/erigold/gh3-ns-launcher/releases/tag/v1.0.2)
- El instalador y el actualizador sirven GH3-NS `0.7.1` para Multi5. [Manifiesto del juego](release/manifest.json)

## 2026.12.30.1 · GH3-NS 0.7.1

- Selecciona GH3-NS `0.7.1` para instalaciones y actualizaciones Multi5. Pages copia el NRO de GitHub Releases después de verificar su tamaño y SHA-256.

## 2026.12.29.1 · Publicación final coordinada · GH3-NS 0.7.0 & Launcher 1.0.1

- Actualiza el build predeterminado `x360-multi5` a **GH3-NS `0.7.0`** (SHA-256 `27975200…27358`, `65,075,254` bytes): multijugador local de dos jugadores, Change Grip/Order nativo, entradas independientes en Controller / Guitar Strumming / Guitar Tap y sensores de movimiento Joy-Con independientes por jugador.
- Actualiza `release/launcher-manifest.json` a **GH3-NS Launcher `1.0.1`** (SHA-256 `32cbd389…028b0`, `10,380,978` bytes): icono oficial integrado en ASET, arranque de compilaciones estructuralmente válidas de GH3-NS independientemente del catálogo SHA-256 y entrada de catálogo para `0.7.0`.
- Añade las secciones informativas **Features** y **Frequently Asked Questions (FAQ)** en la web estática del instalador manteniendo intacto el flujo de generación de paquetes.
- Conserva `public_binaries_authorized: false` para el NRO de GH3-NS y el esquema `gh3.toml` v1 sin claves nuevas.

## 2026.12.28.1 · Consolidación Phase 9 · GH3-NS 0.6.0 & Launcher 1.0.0

- Actualiza el build predeterminado `x360-multi5` a **GH3-NS `0.6.0`** (SHA-256 `23414619…53598`, `65,853,494` bytes), consolidando caché híbrida de shaders/pipelines + validación SPIR-V, guardados unificados en 5 idiomas, exportación de `achievements/names.toml`, sensibilidades independientes de Whammy/Star Power y modalidad **Guitar Tap** con fusión 6-DOF en Joy-Con R.
- Conserva `public_binaries_authorized: false` para el NRO de GH3-NS y archiva la plantilla anterior en `release/gh3-2026.12.21.2.toml` manteniendo compatibilidad de actualización desde versiones `0.5.0-*`.
- Garantiza en `lib/update-config.js` que las actualizaciones nunca sobrescriban preferencias existentes ni inyecten `input_control_mode` sobre instalaciones previas con `input_guitar_alt`.
- Incorpora `release/launcher-manifest.json` para el Update Manager de **GH3-NS Launcher `1.0.0`** (SHA-256 `ceed67d4…960846`, `10,354,744` bytes) y enlace opcional al companion app sin volverlo obligatorio.

## 2026.12.21.2 · Installer estable · Selector de idioma

- Las instalaciones limpias pueden elegir inglés (predeterminado), alemán, francés, español o italiano. El paquete escribe `user_language` en `gh3.toml`. Las actualizaciones conservan el idioma existente.
- Mantiene el NRO `0.5.0-69d4437` y publica los archivos estáticos del installer en GitHub Pages. El NRO se usa desde una copia privada. [Manifiesto](release/manifest.json)
- Los guardados de distintos idiomas pueden usar contenedores separados. Al cambiar el idioma manualmente permanece el progreso anterior en la microSD. [Validación de idiomas](docs/VALIDATION-LANGUAGE.md)

## 2026.12.21.1 · Versión estable · Movimiento Joy-Con

- Incorpora el NRO `0.5.0-69d4437` con controles de movimiento Joy-Con opt-in y valores predeterminados de rendimiento stock. [Notas de versión](docs/RELEASES.md#historial-de-202612211)

## 2026.12.20.1 · Versión estable · Stock 30 FPS (D1–D6) y fix de cuadros negros

- Incorpora el build estable `0.5.0-a2d52a3` (SHA-256 `2eefc609…21c4a`) con las optimizaciones D1–D6 para Nintendo Switch OLED a 720p portátil en frecuencias stock (`1020 / 460,8 / 1331,2 MHz`) y la corrección `f242b80` de micropantallazos negros intermitentes en `Swap()` diferido.
- Incluye las seis banderas del PERF PASS en `release/gh3.toml` (`6549270`), preservando valores personalizados en actualizaciones.
- Resultados reales de validación en Switch física (frecuencias stock, `0` micropantallazos negros inesperados, `0` huecos `≥ 100 ms`, `0,00 ms` drift de audio, `0` underruns): Career Backyard Bash `29,918 FPS` mediana (`3/3` 5★); batería `combined4` en `29,899` y `29,891 FPS` con *Slow Ride* sorteada en Backyard Bash (manteniendo sin cambios el umbral histórico de `29,900 FPS`).
- Conserva la referencia y compatibilidad de rollback hacia `2026.12.17.3` (`0.5.0-78d777e`, `3c562b4a…`). [Manifiesto](release/manifest.json)

## 2026.12.17.3 · Candidato de publicación · Fase 6.3

- La descarga del ZIP es el método principal de instalación y actualización. La escritura directa a la microSD se identifica como experimental.
- Las instrucciones del ZIP de actualización indican qué tres archivos reemplazar dentro de una instalación existente para conservar la configuración y los datos del usuario.
- La copia estática de Pages incluye las licencias y los avisos del instalador y del conversor. El workflow manual valida el candidato y permite publicar desde `main` al seleccionar la opción de publicación.
- El manifiesto registra el candidato y mantiene el NRO de prueba como artefacto privado. [Manifiesto](release/manifest.json)

## 2026.12.17.2 · Fase 6.2

- El ZIP de actualización conserva `gh3.toml`. El actualizador de carpeta valida el TOML, completa valores faltantes y puede recuperar escrituras interrumpidas.
- El instalador verifica tamaño y SHA-256 antes de reutilizar o guardar componentes. Descarta entradas corruptas y reintenta una vez si se interrumpe o se corrompe la descarga.
- La Switch de prueba arrancó con el ZIP actualizado y conservó la configuración, las partidas y las canciones de prueba. [Evidencia](docs/VALIDATION-UPDATER.md)
