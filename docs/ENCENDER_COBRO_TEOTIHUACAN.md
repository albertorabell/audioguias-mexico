# Encender el cobro de Teotihuacán

Fusionar esta rama y publicar el servidor **cobra dinero real**. Solo con la orden expresa de Alberto. Los demás sitios siguen gratis.

## Antes
1. Stripe: que la cuenta esté verificada y con pagos activos, y que el aviso «Xolotli reembolsos» incluya también `checkout.session.completed` y `checkout.session.async_payment_succeeded` (así el pase se crea aunque la persona cierre la ventana).
2. GitHub: que existan `STRIPE_SECRET_KEY_REAL` y `STRIPE_WEBHOOK_SECRET`.
3. Hoja CODIGOS: apagar el código de pruebas (`activo = NO`), que abre todo sin pagar.
4. Permiso para uso comercial (reforma a la ley de monumentos de diciembre de 2026): lo decide Alberto con su abogado.

## Encender
1. Fusionar (la app y las guías ya dicen el precio de Teotihuacán).
2. Enseguida: Actions → «Publicar el servidor de cobro (Cloudflare)».
3. Comprar Teotihuacán con una tarjeta propia, escuchar un audio de pago, y reembolsar todo en Stripe: el pase debe dejar de servir.
4. Revisar que un sitio gratis (por ejemplo, el Museo de Antropología) siga abriendo sin pase.

## Apagar
Revertir esta fusión y volver a publicar el servidor: todo queda gratis otra vez.
