# GH3 Switch · Fase 6.1 · Candidato de publicación

17 de diciembre de 2026. Instalador probado en el commit 8b1c9d0 y con el manifiesto 2026.12.17.1, en macOS arm64. El sitio privado se sirvió por loopback. El NRO permaneció en el directorio local ignorado por Git. [Manifiesto](../release/manifest.json)

## Dictamen NO-GO

| Criterio | Clasificación y resultado |
| --- | --- |
| ISO REAL PASS | **CONFIRMADO.** Chrome, Edge y Firefox procesaron la ISO original compatible y produjeron un ZIP íntegro. |
| BROWSER PASS | **CONFIRMADO** para el ZIP del instalador con ISO original en Chrome, Edge y Firefox de escritorio y para el ZIP del actualizador en Chrome y Firefox. **PENDIENTE** la escritura directa a la microSD. Safari se omitió por prioridad. |
| SD INSTALLATION PASS | **CONFIRMADO** para el paquete de Chrome instalado por FTP local en la microSD de la Switch. **PENDIENTE** el flujo de escritura directa del navegador, incluido el selector de destino, permisos y cancelación en el lector de tarjetas. |
| UPDATE PASS | **DESCARTADO** para este candidato. La actualización reemplaza preferencias de gh3.toml y el reintento reutiliza descargas corruptas de la caché. El paquete actualizado arrancó en Switch y conservó el juego y la partida de prueba. |
| HARDWARE PASS | **CONFIRMADO** para la instalación experimental de la Fase 6 y para el paquete de la ISO original, antes y después de actualizar. |
| Archivos originales y datos del usuario | **CONFIRMADO** en la microSD para los 659 archivos del juego, los nueve de la canción personalizada y los cuatro de la partida de prueba de la Fase 6. Los dos récords reaparecieron en el juego. **DESCARTADA** la preservación de la preferencia modificada en el TOML. |
| Cero regresiones funcionales | **CONFIRMADO** para el arranque, la carga de la partida y la lista de canciones en la ruta probada. La validación de jugabilidad y rendimiento de la Fase 6 sigue asociada al NRO registrado abajo. El actualizador tiene los fallos descritos en este informe. |
| Auditoría de contenido | **CONFIRMADO.** Auditoría de ambos árboles publicables y del sitio estático sin binarios del port. |

## Checkpoint físico de la Fase 6

- **CONFIRMADO · HARDWARE PASS.** Switch OLED en portátil a 1280 × 720, hbmenu en Application Mode. El log de consola confirmó el montaje del directorio game de la instalación experimental. Su inventario inicial tenía 663 archivos y 3.663.611.365 bytes. Las rutas y tamaños coincidieron con el paquete local y se comprobó el SHA-256 de cinco archivos, incluido el NRO.
- **CONFIRMADO · GAMEPLAY PASS.** Se completó *Hit Me With Your Best Shot* con 43.992 puntos y *Pulso Fase 6*, convertido en el portal, con 18.150 puntos. Ambos resultados persistieron al reiniciar. En la canción original, la media de cuadros nuevos fue de 29,506 FPS frente a 29,530 de B54 en una ventana de 167,121 s. Se registraron cero muestras PCM perdidas y cero huecos de secuencia en ambas canciones. El p99 del original fue 66,533 ms frente a 66,496 ms de B54. [Registro de B54](https://github.com/erigold/gh3-ns/blob/443b3dc/docs/sessions/2026-12-14-portable-game-builder.md)
- **CONFIRMADO.** Sys-clk volvió a su estado anterior y se midieron 1020/460,8/1331,2 MHz efectivos después del reinicio. La referencia conservó sus 5.678 entradas cotejadas por ruta, tipo, tamaño y fecha de FTP, y los hashes de NRO, TOML y XEX. La Fase 6.1 volvió a cotejar las 5.678 entradas de la referencia y los SHA-256 del NRO, TOML y XEX antes y después de la prueba. El INI de sys-clk conservó el SHA-256 5a1942cc16bb31f56dde4284d59552e9f59dee0b808740fe56e55cfc83bcbe29.
- **CONFIRMADO.** El NRO validado tiene 65.599.542 bytes y coincide con el manifiesto, la copia de instalación experimental, el NRO de B54 y la lectura de la microSD en Fase 6. La Fase 6.1 reutilizó ese binario.

| Archivo del paquete experimental | SHA-256 |
| --- | --- |
| gh3-nx.nro | 3c562b4a471c0d83c4c97c0c62307abe9cc29cebd2f902ed48ed680c46732efd |
| gh3.toml | 9f0a10e6101b339eff32499c2eeb213b61dfdbe94da25999a4edf074eae422e8 |
| LICENSES.txt | 6f64e9a8005f52b30cfe4c71deb4699ccff0b31b150166072b0f9013a0eb62c5 |
| README-INSTALL.txt | 738719fef5c70e20a02b4f2cf320ae6bc5caac31f79e600df96b310e1fdfe9cc |
| game/default.xex | dd2ca1ab1452c69d06484653fac43d5b3efe5c4bfa87655bf8dddfa6429b873e |

## ISO original y navegadores de escritorio

**CONFIRMADO · ISO REAL PASS.** La imagen original entregada por el usuario ocupa 7.835.492.352 bytes y tiene SHA-256 0ff8b45392f6603025a16e49f58f7c2f5c5561a5ff53a5e795d3fce02fb7077d. El descriptor XDVDFS está en la partición con base 0x0fd90000. El inventario de la imagen contiene 660 archivos. El paquete copia el XEX y los 658 archivos de DATA. El archivo de actualización de sistema queda excluido. Los navegadores identificaron USA/Europe de cinco idiomas y comprobaron el SHA-256 del XEX de 10.858.496 bytes.

**CONFIRMADO.** Los tres ZIP completos contienen 663 entradas y 3.663.611.365 bytes de carga útil. La lectura de todas las entradas verificó los CRC del ZIP y el cotejo por ruta, tamaño y SHA-256 contra la copia experimental terminó sin diferencias. Cada ZIP ocupa 3.663.748.049 bytes. El flujo de descarga y extracción requiere espacio para ese ZIP y otros 3.663.611.365 bytes de contenido en el destino, más la asignación del sistema de archivos.

| Navegador y método | Clasificación y alcance | Tiempo hasta el ZIP completo |
| --- | --- | --- |
| Chrome 159.0.8154.60, versión instalada de escritorio controlada por Playwright | **CONFIRMADO.** Archivo ISO seleccionado mediante el control de archivo del navegador. ZIP de instalación e identificación del NRO anterior y ZIP de actualización. Selector de carpeta disponible. | 8,59 s |
| Edge 159.0.4402.55, versión estable de escritorio desde un paquete firmado de Microsoft, controlada por Playwright | **CONFIRMADO.** Archivo ISO seleccionado mediante el control de archivo. ZIP completo y selector de carpeta disponible. | 8,58 s |
| Firefox 162.0.1, versión estable de escritorio controlada por GeckoDriver | **CONFIRMADO.** ZIP completo desde la ISO y ZIP de actualización. Sin selector de destino directo. | 14,01 s |
| Safari 27.3 | **PENDIENTE.** La sesión de SafariDriver quedó sin respuesta. Se priorizaron la transferencia y las pruebas en Switch según la indicación del usuario. El ensayo de Playwright WebKit 18.2 corresponde a la validación previa. [Ensayo en host](VALIDATION.md) | — |

**CONFIRMADO.** Chrome identificó la versión en 0,21 s desde la asignación del archivo. Se observó un pico de 932.592 KiB de RSS en la suma de procesos del perfil de prueba, muestreada cada 300 ms. En Edge el pico fue de 1.013.536 KiB. La suma contabiliza memoria compartida en cada proceso que la usa. Durante la corrida de Chrome, el espacio disponible en el volumen local disminuyó hasta en 3.806.560.256 bytes. El archivo de descarga se movió dentro del mismo volumen y su asignación máxima observada fue de 3.673.845.760 bytes durante la escritura. El ensayo de Firefox carece de medición de RAM.

| ZIP de instalación desde la ISO | SHA-256 de esa corrida |
| --- | --- |
| Chrome | b9d1e848c54975d05ef42022171c0c18a1f715b52f227340b5301d31741019cb |
| Edge | 65db22b821516139f2b9f1f960a623ff798e5e9b6b85539d6f9a8faedd0d60e8 |
| Firefox | 45be687ac73e974e591645a142ac33c367b88ceec3a0fa3cd25635314e56eb5b |

El ZIP incorpora la hora de generación. La comparación entre corridas usa las huellas de sus entradas.

## microSD y primer arranque

- **CONFIRMADO · SD INSTALLATION PASS por red.** Por indicación del usuario, los 3.663.611.365 bytes del paquete de Chrome se escribieron en la microSD montada en la Switch mediante el FTP local iniciado en el flujo de nxlink. La copia y el cotejo inicial del inventario tomaron unos 16 minutos. Se usó una carpeta nueva, con ruta final sdmc:/switch/00-RC61-ISO/gh3-nx/. Un verificador local ejecutado con nxlink leyó los 663 archivos directamente desde la tarjeta y comprobó los SHA-256 de las entradas del ZIP. El archivo más grande ocupa 161.547.800 bytes. **PENDIENTE** identificar el formato de la microSD y repetir selector, permisos y recuperación usando escritura directa desde el navegador.
- **CONFIRMADO · HARDWARE PASS antes de actualizar.** Se inició el NRO desde su carpeta en hbmenu, en Application Mode. Se llegó al menú principal con la configuración del paquete. El registro del juego indicó la caché propia en /switch/00-RC61-ISO/gh3-nx/gh3/cache/shaders/driver. Esa ruta, la selección del NRO y el requisito de que el XEX del directorio game coincida con el hash admitido vinculan el arranque con la instalación nueva. [Resolución de archivos en el port](https://github.com/erigold/gh3-ns/blob/78d777e/src/gh3_app.h#L152-L162)

## Actualización controlada

- **CONFIRMADO · HARDWARE PASS después de actualizar.** En la instalación aislada se usó el NRO anterior de Docker y se incorporaron una partida válida y la canción personalizada de la Fase 6. Chrome leyó las copias del XEX y del NRO descargadas desde esa microSD y reconoció el build anterior. El ZIP generado se aplicó por FTP a los cuatro archivos del port. El inventario de la instalación conservó sus 786 entradas y sólo cambiaron los metadatos de esos cuatro archivos. La lectura nativa de la microSD comprobó los SHA-256 de 676 archivos después de aplicar la actualización. Corresponden a los 663 del paquete, los nueve de la canción y los cuatro de la partida. GH3 volvió al menú principal desde la misma ruta. En Carrera, Easy, la partida mostró los 43.992 puntos de la canción original y los 18.150 de Pulso Fase 6.
- **DESCARTADO.** Preservación automática de preferencias también en la microSD. El ZIP de actualización devolvió gh3_native_max_anisotropy de 1 a 2 en la instalación de prueba.

- **CONFIRMADO.** Chrome identificó el NRO anterior por SHA-256 d26d88a6fcd3f86292d6a6a8ccb81f4dbacd3fb8e7198f03c118eb433901465f como Docker Game Builder de Fase 5.2. El ZIP contenía las cuatro entradas del port y ocupó 65.669.731 bytes. Después de aplicarlo a la copia privada quedaron los mismos 674 archivos. De ellos, 672 conservaron su SHA-256. Cambiaron el NRO y el TOML. Los 659 archivos de game, los nueve de la canción personalizada y los dos archivos sintéticos de guardado y puntuación conservaron sus hashes. Los cuatro archivos extraídos del ZIP se verificaron por SHA-256.
- **DESCARTADO.** Preservación automática del TOML personalizado. El valor de prueba gh3_native_max_anisotropy pasó de 1 a 2 al aplicar el ZIP. La interfaz anuncia la sustitución del archivo. [Interfaz del actualizador](../index.html)
- **CONFIRMADO.** Un NRO de prueba desconocido se etiquetó como tal y la interfaz permitió generar el mismo paquete por contenido. La selección del NRO es informativa. La interfaz usa el XEX para determinar qué compilación empaquetar. [Interfaz](../app.js) · [Manifiesto](../release/manifest.json)
- **CONFIRMADO.** Un servidor local cerró la conexión durante la descarga de gh3.toml. Chrome informó la interrupción y, una vez restaurada la respuesta, el reintento produjo un ZIP con los cuatro SHA-256 esperados. Una respuesta del tamaño correcto con un byte alterado fue rechazada por SHA-256. **DESCARTADA** la recuperación ordinaria en ese segundo caso. El reintento volvió a leer el contenido corrupto de la caché del service worker. La descarga se recuperó al vaciar la caché de programas del sitio de pruebas. [Descarga y verificación](../lib/release.js) · [Caché](../sw.js)
- **CONFIRMADO.** En Chrome se inyectó una interrupción durante la escritura de gh3.toml en el almacenamiento privado del navegador (OPFS), usando DirectoryWriter. El archivo en curso conservó sus bytes y el NRO anterior ya había sido reemplazado. Al reintentar, las cuatro entradas coincidieron por SHA-256 con el plan. **PENDIENTE** comprobar los resultados al interrumpir la escritura en la tarjeta física. [Escritura por archivo](../lib/directory.js)

## Pruebas y evidencia

- **CONFIRMADO.** Instalador: 42 pruebas Node y 8 pruebas Python. Port: 362 pruebas Python en un checkout de origin/main basado en 01c5cc4 con las dependencias locales del SDK y Mesa. Las dos auditorías de repositorio y la auditoría del sitio estático de 26 archivos terminaron limpias. El despliegue del sitio tiene activación manual y el manifiesto sigue en development. [Workflow](../.github/workflows/pages.yml)
- **CONFIRMADO.** La evidencia privada de Fase 6 incluye INFORME.md, metrics-phase6.json, sd-before-checks.json, sd-after-checks.json y restore.json. La evidencia privada de Fase 6.1 incluye los registros del navegador, los cotejos SHA-256 por archivo, el registro de pruebas del port y la relación evidence-sha256.txt. Los NRO, paquetes, capturas y datos originales se conservan localmente.
