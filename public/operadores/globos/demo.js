// Página demo para operadores de globos: cambia el idioma y el nombre en el teléfono de muestra y reproduce los audios gratis.
// No guarda ni envía nada de quien la visita. El audio solo suena cuando la persona toca un botón.
(function () {
  const AUDIO = 'https://audioguias-pagos.albertorabell.workers.dev/audio/libre';
  const NOMBRE_MUESTRA = 'Globos Amanecer';
  const IDIOMAS = {
    es: ['Español', 'Te regala la audioguía de Teotihuacán', 'Elige tu idioma', 'De camino a Teotihuacán', 'Para la camioneta, 4 min', 'Teotihuacán de un vistazo', 'La primera parada, 40 s', 'Rutas de 1 hora a todo el día', 'Abrir la guía completa'],
    en: ['English', 'Gives you the Teotihuacán audio guide', 'Choose your language', 'On the Road to Teotihuacán', 'For the van ride, 4 min', 'Teotihuacán at a Glance', 'The first stop, 40 s', 'Routes from 1 hour to a full day', 'Open the full guide'],
    fr: ['Français', 'Vous offre l’audioguide de Teotihuacán', 'Choisissez votre langue', 'En route vers Teotihuacán', 'Pour le trajet, 4 min', 'Teotihuacán en un coup d’œil', 'Le premier arrêt, 40 s', 'Des parcours d’une heure à la journée', 'Ouvrir le guide complet'],
    de: ['Deutsch', 'Schenkt dir den Audioguide für Teotihuacán', 'Wähle deine Sprache', 'Auf dem Weg nach Teotihuacán', 'Für die Fahrt, 4 Min.', 'Teotihuacán auf einen Blick', 'Die erste Station, 40 Sek.', 'Routen von 1 Stunde bis zum ganzen Tag', 'Ganzen Guide öffnen'],
    it: ['Italiano', 'Ti regala l’audioguida di Teotihuacán', 'Scegli la tua lingua', 'In viaggio verso Teotihuacán', 'Per il tragitto, 4 min', 'Teotihuacán a colpo d’occhio', 'La prima tappa, 40 s', 'Percorsi da 1 ora a tutto il giorno', 'Apri la guida completa'],
    pt: ['Português', 'Oferece a você o audioguia de Teotihuacán', 'Escolha seu idioma', 'A caminho de Teotihuacán', 'Para o trajeto, 4 min', 'Teotihuacán num relance', 'A primeira parada, 40 s', 'Roteiros de 1 hora ao dia inteiro', 'Abrir o guia completo'],
    pl: ['Polski', 'Daje ci w prezencie audioprzewodnik po Teotihuacán', 'Wybierz język', 'W drodze do Teotihuacán', 'Na czas przejazdu, 4 min', 'Teotihuacán w pigułce', 'Pierwszy przystanek, 40 s', 'Trasy od 1 godziny do całego dnia', 'Otwórz cały przewodnik'],
  };
  const CAMPOS = ['t-regalo', 't-idioma', 't-camino', 'd-camino', 't-vistazo', 'd-vistazo', 't-rutas', 'd-rutas'];
  const $ = (id) => document.getElementById(id);
  let idioma = 'es';
  let sonando = null; // botón que está sonando
  const audio = new Audio();
  audio.preload = 'none';

  const pintarIcono = (boton, simbolo) => boton.querySelector('use').setAttribute('href', simbolo);

  function callar() {
    if (!sonando) return;
    pintarIcono(sonando, '#s-play');
    sonando.setAttribute('aria-pressed', 'false');
    sonando = null;
    audio.pause();
  }

  function tocar(boton) {
    if (sonando === boton) return callar();
    callar();
    $('aviso').textContent = '';
    const enTelefono = !!boton.closest('#telefono');
    audio.src = `${AUDIO}/${enTelefono ? idioma : 'es'}/${boton.dataset.audio}_corto.mp3`;
    sonando = boton;
    pintarIcono(boton, '#s-pausa');
    boton.setAttribute('aria-pressed', 'true');
    audio.play().catch((e) => {
      if (e.name === 'AbortError') return;
      callar();
      $('aviso').textContent = 'El audio no cargó. Revisa tu conexión y toca de nuevo.';
    });
  }

  function cambiarIdioma(nuevo) {
    if (sonando && sonando.closest('#telefono')) callar();
    idioma = nuevo;
    const textos = IDIOMAS[nuevo];
    $('telefono').lang = nuevo;
    CAMPOS.forEach((id, i) => { $(id).textContent = textos[i + 1]; });
    $('abrir').href = `/sitio/teotihuacan?idioma=${nuevo}`;
    $('idiomas').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.idioma === nuevo)));
  }

  Object.keys(IDIOMAS).forEach((codigo) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = codigo.toUpperCase();
    b.dataset.idioma = codigo;
    b.setAttribute('aria-label', IDIOMAS[codigo][0]);
    b.addEventListener('click', () => cambiarIdioma(codigo));
    $('idiomas').appendChild(b);
  });

  $('empresa').addEventListener('input', (e) => {
    const nombre = e.target.value.trim() || NOMBRE_MUESTRA;
    document.querySelectorAll('[data-op]').forEach((n) => { n.textContent = nombre; });
  });

  document.querySelectorAll('[data-audio]').forEach((b) => {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => tocar(b));
  });
  audio.addEventListener('ended', callar);
  cambiarIdioma('es');
})();
