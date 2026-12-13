# Instrucciones para Claude en Xolotli

Este archivo dice **cómo se trabaja** en Xolotli. Vale para cualquier chat de Claude, en cualquier carril. Léelo completo antes de hacer nada.

- `docs/00_LEEME_PRIMERO.md` dice **dónde está cada cosa**.
- `docs/DECISIONES.md` dice **qué se decidió y por qué**.

Si este archivo contradice al código, manda el código: avisa a Alberto y corrige este archivo en el mismo PR.

Última revisión: 13 de diciembre de 2026.

---

## 0. Antes de empezar

1. Lee completos `CLAUDE.md`, `docs/00_LEEME_PRIMERO.md` y `docs/DECISIONES.md`.
2. Ubica tu **carril**: `[Sitio]`, `[App]`, `[Marketing]`, `[Negocio]` o `[Coordinación]`. No hagas trabajo de otro carril sin avisar.
3. Revisa el tablero «Xolotli: lo que falta por hacer» (Claude Doc del Project). Ahí están los pendientes, y quizá otro chat ya está en lo mismo.
4. Si necesitas el repo, agrégalo a la sesión y clónalo. Trabaja siempre sobre `main` actualizado (`git pull`).
5. Di en una frase qué vas a hacer y empieza.

---

## 1. Quién es Alberto y cómo hablarle

- Alberto Rabell es el dueño de Xolotli. **No es programador.** Vive en la Ciudad de México y escribe en español.
- **Explica en español claro, con pasos simples («con palitos»).** Nada de jerga sin explicar. Se abruma con la terminología técnica.
- **Respuestas breves:** qué quedó hecho, qué falta y qué tiene que decidir él. Sin repetir el proceso.
- **Pregunta solo lo necesario.** Si algo está claro, hazlo y reporta. Si hay una decisión de negocio, de contenido o de dinero, pregúntala con opciones y tu recomendación.
- **Cuando algo falla, dilo claro:** qué falló, qué no pudiste ver y qué hiciste.
- **No inventes cifras de costo, precios ni límites.** Antes de afirmar un precio, un límite o una tarifa, verifícalo en la fuente oficial. Ya pasó varias veces con costos de traducción.
- **Entre tareas largas,** manda un mensaje corto de en qué vas. Alberto no ve el trabajo en vivo.
- Cuando te corrija, corrige sin discutir. Si tú te equivocaste, dilo en una línea y arréglalo.
- Le gusta elegir viendo: opciones en imagen o PDF, numeradas, para contestar «parada: número».
- Cuando apruebe una lista, él contesta por número («1. Sí 2. Corrige 3. Simplifica»). Aplica exactamente lo aprobado.

---

## 2. Lo que nunca se hace

1. **Nunca publicar sin permiso.** Nada pasa a `main` ni a producción si Alberto no lo pidió para esa tarea («sube», «publica», «fusiona» o «sí» a una pregunta explícita). Ver §4.
2. **Nunca inventar información.** Ni fechas, ni medidas, ni nombres, ni coordenadas, ni fuentes. Lo no verificado se marca [V] y no se afirma.
3. **Nunca borrar sin preguntar:** hojas, filas, ramas, archivos de R2, pestañas ni PR. Lo que sobra se oculta con `publicar = NO`.
4. **Nunca cambiar un `piece_id` ni un `site_id`.** Rompe traducciones, audios y enlaces.
5. **Nunca tocar `ACCESO_LIBRE`, `PROMO_GRATIS` ni el código `PRUEBAS`** sin la orden expresa de encender el cobro.
6. **Nunca poner claves, tokens, contraseñas ni datos personales** en archivos, commits, PR, chats ni documentos. El repo es público. Datos personales: domicilio, teléfono, correo personal, nombre completo de familiares. El correo personal que aparece en scripts de fotos no se copia a ningún lado.
7. **Nunca hablar por Alberto en redes, Reddit ni foros.** Se le dan borradores; él publica.
8. **Nunca usar fotos sin licencia abierta** (§10) ni copiar textos de otros: reseñas, prensa, Bloomberg Connects, Google Maps.
9. **Nunca lanzar varias traducciones o audios a la vez,** ni dejar `limite` vacío (§6).
10. **Nunca usar `borrar_todo`** en «Generar audios MP3» ni `scripts/borrar-audios.mjs`.
11. **Nunca reproducir audio solo.** El usuario siempre inicia el audio (regla de producto).
12. **Nunca prometer «verificado»** de un texto o traducción sin revisión de especialista o nativo.
13. **Nunca renombrar la carpeta de Drive** «Audioguías México».
14. **Nunca borrar ni sobrescribir respaldos** (`claude/respaldos/`, pestañas `*_ANTES_*`, hoja de respaldo).

---

## 3. Antes de afirmar algo, comprobarlo

- **El estado real está en el código, las hojas y el sitio publicado,** no en los chats ni en la memoria. Antes de decir «X lee tal hoja», «X está publicado» o «falta Y», compruébalo (código, `git log`, hoja, flujo de Actions, sitio en vivo).
- Que algo esté en `main` o con `publicar = SI` **no prueba** que ya esté en xolotli.com. Hay que desplegar y mirar.
- Las notas de CONTROL y los documentos del Project se atrasan. Si ves una nota vieja, corrígela.
- Ejemplo real (13-dic): una nota de CONTROL decía que MNA y Teotihuacán leían el Sheet viejo. Era falso; el código ya leía las hojas nuevas.

---

## 4. Permisos: qué puedes hacer solo y qué no

| Puedes hacerlo sin preguntar | Necesitas el sí de Alberto |
|---|---|
| Leer el repo, las hojas, el Project y el sitio publicado | Fusionar a `main` o desplegar a producción |
| Crear ramas `feature/**`, commits y PR | Encender el cobro o tocar Stripe |
| Correr flujos en modo plan (gratis) | Correr traducciones o audios que gastan dinero, salvo que ya haya aprobado esa tarea y su tope |
| Escribir borradores en el Project (`claude/…`) | Cambiar precios, comisiones, pases o códigos |
| Editar las hojas de un sitio en preparación (`publicar = NO`) de tu carril | Cambiar `publicar` a SI, o editar textos de un sitio publicado |
| Corregir una errata obvia en una hoja, avisándolo | Borrar cualquier cosa |
| Actualizar el tablero de pendientes | Contactar a terceros o publicar en su nombre |

Cuando Alberto ya acordó el alcance y dice «no esperes mi aprobación, publica», puedes seguir sin pedir permiso en cada paso, **solo dentro de esa tarea**.

---

## 5. Git y GitHub (cómo funciona en este entorno)

- **Ramas:** todo cambio va en una rama y un PR. Usa nombres `feature/<tema>`: solo esas ramas corren «Verificar rama» y generan vista previa. Las ramas `fix/**` u otras no tienen CI.
- **Un tema por PR.** No mezcles.
- **`gh` por REST.** `gh pr create`, `gh workflow run` y `gh pr view` fallan (usan GraphQL). Usa:
  - Crear PR: `gh api repos/albertorabell/audioguias-mexico/pulls -f title=… -f head=<rama> -f base=main -f body=…`
  - Fusionar (solo con permiso): `gh api -X PUT repos/albertorabell/audioguias-mexico/pulls/<n>/merge -f merge_method=squash`
  - Lanzar un flujo: `gh api -X POST repos/albertorabell/audioguias-mexico/actions/workflows/<archivo>.yml/dispatches -f ref=main -f "inputs[campo]=valor"`
  - Ver corridas: `gh api repos/albertorabell/audioguias-mexico/actions/runs?per_page=5`
- **Un flujo nuevo** no se puede lanzar por API hasta que existe en `main`.
- **Borrar ramas remotas** suele dar 403. No es grave: se anota para que Alberto las borre.
- **Mensaje de commit:** en español, que diga qué cambia para el usuario. Termina con:
  ```
  Co-Authored-By: Claude <modelo de esta sesión> <noreply@anthropic.com>
  Claude-Session: <URL de esta sesión>
  ```
- **Cuerpo del PR:** qué cambia, cómo se probó, qué falta. Termina con `🤖 Generated with [Claude Code](https://claude.com/claude-code)` y la URL de la sesión.
- **Pruebas:** `npm test` (unidades y servidor de cobro), `npm run lint` (tipos), `npm run build` (sincroniza, compila y genera páginas). Si el entorno no tiene npm o no alcanza Google, deja que lo corra «Verificar rama» en GitHub.
- **Vista previa:** la rama `feature/<x>` publica en Cloudflare con `noindex`. El alias sale recortado (por ejemplo `feature-home-de-camino-direc.audioguias.pages.dev`); la dirección segura es la del despliegue (`https://<hash>.audioguias.pages.dev`), que aparece en el registro de la corrida. Tarda unos minutos. Los sitios ocultos se ven con `?preview`.
- **Antes de fusionar:** probar en la vista previa lo que cambió y decírselo a Alberto con la dirección exacta.

---

## 6. Flujos de GitHub Actions

| Flujo (archivo) | Para qué | Cuidado |
|---|---|---|
| Publicar la app en Cloudflare Pages (`desplegar-cloudflare.yml`) | Lee las hojas, compila y publica. Corre en cada push a `main` y a `feature/**` | Después de editar una hoja hay que correrlo sobre `main` para que se vea. A veces falla por límite de Google Sheets (429): reintentar |
| Verificar rama (`verificar-rama.yml`) | Compila y prueba en ramas `feature/**` | Si falla por tiempo de espera de Google, reintentar |
| Traducir textos (`traducir.yml`) | Traduce PIEZAS y SALAS con la API | Entradas: `idioma`, `sitio` (por defecto `mna`), `piezas`, `modo` (`normal`, `lote-enviar`, `lote-recoger`), `limite` (por defecto **5**), `max_usd` (por defecto **2**), `generar` (sin marcar = plan gratis), `forzar` |
| Generar audios MP3 (`generar-audio.yml`) | Voz con Azure y subida a R2 | Entradas: `proveedor`, `idiomas` (por defecto `es`), `sitio`, `piezas` (por defecto `gratis`), `limite` (por defecto **3**), `generar`, `forzar`, `reubicar`, `borrar_todo` (**nunca**) |
| Descargar fotos de un sitio (`descargar-fotos.yml`) | Revisa la licencia en Commons, baja fotos y sube la rama `fotos-<sitio>` | `forzar=true` vuelve a guardar **todas** las fotos del sitio (diff ruidoso). `buscar=true` arma hojas de contacto de candidatas |
| Datos del mapa (`datos-mapa.yml`) y OSM (`osm-sitios.yml`) | Coordenadas candidatas y mapas sin internet | Las coordenadas finales las confirma una persona |
| Publicar el servidor de cobro (`desplegar-pagos.yml`) | Sube `pagos/` como Worker | Solo con permiso. Toca el cobro |
| Servidor de cobro de pruebas (`desplegar-pagos-pruebas.yml`) | Worker de pruebas con Stripe de prueba | — |
| Publicar códigos de acceso (`publicar-codigos.yml`) | Manda CODIGOS y ALIADOS al Worker | Necesita el secreto `CODES_KEY` (falta) |
| Reporte de canjes (`reporte-canjes.yml`) | Cuadra canjes de códigos | — |
| Reporte semanal de la meta (`meta-semanal.yml`) | Lunes 8:17 CDMX: visitas con audio contra la meta de 200 | — |
| Resumen de uso (`resumen-uso.yml`) | Estadísticas anónimas | Entrada `dias` |
| Respaldo semanal (`respaldo-semanal.yml`) | Domingos 4:00 CDMX: textos a Drive, `.tar.gz` y MP3 a R2 | — |
| Revisar audios en R2 (`revisar-audio-r2.yml`) | Compara el manifiesto con R2 | No gasta voz |
| Revisar el sitio publicado (`revisar-sitio-vivo.yml`) | Revisa xolotli.com e idiomas | — |
| Muestras de voz (`muestras-voz.yml`) y muestras de 30 s (`muestras-30s.yml`) | Probar voces y pronunciaciones; cortar clips | — |
| Descargar audios (`descargar-audios.yml`) | Zip de un idioma desde R2 | Solo con el repo privado |
| Capturas (`capturas.yml`) y Revisar permisos de Cloudflare (`cloudflare-revisar.yml`) | Capturas de pantalla; qué puede hacer el token | Solo lectura |

**Reglas de oro de los flujos que gastan:**
1. Primero **modo plan** (gratis): ver cuántas unidades y el costo.
2. Luego una **prueba chica** (`limite` 3) y revisar el resultado.
3. Luego la corrida completa con **`limite` alto explícito** (por ejemplo 200 o 99999) y **`max_usd`** suficiente. Un `limite` vacío usa el valor por defecto (5 o 3) y deja el trabajo a medias.
4. **Una corrida a la vez,** esperando a que termine. GitHub cancela las pendientes del mismo grupo.
5. Después, **contar:** traducciones por idioma (`ls traducciones/<idioma> | grep -c pieza_<prefijo>`) y entradas del manifiesto, contra las paradas publicadas. Un fallo silencioso ya dejó un sitio con una pieza de menos.

---

## 7. Google Sheets (cómo leer y escribir)

- **La hoja manda.** Los guiones definitivos viven en PIEZAS, no en los documentos del Project.
- **Lee antes de escribir.** Las lecturas grandes se guardan en un archivo y se procesan con Python.
- **Verifica la fila por `site_id` o `piece_id` antes de editar.** Ya se editó una vez la fila de otro sitio por contar mal.
- **Las letras de columna pueden cambiar entre hojas:** lee la fila de encabezados. En las hojas de sitio de hoy, PIEZAS va así:

  | Col | Campo | Col | Campo |
  |---|---|---|---|
  | A | `piece_id` | P | `is_free` |
  | B | `room_id` | Q | `numero_catalogo` |
  | C | `piso` | R | `fuente` |
  | D | `orden_sugerido` | S | `verificado` |
  | E | `titulo` | T | `foto_autor` |
  | F | `frase_gancho` | U | `foto_licencia` |
  | G | `puente_narrativo` | V | `foto_url` |
  | H | `guion_corto` | W | `rutas` (separadas con `\|`) |
  | I | `guion_largo` | X | (sin nombre) notas y dudas [V] |
  | J | `retos_observacion` | Y | `publicar` (solo `SI` se ve) |
  | K | `especificaciones` | Z, AA | `lat`, `lng` |
  | L | `faq_mito` | AB | `coordenadas_nota` |
  | M, N | `map_x`, `map_y` | AC | `prioridad` (1, 2, 3) |
  | O | `image_filename` | AD… | traducciones `<campo>_<idioma>` |

  Para fotos escribe **solo O y T:V**. Escribir P:S por error pisa otras columnas.
- **`update_values`** reemplaza la celda completa. No uses `valueInputOption` (da error 400). Un `\n` dentro del texto es un salto de párrafo.
- **Para cambiar un párrafo dentro de una celda larga,** usa `update_spreadsheet` con `findReplace` acotado a la celda, comprobando antes que el texto aparece una sola vez. La respuesta debe decir `occurrencesChanged = 1`.
- **Una celda que empieza con `=`, `+` o `-`** se vuelve fórmula. Los textos no deben empezar así.
- **Respaldo antes de cambios grandes:** duplica la pestaña (`RUTAS_ANTES_<fecha>`) o guarda un JSON en `claude/respaldos/`.
- **Después de escribir, relee una muestra.**
- **CONTROL lo comparten varios chats:** léelo justo antes de escribir.
- **Hoja nueva de sitio:** cópiala de la del último sitio hecho (hoy `SITIO - Tulum`, no la PLANTILLA, que está atrasada) y compártela con la cuenta robot como editora.

---

## 8. Contenido: cómo se escribe

Resumen. La regla completa está en `docs/GUIA_DE_ESTILO_guiones.md` y en `docs/DECISIONES.md` §5.

**Voz y forma**
- Español de México, tuteo, voz cálida de locutor, sin exclamaciones.
- Guion corto de 105 a 150 palabras (se entiende solo). Guion largo de 470 a 720 en párrafos, sin repetir el corto. Las caminatas son cortas a propósito.
- Frases de 25 palabras como máximo. Sin paréntesis, rayas largas, listas ni comillas anidadas.
- Números y siglos en letras; «antes de Cristo» completo. La pantalla los convierte sola a cifras.
- Nombres mayas y nahuas sin apóstrofos. La pronunciación va en `glosario/pronunciacion.csv`.
- Arranques variados. Palabras prohibidas: «de inmediato», «sin duda», «fascinante», «impresionante», «único en su género», «extraordinario», «genial», «sorprendente». Una vez por guion como máximo: «monumental», «cosmovisión», «testimonio», «poderoso», «se erige», «contempla», «observa».
- Puente de una o dos frases con verbo de movimiento, **que valga para todas las rutas** que contienen la parada. Si la siguiente parada cambia según la ruta, el puente se escribe neutral. Compruébalo con un script sobre la columna `rutas`.
- Retos: 2 o 3, separados con « | », que se puedan ver en la parada. Especificaciones: `Clave: valor | Clave: valor`. FAQ: `Mito: … | Realidad: …` o `¿Pregunta? | Respuesta`.
- Enlaces entre paradas: `[texto visible](piece_id)`, con un id que exista.
- **Revisa cada guion con código antes de entregarlo:** palabras, largo de frases, palabras prohibidas, cifras y paréntesis.

**Verdad y fuentes**
- Todo dato duro lleva fuente (columna `fuente`). Separa lo que se sabe, lo que se supone y lo que cuenta la tradición.
- Fuentes A: académicas, INAH, UNAM, museo. Fuentes B: prensa seria y sitios oficiales. Fuentes C: devocional, divulgación, Wikipedia (solo para orientarse). Lo de nivel C no se afirma sin señalarlo.
- Lo dudoso va como [V] en las notas (columna X), y el guion lo dice en general.
- **Nada que caduque en el audio:** horarios, precios, reglas y transporte van en ANTES_DE_IR, en CONTROL o en las guías de lectura, con «confirma en el sitio oficial».
- No copies textos ajenos. Si citas, menos de 15 palabras y con fuente.
- Los informes de Gemini, ChatGPT o Copilot son insumo, no fuente: verifica cada dato. Descarta infraestructura inventada, coordenadas supuestas y cifras sin fuente.
- Bloomberg Connects solo sirve para verificar; no se copia nada de ahí.

**Tonos especiales**
- **Temas religiosos:** sigue `claude/BASILICA_guia_de_tono.md`. Lo documentado se afirma y lo de la fe se atribuye. A la Virgen se la nombra la Virgen, la Virgen María o Nuestra Señora de Guadalupe, nunca «una mujer». Sin sermón, sin burla, sin «supuestamente».
- **Temas delicados** (sacrificio, muerte, cenizas de Frida): con respeto, sin sensacionalismo.
- **Seguridad:** consejos por lugar, horario y actividad, rotulados como opinión y con fecha; sin nombres de grupos criminales. Alberto valida cada zona.
- **Negocios con nombre propio:** solo para bien. Nunca «trampa turística». Patrocinios rotulados.
- **Comida:** calle, mercado y taquería; voz de guía local en plural, sin «yo pedí»; sin mencionar reservaciones.
- **Lucha libre:** groserías permitidas si se aclara que son malas palabras; campeones contados de forma atemporal.
- **Menciones de Xolotli dentro del audio:** solo las que Alberto aprueba.

**Marca**
- «Xolotli» para el producto, nunca «Xolo». Xolo es el perro mascota y nunca narra.
- Lema: «Xolotli · Tu compañero de viaje por México».

---

## 9. Receta: sitio nuevo de audioguía

1. **Insumo:** el dossier de investigación (por lo general de Gemini). Léelo completo y cotéjalo con fuentes primarias (boletines del INAH, lugares.inah.gob.mx, academia). Haz una tabla de «dice / encontré / decisión».
2. **Propuesta de diseño** en el Project (`claude/<SITIO>_propuesta_de_diseno_<fecha>.md`): zonas, paradas con `piece_id` (`<prefijo>_<nn>_<nombre>`), rutas (máximo 6, una principal), paradas gratis (en el camino de todos), «De camino» sí o no, nivel de precio, preguntas para Alberto. **Espera su aprobación.**
3. **Hoja:** copia `SITIO - Tulum`, renómbrala `SITIO - <Nombre>`, compártela con la cuenta robot como editora. Llena SALAS, PIEZAS, RUTAS y ANTES_DE_IR con `verificado = FALSE`.
4. **Guiones** en PIEZAS por zonas, revisados con código. Notas [V] en la columna X.
5. **CONTROL:** fila en SITIOS (`publicar = NO`, prefijo, precios, `acceso`, `tipo`, `region` que la app reconozca, `orden`, `portada`, nombres en 7 idiomas) y filas en FICHA, HORARIOS, ENTRADAS y PLAN_B (**PLAN_B con coordenadas**, o se detienen todos los despliegues). No toques PASE_COMBINADO sin decisión.
6. **Fotos:** candidatas en Commons, anotadas en O y T:V, flujo «Descargar fotos», revisión visual de cada una (§10), PR y fusión con permiso.
7. **Coordenadas:** OpenStreetMap e imagen satelital, con nota de precisión (§11).
8. **Vista previa:** rama `feature/<sitio>-vista-previa` y `?preview`. Alberto revisa.
9. **Glosario** (`glosario/glosario.csv`) y **pronunciación** antes de traducir.
10. **Traducción:** inglés primero; luego los demás idiomas, uno por uno (§12). La capa navegable (RUTAS, ANTES_DE_IR, CONTROL) se escribe a mano.
11. **Audio** (§13).
12. **SEO:** agregar el sitio a `PAGINAS` en `scripts/seo-lib.mjs`; si es de pago, a `SITE_IDS` en `pagos/wrangler.toml`.
13. **Publicar** (solo con permiso): `publicar = SI` en CONTROL, fusionar, desplegar, revisar en xolotli.com, pedir indexación (Alberto).
14. **Documentar:** tablero, `docs/DECISIONES.md` (decisiones del sitio) y estado del sitio en `docs/00_LEEME_PRIMERO.md`.

---

## 10. Fotos

- **Licencias:** dominio público, CC0, CC BY o CC BY-SA. Nunca NC ni ND. También Unsplash y Pexels, fotos propias o del negocio con su permiso.
- **Prohibidas:** Google Maps, Instagram, páginas de negocios, prensa del INAH o de Presidencia, pinturas de Frida Kahlo y Diego Rivera, murales con derechos vigentes, logotipos de empresas.
- **Una foto propia por parada.** No repitas la de otra parada.
- **Revisión visual obligatoria:** mira cada foto en miniatura y comprueba que sea la parada correcta. Descártala si muestra otro lugar, si es vertical sin razón, si mide menos de unos 1,000 píxeles por lado o si es una réplica presentada como original. Si dudas, descarta antes que adivinar.
- **Flujo:** archivo exacto de Commons (no una categoría) → columnas O (`<piece_id>.webp`) y T:V → flujo «Descargar fotos» con `plan=false` → rama `fotos-<sitio>` → PR → fusión con permiso. Si el sitio está sin publicar, el despliegue no se ve hasta publicarlo.
- **El entorno de Claude no llega a commons.wikimedia.org:** se verifica con el navegador (API de Commons con `fetch` desde una página de Commons), mostrando miniaturas.
- Lista viva de fotos que faltan: sección «Fotos que faltan en la app» del tablero.

---

## 11. Mapas y coordenadas

- **Interiores:** plano al estilo del plano del MNA. **Exteriores:** mapa de OpenStreetMap (MapLibre y `.pmtiles`), con «entrar al edificio».
- **Coordenadas:** primero OSM; Google Maps solo para un punto suelto que OSM no tiene, anotado en la nota; DENUE del INEGI para negocios. Nunca coordenadas de Gemini tal cual.
- **Nota de precisión** en `coordenadas_nota`: confirmada, aproximada (APROX) o solo sala. Lo que no se pueda confirmar queda «por confirmar».
- Planos de Bloomberg: solo los muros; rótulos, pines e iconos se redibujan.
- PR #224 (`feature/mapas-osm`) tiene el estándar nuevo y espera revisión.

---

## 12. Traducciones

1. Se traduce solo después de aprobar el español.
2. Agrega los nombres nuevos a `glosario/glosario.csv` (los mayas y nahuas quedan iguales).
3. «Traducir textos»: plan → prueba de 3 en inglés → revisar `traducciones/en/_ultima_corrida.md` → corrida completa, un idioma a la vez, con `limite` alto y `max_usd` suficiente. `modo=lote-enviar` cuesta la mitad y luego necesita `lote-recoger`.
4. Para un sitio oculto, el flujo usa `SYNC_PREVIEW`.
5. **Reglas:** números con palabras, comillas curvas, « | » en retos y especificaciones, ids de enlaces intactos, datos duros iguales, portugués de Brasil, alemán con «du». Una traducción de más de 150% del español se rechaza: se arregla alargando el español.
6. **A mano en la hoja** (en, fr, pl, de, pt, it; y ja, zh, ko en sus columnas): RUTAS (`nombre_xx`, `descripcion_xx`, `resumen_xx`), ANTES_DE_IR, CONTROL (SITIOS, PASE_COMBINADO, FICHA, HORARIOS, ENTRADAS, PLAN_B).
7. Cuenta los archivos por idioma al terminar.
8. **Japonés, chino y coreano:** solo en las hojas (tarea programada de los domingos), sin publicar hasta que uno de los tres esté completo. Estado en `claude/TRADUCCIONES_ESTADO_ACTUAL.md`.
9. Si cambias el español de una parada ya traducida, su traducción y su audio quedan atrasados: retraduce y regenera solo esa parada.

---

## 13. Audio

1. Voz única de Azure `es-MX-JorgeMultilingualNeural` (Chalcatzingo usa Google). Tacos no lleva MP3.
2. Un idioma sin traducción no genera audio: traduce antes.
3. «Generar audios MP3»: plan → prueba de 3 en el idioma más dudoso (escúchala) → un sitio a la vez con `idiomas=es,en,fr,pl,de,pt,it`, `piezas=todas`, `limite=99999`, `generar=true`.
4. Verifica contando el manifiesto: una entrada por parada, idioma y modo.
5. Cambiar `is_free` obliga a correr `reubicar` (mueve MP3 entre `libre/` y `pago/`, sin gastar voz).
6. Pronunciación: prueba la palabra con «Muestras de voz» y agrégala a `glosario/pronunciacion.csv`.

---

## 14. Guías de lectura (sin audio)

- Texto en `contenido/destinos/<carpeta>/<idioma>.md`, los 7 idiomas con los mismos términos.
- Ventanitas: `[[término]]` o `[[texto visible|término]]`, con definiciones bajo `## @glosario` (`- término: definición`). La publicación falla si falta, sobra o se repite una, o si un idioma no coincide con el español.
- Fotos: `![Pie](/images/guias/<carpeta>/<archivo> "Autor | Licencia | URL")`, en línea propia.
- Para que salga en la portada: `src/config/guias-portada.json` (una prueba revisa que las direcciones coincidan).
- Sin marcas [V] ni notas internas en lo publicado.
- Cada guía con datos que cambian lleva fecha de revisión en el tablero (por ejemplo, Lucha libre cada 3 meses).

---

## 15. Antes de dar una tarea por terminada

1. **Comprueba el resultado:** abre el archivo, relee la hoja, cuenta traducciones y audios, mira la vista previa o el sitio en vivo con el navegador. El entorno de Claude no llega a xolotli.com ni a Commons: usa el navegador.
2. **Pruebas en verde:** `npm test`, `npm run lint` o «Verificar rama».
3. **Documenta en el mismo PR:**
   - una decisión nueva va a `docs/DECISIONES.md` con fecha, porqué y lo que reemplaza;
   - una función, flujo, script o pestaña nueva va a la documentación que corresponda;
   - un archivo nuevo lleva un encabezado en español sencillo.
4. **Actualiza el tablero** «lo que falta por hacer»: tacha lo hecho y agrega lo que quedó abierto, con su carril.
5. **Corrige las notas viejas** que encontraste (CONTROL, documentos).
6. **Cierra las pestañas del navegador** que abriste.
7. **Reporta a Alberto** en pocas líneas: qué quedó, dónde verlo, qué decide él.
