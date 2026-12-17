# Historial de cambios

## 2026.12.17.3 · Candidato de publicación · Fase 6.3

- La descarga del ZIP es el método principal de instalación y actualización. La escritura directa a la microSD se identifica como experimental.
- Las instrucciones del ZIP de actualización indican qué tres archivos reemplazar dentro de una instalación existente para conservar la configuración y los datos del usuario.
- La copia estática de Pages incluye las licencias y los avisos del instalador y del conversor. El workflow manual valida el candidato y permite publicar desde `main` al seleccionar la opción de publicación.
- El manifiesto registra el candidato y mantiene el NRO de prueba como artefacto privado. [Manifiesto](release/manifest.json)

## 2026.12.17.2 · Fase 6.2

- El ZIP de actualización conserva `gh3.toml`. El actualizador de carpeta valida el TOML, completa valores faltantes y puede recuperar escrituras interrumpidas.
- El instalador verifica tamaño y SHA-256 antes de reutilizar o guardar componentes. Descarta entradas corruptas y reintenta una vez si se interrumpe o se corrompe la descarga.
- La Switch de prueba arrancó con el ZIP actualizado y conservó la configuración, las partidas y las canciones de prueba. [Evidencia](docs/VALIDATION-UPDATER.md)
