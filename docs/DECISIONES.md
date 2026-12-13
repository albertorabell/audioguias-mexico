# Decisiones de Xolotli: qué se decidió, por qué y cómo se aplica

**Qué es este archivo.** La bitácora única de decisiones del proyecto. Junta lo que se decidió en los chats del Project «Xolotli», en los documentos `claude/*.md` del Project, en la memoria y en el código, del 29 de octubre al 13 de diciembre de 2026.

**Regla.** Si un chat, un documento viejo o la memoria de Claude dicen otra cosa, **manda este archivo**, salvo que el código o la hoja CONTROL muestren otra cosa. En ese caso manda el código o la hoja, y este archivo se corrige en el mismo PR. Una decisión nueva se agrega aquí con su fecha, su motivo y lo que reemplaza. La decisión vieja no se borra: se marca **[REEMPLAZADA]** y se dice por cuál.

**Repositorio público.** Este archivo está en un repositorio público. No lleva claves, datos personales, domicilios, teléfonos ni cuentas de margen por canal. Esas cuentas están en el Project: `claude/ANALISIS_Y_PLAN_v5_2026-11-26.md` y `claude/PLAN_v5-1_marca_y_meta_de_cobro_2026-11-29.md`.

**Cómo leer cada decisión:** **Qué** se decidió · **Por qué** · **Cómo se aplica / dónde vive** · **Estado** (Vigente, Vigente con pendiente, Abierta, [REEMPLAZADA]).

Última revisión completa: 13 de diciembre de 2026.

---

## Índice

1. Identidad, marca y mascota
2. Qué es el producto (reglas de producto)
3. Dinero: cobro, precios, pases, IVA y reembolsos
4. Aliados, códigos, lotes y canales de venta
5. Contenido: estilo, fuentes y verificación
6. Fotos e imágenes
7. Mapas y ubicaciones
8. Idiomas y traducciones
9. Audio y voz
10. Rutas, paradas gratis e itinerarios
11. SEO, guías de lectura y visibilidad en IA
12. Promoción y redes
13. Técnica, datos y seguridad
14. Decisiones por sitio
15. Expansión y orden de trabajo
16. Organización del trabajo con Claude
17. Decisiones abiertas (por decidir)
18. Contradicciones detectadas que hay que aclarar
19. Historial de documentos de plan (cuál manda)

---

## 1. Identidad, marca y mascota

### 1.1 Xolotli es la marca; Xolo es la mascota
- **Qué:** **Xolotli** es el nombre de la app y del negocio: nombre en el teléfono, encabezado, títulos y buscadores, correos, kit de hoteles, términos y privacidad, datos estructurados, Stripe. **Xolo** es el perro xoloitzcuintle del logo, que guía. Nunca se abrevia «Xolotli» a «Xolo» para hablar del producto.
- **Por qué:** dos nombres para lo mismo dividían la marca en Google y confundían. Xolo como personaje da calidez sin competir con el nombre comercial. En la tradición mexica, el xoloitzcuintle acompaña a las almas a cruzar el río hacia el Mictlán: es el guía perfecto para una guía.
- **Cómo:** PR #261 (parche de marca del 29-nov, 23 archivos). El logo es el dibujo del perro sin texto; junto a él dice «Xolotli». Los identificadores técnicos (`logo-xolo.svg`, `piece_id`, `site_id`) no se renombran. La carpeta de Drive «Audioguías México» no se renombra: el código la menciona.
- **Fecha:** 26-nov-2026 (decidida), 1-dic-2026 (aplicada).
- **Estado:** Vigente.
- **Historial:** 16-nov «Xolo en la app, Xolotli para lo oficial» **[REEMPLAZADA]** → 21-nov «Xolo y Xolotli, los dos visibles» **[REEMPLAZADA]** → 26-nov «Xolotli marca, Xolo mascota».

### 1.2 Papel de Xolo
- **Qué:** Xolo aparece solo cuando aporta algo. **Sí:** firma la «Recomendación de Xolo»; pantallas vacías, de carga y de error; una vez en la bienvenida; ilustra guías, kit de llegada y páginas de aliados; sello al terminar una ruta; protagonista de videos. **No:** nunca narra los audios, nunca interrumpe un audio, nunca aparece sin que lo llamen, máximo una aparición por pantalla, nada de globos insistentes. Habla en tercera persona («Xolo recomienda»).
- **Por qué:** Alberto pidió que tuviera un papel importante «sin volverse un estorbo como el clip de Word». El narrador neutral evita regrabar cientos de paradas en 7 idiomas.
- **Cómo:** la ficha del personaje (4 a 6 poses fijas) se hace antes de producir videos, kits o imágenes para compartir.
- **Fecha:** 26-nov-2026. **Estado:** Vigente con pendiente: la ficha del personaje es tarea de Alberto.

### 1.3 Lema y promesa
- **Qué:** lema «**Xolotli · Tu compañero de viaje por México**» en los 7 idiomas. La portada usa además «Entiende lo que estás viendo.». Frase de apoyo: «Historias, rutas y consejos locales, en tu idioma y a tu ritmo.»
- **Por qué:** la posición decidida es la de compañero de viaje cultural y práctico, y Xolo es ese compañero. El lema anterior («El camino de la historia») dejaba fuera lo práctico y la comida.
- **Fecha:** 1-dic-2026. **Estado:** Vigente. En alemán se usa «Dein Reisebegleiter durch Mexiko» (tuteo, «du»); ver 17.

### 1.4 Historia de Xolo en «Quién hizo esta guía»
- **Qué:** el cierre del texto de Alberto cuenta la tradición del xoloitzcuintle y el Mictlán, presentada como tradición.
- **Cómo:** `src/i18n/aviso.ts` (aboutBody), 7 idiomas. **Fecha:** 29-nov-2026. **Estado:** Vigente.

### 1.5 Quién vende y cómo aparece Alberto
- **Qué:** vende la marca Xolotli. El dinero lo recibe Alberto como persona física. Su nombre («Alberto Rabell») aparece **solo como vendedor en la letra final de los términos**, muy escondido, y en ningún otro lugar público. No se publica domicilio. Contacto: contacto@xolotli.com. El aviso de privacidad no nombra al responsable (punto abierto, ver 17).
- **Por qué:** Alberto quiere discreción. Stripe, el SAT o PROFECO pueden exigir identificar al vendedor, así que su nombre va en los términos, pero escondido.
- **Cómo:** `src/i18n/terminos.js` (`SELLER`). En Stripe, la dirección pública se vació; el domicilio solo está en la parte privada y obligatoria.
- **Fecha:** 16-nov (sin nombre) **[REEMPLAZADA]** → 17-nov (nombre escondido al final). **Estado:** Vigente.

---

## 2. Qué es el producto (reglas de producto)

### 2.1 Identidad del producto
- **Qué:** Xolotli es una guía **cultural y práctica**. **Las audioguías son el centro.** La capa práctica (Prepara tu visita, guías de destino, páginas pilares) atrae y da confianza; lo que se paga son las experiencias culturales. Cada función gratuita lleva a una experiencia de pago de forma deliberada.
- **Por qué:** la idea de que «quien se queda con el teléfono vende sin esfuerzo» era demasiado optimista. La encuesta de Sectur mide lo que más gustó, no por qué se viaja.
- **Fecha:** 25-nov-2026 (plan v3) y 26-nov-2026 (v5). **Estado:** Vigente.

### 2.2 El usuario siempre inicia el audio
- **Qué:** nada suena solo: ni por GPS, ni en la portada, ni en las páginas `/guias/`. El mapa puede mostrar dónde estás y resaltar la siguiente parada, pero nunca reproduce.
- **Por qué:** decisión de Alberto. Evita sorpresas, gasto de datos y molestias.
- **Fecha:** 16-nov y 25-nov-2026. **Estado:** Vigente. El GPS automático salió de la cartera. **Nota:** `PLAN_tras_Gemini` (18-nov) proponía «reproducción automática opcional en exteriores»; esa idea queda descartada por esta regla.

### 2.3 Sin cuentas de usuario
- **Qué:** no hay registro ni contraseña. El acceso es con el pase en el teléfono, un código corto para el segundo teléfono y «recuperar mi pase» por correo.
- **Fecha:** 21-nov-2026 (confirmado). **Estado:** Vigente.

### 2.4 Lo que se compra siempre funciona sin internet
- **Qué:** lo comprado se puede descargar y usar sin conexión. La promesa «sin internet» aplica a las audioguías y a lo descargado, no a todo. Una descarga solo se marca «completa» si todos los archivos se guardaron (PR #236).
- **Fecha:** 25-nov-2026. **Estado:** Vigente.

### 2.5 No se rehace la navegación
- **Qué:** quien llega desde Google, un QR o un enlace cae directo en el sitio y en su botón de reproducir. Lo nuevo entra como bloques dentro de la app actual. Las direcciones son `/sitio/<sitio>` y `/sitio/<sitio>/<parada>`.
- **Por qué:** rehacer la navegación (4 pestañas, pantalla «Hoy») costaba mucho y tapaba el botón de reproducir.
- **Fecha:** 25-nov-2026. **Estado:** Vigente.

### 2.6 «Prepara tu visita»
- **Qué:** la ficha práctica de cada sitio se llama «Prepara tu visita» (no «Antes de ir»). Lleva «Abierto hoy · hasta las 19:00» o «Cerrado hoy», horario, precio de entrada, compra oficial, tiempo recomendado, cómo llegar, reglas, accesibilidad, antiestafas, Plan B, «Llévame» (Google Maps, Uber, DiDi) y «Enviar por WhatsApp».
- **Por qué:** a Alberto no le gustaba «Antes de ir». La etiqueta de abierto no se llama «semáforo» porque él rechazó el semáforo de zonas.
- **Cómo:** pestañas FICHA, HORARIOS, ENTRADAS y PLAN_B de CONTROL (PR #263). La sincronización valida los datos y no publica si hay errores.
- **Fecha:** 26-nov (decisión), 1-dic-2026 (en producción). **Estado:** Vigente. Pendiente: enlazar la guía práctica de CDMX desde «Prepara tu visita» de cada sitio de CDMX.

### 2.7 Plan B
- **Qué:** cada sitio tiene 2 alternativas cercanas: una con audioguía de Xolotli (vende) y un lugar sin audioguía (ayuda). Sirve si está cerrado o «si te sobra tiempo».
- **Cómo:** pestaña PLAN_B de CONTROL, con coordenadas obligatorias: una fila sin coordenadas detiene todos los despliegues (pasó con Tulum el 11-dic). **Estado:** Vigente.

### 2.8 Audio «De camino a…»
- **Qué:** audio gratis de unos 10 minutos para el traslado, con la visión general del sitio. Termina invitando a la audioguía. Existe para Teotihuacán, Chichén Itzá y Xochicalco (7 idiomas, con audio). Tulum y Uxmal lo tienen en la hoja. Chacchoben no lo lleva (sitio pequeño, decisión del 11-dic).
- **Por qué:** la atención del turista en el traslado está garantizada y lleva a la compra.
- **Fecha:** 26-nov (decisión), 10-dic-2026 (traducidos). Las primeras paradas de cada sitio no se recortaron por tenerlo (decisión de Alberto). **Estado:** Vigente.

### 2.9 Seguridad: sin semáforo de zonas
- **Qué:** no hay mapa de colores de zonas seguras. Hay consejos por lugar, horario y actividad, rotulados como opinión y con fecha, y una sección general para quien viaja solo, familias y mujeres. Se puede decir «no recomendamos ir por tu cuenta a…». Tres niveles prácticos de cómo moverse (a pie de día y de noche; a pie de día y en Uber de noche; no vayas por tu cuenta), **sin nombres de grupos criminales**, sin cifras de delitos sin enlace oficial. Alberto valida cada zona antes de publicarla.
- **Por qué:** una colonia no es homogénea, y señalar zonas tiene riesgo legal. Pero el consejo práctico es una ventaja real.
- **Fecha:** 25-nov-2026. **Estado:** Vigente.

### 2.10 Recomendaciones y negocios con nombre
- **Qué:** las recomendaciones van en primera persona plural («como locales…»), cálidas y honestas, con estructura fija: por qué ir, qué lo hace especial, para quién es, cuánto tiempo, qué saber antes, nuestra recomendación. Los negocios con nombre propio **solo se mencionan para bien**. «Trampa turística» nunca se aplica a un negocio con nombre: se habla de prácticas. Los patrocinios siempre van rotulados y nunca cambian la recomendación.
- **Fecha:** 25-nov-2026. **Estado:** Vigente.

### 2.11 Comida: calle y mercado, no estrellas
- **Qué:** la comida que se recomienda es de puestos, mercados, taquerías y cantinas, no restaurantes de estrellas Michelin. Las especificaciones de Tacos sí citan un reconocimiento (como la Guía Michelin) como dato, sin volverlo el criterio.
- **Fecha:** 25-nov-2026. **Estado:** Vigente.

### 2.12 Audioguía solo donde la colección es permanente
- **Qué:** se hace audioguía donde la colección es permanente y se puede explicar. Donde las exposiciones cambian (Tamayo, Jumex) o el lugar se disfruta solo (Vasconcelos), basta una ficha de lugar sin audio.
- **Por qué:** una audioguía de una exposición temporal envejece en meses.
- **Fecha:** 25-nov-2026. **Estado:** Vigente.

### 2.13 Guías de lectura (sin audio)
- **Qué:** existe un tipo de contenido «guía de lectura», sin audio, con páginas SEO en 7 idiomas: guía práctica de CDMX, Comer en CDMX, Lucha libre y las páginas pilares (lunes, Casa Azul sin boletos, Teotihuacán por tu cuenta, salir del AICM). Las palabras difíciles se explican con «ventanitas».
- **Por qué:** cuesta mucho menos que una audioguía y responde lo que más buscan los turistas.
- **Cómo:** `contenido/destinos/<carpeta>/<idioma>.md`; páginas generadas por `scripts/generar-paginas-seo.mjs`; portada en `src/config/guias-portada.json`. Sintaxis de ventanitas: `[[término]]` o `[[texto|término]]` con definiciones bajo `## @glosario`. La publicación falla si falta, sobra o se repite una definición, o si un idioma no tiene los mismos términos que el español. Fotos en línea propia: `![Pie](/images/… "Autor | Licencia | URL")`.
- **Fecha:** 10 al 13-dic-2026. **Estado:** Vigente.

### 2.14 Datos que caducan
- **Qué:** horarios, precios, reglas y transporte **no van en los guiones de audio**. Van en ANTES_DE_IR, en las pestañas de CONTROL o en las guías de lectura, siempre con «confirma en el sitio oficial» y enlace oficial. Cada dato volátil lleva `fuente_url`, `verificado_el` y `revisar_cada`. Plazos: horarios y precios cada 30 días; aeropuerto cada 30 días; consejos de zona cada 180 días; eventos antes de cada edición.
- **Por qué:** un audio no se puede corregir rápido; un dato viejo dicho con seguridad es peor que no decirlo.
- **Fecha:** 29-oct y 25-nov-2026. **Estado:** Vigente.

---

## 3. Dinero: cobro, precios, pases, IVA y reembolsos

### 3.1 Hoy todo es gratis; el cobro empieza con una meta
- **Qué:** el cobro está apagado (`ACCESO_LIBRE = "1"` en `pagos/wrangler.toml`, `PROMO_GRATIS = true` en `scripts/seo-lib.mjs`). Empieza cuando haya **200 visitas por semana que escuchan al menos un audio, dos semanas seguidas**.
- **Por qué:** primero tráfico y después cobro. Las dos semanas seguidas evitan que un pico aislado active el cobro antes de tiempo. Se mide uso real, no curiosos.
- **Cómo:** el flujo «Reporte semanal de la meta de cobro» (`meta-semanal.yml`, lunes 8:17 CDMX) manda el número por correo. Cuando se cumple, dice «Ya puedes empezar a cobrar» con la lista de pasos (3.2).
- **Fecha:** 29-nov-2026 (meta) y 1-dic-2026 (definición de «clic»). **Estado:** Vigente.
- **Historial:** 17-nov «gratis unas dos semanas» **[REEMPLAZADA]** → 21-nov «gratis hasta nuevo aviso» **[REEMPLAZADA]** → 23-nov «cobrar desde el 1-dic solo MNA y Teotihuacán» **[REEMPLAZADA]** → 29-nov «al llegar a la meta».

### 3.2 Lista para encender el cobro (un día de trabajo)
1. Workflow `desplegar-pagos.yml` con la clave real (`STRIPE_SECRET_KEY_REAL`) y el precio real de respaldo en `pagos/wrangler.toml`. Hoy `STRIPE_PRICE_ID_MXN` todavía es el de pruebas.
2. `ACCESO_LIBRE = "0"` y publicar el servidor de cobro.
3. `PROMO_GRATIS = false` y publicar la app.
4. Apagar el código `PRUEBAS` en CODIGOS y publicar códigos.
5. Pases visibles en PASE_COMBINADO.
6. Agregar a `SITE_IDS` del Worker los sitios de pago nuevos (hoy tiene los 12 originales; es respaldo, manda `precios.json`).
7. Compra real con la tarjeta de Alberto y reembolso total; comprobar que el webhook cancela el pase y que llega «recuperar mi pase».
8. Reactivar Apple Pay y Google Pay en Stripe real y probarlos en teléfono.
9. Confirmar en Stripe que la cuenta está verificada y con pagos habilitados.
- **Estado:** Vigente (lista de referencia).

### 3.3 Precios por nivel
- **Qué:**

| Nivel | Sitios | MXN | USD |
|---|---|---|---|
| A · Imprescindibles | MNA, Teotihuacán, Chichén Itzá | 199 | 14.99 |
| B · Grandes | Centro Histórico, Templo Mayor y Catedral, Chapultepec, Casa Azul, Xochicalco; Tulum, Chacchoben y Uxmal al publicarse | 149 | 11.99 |
| C · Barrios y complementos | Coyoacán, Cuernavaca, Chalcatzingo, Basílica | 99 | 7.99 |
| Gratis | Tacos, guías de lectura (Comer en CDMX, Lucha libre, CDMX, pilares) | — | — |

- **Por qué:** el sitio suelto es caro a propósito para servir de ancla; el pase es la compra obvia. US$14.99 queda en medio del rango de VoiceMap por un solo recorrido, y Xolotli da el sitio completo en 7 idiomas y para 2 teléfonos. Los precios en USD se fijaron pensando en un tipo de cambio simulado de 16.50 para tener margen sin que el comprador sienta que paga de más. El precio nacional (MXN) es más bajo que el equivalente en USD («tarifa nacional»).
- **Cómo:** `precio_mxn` y `precio_usd` en CONTROL → SITIOS. La sincronización genera `public/data/precios.json` y el Worker lo lee. No se crea un producto de Stripe por sitio: el Worker arma el precio de cada compra.
- **Riesgo aceptado:** si la conversión del nivel A es muy baja, se baja a US$12.99 sin tocar los pases.
- **Fecha:** 29-nov-2026 (aprobados los precios de la v5). **Estado:** Vigente. Mientras todo sea gratis, se muestran tachados con «Gratis por tiempo limitado».
- **Historial:** pase de 79 MXN / 4.99 USD de prueba (oct) **[REEMPLAZADA]** → precios del 16 y 17-nov (MNA 149/10) **[REEMPLAZADA]** → 23-nov (199/12) **[REEMPLAZADA]** → 29-nov niveles A/B/C.

### 3.4 Pases combinados
- **Qué (CONTROL → PASE_COMBINADO al 13-dic):**

| id | Pase | Sitios | MXN | USD | Dura | Activo |
|---|---|---|---|---|---|---|
| cdmx | Pase Ciudad de México | Centro, Templo Mayor, MNA, Chapultepec, Casa Azul, Basílica, Coyoacán, Teotihuacán (8) | 449 | 34.99 | 30 días | SI |
| morelos | Pase Morelos | Cuernavaca, Xochicalco, Chalcatzingo (+ Tepoztlán cuando exista) | 249 | 17.99 | 30 días | SI |
| todos | Todo México | todos, también los que se agreguen | 699 | 49.99 | 365 días | SI |
| centro | Centro Histórico completo | — | 139 | 10 | — | NO (apagado 29-nov) |
| coyoacan_frida | Coyoacán y Casa Azul | — | 219 | 14 | — | NO (apagado 29-nov) |

- **Por qué:** el Pase CDMX a US$34.99 cuesta lo que VoiceMap cobra por 5 recorridos, y Xolotli da 8 sitios. El Pase México queda solo US$15 arriba del Pase CDMX para que subir sea casi obligado. Los pases chicos se apagaron porque el crédito para subir los reemplaza.
- **Regla:** revisar el precio de «todos» cada vez que se suma un sitio.
- **Fecha:** 29-nov-2026. **Estado:** Vigente.

### 3.5 Pase maya
- **Qué:** **no hay pase maya todavía.** Se arma cuando estén Tulum, Chacchoben, Cobá y Uxmal (será más caro). No se toca PASE_COMBINADO hasta definirlo.
- **Fecha:** 11 y 12-dic-2026. **Estado:** Vigente. **Abierta:** qué sitios entran y a qué precio. Propuesta del 12-dic: Chichén, Tulum, Chacchoben, Uxmal y Cobá a 399 MXN / US$29.99 (ver 17).

### 3.6 Cómo funciona el pase
- **Qué:** el pase dura **30 días desde el primer audio o texto de pago**. Hay **30 días para empezarlo** después de comprar. Sirve en **hasta 2 teléfonos** con un código corto `XXXX-XXXX`. Cada teléfono puede usar un idioma distinto (pase multi-idioma). La recuperación por correo reinicia dispositivos hasta 3 veces.
- **Por qué:** un pase de 72 horas castigaba a quien empezaba un día y volvía otro. Treinta días cubren un viaje completo.
- **Cómo:** `pagos/src/index.js` (`passState`), `PASS_DAYS = "30"`, `MAX_DEVICES = "2"`. Los términos dicen exactamente esto (`src/i18n/terminos.js`) y deben cambiar si el servidor cambia.
- **Fecha:** 16-nov-2026 (PR #211). **Estado:** Vigente.
- **Historial:** pase de 72 horas desde el primer canje **[REEMPLAZADA]**.

### 3.7 Lo que el pase no incluye
- **Qué:** el pase es «acceso completo de 30 días» a la audioguía. **No incluye la entrada al museo o zona.** En la Casa Azul se avisa antes de pagar, porque los boletos se agotan.
- **Fecha:** 21-nov-2026. **Estado:** Vigente.

### 3.8 Crédito para subir al pase
- **Qué:** lo pagado en los últimos 30 días cuenta como crédito para un pase («Ya llevas US$26.98. El Pase CDMX cuesta US$34.99: paga US$8.01»). Los itinerarios muestran «Sueltos: US$X · Con el pase: US$Y · Ahorras Z%».
- **Fecha:** 25 y 26-nov-2026. **Estado:** Vigente, sin construir (baja prioridad mientras no se cobre).

### 3.9 Moneda
- **Qué:** español paga en MXN; los demás idiomas en USD. La moneda va separada del idioma en el código (PR #237) y el importe final se ve antes de pagar.
- **Fecha:** 21-nov-2026. **Estado:** Vigente.

### 3.10 IVA y facturación
- **Qué:** las **ventas al extranjero van sin IVA** (confirmado con el contador). Las nacionales llevan IVA incluido. En la práctica, **USD se trata como venta al extranjero y MXN como nacional**. Alberto puede facturar como persona física.
- **Fecha:** 29-nov-2026. **Estado:** Vigente con pendiente: casos mixtos (extranjero que paga en pesos, mexicano que paga en dólares) y factura global de ventas en línea, con el contador.

### 3.11 Reembolsos
- **Qué:** reembolso completo **solo si el pase no se ha usado** (ni un audio ni un texto de pago), dentro de los 30 días siguientes a la compra, pidiéndolo por correo. Se hace a mano. Un reembolso o una disputa en Stripe **cancela el pase solo** (webhook).
- **Por qué:** evitar el abuso de usar el sitio y pedir el dinero. Un reembolso automático sin revisión invita al abuso.
- **Fecha:** 16-nov-2026. **Estado:** Vigente.
- **Historial:** reembolso dentro de 5 días (chat PRINCIPAL, octubre) **[REEMPLAZADA]**.

### 3.12 Medios de pago
- **Qué:** tarjeta, Apple Pay, Google Pay y Link por Stripe. **No** OXXO ni transferencias.
- **Por qué:** OXXO y transferencias no encajan con activar el pase al momento.
- **Fecha:** 17-nov-2026. **Estado:** Vigente. Los métodos de prueba del sandbox (MB WAY, Bancontact, EPS) se pueden apagar.

### 3.13 Stripe y correo
- **Qué:** cuenta real de Stripe activada. Descriptor en el estado de cuenta: `XOLOTLI AUDIOGUIA MEX`. Términos y privacidad públicos en `/terminos/<idioma>/` y `/privacidad/<idioma>/`. El correo «recuperar mi pase» sale de `pases@xolotli.com` con Resend; las respuestas van a contacto@xolotli.com.
- **Fecha:** 17-nov-2026. **Estado:** Vigente con pendiente (de Alberto): cambiar el nombre público del negocio en Stripe de «Audio Guías de México» a XOLOTLI.

### 3.14 Basílica de pago
- **Qué:** la Basílica de Guadalupe es **de pago** (99 MXN / US$7.99) cuando se active el cobro, y entra en el Pase CDMX.
- **Fecha:** 12-dic-2026. **Estado:** Vigente.
- **Historial:** 26-nov «Basílica gratis para siempre» **[REEMPLAZADA]**.

### 3.15 Sitios gratis
- **Qué:** gratis para siempre: **Tacos** y las **guías de lectura** (Comer en CDMX, Lucha libre, guía práctica de CDMX, páginas pilares). Coyoacán es de pago (nivel C, dentro del Pase CDMX). En todos los sitios de pago hay paradas gratis de muestra (10.2) y el audio «De camino».
- **Fecha:** 26-nov y 12-dic-2026. **Estado:** Vigente. Si Coyoacán casi no vende en unos meses, se puede liberar.

---

## 4. Aliados, códigos, lotes y canales de venta

### 4.1 Aliados (hoteles, anfitriones, concierges)
- **Qué:** **comisión de 20% para todos los aliados.** Descuento al huésped de 15%. Cada aliado tiene una **página propia** `xolotli.com/h/<slug>` con su nombre (y su logo si quiere), en lugar de mandar a la portada con un código. Cada venta por su enlace le llega por correo. Las comisiones se pagan **cada mes**. A los aliados **no se les mencionan facturas**: son montos pequeños y se pagan a personas.
- **Por qué:** 10% no motivaba a nadie y dejaba poco margen; subieron precios para que 20% fuera viable (un aliado gana unos 110 MXN por cada Pase CDMX). La página personalizada le gusta a su equipo de marketing.
- **Cómo:** CONTROL → ALIADOS (`slug`, `nombre`, `descuento`, `comision`, `activo`, `nota`; columna `correo` en el PR #259). Después de editar, correr «Publicar códigos de acceso». Kit PDF en español e inglés con `scripts/kit-hotel.mjs`. Panel de aliados en `/panel`.
- **Fecha:** 23-nov (10%) **[REEMPLAZADA]** → 29-nov (20% para todos). **Estado:** Vigente con pendientes: PR #259 (bienvenida, aviso de venta, resumen mensual) y PR #247 (kit con la marca) sin fusionar. Confirmar el 15% de descuento. El kit no se imprime hasta tener marca, precios y guía definitivos.
- **Nota:** la v5 proponía 25% para concierges activos; la decisión del 29-nov dejó **20% para todos**.

### 4.2 Lotes de códigos
- **Qué:** paquetes de 20 o más códigos vendidos por adelantado: 40% de descuento de 20 a 49 códigos, 50% desde 50.
- **Por qué:** cobrados por adelantado, sin Stripe ni comisión, dejan la mayor parte del precio.
- **Cómo:** `scripts/codigos-lote.mjs` genera los códigos para pegar en CODIGOS; cada código es un pase pendiente de 30 días. Reporte de canjes: `GET /admin/canjes` y flujo «Reporte de canjes de códigos».
- **Fecha:** 29-nov-2026. **Estado:** Abierta (porcentajes sin confirmar). Las empresas suelen pedir factura (CFDI): resolverlo antes del primer lote.

### 4.3 Códigos de cortesía
- **Qué:** lote BLOG (20 códigos, 30 días, 1 uso, vence 30-jun-2027) para blogueros, con aviso de cortesía (PROFECO/FTC). Nunca pases «vitalicios».
- **Fecha:** 21-nov-2026. **Estado:** Vigente con pendiente: falta el secreto `CODES_KEY` en GitHub para publicar códigos.

### 4.4 Plataformas (Viator, GetYourGuide, Civitatis)
- **Qué:** **no registrarse todavía.** Primero datos reales y un mes de precios estables. Orden sugerido: Viator primero (ya vende audioguías por voucher); preguntar a GetYourGuide si acepta el producto. Mismo precio que en xolotli.com. Cada venta se entrega con un código de un lote reservado para ese canal.
- **Por qué:** todas piden identificarse (persona física con RFC o empresa, a veces seguro), cobran 20 a 30% y GetYourGuide se contradice sobre si acepta audioguías.
- **Fecha:** 17 y 26-nov-2026. **Estado:** Vigente. Abierta: bajo qué figura darse de alta.

### 4.5 Airbnb
- **Qué:** piloto con los primeros 10 anfitriones. Cada uno tiene un Sheet propio. La página pública muestra solo la colonia, no la dirección exacta, y no sale en Google. La dirección, el wifi y las llaves van en una zona privada que se abre con una **clave de estancia** generada sola (por ejemplo `JUAN-4821`), válida de 2 días antes de la llegada a 1 día después de la salida. La sirve el Worker contra D1, con límite de intentos.
- **Por qué:** una página pública con dirección y wifi expone al anfitrión y a sus huéspedes.
- **Fecha:** 26-nov-2026. **Estado:** Vigente, sin construir (sprint 4).

### 4.6 Afiliados (lo contrario de aliados)
- **Qué:** afiliados son empresas a las que Xolotli recomienda y que **le pagan** (globos, eSIM, boletos de lucha libre, trajineras). Una recomendación por página, rotulada como afiliado. Se activa cuando haya tráfico.
- **Fecha:** 25-nov-2026. **Estado:** Vigente, sin activar.

### 4.7 Android y tiendas
- **Qué:** la PWA ya se instala en Android. Para Google Play, la opción recomendada es la PWA envuelta (TWA con Bubblewrap): Stripe en la web y Google Play Billing dentro de la app de Play. Cuenta de desarrollador **personal**, no de organización. Los 12 probadores se buscarían en Reddit. Primero se cobra en la web.
- **Por qué:** la cuenta personal es la que corresponde a la figura con la que Alberto opera Xolotli (persona física); la de organización además pide D-U-N-S. En México, Google exige su sistema de cobro dentro de Play.
- **Fecha:** 8-nov-2026. **Estado:** Abierta (no decidido si se hace). No empaquetar para tiendas antes de tener ventas.

---

## 5. Contenido: estilo, fuentes y verificación

### 5.1 Voz y estilo de los guiones
- **Qué:** español de México, **tuteo**, voz cálida de locutor, **sin exclamaciones**. Guion corto de **105 a 150 palabras**, que se entienda solo. Guion largo de **470 a 720 palabras** en párrafos, sin repetir frases del corto (descubrimiento, significado, dato curioso, conexión). Frases de **máximo 25 palabras**. Sin paréntesis, rayas largas, listas ni comillas anidadas. **Números y siglos en letras**, «antes de Cristo» completo, sin decimales con punto. Nombres mayas y nahuas sin apóstrofos. Puente de una o dos frases con verbo de movimiento. Arranques variados (8 tipos), sin repetir tipo en dos paradas seguidas.
- **Palabras prohibidas:** «de inmediato», «sin duda», «fascinante», «impresionante», «único en su género»; además, desde Uxmal: «extraordinario», «genial», «sorprendente». Máximo una vez por guion: «monumental», «cosmovisión», «testimonio», «poderoso», «se erige», «contempla», «observa». Nada de arranques tipo «Al situarse ante…».
- **Por qué:** la voz sintética lee mal paréntesis, cifras y frases largas. Los textos antiguos del MNA repetían la misma fórmula en 9 de cada 10 guiones.
- **Cómo:** `docs/GUIA_DE_ESTILO_guiones.md` (las «metas vigentes» del inicio mandan sobre su sección 2). Los guiones nuevos se revisan con un script: largo, frases, palabras prohibidas y cifras.
- **Estado:** Vigente.

### 5.2 Excepción en las caminatas
- **Qué:** una «caminata» es una parada que se escucha **mientras se camina** entre dos puntos, no una ruta temática. Son cortas a propósito (Chacchoben, entre 262 y 303 palabras). Formato: pieza «Caminata: …» con puente «Llegaste a…». Solo aparecen en las rutas donde la parada siguiente es su destino.
- **Fecha:** 31-oct-2026 (Chalcatzingo). **Estado:** Vigente. Abierta: si el validador exige 470 palabras en las caminatas.

### 5.3 Números en pantalla
- **Qué:** la voz y el audio usan números en letras; la pantalla los muestra en cifras («siglo quince» → «siglo XV»). El texto de voz y el hash del audio no cambian.
- **Cómo:** `src/utils/numerosPantalla.js` (PR #217), en la app y en `/guias/`. Solo en español; en los otros 6 idiomas está acordado pero sin implementar en `scripts/traducir-lib.mjs`.
- **Fecha:** 16-nov-2026. **Estado:** Vigente con pendiente.

### 5.4 Nada se inventa
- **Qué:** todo dato duro (fecha, medida, nombre, procedencia) lleva fuente. Se separa siempre lo que se sabe, lo que se supone y lo que cuenta la tradición. Lo no verificado se marca **[V]** en las notas (columna X de PIEZAS) y no se afirma en el guion: se escribe en general. No se convierten unidades ni se redondea «porque suena bien». El dato curioso debe ser comprobable.
- **Niveles de fuente** (nacieron en la Basílica, se usan en todo): **A** académicas, INAH, UNAM, museo; **B** prensa seria, sitio oficial; **C** devocional, enciclopedia abierta, divulgación. Lo de nivel C no se afirma sin señalarlo. Wikipedia sirve solo para orientarse.
- **Estado:** Vigente.

### 5.5 Investigaciones de Gemini, ChatGPT y Copilot
- **Qué:** sus informes son insumo, nunca fuente. Cada dato se coteja con fuentes primarias antes de usarlo. **No se usan:** cifras sin fuente (por ejemplo «338 videos analizados»), coordenadas marcadas como suposición, infraestructura inventada (geocercas, «Modo Captura», módulos que no existen en el repo), ni recomendaciones comerciales que chocan con lo decidido (comisiones de 25 a 35%, combos que no existen).
- **Por qué:** en Tulum, Chacchoben, Uxmal, Chalcatzingo y en los mapas, los dossiers traían errores de fechas, personas que no aparecen en ninguna fuente y coordenadas de 76 a 151 m fuera de lugar.
- **Estado:** Vigente.

### 5.6 Bloomberg Connects
- **Qué:** sirve para **verificar** ubicaciones y datos (fechas, medidas, inventario). No se copian textos, fotos, audios ni pines. Los planos vectorizados por Alberto desde sus imágenes se usan **solo por los muros** (el edificio no es de Bloomberg); rótulos, iconos y pines se redibujan con estilo propio.
- **Fecha:** 2 y 3-nov-2026. **Estado:** Vigente. Pendiente: quitar los pines copiados de Bloomberg en Chapultepec y trazar propios.

### 5.7 `verificado`
- **Qué:** un texto nuevo nace con `verificado = FALSE` y pasa a TRUE solo cuando Alberto en sitio o un especialista lo confirma. Ninguna traducción tiene revisión nativa todavía.
- **Estado:** Vigente, con una contradicción por resolver (ver 18).

### 5.8 Menciones de Xolotli dentro del audio
- **Qué:** solo si Alberto las aprueba, parada por parada. Aprobadas en Tulum (tul_11, 18, 20, 21 y De camino). Abierta en Chacchoben (la despedida).
- **Estado:** Vigente.

### 5.9 Revisión antes de publicar contenido
- **Qué:** flujo de auditoría: leer todo el sitio → informe con propuestas numeradas → Alberto aprueba («1. Sí 2. Corrige…») → aplicar → releer una muestra → reportar. «Algo extra» nunca inventa paradas: una parada nueva exige fuentes y foto con licencia.
- **Estado:** Vigente.

---

## 6. Fotos e imágenes

### 6.1 Licencias permitidas
- **Qué:** solo **dominio público, CC0, CC BY o CC BY-SA**. Nunca NC ni ND. Autor, licencia y URL anotados en PIEZAS (columnas T, U y V). Crédito visible en la app. El flujo «Descargar fotos de un sitio» comprueba la licencia en Wikimedia Commons antes de bajar.
- **También se permiten:** Unsplash y Pexels; fotos de las taquerías con su permiso; fotos propias.
- **Prohibidas:** fotos de Google Maps, Instagram, páginas de negocios, boletines de prensa del INAH y de Presidencia; pinturas de Frida Kahlo y Diego Rivera (derechos vigentes); murales con derechos vigentes (Rivera, Gabriel Flores); acervos del INAH sin licencia; logotipos de empresas de lucha libre como parte de la marca.
- **Fecha:** 29-oct a 13-dic-2026. **Estado:** Vigente.

### 6.2 Una foto propia por parada
- **Qué:** cada parada tiene su propia foto; no se repite la de otra parada (las copias temporales de Chichén son una excepción por cerrar). Una foto se descarta si no se ve que sea la parada (por ejemplo, un cenote de Yucatán para el Gran Cenote de Tulum), si es vertical cuando no sirve, si mide menos de unos 1,000 píxeles por lado o si es una réplica de museo presentada como original.
- **Cómo:** archivo `public/images/pieces/<piece_id>.webp` (ancho máximo 1280), nombre en `image_filename` (columna O).
- **Estado:** Vigente. Ver la sección «Fotos que faltan en la app» del doc de pendientes.

### 6.3 Lucha libre
- **Qué:** se usan fotos reales con licencia abierta (luchadores, máscaras, arena) con autor y licencia. Se prefieren ambiente, tribuna, ring y mercado de máscaras. No se usan logotipos de empresas ni fotos promocionales.
- **Fecha:** 26-nov y 13-dic-2026. **Estado:** Vigente.

---

## 7. Mapas y ubicaciones

### 7.1 Estándar de mapas
- **Qué:** **interiores** con planos al estilo del plano del MNA (salas con color, número y nombre), que es el favorito de Alberto. **Exteriores y ciudad** con mapa real de **OpenStreetMap, no Google**, con «entrar al edificio» para los edificios con plano. Mapas sin internet (`.pmtiles`) que se bajan al abrir cada sitio.
- **Por qué:** licencias (OSM es abierto; Google no) y una sola línea visual.
- **Fecha:** 17-nov-2026. **Estado:** Vigente con pendiente: el PR #224 (`feature/mapas-osm`) sigue sin fusionar, esperando revisión en la vista previa.

### 7.2 Las ubicaciones tienen que estar bien
- **Qué:** cada coordenada lleva nota de precisión (`coordenadas_nota`): confirmada, aproximada o solo sala. Lo que no se puede confirmar se marca «por confirmar»; no se adivina. Alberto no puede ir a los sitios por ahora, así que se verifica a distancia (OSM, imagen satelital, boletines). Las coordenadas de Gemini nunca se usan tal cual.
- **Fuentes:** primero OpenStreetMap; Google Maps solo para ubicar un punto suelto que OSM no tiene, con autorización y anotándolo en la nota; el DENUE del INEGI para negocios.
- **Fecha:** 17 y 18-nov-2026. **Estado:** Vigente.

---

## 8. Idiomas y traducciones

### 8.1 Idiomas publicados
- **Qué:** **7 idiomas publicados**: español, inglés, francés, polaco, alemán, portugués (de Brasil) e italiano. La app no detecta sola el idioma del navegador (`AUTO_DETECT_LANGUAGE = false`).
- **Cómo:** `src/i18n/languages.ts` (`DEFAULT_PUBLISHED_LANGUAGES`).
- **Estado:** Vigente.

### 8.2 Japonés, chino y coreano
- **Qué:** se traducen poco a poco en los Sheets con una tarea programada (domingos 1:03 a. m. CDMX, antes de que se renueve el uso semanal de Claude). Orden: japonés, chino, coreano. **Se publican en la app solo cuando al menos uno de los tres tenga todos sus textos.**
- **Por qué:** se usan poco, pero vale la pena tenerlos; se aprovecha el uso semanal de Claude en vez de pagar la API.
- **Fecha:** 8-nov y 12-dic-2026. **Estado:** Vigente. Abierta: activar ya el japonés y pausar chino y coreano (ver 17). La tarea programada no tiene acceso de escritura al repo.

### 8.3 Cómo se traduce
- **Qué:** el flujo «Traducir textos» (API de Anthropic, modelo `claude-sonnet-5-5`) traduce PIEZAS y SALAS. RUTAS, ANTES_DE_IR, SITIOS y las pestañas de CONTROL se escriben a mano en la hoja (Claude las redacta y las pega). Una celda `<campo>_<idioma>` llena en la hoja gana sobre el archivo del repo. Se traduce solo después de aprobar el español.
- **Reglas:** números con palabras, comillas curvas, `retos` y `especificaciones` separados con « | », los ids de los enlaces `[texto](piece_id)` intactos, datos duros copiados igual, nombres mayas y nahuas iguales. Una traducción se rechaza si mide más de 150% del español (falla sobre todo en `faq_mito` cortas y en alemán; se arregla alargando el español). Alemán con «du».
- **Costos:** primero plan gratis, prueba de 3, después una corrida por idioma con tope de gasto (`max_usd`). El modo por lotes cuesta la mitad.
- **Excepción:** Alberto puede pedir que Claude traduzca a mano en el chat con su uso semanal (Cuernavaca y Xochicalco en noviembre; Lucha libre el 13-dic).
- **Estado:** Vigente.

### 8.4 Inglés desde el primer día en los sitios nuevos
- **Qué:** Tulum, Chacchoben y Uxmal llevan inglés desde el inicio; los demás idiomas después.
- **Fecha:** 11 y 12-dic-2026. **Estado:** Vigente.

### 8.5 Revisión nativa
- **Qué:** ninguna traducción se presenta como «verificada» sin revisión de un hablante nativo. Alberto revisa inglés y francés y consigue revisión nativa de polaco; los demás idiomas necesitan revisores.
- **Estado:** Vigente con pendiente (ninguna revisión hecha).

### 8.6 Tacos sin reenfocar antes de traducir
- **Qué:** no se traduce ni se graba nada cuya estructura no esté fija (por ejemplo, Tacos antes de decidir «Comer en CDMX»).
- **Por qué:** se pagaría dos veces.
- **Fecha:** 25-nov-2026. **Estado:** Vigente como principio.

---

## 9. Audio y voz

### 9.1 Una sola voz
- **Qué:** voz de Azure `es-MX-JorgeMultilingualNeural` para los 7 idiomas: suena al mismo locutor en todos. Chalcatzingo usa la voz de Google. La pronunciación de nombres difíciles se corrige en `glosario/pronunciacion.csv` (solo afecta al audio).
- **Fecha:** octubre de 2026. **Estado:** Vigente.

### 9.2 Sitios sin MP3
- **Qué:** **Tacos no lleva MP3**; usa la voz del teléfono. Si una parada no tiene MP3 en un idioma, la app usa la voz del teléfono.
- **Por qué:** en un sitio de comida, escuchar mientras se come no es lo que distingue al producto, y no vale el costo.
- **Fecha:** 11-dic-2026. **Estado:** Vigente. Pendiente: probar en un teléfono real cómo suena.

### 9.3 Cómo se genera
- **Qué:** flujo «Generar audios MP3»: plan gratis → prueba de 3 → un sitio a la vez con `limite` alto explícito. Solo se generan los textos nuevos o cambiados (por hash). Los MP3 viven en R2, no en GitHub. Cambiar qué paradas son gratis obliga a mover sus MP3 de `pago/` a `libre/` con `reubicar` (sin gastar voz).
- **Estado:** Vigente.

---

## 10. Rutas, paradas gratis e itinerarios

### 10.1 Rutas
- **Qué:** máximo **6 rutas por sitio**, con nombres que prometen algo. Una ruta principal por sitio (columna `principal` = SI). Tarjetas del mismo tamaño. Al primer toque se abre una vista previa (nombre, tiempo, número de paradas, descripción y tres primeras paradas); solo «Empezar ruta» arranca. Tiempos: 3 min por parada bajo techo, 4 al aire libre, caminata a 5 km/h. Columna opcional `resumen` en RUTAS para una línea bajo cada ruta.
- **Descartado:** rutas anidadas; empezar por la parada más cercana (la ruta conserva su orden; si el visitante se sale, la app lo lleva a la siguiente); encadenar rutas hermanas.
- **Aprobado sin construir:** muestra de 15 s de la primera parada en la vista previa; temas dentro de «Armar tu ruta»; «Me queda poco tiempo» con hora de cierre verificada; campos nuevos en RUTAS.
- **Regla crítica:** el puente narrativo y el final del guion largo valen para **todas** las rutas que contienen la parada. Si la siguiente parada cambia según la ruta, el puente se escribe neutral. Las descripciones que cuentan paradas se actualizan al agregar o fusionar paradas.
- **Fecha:** 11-nov-2026. **Estado:** Vigente.

### 10.2 Paradas gratis
- **Qué:** una obra protagonista gratis por sitio, presente en todas las rutas cuando se pueda. MNA: Tláloc y Piedra del Sol. Teotihuacán: vistazo, Serpiente Emplumada, Tetitla. Centro: Bellas Artes y Zócalo. TMC: recinto bajo la plaza y Coyolxauhqui. Basílica: atrio, nueva basílica, imagen guadalupana. Chapultepec: rampa y mural de Siqueiros. Frida: fachada y Viva la Vida. Coyoacán: introducción y esquina de la Casa Azul. Chichén: vistazo y Castillo. Cuernavaca: por qué Cuernavaca y Rivera. Xochicalco: qué fue, plaza de la estela, serpientes emplumadas 1. Chalcatzingo: dos cerros y museo. Uxmal: De camino, uxm_00 y uxm_01. Lo gratis debe estar en el camino de todos (por eso el museo de Uxmal no es gratis).
- **Muestra de 30 s:** Piedra del Sol, solo al tocar (portada, paywall y páginas de guía).
- **Fecha:** 16-nov-2026. **Estado:** Vigente. Fuente de verdad: `is_free` en cada hoja.

### 10.3 Itinerarios, zonas y bloques
- **Qué:** **pospuestos** hasta terminar los sitios, porque cambian con cada sitio nuevo. Cuando se hagan: el generador no inventa, combina **bloques** revisados (medio día, día completo, noche); los itinerarios fijos se arman con esos mismos bloques; no tienen precio propio, venden el pase del destino. Reglas obligatorias: nada en día de cierre; día 1 ligero; Teotihuacán nunca el día 1; el día de salida máximo medio día; máximo 2 bloques de esfuerzo alto seguidos; mañana y tarde en zonas vecinas; con niños o movilidad reducida solo bloques aptos. Preferencias: MNA antes que Teotihuacán; de junio a septiembre lo de aire libre en la mañana; variedad.
- **Cómo:** propuesta en `claude/SPRINT3_zonas_bloques_itinerarios_propuesta_2026-12-11.md` (7 zonas, 19 bloques, 6 itinerarios).
- **Fecha:** 26-nov (reglas) y 11-dic-2026 (pospuesto). **Estado:** Pospuesto. Abierta: retomarlos ya para CDMX (ver 17).

### 10.4 Turibús
- **Qué:** itinerario «Si vas en Turibús»: en qué paradas bajarte y qué audioguía de Xolotli escuchar ahí. Sin audio dentro del camión.
- **Por qué:** el Turibús ya trae su propia audioguía en muchos idiomas.
- **Fecha:** 26-nov-2026. **Estado:** Vigente, sin construir.

### 10.5 Hilos narrativos
- **Qué:** historias que cruzan sitios con paradas ya grabadas: «La ciudad sobre Tenochtitlán», «Frida y Diego», «Mujeres que transformaron México». Dos modos: colección y ruta física.
- **Fecha:** 26-nov-2026. **Estado:** Vigente, sin construir (sprint 5).

### 10.6 Calendario y eventos
- **Qué:** la pestaña EVENTOS se arma una vez al año. Cada mes, una tarea busca lo de los próximos 60 días y lo escribe en EVENTOS_PROPUESTOS con fuente; Alberto aprueba pasando la fila a EVENTOS. **Nada se publica solo.** Pocas fechas fijas por destino. Ruta de Día de Muertos lista en septiembre de 2027.
- **Fecha:** 26-nov-2026. **Estado:** Vigente con pendiente: la pestaña EVENTOS no existe; el 13-dic se entregó a Alberto un prompt para que Gemini investigue los eventos de 2027, que se verifican fila por fila antes de cargarlos.

---

## 11. SEO, guías de lectura y visibilidad en IA

### 11.1 Páginas públicas
- **Qué:** páginas estáticas por sitio, parada gratis, grupo y guía, en 7 idiomas (`/guias/`, `/en/guides/`, `/fr/guides/`, `/pl/przewodniki/`, `/de/fuehrer/`, `/pt/guias/`, `/it/guide/`). **Nunca llevan texto de pago.** Un idioma solo sale si el sitio tiene textos traducidos. `/de/fuehrer/` se queda: es la palabra normal en alemán y cambiarla haría perder posicionamiento.
- **Canónicas:** `/sitio/<sitio>` apunta a su guía de `/guias/`; `/sitio/<sitio>/<parada>` apunta a la página de la parada si es gratis, o a la guía del sitio si es de pago (opción 1, 17-nov). Las páginas `/sitio/` no van en el sitemap.
- **Estado:** Vigente.

### 11.2 Lo que no se hace en SEO
- **Qué:** no se pone `lastmod` en el sitemap (cada compilación pondría la fecha de hoy y la señal dejaría de servir). No hay 301 para `/?sitio=` (Cloudflare Pages no compara query strings; las canónicas ya resuelven). `shippingDetails` se queda en los datos de producto. No se agregan `review` ni `aggregateRating` hasta tener reseñas reales.
- **Fecha:** 21 y 24-nov-2026. **Estado:** Vigente.

### 11.3 Palabras de confianza
- **Qué:** la portada dice «**cuidadosamente documentadas**», no «explicadas por expertos».
- **Por qué:** «expertos» no se puede comprobar ante PROFECO.
- **Fecha:** 23-nov-2026. **Estado:** Vigente.
- **Historial:** 21-nov «se puede decir expertos» **[REEMPLAZADA]**.

### 11.4 IA y buscadores
- **Qué:** Alberto quiere que los asistentes de IA y los buscadores lean las páginas para que recomienden la app, sin texto de pago. Hay `llms.txt` e IndexNow (Bing). No quiere que entrenen con su contenido, pero aceptó que bloquear el entrenamiento puede no servir.
- **Fecha:** 16 y 22-nov-2026. **Estado:** Vigente con pendiente (de Alberto): revisar en Cloudflare que los rastreadores de búsqueda y los agentes de IA no estén bloqueados.

### 11.5 Páginas pilares y guías de destino
- **Qué:** páginas que responden lo que más preguntan los turistas: qué hacer en lunes, Casa Azul sin boletos, Teotihuacán por tu cuenta (presentado como «a tu ritmo y sin paradas de compras», sin atacar a los operadores), salir del AICM. Guías por destino con kit de llegada de 48 horas, emergencias, embajadas y seguridad por tipo de viajero.
- **Fecha:** 26-nov (decisión), 13-dic-2026 (publicadas las 4 pilares). **Estado:** Vigente. Pendiente: Alberto verifica el AICM en persona; confirmar la Pirámide de la Luna y el precio del autobús; medir las visitas; decidir si se enlazan desde la app.

---

## 12. Promoción y redes

### 12.1 Reddit y foros
- **Qué:** **Alberto publica él mismo**; Claude nunca habla por él ni publica en su nombre. Su cuenta de 9 años no se quema: sin segundas cuentas, sin el mismo texto en varias comunidades, regla 90/10 (como mucho una de cada diez participaciones con enlace), siempre diciendo que la guía es suya, sin discutir si borran un comentario, sin hablar mal de competidores.
- **Fecha:** 18 a 24-nov-2026. **Estado:** Vigente.

### 12.2 Redes sociales
- **Qué:** la meta son clics y pases, no seguidores. Reddit y foros primero; luego TikTok, Shorts, Reels y Pinterest. Nada de X, LinkedIn ni Threads. Buffer gratis. Español e inglés primero. Unos 12 videos para empezar, no 30. Anuncios solo después de la semana 8 y solo para videos que ya funcionaron. Claude prepara guiones y videos; Alberto abre las cuentas y publica.
- **Fecha:** 23-nov-2026. **Estado:** Vigente, sin empezar (no hay cuentas).

---

## 13. Técnica, datos y seguridad

### 13.1 El contenido se queda en Google Sheets
- **Qué:** el contenido editorial vive en Sheets (uno por sitio más CONTROL). La app nunca lee Sheets en vivo: la sincronización genera JSON y los publica. Una app nativa leería los mismos JSON. Lo que **escribe la app o los aliados** (créditos, ventas por aliado, estancias, reportes) iría a D1 de Cloudflare. Alberto no edita nunca D1.
- **Por qué:** Alberto es muy rápido en Sheets y nunca ha usado bases de datos. El historial de versiones de Sheets lo protege.
- **Cuándo migrar:** solo si más de tres personas editan a la vez, si se choca con los límites de la API de Google o si más de 20 terceros editan en tiempo real.
- **Fecha:** 26-nov-2026. **Estado:** Vigente.

### 13.2 La sincronización valida y no publica a medias
- **Qué:** si una hoja no se puede leer, viene incompleta o tiene datos inválidos (columnas faltantes, ids repetidos, referencias rotas, PLAN_B sin coordenadas), la publicación se detiene con un reporte en español. Nunca se publican datos a medias.
- **Estado:** Vigente (PR #263).

### 13.3 MNA y Teotihuacán leen sus hojas nuevas
- **Qué:** todos los sitios, MNA y Teotihuacán incluidos, se leen de las hojas listadas en CONTROL → SITIOS. El Sheet viejo del MNA (`SPREADSHEET_ID` en `scripts/sync-sheets.js`) solo se usa con `SYNC_FUENTE=vieja`, para comparar.
- **Fecha:** confirmado el 13-dic-2026. **Estado:** Vigente con pendiente de limpieza (quitar la constante y archivar el Sheet viejo).

### 13.4 Nada se borra sin preguntar
- **Qué:** antes de borrar algo (hojas, ramas, filas, archivos de R2) se reporta y se espera aprobación. Lo que se oculta se oculta con `publicar = NO`, no se borra. Antes de cambios grandes en una hoja se hace una pestaña de respaldo (por ejemplo `RUTAS_ANTES_2026-11-11`).
- **Estado:** Vigente.

### 13.5 Repositorio público o privado
- **Qué:** el repositorio sigue **público**. Los textos de pago no están en el JSON público (van a R2), pero las traducciones completas sí están en `traducciones/`.
- **Estado:** Abierta (ver 18): el 16-nov se decidió hacerlo privado «al final» de los paquetes, con límite de gasto en GitHub Actions; la memoria registra además la intención de hacerlo privado con un tope de US$10 al mes. Antes de hacerlo privado: escanear secretos del historial. Debe decidirse antes de cobrar.

### 13.6 Medición sin datos personales
- **Qué:** la analítica es anónima, sin identificadores ni datos personales. **Métrica principal:** porcentaje de visitantes que escuchan 2 o más paradas. Panel en `/panel` (con `STATS_KEY`). Reseña al terminar una ruta: estrellas obligatorias, frase opcional, permiso para publicar sin nombre; se guarda 90 días, así que las publicables se copian antes.
- **Estado:** Vigente.

### 13.7 TypeScript estricto y presupuesto de peso
- **Qué:** `strict: true`; un solo lockfile (`package-lock.json`, `npm ci`); presupuesto de peso en `presupuesto.json` revisado en «Verificar rama». Lighthouse no se usa en CI (da falsas alarmas).
- **Fecha:** 10 y 11-nov-2026. **Estado:** Vigente.

---

## 14. Decisiones por sitio

### MNA (`mna`)
- Planta alta **oculta sin borrar** (`publicar = NO` en sus 5 salas; textos y audios se conservan; ANTES_DE_IR avisa). Para volver a mostrarla: SI en esas salas y quitar la fórmula de PIEZAS. (16-nov; reemplaza la decisión del 2-nov de mantenerla visible.)
- Orden de paradas: el físico, como se camina. Rutas visibles: Lo esencial, Lo mejor del museo, Con niños, Murales y arquitectura (y las que estén en RUTAS).
- Datos corregidos: Disco de la Muerte (1963, mexica), Chalchiuhtlicue (1888, ferrocarril).
- Pendiente: 5 paradas sin foto; muchas filas sin fuente; confirmar con cédulas.

### Teotihuacán (`teotihuacan`)
- El túnel de Tlalocan está cerrado al público; su foto es de La Ciudadela (alternativa autorizada).
- La Pirámide del Sol está cerrada a la subida; la de la Luna, «solo primera plataforma, pregunta en la entrada» (por reconfirmar).
- «De camino a Teotihuacán» gratis, en 7 idiomas; la tarjeta de la portada abre directo ese audio (PR #281).

### Chichén Itzá (`chichen_itza`)
- «Chichén Viejo» solo con reservación y guía del INAH; es ruta aparte sin parada gratis.
- Uxmal cuenta el otro lado del agua (en Chichén el agua está en los cenotes; en el Puuc ni eso) para que las dos guías no se repitan.

### Basílica de Guadalupe (`basilica_guadalupe`)
- **Tono** (`claude/BASILICA_guia_de_tono.md`, v2): plano y respetuoso, con dos voces separadas: lo documentado se afirma; lo de la fe se atribuye («según la tradición guadalupana», «para los fieles», «la Iglesia enseña»). Nunca se dice «una mujer» para la Virgen: la Virgen, la Virgen María, Nuestra Señora de Guadalupe. No se reza, no se exhorta, no se debate la fe. Palabras a evitar: supuestamente, mito, leyenda, milagroso (como voz del narrador), mágico, místico, increíble. Cada guion debe poder escucharlo una persona creyente sin sentirse cuestionada y una no creyente sin sentirse evangelizada.
- Parada propia para la imagen de la Virgen (bas_19), aparte de la tilma (bas_13).
- De pago a 99 MXN desde el 12-dic (ver 3.14).

### Casa Azul (`museo_frida_kahlo`)
- Aviso antes de pagar: el pase no incluye el boleto del museo.
- Sin fotos de pinturas de Frida ni de Rivera.

### Coyoacán (`coyoacan`)
- De pago, nivel C, dentro del Pase CDMX. «No conseguí boleto para la Casa Azul» vive en ANTES_DE_IR y en la página pilar.

### Chalcatzingo (`chalcatzingo`)
- Fuentes principales: Grove, *Arqueología Mexicana* 153, INAH. Lista de afirmaciones «no usar sin respaldo» en `claude/CHALCATZINGO_estado_del_sheet.md`.
- Caminatas como paradas mientras se camina; orden de la ladera: la base primero.

### Tacos de la Ciudad de México (`tacos`)
- **Gratis para siempre**; sin botón de pase ni «desbloquear» en sitios con `acceso = gratis`.
- **Sin MP3** (voz del teléfono).
- Voz de **guía local general**, sin «yo pedí»; se quitó la frase «Solo incluimos lugares que ya visitamos».
- **No se mencionan reservaciones.**
- El Kioskito y Los Panchos se quedan (El Kioskito como opción familiar, fuera de las rutas). Taco Tasting Room con `publicar = NO`. Atlixco 38 se llama La Pezciosa (el id sigue `taco_33_el_pescadito`).
- Especificaciones con las mismas líneas para todas; días de cierre o franjas, nunca horas exactas.
- 6 rutas desde el 11-dic. Publicado el 13-dic-2026 (PR #272).

### Comer en CDMX (guía de lectura)
- Guía gratuita por hora del día, con 62 platillos explicados con ventanitas, en 7 idiomas (PR #267, 11-dic).

### Lucha libre (guía de lectura)
- **Guía de lectura, no audioguía** (13-dic; reemplaza la idea de sitio con audio del mismo día). La fila `lucha_libre` se borró de CONTROL con el sí de Alberto; la hoja se conserva como respaldo.
- Se permiten groserías dejando claro que son malas palabras (Alberto estima que más del 99% de los usuarios son adultos). Campeones contados de forma atemporal.
- Mantenimiento: revisar cada 3 meses «A quién vas a ver», horarios y precios; **quitar lo de fin de año el 2-ene-2027** en los 7 idiomas.

### Tulum (`tulum`, sin publicar)
- Nivel B; El Castillo con tres paradas (a Alberto le gustan varias paradas en el monumento principal); menciones de Xolotli aprobadas; tono de María Uicab aprobado sin revisión externa; verificación a distancia (Alberto no irá pronto).
- Región `quintana_roo` en CONTROL: la app no la reconoce todavía (portada: cdmx, edomex, morelos, yucatan).

### Chacchoben (`chacchoben`, sin publicar)
- 16 piezas, sin «De camino»; nivel B; inglés desde el inicio; se trabaja sin *Arqueología Mexicana* 15 ni el PDF de Šprajc.
- Abiertas: si `chc_02` es gratis; la mención de Xolotli en la despedida; el largo de las caminatas.

### Uxmal (`uxmal`, sin publicar)
- 28 piezas aprobadas tal cual; nivel B; «De camino» gratis desde Mérida; español e inglés desde el inicio; Las Monjas en cuatro paradas con el arco al final.

### Cobá
- Empezado en otro chat; sin fila en CONTROL.

---

## 15. Expansión y orden de trabajo

### 15.1 Orden de expansión
- **Qué:** Morelos (Tepoztlán) y Puebla primero; luego Oaxaca, Yucatán y Tula/Tepotzotlán. Chiapas no por ahora. El orden lo deciden datos (páginas «en preparación» con lista de espera), no un ranking escrito por una IA.
- **Fecha:** 26-nov-2026. **Estado:** Vigente, pero en la práctica se abrieron antes Tulum, Chacchoben, Uxmal y Cobá (11 y 12-dic). Ver 17.

### 15.2 Límite de trabajo en paralelo
- **Qué:** un frente de código y uno de contenido a la vez. Nada nuevo entra hasta cerrar lo abierto.
- **Fecha:** 25-nov-2026. **Estado:** Vigente, hoy no se cumple (cinco sitios abiertos al 12-dic).

### 15.3 Construir y verificar
- **Qué:** el cuello de botella ya no es programar: es verificar en campo (solo Alberto) y mantener vivos los datos que cambian. Cada destino nuevo suma mantenimiento permanente.
- **Estado:** Vigente como principio.

---

## 16. Organización del trabajo con Claude

### 16.1 Carriles y tablero (13-dic-2026)
- **Qué:** cada chat del Project trabaja en un carril: `[Sitio] <nombre>`, `[App] <tema>`, `[Marketing] <tema>`, `[Negocio] <tema>` o `[Coordinación]`. Los pendientes viven en un solo lugar: el doc «Xolotli: lo que falta por hacer». Las reglas viven en `CLAUDE.md` y `docs/`. El mapa de los chats está en `claude/MAPA_DE_CHATS_2026-12-13.md` del Project.
- **Por qué:** con más de 20 chats, los pendientes se perdían y dos chats podían trabajar en lo mismo.
- **Estado:** Vigente.

### 16.2 Documentar siempre
- **Qué:** todo trabajo nuevo se documenta en el mismo PR (README, `docs/` o este archivo). Todo archivo nuevo lleva un encabezado en español sencillo que dice qué hace y cómo se usa.
- **Fecha:** 8-nov-2026. **Estado:** Vigente.

### 16.3 Publicar solo con permiso
- **Qué:** nada pasa a `main` ni a producción sin que Alberto lo pida («sube», «publica», «fusiona» o un «sí» a una pregunta explícita). Cuando ya acordó el alcance, Claude puede actuar sin esperar cada paso intermedio («no esperes a mi aprobación… publica»), pero el permiso es por tarea, no general.
- **Estado:** Vigente.

---

## 17. Decisiones abiertas (por decidir)

| # | Pregunta | Propuesta en la mesa | Dónde se discutió |
|---|---|---|---|
| A1 | ¿Publicar Tulum solo, antes del pase maya? | Sí | Doc de pendientes, 12-dic |
| A2 | Orden de los sitios abiertos | Tacos (hecho), Tulum, Chacchoben, Uxmal, Cobá | Doc de pendientes |
| A3 | Pase maya: sitios y precio | Chichén, Tulum, Chacchoben, Uxmal y Cobá a 399 MXN / US$29.99 | Doc de pendientes |
| A4 | ¿Retomar ya los itinerarios de CDMX? | Sí (los sitios nuevos no están en CDMX) | Doc de pendientes |
| A5 | ¿Activar japonés y pausar chino y coreano? | Sí | Doc de pendientes |
| A6 | Lema en alemán: «Dein» o «Ihr» | «Dein» (la app usa «du») | Avance 11-dic |
| A7 | Lotes: 40% y 50% | Sí, sujeto a resolver factura | Plan v5.1 |
| A8 | Descuento al huésped: ¿se queda en 15%? | Sí | Plan v5.1 |
| A9 | Aviso de privacidad sin nombre del responsable | Consultar con un abogado; opción: domicilio fiscal u oficina virtual | Plan tras Gemini, 18-nov |
| A10 | Repositorio privado: cuándo y con qué tope | Antes de cobrar | Paquete 1; memoria 16-nov |
| A11 | Alta en plataformas: persona física con RFC o empresa | — | Ventas, 17-nov |
| A12 | Android / Google Play | TWA después de cobrar en la web | Android, 8-nov |
| A13 | Chacchoben: `chc_02` gratis, mención de Xolotli, largo de caminatas | — | Chat de Chacchoben |
| A14 | Enlazar las páginas pilares desde la app (portada o «Prepara tu visita») | Sí | Chat del 13-dic |
| A15 | Uxmal en PLAN_B: «Sayil, Labná y Xlapak» con el punto de Sayil | Confirmar o cambiar | Doc de pendientes |
| A16 | Permisos del INAH (Chichén, Templo Mayor) y del Museo Frida Kahlo | Pedirlos ya | Doc de pendientes |
| A17 | Revisión de especialista en los sitios de nivel A | Sí, antes de cobrar | Doc de pendientes |
| A18 | Registro de la marca XOLOTLI en el IMPI (clases 9 y 41) | Sí | Plan tras Gemini |
| A19 | PR abiertos: qué se fusiona y qué se cierra | Revisar uno por uno | Mapa de chats |

---

## 18. Contradicciones detectadas que hay que aclarar

1. **`verificado`:** en el paquete 2 (16 y 17-nov) se puso `verificado = TRUE` en 487 paradas de las hojas originales. Los respaldos y el doc de pendientes dicen que todo está en FALSE y no consta revisión de especialistas. Hay que decidir qué significa TRUE antes de anunciar contenido «verificado».
2. **Repositorio privado:** «al final de los paquetes» (doc del 16-nov) contra «ahora, con tope de US$10 al mes» (memoria del 16-nov). Hoy sigue público.
3. **Basílica:** el doc de pendientes todavía la muestra como «Gratis»; lo vigente es de pago (3.14).
4. **Lucha libre:** el doc de pendientes la lista como sitio «en trabajo» con 15 fichas; lo vigente es una guía de lectura publicada (14).
5. **Tacos en el doc de pendientes:** nivel y precio «Por confirmar»; lo vigente es gratis.
6. **Teotihuacán:** la columna `estado` de CONTROL dice «Publicado (prueba)»; está publicado como los demás.
7. **`docs/NUEVO_SITIO.md`:** tiene partes viejas (4 idiomas, `sites.json` a mano, precio de 79 MXN). Manda `docs/00_LEEME_PRIMERO.md` y la receta de `CLAUDE.md`.
8. **Guía Maestra (PR #135, 29-oct):** habla del pase de 72 horas, de 4 idiomas, de `gh workflow run` y de combos viejos. No se fusiona tal cual.
9. **`CLAUDE.md` del PR #173:** más corto y anterior; este PR lo reemplaza. README, `ARQUITECTURA.md` y `AUTOMATIZACIONES.md` de ese PR siguen sirviendo, pero hay que ponerlos al día antes de fusionarlos.
10. **Región `quintana_roo`:** Tulum la usa en CONTROL y la app no la reconoce.

---

## 19. Historial de documentos de plan (cuál manda)

| Documento (Project) | Fecha | Estado |
|---|---|---|
| `GUIA_MAESTRA_parte1/2` y `GUIA_MAESTRA 29-10-26.md` | 29-oct | Antecedente. Útil para mecánica; datos de negocio viejos |
| `PLAN_DE_CAMBIOS_2026-11-16.md` y avance de paquetes 9 a 11 | 16 y 17-nov | Antecedente. Los 13 paquetes casi terminados; falta el paquete 1 (repo privado) |
| `XOLO_analisis_estrategico_v2` | 25-nov | Cartera de ideas, no compromisos |
| `PLAN_MAESTRO_v3` | 25-nov | Antecedente (sustituido por v5) |
| `MAPA_DE_IDEAS_v4` | 25-nov | Antecedente (preguntas que cerró la v5) |
| `ANALISIS_Y_PLAN_v5` | 26-nov | Plan vigente, corregido por la v5.1 |
| `PLAN_v5-1_marca_y_meta_de_cobro` | 29-nov | Vigente: precios, meta, IVA, marca, sprints |
| Doc «Xolotli: lo que falta por hacer» | 12-dic en adelante | **Tablero vivo de pendientes** |
| `claude/ESTADO_DEL_PROYECTO.md` | cada domingo | Foto semanal automática del estado |
| Este archivo | 13-dic en adelante | **Fuente única de decisiones** |
