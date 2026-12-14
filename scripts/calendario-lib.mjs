// Arma las páginas del calendario de eventos (/guias/calendario-de-eventos-en-mexico/ y /en/guides/mexico-events-calendar/).
// Los datos viven en contenido/calendario/<idioma>.json. Todas las fechas van escritas en la página, para que Google las lea;
// public/calendario.js solo agrega el mes en cuadrícula, los filtros y las fechas de viaje.
import { DOMINIO, esc, plantilla } from './seo-lib.mjs';

const RUTA = { es: '/guias/', en: '/en/guides/' };
export const IDIOMAS_CALENDARIO = Object.keys(RUTA);
export const REGIONES = { cdmx: 'Ciudad de México y Teotihuacán', morelos: 'Morelos', yucatan: 'Yucatán' };
const TEXTOS = {
  es: {
    meses: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', dias: 'LMMJVSD',
    regiones: REGIONES, ojo: 'Ojo', vale: 'Vale la pena', duda: 'Por confirmar', pais: 'Todo el país', todo: 'Todo', guia: 'Guía',
    buscadas: 'Las fechas más buscadas', busca: 'Busca por región o por tu viaje', llego: 'Llego', mevoy: 'Me voy', pormes: 'Ver por mes',
    antes: 'Mes anterior', despues: 'Mes siguiente', claveOjo: 'Ojo: se llena o cierra', vacio: 'No tenemos fechas especiales en estos días.',
    temporadas: 'Temporadas', en: 'En', viaje: 'Durante tu viaje', pie: 'audioguías en tu celular para museos y zonas arqueológicas de México. Funcionan sin internet una vez descargadas.',
  },
  en: {
    meses: 'January February March April May June July August September October November December', dias: 'MTWTFSS',
    regiones: { cdmx: 'Mexico City and Teotihuacán', morelos: 'Morelos', yucatan: 'Yucatán' }, ojo: 'Heads up', vale: 'Worth it', duda: 'To be confirmed', pais: 'Nationwide', todo: 'All', guia: 'Guide',
    buscadas: 'Most searched dates', busca: 'Search by region or by your trip', llego: 'Arriving', mevoy: 'Leaving', pormes: 'View by month',
    antes: 'Previous month', despues: 'Next month', claveOjo: 'Heads up: crowds or closures', vacio: 'We have no special dates for these days.',
    temporadas: 'Seasons', en: 'In', viaje: 'During your trip', pie: 'audio guides on your phone for museums and archaeological sites in Mexico. They work offline once downloaded.',
  },
};
export const direccionCalendario = (meta, lang) => `${RUTA[lang]}${meta.slug}/`;

/** enlace(id) devuelve { nombre, url } de la guía de un sitio publicado, o null. */
export function armarCalendario(versiones, lang = 'es', enlace = () => null) {
  const { meta, destacados, eventos, temporadas } = versiones[lang];
  const t = TEXTOS[lang];
  const MESES = t.meses.split(' ');
  const url = `${DOMINIO}${direccionCalendario(meta, lang)}`;
  const idiomas = IDIOMAS_CALENDARIO.filter((l) => versiones[l]);
  const dir = (l) => `${DOMINIO}${direccionCalendario(versiones[l].meta, l)}`;
  const hreflang = [...idiomas.map((l) => `<link rel="alternate" hreflang="${l}" href="${dir(l)}">`), `<link rel="alternate" hreflang="x-default" href="${dir('es')}">`].join('\n');
  const selector = `<nav class="idiomas" data-nosnippet aria-label="Idioma">${idiomas.map((l) => (l === lang ? `<span aria-current="true">${l.toUpperCase()}</span>` : `<a href="${dir(l)}" hreflang="${l}" lang="${l}">${l.toUpperCase()}</a>`)).join('')}</nav>`;
  const dia = (f) => `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1].slice(0, 3)}`;
  const rango = (a, b) => (a === b ? dia(a) : `${dia(a)} – ${dia(b)}`);

  const ficha = (ev) => {
    const marcas = [
      ...ev.etiquetas.map((e) => `<span class="marca-ev ${e}">${t[e]}</span>`),
      ev.confirmado ? '' : `<span class="marca-ev duda">${t.duda}</span>`,
      ev.region === 'todo' ? `<span>${t.pais}</span>` : `<span>${esc(t.regiones[ev.region])}</span>`,
    ].join('');
    const guias = (ev.sitios || []).map(enlace).filter((g) => g && g.url).map((g) => `<a href="${esc(g.url)}">${esc(g.nombre)}</a>`);
    return `<article class="ev" data-a="${ev.inicio}" data-b="${ev.fin}" data-r="${ev.region}" data-t="${ev.etiquetas.join(' ')}">
<p class="dato">${rango(ev.inicio, ev.fin)} ${marcas}</p>
<h3>${esc(ev.titulo)}</h3>
<p>${esc(ev.texto)}</p>${guias.length ? `\n<p class="dato">${t.guia}: ${guias.join(' · ')}</p>` : ''}
</article>`;
  };

  const meses = MESES.map((m, i) => {
    const delMes = eventos.filter((ev) => Number(ev.inicio.slice(5, 7)) === i + 1);
    return delMes.length ? `<section class="mes" id="mes-${i + 1}">\n<h2>${m[0].toUpperCase()}${m.slice(1)}</h2>\n${delMes.map(ficha).join('\n')}\n</section>` : '';
  }).join('\n');

  const botones = destacados
    .map((d) => `<li><a href="#mes-${Number(d.inicio.slice(5, 7))}" data-a="${d.inicio}" data-b="${d.fin}" data-titulo="${esc(d.titulo)}"><strong>${esc(d.titulo)}</strong> <span>${esc(d.cuando)}</span>${d.nota ? `<small>${esc(d.nota)}</small>` : ''}</a></li>`)
    .join('\n');

  const estilos = `<style>
[hidden]{display:none!important}
.cal button,.cal input{font:1rem system-ui,sans-serif;color:var(--ink);background:transparent;border:1px solid var(--linea);border-radius:999px;padding:.4rem .9rem;cursor:pointer}
.cal button[aria-pressed=true]{background:var(--acento);border-color:var(--acento);color:#fff}
ul.fechas{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(11rem,1fr));gap:.5rem}
ul.fechas li{margin:0;display:flex}
ul.fechas a{flex:1;border:1px solid var(--linea);border-radius:12px;padding:.6rem .75rem;text-decoration:none;color:var(--ink);font:.9375rem/1.35 system-ui,sans-serif}
ul.fechas span{display:block;color:var(--acento)}
ul.fechas small{display:block;color:var(--ink2);margin-top:.2rem}
.filtros{display:flex;flex-wrap:wrap;gap:.5rem;margin:1.25rem 0}
.viaje{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;font:.9375rem system-ui,sans-serif}
.viaje input{border-radius:8px;margin-left:.25rem}
.nav-mes{display:flex;justify-content:space-between;align-items:center;margin-top:1.25rem;font:600 1.15rem system-ui,sans-serif}
.rejilla{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center;margin-top:.5rem}
.rejilla span{font:.75rem system-ui,sans-serif;color:var(--ink2)}
.cal .rejilla button{border-radius:10px;padding:.3rem 0;min-height:46px}
.rejilla i,.clave i{display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 1px;background:var(--acento)}
.rejilla i.vale,.clave i.vale{background:#b96f00}
.rejilla b{display:block;height:9px;line-height:9px}
.clave{font:.8125rem system-ui,sans-serif;color:var(--ink2)}
.clave i{margin:0 .25rem 0 .75rem}
.ev{border:1px solid var(--linea);border-radius:12px;padding:.6rem .9rem;margin:.6rem 0}
.ev h3{margin:.25rem 0}
.ev p{margin:.25rem 0}
.marca-ev{display:inline-block;white-space:nowrap;border:1px solid var(--linea);border-radius:6px;padding:0 .4rem;margin-right:.3rem}
.marca-ev.ojo{border-color:var(--acento);color:var(--acento)}
.marca-ev.vale{border-color:#b96f00}
.marca-ev.duda{border-style:dashed}
</style>`;

  const cuerpo = `${estilos}
<div class="cal">
<h1>${esc(meta.h1)}</h1>
<p class="lead">${esc(meta.lead)}</p>
<p class="nota">${esc(meta.revisado)}</p>
<h2>${t.buscadas}</h2>
<ul class="fechas">
${botones}
</ul>
<div id="controles" data-anio="${meta.anio}" data-meses="${t.meses}" data-dias="${t.dias}" data-en="${t.en}" data-viaje="${t.viaje}" hidden>
<h2>${t.busca}</h2>
<div class="filtros" id="regiones">
${[['todo', t.todo], ...Object.entries(t.regiones)].map(([k, v]) => `<button type="button" data-r="${k}" aria-pressed="${k === 'todo'}">${esc(v)}</button>`).join('\n')}
</div>
<div class="viaje">
<label>${t.llego} <input type="date" id="llego" min="${meta.anio}-01-01" max="${meta.anio}-12-31"></label>
<label>${t.mevoy} <input type="date" id="mevoy" min="${meta.anio}-01-01" max="${meta.anio}-12-31"></label>
<button type="button" id="pormes">${t.pormes}</button>
</div>
<div class="nav-mes"><button type="button" id="antes" aria-label="${t.antes}">‹</button><span id="nombre-mes"></span><button type="button" id="despues" aria-label="${t.despues}">›</button></div>
<div class="rejilla" id="rejilla"></div>
<p class="clave"><i></i>${t.claveOjo}<i class="vale"></i>${t.vale}</p>
<h2 id="que-mostramos"></h2>
<p id="vacio" hidden>${t.vacio}</p>
</div>
<div id="eventos">
${meses}
</div>
<section id="temporadas">
<h2>${t.temporadas}</h2>
${temporadas.map(ficha).join('\n')}
</section>
</div>`;

  const jsonld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Article', '@id': `${url}#guia`, mainEntityOfPage: url, headline: meta.titulo, description: meta.descripcion, inLanguage: lang, dateModified: meta.fecha, author: { '@type': 'Organization', name: 'Xolotli', url: `${DOMINIO}/` } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Xolotli', item: `${DOMINIO}${lang === 'es' ? '/' : `/${lang}/`}` }, { '@type': 'ListItem', position: 2, name: meta.h1, item: url }] },
    ],
  }).replace(/</g, '\\u003c');

  const html = plantilla({ lang, titulo: meta.titulo, descripcion: meta.descripcion, url, hreflang, portada: '', jsonld, selector, cuerpo, pie: t.pie, guion: '/calendario.js' });
  return { html, url, ruta: direccionCalendario(meta, lang).replace(/^\/|\/$/g, ''), h1: meta.h1 };
}
