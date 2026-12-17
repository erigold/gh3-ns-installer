# GH3 Switch · Fase 6.2 · Actualizador

**Dictamen GO para continuar la preparación de la publicación.** Rama feature/updater-hardening, basada en 998e8db. La validación del 17 de diciembre de 2026 utiliza el NRO de la Fase 6.1 y el paquete experimental de la misma Switch. [Registro anterior](VALIDATION-RC.md)

## Causas reproducidas

- **CONFIRMADO.** En 998e8db, aplicar las entradas del ZIP de actualización a un directorio con un TOML personalizado reemplazaba sus bytes con la plantilla. La prueba automatizada falló antes de la corrección. [Empaquetado](../lib/installer.js)
- **CONFIRMADO.** El service worker guardaba una respuesta en Cache Storage antes de comprobar su SHA-256. La prueba del handler de producción reprodujo un segundo rechazo sin consulta al servidor, incluso cuando ya entregaba una respuesta válida. **DESCARTADO** que la caché HTTP o el almacenamiento OPFS fueran necesarios para reproducir el fallo. [Pruebas de regresión](../test/updater-regressions.test.mjs)

## Comportamiento corregido

- **CONFIG PRESERVATION PASS · CONFIRMADO.** El ZIP contiene tres archivos del port y conserva el TOML de destino al aplicarse. El actualizador de carpeta valida el TOML y conserva el texto existente, sus comentarios, saltos de línea, valores y claves desconocidas. Agrega los valores predeterminados de nivel raíz que falten. Un TOML inválido o una versión sin migración aplicable detienen la escritura. El esquema actual es 1 y acepta archivos sin marca. Una prueba usa una migración incompatible de esquema 1 a 2 y verifica su marca y los valores conservados. [Configuración](../lib/update-config.js)
- **CACHE RECOVERY PASS · CONFIRMADO.** El worker verifica tamaño y SHA-256 al leer o descargar cualquiera de los tres componentes del manifiesto. Elimina las entradas dañadas y valida la respuesta de la URL del manifiesto con la caché HTTP deshabilitada. Limita a dos las descargas por componente ante corrupción o interrupción. En Chrome 159.0.8154.60 de escritorio, un perfil con el componente corrupto en la caché recibió dos respuestas dañadas del servidor y dejó intacta la instalación. Al restaurar la respuesta del servidor, el botón funcionó sin limpiar la caché manualmente. La última corrida se recuperó en aproximadamente 0,81 s. [Descarga y caché](../lib/release.js)
- **CONFIRMADO.** El actualizador de carpeta comprueba el XEX de la carpeta elegida, prepara los reemplazos completos y mantiene un respaldo recuperable antes de confirmarlos. Las pruebas simulan cancelación, espacio insuficiente, fallo durante el reemplazo, pérdida del destino durante la recuperación y limpieza interrumpida. Seleccionar la misma carpeta en el siguiente intento permite recuperar las escrituras pendientes. [Escritura y recuperación](../lib/update-directory.js)

## Switch física

- **UPDATE PASS · CONFIRMADO.** Sobre la instalación experimental sdmc:/switch/00-RC61-ISO/gh3-nx, el ZIP de Chrome reemplazó el antiguo NRO de Docker y los otros dos archivos del port. El TOML de 5.250 bytes, con la preferencia gh3_native_max_anisotropy = 1, conservó el SHA-256 6cc773c4602f56b981ec0f72a535bfca50d33453d977022267be69abbf9e5964 antes y después de aplicar el ZIP y después del arranque.
- **HARDWARE PASS · CONFIRMADO.** El verificador reutilizado leyó 676 archivos de la microSD y confirmó sus SHA-256. Se inició el NRO actualizado desde el Homebrew Menu en Application Mode. En Carrera, Easy, el juego mostró 43.992 puntos para Hit Me With Your Best Shot y 18.150 para Pulso Fase 6, que siguió apareciendo en la lista de canciones descargadas.
- **CONFIRMADO.** El NRO conservó el SHA-256 3c562b4a471c0d83c4c97c0c62307abe9cc29cebd2f902ed48ed680c46732efd. La prueba representativa comprobó arranque, carga de partida y catálogo de canciones. Se reutilizaron las mediciones de rendimiento de la Fase 6. Las 5.678 entradas de la instalación de referencia coincidieron con el inventario anterior, al igual que los hashes de sus archivos de control y del INI de sys-clk.

## Alcance de la validación

- **CONFIRMADO.** Chrome 159.0.8154.60, con interfaz de escritorio y controlado mediante Playwright, ejecutó el worker real con los archivos de una instalación experimental. La prueba suministró un directorio OPFS al selector. El reintento recuperó la descarga, instaló el NRO esperado, preservó los 13 archivos de partida y canción y conservó el TOML personalizado mientras agregaba los valores faltantes. También rechazó un TOML inválido sin modificar la instalación. El mismo navegador descargó el ZIP que se aplicó por red a la microSD física.
- **PENDIENTE.** Selector nativo del navegador apuntando directamente a la microSD. El error de falta de espacio se verificó mediante un fallo simulado de escritura. El ZIP se aplica con el extractor elegido por el usuario. La recuperación automática del actualizador de carpeta corresponde a su propio flujo de escritura.
- **CONFIRMADO.** 42 pruebas Node existentes y 15 de regresión, 8 pruebas Python, auditoría de contenido del repositorio y del sitio estático. La verificación del sitio incluye el parser TOML y conserva el modo development del manifiesto.
