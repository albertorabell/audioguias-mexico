# Encender el cobro del Museo de Antropología

Mientras esta rama no se fusione, el museo sigue gratis. Fusionarla y publicar el servidor **cobra dinero real**. Solo con la orden expresa de Alberto.
Teotihuacán sigue como está. Los demás sitios siguen gratis.

## Encender, en este orden
1. Tercera parada gratis: en la hoja del MNA, pestaña PIEZAS, poner `is_free = TRUE` en `mna_s00_el_paraguas`.
2. Actions → «Generar audios MP3» con `reubicar` marcado, sitio `mna` y los 7 idiomas. Mueve los audios de esa parada a la carpeta gratis; no gasta voz.
3. Fusionar esta rama. Sale sola la publicación de la app.
4. Actions → «Publicar el servidor de cobro (Cloudflare)». Desde aquí se cobra.
5. Comprar el pase del museo con una tarjeta propia, oír una parada de pago, reembolsar en Stripe y comprobar que el pase deja de servir.
6. Revisar que las tres paradas gratis suenen sin pase y que otro sitio gratis (por ejemplo, Chichén Itzá) siga abriendo.

## Apagar
Quitar `mna` de `SITIOS_DE_PAGO` (pagos/wrangler.toml) y de `src/config/cobro.json`, fusionar y volver a publicar el servidor.
Los pases ya vendidos siguen sirviendo.
