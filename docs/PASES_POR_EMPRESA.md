# Pases por empresa (globos, tours, transporte)

Cada empresa recibe **un solo enlace** con sus pases adentro: `https://xolotli.com/con/<empresa>?pase=<CODIGO>`.
Lo manda a todos sus pasajeros (confirmación de reserva, WhatsApp o QR).

- Abrir el enlace **no gasta** un pase. Se gasta cuando el pasajero toca «Activar mi guía».
- El servidor cuenta los usos. Al llegar al máximo (por ejemplo 10) o a la fecha de vencimiento, el enlace deja de regalar y la página lo dice.
- El mismo teléfono puede volver a tocar el botón sin gastar otro pase. Cada pase sirve en 2 teléfonos (el pasajero comparte su código corto).
- Sin `?pase=`, la página es solo una **muestra** con el logo de la empresa.

## Dar de alta los pases de una empresa
1. Generar un código con varios usos (sin subirlo al repositorio, que es público):
   `node scripts/codigos-lote.mjs --prefijo WEFLY --cantidad 1 --usos 10 --sitio teotihuacan --dias 30 --vence 2027-02-15 --nota "We Fly, prueba"`
2. Pegar la fila en la pestaña CODIGOS de CONTROL y correr «Publicar códigos de acceso».
3. Mandar a la empresa su enlace con ese código. No agregar `idioma=`: cada pasajero lo ve en el idioma de su teléfono.
4. Cuántos se han usado: botón «Reporte de canjes de códigos» en Actions.

El código nunca se escribe en `public/operadores/<empresa>.json`: ese archivo es público.
