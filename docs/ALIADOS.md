# Aliados: hoteles, hostales, Airbnb y tours

Cada aliado tiene su enlace y su QR: `https://xolotli.com/h/<slug>`. Quien lo abre:

1. Llega a la portada con la **bienvenida del aliado** arriba: su nombre (y logo si hay), un saludo, el descuento de huésped (o, mientras todo es gratis, el aviso «Por ahora todas las guías están abiertas sin costo») y sus sitios recomendados como botones.
2. Queda guardado en su teléfono **30 días**. Si compra en ese tiempo, el descuento se aplica solo al pagar y la venta se le cuenta al aliado, aunque vuelva días después sin el QR.
3. Puede cerrar la bienvenida con la «×»; el descuento sigue guardado.

La bienvenida está en los 7 idiomas de la app (`src/i18n/aliado.ts`) y la arma `src/components/AliadoBienvenida.tsx`.

## La hoja ALIADOS (en CONTROL)

| Columna | Obligatoria | Qué va |
|---|---|---|
| `slug` | Sí | 2 a 20 letras minúsculas, números, `-` o `_` (sin acentos ni espacios). Es lo que va después de `/h/`. |
| `nombre` | Sí | Como se verá en la bienvenida, por ejemplo «Casa Pepe Hostal Boutique». |
| `descuento` | No | Porcentaje para el huésped (0 a 90), por ejemplo `15` o `15%`. |
| `comision` | No | Porcentaje para el aliado (0 a 50). **Nunca se muestra en público.** |
| `activo` | No | `NO` lo apaga (su enlace deja de dar descuento). |
| `nota` | No | Solo para ti. |
| `bienvenida` | No | Saludo propio en español (máximo 200 letras). Vacío = «<nombre> te da la bienvenida. Escucha la historia de cada lugar mientras lo recorres.» |
| `bienvenida_en` | No | Saludo en inglés; lo usan también francés, polaco, alemán, portugués e italiano. Vacío = el saludo traducido de la app. |
| `sitios` | No | Hasta 4 ids de CONTROL separados por coma, en el orden en que se mostrarán (ejemplo: `teotihuacan, mna`). Los que no existan en la app se ignoran. |
| `correo` | No | Correo del hotel que recibe el aviso de cada venta y el resumen del mes. Vacío = no se le manda nada. Nunca se muestra en público. |
| `logo` | No | Nombre de un archivo dentro de `public/aliados/` (ejemplo `casa-pepe.png`; png, jpg, webp o svg) o una dirección `https://…`. Si la imagen no carga, la bienvenida se ve sin logo. |

Las columnas nuevas pueden ir en cualquier orden; lo que importa es el nombre del encabezado.

## Cómo dar de alta un aliado

1. Pide por escrito permiso para usar su nombre y su logo.
2. Si tiene logo, súbelo a `public/aliados/<archivo>` (de preferencia fondo transparente o blanco, unos 300 px de ancho) y publica la app.
3. Agrega su fila en ALIADOS.
4. Actions → «Publicar códigos de acceso» (manda CODIGOS y ALIADOS al servidor). **Necesita el secreto `CODES_KEY`**: sin él el aliado no existe para el servidor y su enlace no muestra nada.
5. Abre `https://xolotli.com/h/<slug>` en tu teléfono y revisa la bienvenida.
6. Kit impreso con su QR: `node scripts/kit-hotel.mjs --slug <slug> --nombre "<nombre>" --descuento 15` (con `--gratis` mientras no se cobre).

## Correos al aliado (si tiene `correo`)

- **Cada venta**: guía, fecha, monto, su comisión y lo acumulado en el mes. Sin ningún dato del comprador.
- **Día 1 de cada mes, 9:00 de la Ciudad de México**: resumen del mes anterior con cada venta y la comisión a pagarle. Lo manda solo el servidor de cobro (tarea programada en `pagos/wrangler.toml`), una sola vez por aliado y por mes.
- La comisión se calcula sobre lo que pagó el huésped (ya con su descuento) y con el porcentaje que tenía el aliado al momento de la venta. Una compra reembolsada antes del resumen ya no cuenta; si se reembolsa después, descuéntala en el pago siguiente.
- Español e inglés en el mismo correo. Responder llega a `contacto@xolotli.com` (o a `ALIADOS_RESPONDER` si se define).

Variables del servidor de cobro:
- `RESEND_API_KEY` y `RECOVERY_FROM` (ya existen para «recuperar mi pase»). `ALIADOS_FROM` es opcional, si quieres otro remitente.
- `ALIADOS_COPIA` (opcional): tu correo; si no existe se usa `CONTACT_TO`, el mismo que recibe el formulario de contacto. Recibe copia oculta de cada aviso y, el día 1, el **resumen interno** con lo que hay que pagar a cada aliado.

Para ver un resumen sin mandarlo (o mandarlo a mano):
`POST /admin/aliados/resumen` con `Authorization: Bearer <STATS_KEY>` y cuerpo `{"mes":"2026-12"}` (ver) o `{"mes":"2026-12","enviar":true}` (mandar; no repite a quien ya lo recibió).

## Reporte

`GET /aliados/reporte?dias=30` en el servidor de pagos (con `STATS_KEY`), o la pestaña de aliados del panel: visitas por enlace, compras y comisión por aliado.
