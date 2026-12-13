# Léeme primero: dónde está cada cosa en Xolotli

**Para quién:** para Alberto y para cualquier chat de Claude que empiece a trabajar en Xolotli. Si eres Claude, lee primero `CLAUDE.md` (en la raíz del repo), después este archivo y después `docs/DECISIONES.md`.

**Qué resuelve:** dónde vive cada cosa, qué documento manda cuando dos dicen cosas distintas, cómo se reparte el trabajo entre chats y cómo arranca un chat nuevo.

Última revisión: 13 de diciembre de 2026.

---

## 1. Qué documento manda

Cuando dos fuentes no coinciden, gana la primera de esta lista:

1. **El código y lo publicado.** Si el código hace otra cosa que lo que dice un documento, el documento está mal: se avisa y se corrige.
2. **Las hojas de Google Sheets** (CONTROL y la hoja de cada sitio). **La hoja manda** sobre cualquier borrador.
3. **`docs/DECISIONES.md`**: la fuente única de decisiones.
4. **`CLAUDE.md`**: cómo se trabaja.
5. **El doc «Xolotli: lo que falta por hacer»**: el tablero de pendientes.
6. Los documentos `claude/*.md` del Project: investigación, borradores y antecedentes.
7. Lo que diga un chat viejo o la memoria de Claude. Es lo menos confiable: muchos chats tienen decisiones que ya cambiaron (ver la sección 4 de `claude/MAPA_DE_CHATS_2026-12-13.md`).

---

## 2. Mapa de recursos

### 2.1 En el repositorio (`albertorabell/audioguias-mexico`, rama `main`)

| Qué | Dónde |
|---|---|
| Reglas de trabajo para Claude | `CLAUDE.md` |
| Este índice | `docs/00_LEEME_PRIMERO.md` |
| Decisiones y su porqué | `docs/DECISIONES.md` |
| Estilo de los guiones | `docs/GUIA_DE_ESTILO_guiones.md` (las «metas vigentes» del inicio mandan) |
| Alta de sitios (partes viejas, ver `CLAUDE.md` §9) | `docs/NUEVO_SITIO.md` |
| Idioma, MP3 y cobro paso a paso | `docs/IDIOMA_MP3_COBRO.md` |
| Pruebas de cobro con Stripe de prueba | `docs/PRUEBAS_DE_COBRO.md` |
| Servidor de cobro (Worker) | `pagos/` y `pagos/README.md` |
| Sincronización de hojas a la app | `scripts/sync-sheets.js` y `scripts/sitios-extra-lib.mjs` |
| Traducciones guardadas | `traducciones/<idioma>/pieza_<id>.json` y `sala_<id>.json` |
| Glosario para traducir | `glosario/glosario.csv` |
| Pronunciación para la voz | `glosario/pronunciacion.csv` |
| Lista de MP3 (los MP3 viven en R2) | `public/audio/manifest.json` |
| Fotos de paradas | `public/images/pieces/<piece_id>.webp`; créditos en `datos-fotos/<sitio>.json` y en la hoja |
| Fotos de guías de lectura | `public/images/guias/<carpeta>/` |
| Guías de lectura (texto) | `contenido/destinos/<carpeta>/<idioma>.md` |
| Guías en la portada | `src/config/guias-portada.json` |
| Páginas públicas y sitemap | `scripts/generar-paginas-seo.mjs` y `scripts/seo-lib.mjs` (incluye `PROMO_GRATIS`) |
| Términos y privacidad | `src/i18n/terminos.js` y archivos de aviso en `src/i18n/` |
| Idiomas publicados | `src/i18n/languages.ts` |
| Pruebas automáticas | `scripts/tests/`, `pagos/test/`, `e2e/` |
| Flujos de GitHub Actions | `.github/workflows/` (lista en `CLAUDE.md` §6) |

### 2.2 Hojas de Google Sheets

Todas en la carpeta de Drive «Audioguías México» (no renombrarla: el código la menciona). Carpeta de hojas de sitio: `1a-o2nM_WwYvaLfOdZKqIFTscouZqTwL9`. Cada hoja nueva se comparte con la cuenta robot como editora.

**CONTROL** `1e4BQCAULQq6zABdMTD0trSpuzknPTV3ZS9gzp6Qx93Q`, con estas pestañas:
- `SITIOS`: una fila por sitio (id, prefijo, hoja, publicar, idiomas, precios, acceso, tipo, región, orden, portada, nombres e introducciones por idioma).
- `PASE_COMBINADO`: pases.
- `CODIGOS`: códigos de acceso.
- `ALIADOS`: hoteles y anfitriones.
- `FICHA`, `HORARIOS`, `ENTRADAS`, `PLAN_B`: datos de «Prepara tu visita».

**Hojas de sitio** (pestañas `SALAS`, `PIEZAS`, `RUTAS`, `ANTES_DE_IR`):

| site_id | Sitio | Hoja | Estado (13-dic) |
|---|---|---|---|
| mna | Museo Nacional de Antropología | `1i6uUFWYQCdXo9Q8XFr27ctY-pEHlswP7DvrTAPLA8RY` | Publicado |
| teotihuacan | Teotihuacán | `18ehfL5Lz3oKM047qMO34F7tGQbtsSkCCsHSbbJEsIs4` | Publicado |
| chapultepec | Castillo de Chapultepec | `1-Nbzx3LXUdfvDNy3VC7A1CT3mkHanv2COXbmp6pDgJY` | Publicado |
| centro_historico | Centro Histórico | `1-nmolJu7YLm85qqTrHoE1qFtlyCwJ513msA9oG1MEu4` | Publicado |
| chichen_itza | Chichén Itzá | `1DpJ37GG0N5TSG37Aj6AG-tweEuUC6LULBhJcpVvf--Y` | Publicado |
| templo_mayor_catedral | Templo Mayor y Catedral | `1SFLz9GGzKRuEwbf2anHRis8L_PBydC2HdRIAOFlrc00` | Publicado |
| museo_frida_kahlo | Casa Azul | `1Mz4h3gGvIaS5ho_PUaDkOVFxx36xNTUE2ViBLmpDRfs` | Publicado |
| cuernavaca_historica | Cuernavaca | `1icCsVRoUlgz9EEZywNGvlYhi4AJ35W8t5_iW98Wztm8` | Publicado |
| xochicalco | Xochicalco | `1AYv7h42-Rx9LgOXizbaVDCTQYpmNkI0hQ4VfxnxgIEY` | Publicado |
| chalcatzingo | Chalcatzingo | `1dyiUH6qln5IzMll-RpeXqP_m1rDM5ytSAsWOSf0OX8g` | Publicado |
| coyoacan | Coyoacán | `1j1bJOFgkGZHRshJAZiyO84AGYsPt-jPb7SnjFNopB58` | Publicado |
| basilica_guadalupe | Basílica de Guadalupe | `1idLss63l-6s365U3qbyRAiEXV_UNoRPcS0mgKPZRw9A` | Publicado |
| tacos | Tacos de la Ciudad de México | `1w9woQz31VMlC3OH1OUOxkYkxIIQZxgKluM6QP_Mdq74` | Publicado (gratis) |
| tulum | Tulum | `1JytvwT96v8k-m1ivBsLlesa9d85QdWEgl96H9dSQvHM` | En preparación |
| chacchoben | Chacchoben | `1SF77h4kLsAykQldZY9NAtk75PSVnEbH6fL-pDcdJOl4` | En preparación |
| uxmal | Uxmal | `1pG8L4C4N7MYljJrZYnEGkrU1N-syJF0m1SvF0-L4FXI` | En preparación |
| (sin fila) | Lucha libre, hoja de respaldo | `1L42cGJXhAz8vXzJi2kLPKM6EAgFdano-VWps8K78v-U` | No borrar; la guía publicada vive en el repo |
| (sin fila) | Cobá | Por confirmar (otro chat) | Empezado |

**Otras hojas:**
- «RESPALDO - Textos todos los idiomas» `1Ddn0nZbpTDkXcr0s0__Q9KIDrYiRohHmXTcHH0jNxvE`: la llena el respaldo semanal.
- Sheet viejo del MNA `1D6Tu8qLVchpsKqFLDF1poEvxOOJO600DLHv05-weOcY`: ya no lo usa la app; solo con `SYNC_FUENTE=vieja`.

### 2.3 En el Project «Xolotli» de claude.ai

| Qué | Documento |
|---|---|
| **Tablero de pendientes** (Claude Doc) | «Xolotli: lo que falta por hacer» (claude.ai/artifact/8y1WYrv1Nmm6Y16cLXfDt8) |
| Mapa de los chats y sus carriles | `claude/MAPA_DE_CHATS_2026-12-13.md` |
| Foto semanal del estado (automática, domingos) | `claude/ESTADO_DEL_PROYECTO.md` y `claude/respaldos/ESTADO_<fecha>.md` |
| Plan vigente | `claude/ANALISIS_Y_PLAN_v5_2026-11-26.md` corregido por `claude/PLAN_v5-1_marca_y_meta_de_cobro_2026-11-29.md` |
| Estado de japonés, chino y coreano | `claude/TRADUCCIONES_ESTADO_ACTUAL.md` y `claude/TRADUCCIONES_log_2026-12-12.md` |
| Tono de la Basílica (obligatorio para temas religiosos) | `claude/BASILICA_guia_de_tono.md` |
| Investigación y borradores de cada sitio | `claude/<SITIO>_*.md` |
| Antecedentes | Guía maestra (29-oct), plan de 13 paquetes (16-nov), v2, v3 y mapa de ideas v4 (25-nov) |

### 2.4 Servicios

| Qué | Dónde |
|---|---|
| Sitio publicado | https://xolotli.com (Cloudflare Pages, proyecto `audioguias`) |
| Vistas previas | Ramas `feature/**`. El alias de la rama sale recortado; la dirección segura es la del despliegue (`https://<hash>.audioguias.pages.dev`), que aparece en el registro de la corrida |
| Servidor de cobro | Worker `audioguias-pagos` (`pagos/wrangler.toml`); pases en KV `PASES`; contadores en el Durable Object `Contador` |
| MP3 y textos de pago | R2 `audioguias-audio` (`libre/` y `pago/`) |
| Respaldos | R2 `audioguias-respaldo` y la hoja de respaldo |
| Pagos | Stripe (cuenta real activada; cobro apagado) |
| Correo de pases | Resend, `pases@xolotli.com`; contacto: contacto@xolotli.com |
| Voz | Azure AI Speech (`es-MX-JorgeMultilingualNeural`) y Google TTS (Chalcatzingo y pronunciación) |
| Traductor | API de Anthropic (`claude-sonnet-5-5`) |
| Panel de uso | https://xolotli.com/panel.html (pide `STATS_KEY`) |
| Buscadores | Google Search Console y Bing Webmaster Tools (los maneja Alberto) |
| Claves | Solo en GitHub → Settings → Secrets and variables → Actions, y en los secretos del Worker. Nunca en archivos ni en el chat |

---

## 3. Cómo se reparte el trabajo entre chats

Cada chat del Project trabaja en **un carril**. Se nombra con el carril al principio para encontrarlo rápido.

| Carril | Qué hace | Nombre del chat |
|---|---|---|
| Sitio | Todo lo de un sitio: investigación, guiones, hoja, fotos, coordenadas, traducción, audio | `[Sitio] Uxmal` |
| App | Código, mapas, rutas, cobro, despliegues, flujos | `[App] Mapas` |
| Marketing | SEO, guías de lectura, redes, Reddit, aliados | `[Marketing] SEO` |
| Negocio | Precios, pases, eventos, estrategia, expansión | `[Negocio] Eventos 2027` |
| Coordinación | Decidir qué sigue, revisar el tablero, mantener estos documentos | `[Coordinación] Tablero` |

**Reglas para no pisarse:**
1. **Un sitio, un chat.** Solo el chat de ese sitio escribe en su hoja.
2. **El código siempre va por rama y PR.** Dos chats pueden tocar el código porque los choques se ven antes de fusionar.
3. **CONTROL lo pueden tocar varios chats.** Por eso se lee justo antes de escribir y se verifica la fila por `site_id`.
4. **Un pendiente vive en un solo lugar:** el tablero. Al terminar, cada chat anota ahí lo que quedó abierto, con su carril.
5. **Una decisión nueva se anota en `docs/DECISIONES.md`** en el mismo PR del trabajo, o en un PR corto de documentación.
6. Si un chat descubre que otro dejó algo a medias, lo anota en el tablero; no lo termina sin avisar a Alberto.

---

## 4. Mensaje de arranque para un chat nuevo

Copia y pega, cambiando el carril y la tarea:

> Trabajas en el Project Xolotli, carril `[Sitio] <nombre>` (o `[App]`, `[Marketing]`, `[Negocio]`, `[Coordinación]`). Antes de hacer nada, conecta el repositorio `albertorabell/audioguias-mexico` y lee completos `CLAUDE.md`, `docs/00_LEEME_PRIMERO.md` y `docs/DECISIONES.md`. Luego revisa el doc «Xolotli: lo que falta por hacer». No toques nada fuera de tu carril. Al terminar, anota en ese doc lo que quedó abierto y, si se decidió algo nuevo, agrégalo a `docs/DECISIONES.md`. Hoy quiero: …

---

## 5. Estado en una mirada (13-dic-2026)

- **Publicado:** 12 audioguías en 7 idiomas con audio, Tacos (gratis, sin MP3) y 7 guías de lectura (guía práctica de CDMX, Comer en CDMX, Lucha libre, lunes, Casa Azul sin boletos, Teotihuacán por tu cuenta, salir del AICM).
- **Cobro:** apagado. Empieza con 200 visitas por semana que escuchan audio, dos semanas seguidas.
- **En preparación:** Tulum, Chacchoben y Uxmal (hojas listas, sin publicar); Cobá (otro chat).
- **Japonés, chino y coreano:** solo en las hojas, sin publicar.
- **PR abiertos:** 15 al 13-dic (lista y sugerencia en `claude/MAPA_DE_CHATS_2026-12-13.md`).
- Para el detalle, el tablero de pendientes y la foto semanal del estado.

---

## 6. Documentos viejos que no hay que seguir al pie de la letra

| Documento | Qué tiene mal |
|---|---|
| `docs/NUEVO_SITIO.md` | 4 idiomas, `sites.json` a mano, precio de 79 MXN, «Teotihuacán coming_soon». La receta vigente está en `CLAUDE.md` §9 |
| Guía Maestra del 29-oct (PR #135 y Project) | Pase de 72 horas, 4 idiomas, combos viejos, `gh workflow run`, ruta de trabajo `/home/claude/precios`. La mecánica de las hojas sigue sirviendo |
| `CLAUDE.md` del PR #173 | Versión corta y anterior. Este `CLAUDE.md` la reemplaza |
| Notas viejas de CONTROL | Algunas columnas `estado` y `notas` estaban atrasadas; se corrigen al verlas |
| Chats anteriores al 29-nov | Precios, comisión de 10%, cobro el 1-dic y marca «Xolo»: todo eso cambió |
