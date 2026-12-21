# GH3 Switch — Validación de idiomas del installer

**GO técnico para el selector en instalaciones limpias.** Implementación `e14c86a`, aprobada para el installer `2026.12.21.2` con el NRO estable `0.5.0-69d4437` de la versión `2026.12.21.1`.

## Switch

Se inició el NRO instalado desde hbmenu en Application Mode. Para las cuatro pruebas pendientes se verificó que el perfil estaba vacío antes de cada arranque. T16C capturó el aviso de arranque, el menú principal, las opciones y la selección de dificultad en Quickplay. Se reutilizó la validación previa de español.

| Idioma | `user_language` | Resultado |
|---|---:|---|
| Inglés | 1 | PASS. Control de arranque y navegación con «Career», «Options» y «Quickplay». |
| Alemán | 3 | PASS. «Karriere», «Optionen», «Schnelles Spiel» y dificultades localizadas. |
| Francés | 4 | PASS. «Carrière», «Options», «Partie rapide» y dificultades localizadas. |
| Español | 5 | PASS de localización en la Fase 9.2. Menús, HUD, canciones personalizadas y una canción completada en un perfil de prueba con caché caliente. |
| Italiano | 6 | PASS. «Carriera», «Opzioni», «Partita veloce» y dificultades localizadas. |

La prueba de juego completo corresponde a español. Los otros cuatro idiomas se comprobaron hasta la selección de dificultad. En español, cambiar el idioma hizo que el juego usara `Progreso` y el guardado previo `Progress` conservó sus hashes. La guía explica ese comportamiento al editar el TOML manualmente.

El TOML y el perfil habitual volvieron a su ruta original. Coincidieron los inventarios anterior y posterior de la instalación, incluidos los respaldos. Se verificaron por SHA-256 los tres archivos del guardado habitual y los 70 archivos de canciones personalizadas. La consola quedó en hbmenu. El NRO dio el mismo SHA-256 antes y después.

```text
cdc70107d79b70643365ddf0d8527a2b7cbca4c5e99371ada88fcbad76d976d7
```

La evidencia privada de hardware está en `gh3-ns-shader-cache-prewarm/out/phase93/`. Cada `language-*/evidence.json` indexa las capturas. `transaction.json` registra los perfiles aislados y la restauración, `before.json` y `after.json` documentan los inventarios comparados y `dlc-verification.json` registra el cotejo de los archivos DLC con las huellas de la Fase 9.2.

## Installer

Game Installer ofrece los cinco idiomas con inglés como valor inicial. El empaquetado escribe un entero `user_language` en la raíz del TOML generado para la instalación limpia. Usa la plantilla verificada y el NRO estable. Game Updater conserva el idioma explícito o el valor implícito del runtime. El ZIP de actualización omite el TOML. La escritura directa de un paquete completo conserva la configuración cuando detecta un TOML con contenido o un ejecutable de juego instalado.

| Verificación | Resultado |
|---|---|
| `npm test` | 62/62, incluida la escritura de los cinco valores y la preservación del idioma en actualizaciones. |
| `pytest -q tests` | 8/8. |
| Ensayo en Chrome 159 | PASS en descarga ZIP, Guardar ZIP como, carpeta nueva, reintento con un TOML vacío de una escritura parcial, repetición sobre carpeta existente, actualización directa y ZIP de actualización. |
| Construcción del sitio y controles de contenido | PASS en el repositorio y en los 41 archivos del sitio estático. |

El ensayo de Chrome usó un XEX y una ISO de prueba sintéticos, los componentes verificados de la versión estable y carpetas OPFS para simular la microSD. Se cotejó el SHA-256 del NRO empaquetado. La evidencia local del navegador está en `out/phase93/chrome-final/browser.json`. La escritura directa conserva su estado experimental con microSD física. [Guía de instalación](INSTALL.md)
