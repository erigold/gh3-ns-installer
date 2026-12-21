# Instalar y actualizar GH3 Switch

## Requisitos

- Usa tu propia copia para Xbox 360 del disco USA/Europe de cinco idiomas. Puedes seleccionar la ISO, la carpeta extraída o `default.xex` y `DATA/` por separado. El instalador comprueba el SHA-256 del XEX y los tamaños y CRC-32 de los 658 archivos de `DATA/`. [Revisión y huellas](../release/manifest.json)
- Usa la microSD de una Switch que ya pueda abrir Homebrew Menu en **Application Mode**.
- Para empaquetar con esta versión, necesitas un servidor **privado** con el NRO exacto `0.5.0-69d4437`, `gh3.toml` y `LICENSES.txt` verificados. El sitio de Pages se prepara sin el NRO. Puedes consultar el proceso de generación local en el proyecto del port. [Componentes de la versión](RELEASES.md#manifiesto-y-componentes) · [Game Builder](https://github.com/erigold/gh3-ns#build-an-nro-from-a-local-runtime-sdk)

## Instalar con el ZIP

1. Abre **Game Installer** en una ventana normal del navegador y proporciona el juego. Espera a que se reconozca la revisión compatible y se confirme el inventario.
2. Elige el idioma del juego en **Game language for a new installation**. La opción inicial es inglés. El instalador escribe el valor de `user_language` en el `gh3.toml` del paquete. Pulsa **Download .zip** y espera a que se complete `gh3-switch.zip`. Si se cancela o se interrumpe, elimina el ZIP parcial y vuelve a descargarlo.
3. Para una instalación nueva, extrae el ZIP en la **raíz** de la microSD. Comprueba este árbol.

   ```text
   sdmc:/switch/gh3-nx/
     gh3-nx.nro
     gh3.toml
     LICENSES.txt
     README-INSTALL.txt
     game/
       default.xex
       DATA/
   ```

4. Expulsa la microSD con seguridad. Mantén pulsado **R** al iniciar un título instalado, abre Homebrew Menu en **Application Mode** y ejecuta `gh3-nx.nro` desde su carpeta. Album abre Applet Mode y dispone de menos memoria.

El ZIP y su contenido extraído ocupan aproximadamente 3,67 GB cada uno. Reserva espacio para ambas copias si las mantienes en el mismo volumen. Guarda el paquete para uso personal.

Las canciones convertidas se copian como una carpeta por canción en `sdmc:/switch/gh3-nx/gh3/0000000000000000/415607F7/00000002/`. En el juego aparecen en **Quickplay → Setlist → L (Downloaded Songs)**.

El juego puede usar contenedores de guardado distintos según el idioma. En Switch, el guardado `Progress` de inglés quedó separado de `Progreso` en español. Al cambiar `user_language` manualmente, el juego busca el contenedor del idioma seleccionado y el progreso anterior permanece en la microSD. Volver al idioma anterior permite volver a su contenedor. [Validación en Switch](VALIDATION-LANGUAGE.md#switch)

## Actualizar con el ZIP

1. Cierra el juego y respalda la carpeta de instalación antes de actualizar.
2. En **Game Updater**, selecciona `game/default.xex` de esa instalación o su ISO. Puedes seleccionar también el NRO instalado para consultar su identificación.
3. Descarga `gh3-switch-update.zip` y extráelo en una carpeta temporal. Copia **sólo** `gh3-nx.nro`, `LICENSES.txt` y `README-INSTALL.txt` a la carpeta existente `switch/gh3-nx/`. Reemplaza esos archivos individualmente y conserva la carpeta de destino. El ZIP omite `gh3.toml`, `game/`, las canciones y las partidas.
4. Expulsa la microSD con seguridad y abre el juego desde la misma instalación.

El actualizador conserva el idioma existente. El esquema de configuración del candidato es 1 y admite el TOML existente sin marca de versión. Si los archivos del servidor llegan dañados o incompletos, el instalador descarta los bytes inválidos y permite reintentar desde el navegador. [Validación del actualizador](VALIDATION-UPDATER.md)

## Compatibilidad y limitaciones

| Navegador | Alcance comprobado |
|---|---|
| Chrome 159 de escritorio | ZIP con ISO real y ZIP de actualización. |
| Edge 159 de escritorio | ZIP con ISO real. |
| Firefox 162 de escritorio | ZIP con ISO real y ZIP de actualización. |
| Safari 27.3 | Pendiente con ISO real. WebKit de Playwright se probó previamente como ensayo de motor. |

Usa HTTPS o un servidor local en loopback. La descarga en streaming requiere que el navegador permita un service worker. Las ventanas privadas y los navegadores móviles quedan fuera de la matriz validada. El conversor requiere conexión para cargar Pyodide. [Evidencia de navegadores](VALIDATION-RC.md) · [Ensayo previo en host](VALIDATION.md)

La opción **Write to microSD (experimental)** aparece cuando el navegador ofrece `showDirectoryPicker`. Para ensayarla, usa una tarjeta de prueba respaldada y selecciona su raíz. La actualización de carpeta agrega valores predeterminados de nivel raíz cuando faltan y requiere espacio adicional para los archivos temporales y sus copias. Si hay una operación pendiente, conserva el respaldo de recuperación y vuelve a seleccionar la misma raíz en el actualizador. Faltan pruebas con lector físico de permisos, cancelación, espacio y recuperación. [Evidencia del ensayo de carpeta](VALIDATION-UPDATER.md)
