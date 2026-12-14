// Calendario de eventos: mes en cuadrícula, filtro por región, fechas de viaje y botones de «fechas más buscadas».
// Lee las fechas que ya vienen escritas en la página (scripts/calendario-lib.mjs). Sin este archivo la página se lee completa.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var controles = $('controles');
  if (!controles) return;
  var anio = Number(controles.dataset.anio);
  var MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  var todos = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var eventos = todos('#eventos .ev');
  var temporadas = todos('#temporadas .ev');
  var dos = function (n) { return (n < 10 ? '0' : '') + n; };
  var corta = function (f) { return Number(f.slice(8)) + ' ' + MESES[Number(f.slice(5, 7)) - 1].slice(0, 3); };
  var hoy = new Date();
  var region = 'todo';
  var mes = hoy.getFullYear() === anio ? hoy.getMonth() : 0;
  var seleccion = null; // { a, b, titulo } cuando se eligió un día, un viaje o una fecha destacada

  var deRegion = function (el) { return region === 'todo' || el.dataset.r === 'todo' || el.dataset.r === region; };
  var toca = function (el, a, b) { return el.dataset.a <= b && el.dataset.b >= a; };

  function pintar() {
    var a = seleccion ? seleccion.a : anio + '-' + dos(mes + 1) + '-01';
    var b = seleccion ? seleccion.b : anio + '-' + dos(mes + 1) + '-31';
    var vistos = 0;
    eventos.forEach(function (el) {
      el.hidden = !(deRegion(el) && toca(el, a, b));
      if (!el.hidden) vistos++;
    });
    todos('#eventos .mes').forEach(function (s) {
      s.hidden = !s.querySelector('.ev:not([hidden])');
      s.querySelector('h2').hidden = true;
    });
    temporadas.forEach(function (el) { el.hidden = !(deRegion(el) && toca(el, a, b)); });
    $('temporadas').hidden = !document.querySelector('#temporadas .ev:not([hidden])');
    $('vacio').hidden = vistos > 0;
    $('que-mostramos').textContent = seleccion ? seleccion.titulo : 'En ' + MESES[mes];
    $('nombre-mes').textContent = MESES[mes].charAt(0).toUpperCase() + MESES[mes].slice(1) + ' ' + anio;

    var primero = (new Date(Date.UTC(anio, mes, 1)).getUTCDay() + 6) % 7;
    var dias = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
    var html = 'LMMJVSD'.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('');
    for (var v = 0; v < primero; v++) html += '<span></span>';
    for (var i = 1; i <= dias; i++) {
      var f = anio + '-' + dos(mes + 1) + '-' + dos(i);
      var del = eventos.filter(function (el) { return deRegion(el) && toca(el, f, f); });
      var tiene = function (t) { return del.some(function (el) { return el.dataset.t.indexOf(t) >= 0; }); };
      var marcado = !!seleccion && f >= seleccion.a && f <= seleccion.b;
      html += '<button type="button" data-f="' + f + '" aria-pressed="' + marcado + '">' + i + '<b>' + (tiene('ojo') ? '<i></i>' : '') + (tiene('vale') ? '<i class="vale"></i>' : '') + '</b></button>';
    }
    $('rejilla').innerHTML = html;
    todos('#regiones button').forEach(function (btn) { btn.setAttribute('aria-pressed', String(btn.dataset.r === region)); });
  }

  function limpiarViaje() { $('llego').value = ''; $('mevoy').value = ''; }

  function cambiarMes(paso) { mes = (mes + paso + 12) % 12; seleccion = null; limpiarViaje(); pintar(); }

  function viaje() {
    var x = $('llego').value || $('mevoy').value;
    var y = $('mevoy').value || $('llego').value;
    if (!x) { seleccion = null; return pintar(); }
    if (y < x) { var t = x; x = y; y = t; }
    seleccion = { a: x, b: y, titulo: 'Durante tu viaje: ' + corta(x) + ' – ' + corta(y) };
    mes = Number(x.slice(5, 7)) - 1;
    pintar();
  }

  $('regiones').onclick = function (e) {
    var btn = e.target.closest('button');
    if (btn) { region = btn.dataset.r; pintar(); }
  };
  $('rejilla').onclick = function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var f = btn.dataset.f;
    var repetido = seleccion && seleccion.a === f && seleccion.b === f;
    limpiarViaje();
    seleccion = repetido ? null : { a: f, b: f, titulo: corta(f) };
    pintar();
  };
  $('antes').onclick = function () { cambiarMes(-1); };
  $('despues').onclick = function () { cambiarMes(1); };
  $('llego').onchange = viaje;
  $('mevoy').onchange = viaje;
  $('pormes').onclick = function () { seleccion = null; limpiarViaje(); pintar(); };
  todos('ul.fechas a').forEach(function (enlace) {
    enlace.onclick = function (e) {
      e.preventDefault();
      region = 'todo';
      limpiarViaje();
      seleccion = { a: enlace.dataset.a, b: enlace.dataset.b, titulo: enlace.dataset.titulo };
      mes = Number(enlace.dataset.a.slice(5, 7)) - 1;
      pintar();
      $('que-mostramos').scrollIntoView({ behavior: 'smooth' });
    };
  });

  controles.hidden = false;
  pintar();
})();
