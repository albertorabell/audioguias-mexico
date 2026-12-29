// Correo con el pase, que se manda al terminar una compra. Así nadie se queda sin su pase si cierra la ventana de pago,
// se le acaba la batería o paga en un aparato y va a escuchar en otro.
// Aquí solo se arma el texto (sin red ni secretos), para probarlo con node --test. Lo envía src/index.js.

const TEXTOS = {
  es: {
    asunto: (n) => `Tu pase de Xolotli: ${n}`,
    titulo: '¡Gracias! Tu pase está listo',
    guardar: 'Guarda este correo: aquí está tu pase.',
    activo: 'Si tu pase ya se activó al pagar, no tienes que hacer nada más.',
    abrir: 'Si cerraste la página antes de volver a la app, abre este enlace en el teléfono que vas a llevar:',
    boton: 'Activar mi pase',
    codigo: 'También puedes escribir este código en la app (Pase → «Ya tengo un código»):',
    reglas: (d, s, t) => `Dura ${d} días desde la primera vez que escuchas o lees una parada de pago, y puedes empezarlo hasta ${s} días después de comprar. Sirve hasta en ${t} teléfonos.`,
    ayuda: '¿Algo no funciona? Responde a este correo.',
  },
  en: {
    asunto: (n) => `Your Xolotli pass: ${n}`,
    titulo: 'Thank you! Your pass is ready',
    guardar: 'Keep this email: your pass is here.',
    activo: 'If your pass was already activated when you paid, you are all set.',
    abrir: 'If you closed the page before returning to the app, open this link on the phone you will take with you:',
    boton: 'Activate my pass',
    codigo: 'You can also type this code in the app (Pass → "I already have a code"):',
    reglas: (d, s, t) => `It lasts ${d} days from the first time you listen to or read a paid stop, and you can start it up to ${s} days after buying. It works on up to ${t} phones.`,
    ayuda: 'Something not working? Reply to this email.',
  },
  fr: {
    asunto: (n) => `Votre pass Xolotli : ${n}`,
    titulo: 'Merci ! Votre pass est prêt',
    guardar: 'Conservez cet e-mail : votre pass est ici.',
    activo: 'Si votre pass a déjà été activé lors du paiement, vous n’avez rien d’autre à faire.',
    abrir: 'Si vous avez fermé la page avant de revenir dans l’application, ouvrez ce lien sur le téléphone que vous emporterez :',
    boton: 'Activer mon pass',
    codigo: 'Vous pouvez aussi saisir ce code dans l’application (Pass → « J’ai déjà un code ») :',
    reglas: (d, s, t) => `Il est valable ${d} jours à partir de la première fois où vous écoutez ou lisez une étape payante, et vous pouvez le démarrer jusqu’à ${s} jours après l’achat. Il fonctionne sur ${t} téléphones au maximum.`,
    ayuda: 'Un problème ? Répondez à cet e-mail.',
  },
  pl: {
    asunto: (n) => `Twój karnet Xolotli: ${n}`,
    titulo: 'Dziękujemy! Twój karnet jest gotowy',
    guardar: 'Zachowaj tę wiadomość: tu jest Twój karnet.',
    activo: 'Jeśli karnet aktywował się już przy płatności, nie musisz robić nic więcej.',
    abrir: 'Jeśli strona została zamknięta przed powrotem do aplikacji, otwórz ten link na telefonie, który zabierzesz ze sobą:',
    boton: 'Aktywuj mój karnet',
    codigo: 'Możesz też wpisać ten kod w aplikacji (Karnet → „Mam kod”):',
    reglas: (d, s, t) => `Jest ważny ${d} dni od pierwszego odsłuchania lub przeczytania płatnego przystanku, a zacząć możesz do ${s} dni po zakupie. Działa na maksymalnie ${t} telefonach.`,
    ayuda: 'Coś nie działa? Odpowiedz na tę wiadomość.',
  },
  de: {
    asunto: (n) => `Dein Xolotli-Pass: ${n}`,
    titulo: 'Danke! Dein Pass ist bereit',
    guardar: 'Bewahre diese E-Mail auf: Hier ist dein Pass.',
    activo: 'Wenn dein Pass beim Bezahlen schon aktiviert wurde, musst du nichts weiter tun.',
    abrir: 'Wenn du die Seite geschlossen hast, bevor du wieder in der App warst, öffne diesen Link auf dem Handy, das du mitnimmst:',
    boton: 'Meinen Pass aktivieren',
    codigo: 'Du kannst auch diesen Code in der App eingeben (Pass → „Ich habe schon einen Code“):',
    reglas: (d, s, t) => `Er gilt ${d} Tage ab dem ersten Mal, an dem du eine kostenpflichtige Station anhörst oder liest; du kannst bis zu ${s} Tage nach dem Kauf starten. Er funktioniert auf bis zu ${t} Handys.`,
    ayuda: 'Etwas funktioniert nicht? Antworte auf diese E-Mail.',
  },
  pt: {
    asunto: (n) => `Seu passe Xolotli: ${n}`,
    titulo: 'Obrigado! Seu passe está pronto',
    guardar: 'Guarde este e-mail: seu passe está aqui.',
    activo: 'Se o seu passe já foi ativado no pagamento, você não precisa fazer mais nada.',
    abrir: 'Se você fechou a página antes de voltar ao app, abra este link no celular que vai levar:',
    boton: 'Ativar meu passe',
    codigo: 'Você também pode digitar este código no app (Passe → «Já tenho um código»):',
    reglas: (d, s, t) => `Vale ${d} dias a partir da primeira vez que você ouve ou lê uma parada paga, e você pode começar até ${s} dias depois de comprar. Funciona em até ${t} celulares.`,
    ayuda: 'Algo não funciona? Responda a este e-mail.',
  },
  it: {
    asunto: (n) => `Il tuo pass Xolotli: ${n}`,
    titulo: 'Grazie! Il tuo pass è pronto',
    guardar: 'Conserva questa e-mail: qui c’è il tuo pass.',
    activo: 'Se il tuo pass si è già attivato al momento del pagamento, non devi fare altro.',
    abrir: 'Se hai chiuso la pagina prima di tornare nell’app, apri questo link sul telefono che porterai con te:',
    boton: 'Attiva il mio pass',
    codigo: 'Puoi anche inserire questo codice nell’app (Pass → «Ho già un codice»):',
    reglas: (d, s, t) => `Vale ${d} giorni dalla prima volta che ascolti o leggi una tappa a pagamento, e puoi iniziare fino a ${s} giorni dopo l’acquisto. Funziona su un massimo di ${t} telefoni.`,
    ayuda: 'Qualcosa non funziona? Rispondi a questa e-mail.',
  },
  ja: {
    asunto: (n) => `Xolotliのパス：${n}`,
    titulo: 'ありがとうございます！パスの準備ができました',
    guardar: 'このメールは保管してください。パスはここにあります。',
    activo: 'お支払いの時点でパスがすでに有効になっている場合は、ほかに何もする必要はありません。',
    abrir: 'アプリに戻る前にページを閉じてしまった場合は、持ち歩くスマートフォンで次のリンクを開いてください：',
    boton: 'パスを有効にする',
    codigo: 'アプリでこのコードを入力することもできます（パス →「コードを持っています」）：',
    reglas: (d, s, t) => `有料スポットを初めて聞いたり読んだりした時から${d}日間有効です。購入から${s}日以内に使い始めてください。最大${t}台のスマートフォンで使えます。`,
    ayuda: 'うまく動かない場合は、このメールに返信してください。',
  },
};

export const IDIOMAS_CORREO = Object.keys(TEXTOS);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Enlace que activa el pase al abrirlo. Con `sitio` abre directo ese lugar; un pase combinado abre la portada. */
export function enlaceDelPase({ base, sitio, idioma, codigo }) {
  const q = new URLSearchParams({ idioma, pase: codigo });
  return `${String(base).replace(/\/+$/, '')}${sitio ? `/sitio/${encodeURIComponent(sitio)}` : '/'}?${q}`;
}

/** Arma el correo de la compra: { subject, text, html }. */
export function correoDeCompra({ idioma, nombre, codigo, enlace, dias, plazo, telefonos }) {
  const t = TEXTOS[idioma] || TEXTOS.es;
  const reglas = t.reglas(dias, plazo, telefonos);
  const text = [t.titulo, `${nombre}\n${t.guardar}`, t.activo, `${t.abrir}\n${enlace}`, `${t.codigo}\n${codigo}`, reglas, t.ayuda, 'Xolotli · xolotli.com'].join('\n\n');
  const p = (s, extra = '') => `<p style="margin:0 0 16px;${extra}">${s}</p>`;
  const html = `<!doctype html><html lang="${TEXTOS[idioma] ? idioma : 'es'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t.asunto(nombre))}</title></head>`
    + '<body style="margin:0;padding:24px 16px;background:#ffffff;color:#241f1a;font-family:-apple-system,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5">'
    + '<div style="max-width:520px;margin:0 auto">'
    + `<h1 style="margin:0 0 8px;font-size:24px;line-height:1.25">${esc(t.titulo)}</h1>`
    + p(`<strong>${esc(nombre)}</strong><br>${esc(t.guardar)}`)
    + p(esc(t.activo))
    + p(esc(t.abrir))
    + `<p style="margin:0 0 24px"><a href="${esc(enlace)}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#e5195f;color:#ffffff;font-weight:600;text-decoration:none">${esc(t.boton)}</a></p>`
    + p(esc(t.codigo), 'margin-bottom:8px;')
    + `<p style="margin:0 0 24px;font-size:24px;font-weight:700;letter-spacing:2px">${esc(codigo)}</p>`
    + p(esc(reglas), 'font-size:14px;color:#5c534a;')
    + p(esc(t.ayuda), 'font-size:14px;color:#5c534a;')
    + '<p style="margin:0;font-size:14px;color:#5c534a">Xolotli · <a href="https://xolotli.com" style="color:#5c534a">xolotli.com</a></p>'
    + '</div></body></html>';
  return { subject: t.asunto(nombre), text, html };
}
