import React, { useEffect, useMemo } from 'react';
import { MapPin, Play, BookOpen, Headphones } from 'lucide-react';
import { SiteSummary, PieceData } from '../types';
import { useLanguage } from '../utils/LanguageContext';
import { localizeSite } from '../i18n/content';
import { portadaTexts } from '../i18n/portada';
import { PASS_DAYS, PASS_MAX_DEVICES } from '../config/pass';
import { formatPrice } from '../utils/price';
import { isFreeAccess, cobroParcial, comboEnVenta } from '../utils/license';
import { InstallCard } from './InstallHelp';
import { FooterLinks } from './FooterLinks';
import { MuestraBoton } from './MuestraBoton';
import { LanguageMenu, ThemeButton } from './ui/HeaderControls';
import { TextSizeControl } from './ui/TextSizeControl';
import { PieceImage } from './PieceImage';
import { getAssetUrl } from '../utils/urlHelper';
import guiasPortada from '../config/guias-portada.json';

interface GuiaPortada {
  carpeta: string;
  color: string;
  titulo: Record<string, string>;
  detalle: Record<string, string>;
  url: Record<string, string>;
}

/** Guías de lectura por región (src/config/guias-portada.json). Un idioma sin versión usa la inglesa. */
const guiasDe = (region: string): GuiaPortada[] => ((guiasPortada as unknown as Record<string, GuiaPortada[]>)[region] || []);
const enIdioma = (m: Record<string, string>, l: string) => m[l] || m.en || m.es;

interface HomeProps {
  sites: SiteSummary[];
  onSelectSite: (site: SiteSummary) => void;
  /** Se tocó un paquete: abre el primer sitio que incluye (y, si hay cobro, su compra con ese paquete al frente). */
  onSelectCombo?: (comboId: string, sitios: string[] | 'todos') => void;
  /** Abre una parada concreta de un sitio (la tarjeta «De camino a Teotihuacán» va directo a su audio) */
  onSelectPiece?: (site: SiteSummary, pieceId: string) => void;
  isLoading?: boolean;
  /** Cifras del museo abierto (salas, obras, obras gratis). */
  stats?: { rooms: number; works: number; free: number };
  /** Pieza cuya foto ilustra la tarjeta del museo. */
  coverPiece?: PieceData | null;
}

interface ComboPrecio {
  nombre: Record<string, string>;
  sitios: string[] | 'todos';
  mxn?: number;
  usd?: number | null;
}

/** Orden de las regiones en la portada; una región que no esté aquí va después, por orden de aparición. */
const ORDEN_REGIONES = ['cdmx', 'edomex', 'morelos', 'yucatan', 'quintana_roo'];

/**
 * Portada: promesa, muestra de 30 s, datos clave, sitios por región (una tarjeta por fila, con su precio),
 * pases combinados y «cómo funciona» una sola vez.
 */
export const Home: React.FC<HomeProps> = ({ sites, onSelectSite, onSelectCombo, onSelectPiece, isLoading = false, stats, coverPiece }) => {
  const { currentLanguage, strings } = useLanguage();
  const t = portadaTexts(currentLanguage);
  const u = strings.ui.home;
  const locale = currentLanguage === 'es' ? 'es-MX' : currentLanguage;
  // Acceso gratis por ahora: el precio habitual se ve tachado, con la etiqueta «Gratis hoy», y un solo aviso arriba
  const gratis = isFreeAccess();

  // Los sitios en revisión (status "preview") solo se ven abriendo la app con ?preview al final de la dirección
  const verPrevia = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('preview');
  const active = sites.filter((s) => s.status === 'active' || !s.status || (verPrevia && s.status === 'preview'));

  // Pases combinados: la tabla pública de precios (la misma que usa el servidor de cobro)
  const [combos, setCombos] = React.useState<Array<{ id: string; nombre: string; n: number | 'todos'; sitios: string[] | 'todos'; precio: string }>>([]);
  useEffect(() => {
    let vivo = true;
    fetch(getAssetUrl('data/precios.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo || !d?.combos) return;
        const lista = Object.entries(d.combos as Record<string, ComboPrecio>).flatMap(([id, c]) => {
          const usd = currentLanguage !== 'es' && c.usd ? c.usd : null;
          const monto = usd ?? c.mxn;
          if (!monto) return [];
          return [{ id, nombre: c.nombre?.[currentLanguage] || c.nombre?.es || id, n: c.sitios === 'todos' ? ('todos' as const) : c.sitios.length, sitios: c.sitios === 'todos' ? ('todos' as const) : c.sitios.map((x) => String(x).toLowerCase()), precio: formatPrice(monto, usd ? 'USD' : 'MXN', locale) }];
        });
        setCombos(lista);
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [currentLanguage, locale]);

  // Con todo gratis se siguen enseñando (con el precio tachado); con cobro solo en algunos sitios, los que se pueden comprar
  const combosEnVenta = combos.filter((c) => gratis || comboEnVenta(c.sitios));

  // Precio de un sitio en la moneda del idioma (pesos en español; dólares en los demás si el sitio los tiene)
  const precioDe = (s: SiteSummary): string => {
    if (s.access === 'free') return '';
    const usd = currentLanguage !== 'es' ? s.pass_price_usd : undefined;
    if (usd) return formatPrice(usd, 'USD', locale);
    return s.pass_price_mxn ? formatPrice(s.pass_price_mxn, 'MXN', locale) : '';
  };

  // El audio de regalo para el camino a Teotihuacán va arriba de la lista de sitios, donde se ve primero
  const mnaSite = active.find((x) => x.id === 'MNA');
  const teo = active.find((x) => x.id === 'TEOTIHUACAN');

  const datos = useMemo(() => {
    const paradas = active.reduce((n, s) => n + (s.id === 'MNA' ? stats?.works || s.highlights_count || 0 : s.highlights_count || 0), 0);
    const precios = active
      .filter((s) => s.access !== 'free')
      .map((s) => (currentLanguage !== 'es' && s.pass_price_usd ? { v: s.pass_price_usd, c: 'USD' } : s.pass_price_mxn ? { v: s.pass_price_mxn, c: 'MXN' } : null))
      .filter((x): x is { v: number; c: string } => !!x);
    // «Desde» solo compara precios de la misma moneda
    const moneda = precios[0]?.c;
    const minimo = moneda ? Math.min(...precios.filter((p) => p.c === moneda).map((p) => p.v)) : 0;
    return { paradas, desde: minimo ? formatPrice(minimo, moneda!, locale) : '' };
  }, [active, stats, currentLanguage, locale]);

  // Sitios por región, en el orden de CONTROL (sites.json ya viene ordenado)
  const grupos = useMemo(() => {
    const porRegion = new Map<string, SiteSummary[]>();
    for (const s of active) {
      const r = s.region || '';
      porRegion.set(r, [...(porRegion.get(r) || []), s]);
    }
    const claves = [...porRegion.keys()].sort((a, b) => {
      const ia = ORDEN_REGIONES.indexOf(a);
      const ib = ORDEN_REGIONES.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return claves.map((k) => ({ region: k, items: porRegion.get(k)! }));
  }, [active]);

  // El aviso de instalar solo aparece cuando la persona ya escuchó un audio
  const yaEscucho = (() => {
    try {
      return localStorage.getItem('xolo_primer_audio') === '1';
    } catch {
      return false;
    }
  })();

  const franja = [t.paradas(datos.paradas), t.idiomas, t.sinSenal, !gratis && !cobroParcial() && datos.desde ? t.desde(datos.desde) : '', t.telefonos(PASS_MAX_DEVICES)].filter((x) => x && !x.startsWith('0 '));

  return (
    <div className="min-h-dvh bg-bg text-ink pb-12">
      <header className="pt-safe">
        <div className="flex items-center justify-between h-14 pl-5 pr-2">
          <span className="flex items-center gap-2.5">
            <img src={getAssetUrl('icon.svg')} alt="" width={32} height={32} className="w-8 h-8 rounded-lg dark:hidden" draggable={false} />
            <img src={getAssetUrl('icon-oscuro.svg')} alt="" width={32} height={32} className="w-8 h-8 rounded-lg hidden dark:block" draggable={false} />
            <span className="font-serif text-[1.125rem] font-semibold tracking-[-0.01em]">{strings.common.appName}</span>
          </span>
          <div className="flex items-center">
            <LanguageMenu />
            <TextSizeControl />
            <ThemeButton />
          </div>
        </div>
      </header>

      {currentLanguage === 'ja' && (
        <p className="mx-5 mb-3 rounded-lg bg-raised px-3 py-2 text-cap text-ink-3" role="note">
          日本語版は現在、ネイティブによる確認中です。音声はスマートフォンの音声読み上げで再生されます。表現がおかしい箇所は、お知らせください。
        </p>
      )}

      <main className="px-5">
        <section className="-mx-5 relative h-[26rem] overflow-hidden bg-raised">
          <img
            src={getAssetUrl('images/pieces/mna_s06_piedra_sol.webp')}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover"
            draggable={false}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/80" />
          <div className="absolute inset-x-5 bottom-6 text-white">
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-white/85">{t.lema}</p>
            <h1 className="mt-2 font-serif text-[2.25rem] leading-[1.05] font-medium tracking-[-0.02em] text-balance">{t.promesa}</h1>
            <p className="mt-2.5 mb-4 text-[0.9375rem] leading-relaxed text-white/90 max-w-[40ch]">{t.promesaSub}</p>
            <MuestraBoton claro onContinuar={mnaSite && onSelectPiece ? () => onSelectPiece(mnaSite, 'mna_s06_piedra_sol') : undefined} onExplorar={mnaSite ? () => onSelectSite(mnaSite) : undefined} />
          </div>
        </section>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={u.passBadgeTitle(PASS_DAYS, PASS_MAX_DEVICES)}>
          {franja.map((chip) => (
            <li key={chip} className="rounded-full border border-line bg-surface px-2.5 py-1 text-[0.8125rem] leading-tight font-semibold text-ink-2">
              {chip}
            </li>
          ))}
        </ul>

        {grupos.length > 1 && (
          <nav aria-label={t.aDondeVas} className="mt-6">
            <p className="mb-2.5 text-ui font-semibold text-ink-2">{t.aDondeVas}</p>
            <ul className="flex flex-wrap gap-2">
              {grupos.filter((g) => g.region).map((g, i) => (
                <li key={g.region}>
                  <a
                    href={`#region-${g.region}`}
                    className={`inline-flex items-center min-h-11 rounded-full px-4 text-ui font-semibold ${i === 0 ? 'bg-ink text-bg' : 'bg-surface border border-line text-ink'}`}
                  >
                    {t.region[g.region] || g.region}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <section id="sites-grid-section" aria-label={t.sitiosTitulo} className="mt-8">
          {isLoading && <div className="h-80 rounded-[20px] bg-surface animate-pulse" />}
          {gratis && datos.desde && (
            <p className="mb-6 rounded-xl border border-jade/30 bg-jade/10 px-3.5 py-2.5 text-ui font-semibold text-jade-ink">{t.gratisAhora}</p>
          )}
      {teo && (
        <button
          type="button"
          onClick={() => (onSelectPiece ? onSelectPiece(teo, 'teo_de_camino') : onSelectSite(teo))}
          className="relative mb-6 block w-full h-[13rem] overflow-hidden rounded-[20px] text-left text-white active:scale-[0.99] transition-transform"
        >
          {teo.cover_image && (
            <img src={getAssetUrl(`images/pieces/${teo.cover_image}`)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
          )}
          <span className="absolute inset-0 bg-gradient-to-b from-black/0 to-black/80" aria-hidden="true" />
          <span className="relative flex flex-col justify-end h-full p-4">
            <span className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-white/85">{t.caminoEtiqueta}</span>
            <span className="mt-1 font-serif text-[1.5rem] leading-tight font-medium">{t.caminoTitulo}</span>
            <span className="mt-1 text-ui text-white/90">{t.caminoTexto}</span>
          </span>
        </button>
      )}
          {grupos.map((g) => {
            const guias = guiasDe(g.region);
            return (
            <div key={g.region || 'otros'} id={g.region ? `region-${g.region}` : undefined} className="mb-10 scroll-mt-4">
              {g.region && <h2 className="mb-3 font-serif text-[1.75rem] leading-tight font-medium tracking-[-0.01em]">{t.region[g.region] || g.region}</h2>}

              {guias.length > 0 && (
                <>
                  <h3 className="mt-4 mb-2.5 flex items-center gap-2 text-[0.75rem] font-bold uppercase tracking-[0.1em] guia-tinta">
                    <BookOpen className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    {t.guiasTitulo}
                  </h3>
                  <div className={guias.length <= 2 ? 'grid grid-cols-2 gap-2.5' : '-mx-5 px-5 flex gap-2.5 overflow-x-auto snap-x pb-1'}>
                    {guias.map((gu) => (
                      <a
                        key={gu.carpeta}
                        href={enIdioma(gu.url, currentLanguage)}
                        className={`guia-papel relative flex flex-col justify-between gap-2 min-h-[7rem] rounded-[4px_16px_4px_4px] border pl-[1.125rem] pr-3 pt-3 pb-2.5 text-ink shadow-[0_8px_18px_-12px_rgba(80,50,10,0.45)] active:scale-[0.99] transition-transform ${guias.length > 2 ? 'snap-start shrink-0 w-[11rem]' : ''}`}
                      >
                        <span className="absolute left-0 inset-y-0 w-1.5 rounded-l-[4px]" style={{ background: gu.color }} aria-hidden="true" />
                        <span className="guia-esquina absolute right-0 top-0 w-4 h-4 rounded-tr-[16px]" aria-hidden="true" />
                        <span className="flex flex-col gap-1">
                          <span className="text-[0.625rem] font-bold uppercase tracking-[0.12em] guia-tinta">{t.guiaEtiqueta}</span>
                          <span className="font-serif text-[1.125rem] leading-[1.12] font-medium text-balance">{enIdioma(gu.titulo, currentLanguage)}</span>
                        </span>
                        <span className="flex items-center justify-between gap-2 pt-1.5 border-t border-dashed guia-pie text-[0.6875rem] text-ink-2">
                          <span>{enIdioma(gu.detalle, currentLanguage)}</span>
                          <span className="font-bold text-jade-ink">{t.leer} →</span>
                        </span>
                      </a>
                    ))}
                  </div>
                  <h3 className="mt-6 mb-2.5 flex items-center gap-2 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-jade-ink">
                    <Headphones className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    {t.audioTitulo}
                  </h3>
                </>
              )}


              <div className="grid gap-3">
                {g.items.map((rawSite) => {
                  const site = localizeSite(rawSite, currentLanguage);
                  // Las cifras y la foto de portada del MNA vienen de sus datos; los demás sitios usan las de sites.json
                  const isMain = rawSite.id === 'MNA';
                  const statsText = isMain
                    ? stats && stats.works > 0 ? u.venueStats(stats.rooms, stats.works) : ''
                    : rawSite.highlights_count > 0 ? u.siteStats(rawSite.total_stops, rawSite.highlights_count) : '';
                  const precio = precioDe(rawSite);
                  return (
                    <div
                      key={site.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectSite(rawSite)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectSite(rawSite);
                        }
                      }}
                      className="flex rounded-[16px] overflow-hidden bg-surface border border-line cursor-pointer active:scale-[0.99] transition-transform"
                    >
                      <div className="relative w-[34%] max-w-[8.5rem] shrink-0 bg-raised">
                        {isMain && coverPiece && (
                          <PieceImage filename={coverPiece.image_filename} pieceId={coverPiece.piece_id} alt="" thumb className="absolute inset-0 w-full h-full object-cover" />
                        )}
                        {!isMain && rawSite.cover_image && rawSite.cover_piece_id && (
                          <PieceImage filename={rawSite.cover_image} pieceId={rawSite.cover_piece_id} alt="" thumb className="absolute inset-0 w-full h-full object-cover" />
                        )}
                        <span className="absolute left-2 bottom-2 w-7 h-7 rounded-full bg-jade/95 flex items-center justify-center" aria-hidden="true">
                          <Play className="w-3 h-3 text-white fill-white" strokeWidth={2.5} />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 px-3.5 py-3 flex flex-col">
                        <span className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-jade-ink">{t.audioguia}</span>
                        <h3 className="mt-0.5 font-serif text-[1.0625rem] leading-snug font-medium tracking-[-0.01em] text-balance">{site.name}</h3>
                        <p className="mt-0.5 text-cap text-ink-3 flex items-center gap-1 min-w-0">
                          <MapPin className="w-3 h-3 shrink-0" strokeWidth={2} />
                          <span className="truncate">{site.location}</span>
                        </p>
                          <div className="mt-auto pt-2 flex items-end justify-between gap-2">
                            <span className="text-cap text-ink-2 leading-tight">{statsText}</span>
                            {rawSite.access === 'free' && <span data-testid="badge-gratis" className="shrink-0 rounded-full bg-jade/15 border border-jade/30 px-2 py-0.5 text-cap font-bold text-jade-ink">{t.gratisSolo}</span>}
                            {precio && <span className="shrink-0 rounded-full border border-line bg-raised px-2 py-0.5 text-cap font-semibold text-ink">{gratis ? <><s className="font-normal text-ink-3">{precio}</s> <span className="text-jade-ink">{t.gratisHoy}</span></> : precio}</span>}
                          </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })}
        </section>

        {/* Calendario de eventos: guía de todo México; solo existe en español e inglés, los demás idiomas abren la inglesa */}
        <a
          id="enlace-calendario"
          href={currentLanguage === 'es' ? '/guias/calendario-de-eventos-en-mexico/' : '/en/guides/mexico-events-calendar/'}
          className="guia-papel relative mb-8 flex items-center justify-between gap-3 rounded-[4px_16px_4px_4px] border pl-[1.125rem] pr-3 py-3.5 text-ink shadow-[0_8px_18px_-12px_rgba(80,50,10,0.45)] active:scale-[0.99] transition-transform"
        >
          <span className="absolute left-0 inset-y-0 w-1.5 rounded-l-[4px]" style={{ background: '#2f7d6d' }} aria-hidden="true" />
          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-[0.625rem] font-bold uppercase tracking-[0.12em] guia-tinta">{t.guiaEtiqueta}</span>
            <span className="font-serif text-[1.125rem] leading-[1.12] font-medium text-balance">{t.calendarioTitulo}</span>
            <span className="text-[0.75rem] text-ink-2">{t.calendarioTexto}</span>
          </span>
          <span className="shrink-0 font-bold text-jade-ink text-[0.6875rem]">{t.leer} →</span>
        </a>

        {combosEnVenta.length > 0 && (
          <section aria-labelledby="combos-title" className="mt-2">
            <h2 id="combos-title" className="font-serif text-h3 font-medium">{t.combosTitulo}</h2>
            <p className="mt-1 text-ui text-ink-2">{t.combosTexto}</p>
            <ul className="mt-3 border-t border-line">
              {combosEnVenta.map((c) => {
                const contenido = (
                  <>
                    <span className="min-w-0 text-left">
                      <span className="block text-[1rem] font-semibold text-ink">{c.nombre}</span>
                      {c.n !== 'todos' && <span className="block text-cap text-ink-3">{t.combosIncluye(c.n)}</span>}
                      {onSelectCombo && <span className="block text-cap font-semibold text-jade-ink">{t.paqueteVer} →</span>}
                    </span>
                    {gratis ? (
                      <span className="shrink-0 text-right">
                        <s className="block text-cap text-ink-3">{c.precio}</s>
                        <span className="block text-cap font-semibold text-jade-ink">{t.gratisHoy}</span>
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-line bg-raised px-2.5 py-1 text-cap font-semibold text-ink">{c.precio}</span>
                    )}
                  </>
                );
                return (
                  <li key={c.id} className="border-b border-line">
                    {onSelectCombo ? (
                      <button type="button" data-testid="combo-card" id={`btn-combo-${c.id}`} onClick={() => onSelectCombo(c.id, c.sitios)} className="flex w-full min-h-14 items-center justify-between gap-3 py-3 cursor-pointer text-left">
                        {contenido}
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-3 py-3">{contenido}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="mt-12" aria-labelledby="como-title">
          <h2 id="como-title" className="font-serif text-h3 font-medium">{t.comoTitulo}</h2>
          <ol className="mt-4 space-y-4">
            {u.howSteps(0, PASS_DAYS, PASS_MAX_DEVICES).map((paso, i) => (
              <li key={i} className="flex gap-4">
                <span className="font-serif text-[1.375rem] leading-none text-jade-ink w-5 shrink-0 pt-0.5">{i + 1}</span>
                <p className="text-[1rem] leading-relaxed text-ink-2">{paso}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-ui leading-relaxed text-ink-2">{u.passBadgeText}</p>
        </section>

        {yaEscucho && (
          <div className="mt-10">
            <InstallCard />
          </div>
        )}

        <FooterLinks />
      </main>
    </div>
  );
};

export default Home;
