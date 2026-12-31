# «Paga lo que valió»

Un pago voluntario al terminar un recorrido. No abre ni cierra nada: todo sigue gratis pagues o no. Sirve para saber si la gente
pagaría antes de poner precio.

## Cómo se ve

- Sale una tarjeta con tres montos: 50, 100 o 200 MXN en español; US$3, 5 o 10 en los demás idiomas.
- Aparece al terminar una ruta, o al final de una parada después de escuchar 8 en el mismo sitio.
- Con «Ahora no» no vuelve a salir en ese sitio. Después de pagar, tampoco.
- No le sale a quien llegó con el enlace de un hotel u operador: a esa persona ya la invitó alguien.
- No sale en los sitios que hoy se cobran, ni a quien tiene un pase de ese sitio: a quien ya pagó no se le pide más dinero.
- Sin internet no aparece.

## La meta

Que pague al menos **1 de cada 100** personas que ven el botón, con **300 personas** como mínimo para decidir. El reporte del lunes
(`meta-semanal.yml`) lo dice en la primera línea. Los números están en `scripts/meta-semanal.mjs` (`META_POR_100`, `VISTOS_MINIMOS`).

Reemplaza a la meta anterior de 200 visitas con audio por semana.

## Está apagado

`APORTES = "0"` en `pagos/wrangler.toml`. Para encenderlo, con la orden de Alberto:

1. Resolver con abogado y contador: reforma a la Ley de Monumentos, impuestos del pago voluntario y texto en los términos.
2. Guardar en GitHub la clave **real** de Stripe como `STRIPE_SECRET_KEY` (con la de prueba no entra dinero).
3. Cambiar `APORTES` a `"1"` y correr «Publicar el servidor de cobro».
4. Hacer un pago real de 50 MXN, comprobar que llega el agradecimiento, y reembolsarlo en Stripe.

`ACCESO_LIBRE` se queda en `"1"`: esto no enciende el cobro de los pases.

En Stripe, el aviso `checkout.session.completed` es opcional: si está activo, también cuenta a quien paga y cierra la ventana.

## Ensayarlo con tarjetas de prueba

El servidor de pruebas (`docs/PRUEBAS_DE_COBRO.md`) ya lo trae encendido.

## Dónde está

| Qué | Dónde |
|---|---|
| Servidor: montos, página de Stripe y conteo | `pagos/src/aportes.js` y `/aporte` en `pagos/src/index.js` |
| Tarjeta | `src/components/AporteCard.tsx` |
| Cuándo sale | `src/utils/aporteReglas.js` |
| Textos en 7 idiomas | `src/i18n/aporte.ts` |
| Pruebas | `scripts/tests/aporte.test.mjs`, `pagos/test/worker.test.mjs` |

El sitio del pago se guarda como `aporte_sitio`, nunca como `site_id`. Así un pago de 50 pesos no se puede canjear como pase.
