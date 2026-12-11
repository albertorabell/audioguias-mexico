// Ventanitas que explican una palabra en las guías (Comer en CDMX y otras).
// En computadora se abren al pasar el mouse; en el celular, al tocar la palabra. Otro toque, Esc o tocar fuera las cierran.
// La ventanita se coloca con position:fixed junto a la palabra, para que no la corte una tabla ni la orilla de la pantalla.
(function () {
  var abierto = null;
  var tocar = window.matchMedia && window.matchMedia('(hover: none)').matches;

  function colocar(term) {
    var btn = term.querySelector('.term-btn');
    var def = term.querySelector('.term-def');
    if (!btn || !def) return;
    def.style.position = 'fixed';
    def.style.left = '0px';
    def.style.top = '0px';
    def.style.display = 'block';
    var r = btn.getBoundingClientRect();
    var d = def.getBoundingClientRect();
    var margen = 8;
    var izq = Math.min(Math.max(margen, r.left), window.innerWidth - d.width - margen);
    var arriba = r.bottom + 6;
    if (arriba + d.height > window.innerHeight - margen && r.top - d.height - 6 > margen) arriba = r.top - d.height - 6;
    def.style.left = Math.max(margen, izq) + 'px';
    def.style.top = arriba + 'px';
  }

  function cerrar() {
    if (!abierto) return;
    var def = abierto.querySelector('.term-def');
    var btn = abierto.querySelector('.term-btn');
    abierto.classList.remove('abierto');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (def) def.removeAttribute('style');
    abierto = null;
  }

  function abrir(term) {
    if (abierto === term) return;
    cerrar();
    abierto = term;
    term.classList.add('abierto');
    var btn = term.querySelector('.term-btn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    colocar(term);
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.term-btn');
    if (btn) {
      var term = btn.parentNode;
      if (abierto === term) cerrar();
      else abrir(term);
      return;
    }
    if (abierto && !(e.target.closest && e.target.closest('.term-def'))) cerrar();
  });

  if (!tocar) {
    document.addEventListener('mouseover', function (e) {
      var term = e.target.closest && e.target.closest('.term');
      if (term) abrir(term);
    });
    document.addEventListener('mouseout', function (e) {
      var term = e.target.closest && e.target.closest('.term');
      if (term && abierto === term && !(e.relatedTarget && term.contains(e.relatedTarget))) cerrar();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') cerrar();
  });
  window.addEventListener('scroll', function () { if (abierto) colocar(abierto); }, { passive: true });
  window.addEventListener('resize', function () { if (abierto) colocar(abierto); });
})();
