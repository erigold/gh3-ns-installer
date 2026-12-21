# Historial de cambios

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
