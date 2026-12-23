import React, { useEffect, useMemo, useState } from 'react';
import { Clock, MapPin, Navigation, Copy, MessageCircle, ExternalLink, ChevronDown, Ticket, Hourglass, CreditCard, Briefcase, Sun, BookOpen, ChevronRight } from 'lucide-react';
import type { SiteVisit, VisitPlanB } from '../types';
import type { SupportedLanguage } from '../i18n/languages';
import { visitaText } from '../i18n/visita';
import { estadoHoy, enlacesLlevame, enlaceWhatsapp, relojLocal, diasDesde, TZ_DEFECTO } from '../utils/visita';
import { rutaDe, DOMINIO } from '../utils/rutas';
import guiasPortada from '../config/guias-portada.json';

interface GuiaDestino { carpeta: string; color: string; titulo: Record<string, string>; url: Record<string, string> }

/** Guía práctica del destino: la guía de src/config/guias-portada.json cuya carpeta se llama igual que la región del sitio (cdmx…). */
export const guiaPracticaDe = (region?: string): GuiaDestino | null =>
  (region && ((guiasPortada as unknown as Record<string, GuiaDestino[]>)[region] || []).find((g) => g.carpeta === region)) || null;
const enIdioma = (m: Record<string, string>, l: string) => m[l] || m.en || m.es;

const DIAS_ORDEN = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'] as const;

/** Texto traducido de un campo de la ficha (nombre_en, nota_fr…); si falta, el español. */
const t = (o: Record<string, unknown>, base: string, lang: SupportedLanguage): string => {
  const v = lang !== 'es' ? o[`${base}_${lang}`] : undefined;
  const es = o[base];
  return String(typeof v === 'string' && v ? v : typeof es === 'string' ? es : '');
};

const hm = (mins: number) => (mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}` : `${mins} min`);
const capital = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s);

interface Props {
  visit: SiteVisit;
  siteId: string;
  siteName: string;
  lang: SupportedLanguage;
  /** Región del sitio (cdmx, morelos…): si tiene guía práctica, se enlaza al final. */
  region?: string;
}

/** «Prepara tu visita»: abierto hoy, tiempo, horarios y entradas, Llévame, WhatsApp y Plan B. Todo viene de la ficha del Sheet. */
export const PrepareVisit: React.FC<Props> = ({ visit, siteId, siteName, lang, region }) => {
  const x = visitaText(lang);
  const tz = visit.tz || TZ_DEFECTO;
  const [ahora, setAhora] = useState(() => new Date());
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const dayName = useMemo(() => {
    const f = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' });
    // 1 de enero de 2024 fue lunes
    return (d: (typeof DIAS_ORDEN)[number]) => capital(f.format(new Date(Date.UTC(2024, 0, 1 + DIAS_ORDEN.indexOf(d)))));
  }, [lang]);
  const lower = (s: string) => s.toLocaleLowerCase(lang);

  const estado: ReturnType<typeof estadoHoy> = visit.hours ? estadoHoy(visit.hours, ahora, tz) : { estado: 'sin_datos' };
  const etiqueta = (() => {
    switch (estado.estado) {
      case 'abierto': return x.openUntil(estado.cierra!);
      case 'por_cerrar': return x.closingSoon(estado.cierra!);
      case 'abre_mas_tarde': return x.opensLater(estado.abre!);
      case 'cerrado_ahora': return x.closedNow;
      case 'cerrado_hoy': return x.closedToday;
      default: return '';
    }
  })();
  const siguiente = (estado.estado === 'cerrado_hoy' || estado.estado === 'cerrado_ahora') && estado.siguienteDia
    ? x.opensNext(lower(dayName(estado.siguienteDia as (typeof DIAS_ORDEN)[number])), estado.siguienteAbre!)
    : '';
  const abierto = estado.estado === 'abierto' || estado.estado === 'por_cerrar';
  const hoy = relojLocal(ahora, tz).dia;

  const llevame = enlacesLlevame({ lat: visit.lat, lng: visit.lng, nombre: siteName, direccion: visit.address });
  const compartir = enlaceWhatsapp(x.shareText(siteName), `${DOMINIO}${rutaDe(siteId)}`);
  const copiar = async () => {
    if (!llevame.direccion) return;
    try {
      await navigator.clipboard.writeText(llevame.direccion);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch { /* sin portapapeles */ }
  };

  const guia = guiaPracticaDe(region);

  const meses = visit.verified_on ? new Date(`${visit.verified_on}T12:00:00Z`) : null;
  const mes = meses ? new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(meses) : '';
  const viejo = visit.verified_on ? (diasDesde(visit.verified_on, ahora) ?? 0) > 90 : false;

  const hechos: { Icon: React.ElementType; label: string; value: string }[] = [];
  if (visit.duration) hechos.push({ Icon: Hourglass, label: x.timeLabel, value: `${hm(visit.duration.min)} – ${hm(visit.duration.max)}` });
  if (visit.best_time) hechos.push({ Icon: Sun, label: x.bestLabel, value: x.best[visit.best_time] });
  if (visit.card) hechos.push({ Icon: CreditCard, label: x.cardLabel, value: x.card[visit.card] });
  if (visit.cloakroom) hechos.push({ Icon: Briefcase, label: x.cloakLabel, value: x.cloak[visit.cloakroom] });

  const boton = 'min-h-11 px-4 rounded-full border border-line bg-surface inline-flex items-center gap-2 text-ui font-semibold text-ink cursor-pointer active:bg-raised';
  const resumen = 'flex items-center gap-3.5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden';

  return (
    <div id="prepare-visit" className="space-y-5">
      {etiqueta && (
        <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
          <p className="flex items-center gap-2.5 text-[1.0625rem] font-bold leading-snug text-ink">
            <Clock className={`w-5 h-5 shrink-0 ${abierto ? 'text-jade-ink' : 'text-ink-3'}`} strokeWidth={1.9} aria-hidden="true" />
            <span>{etiqueta}</span>
          </p>
          {siguiente && <p className="mt-1 pl-[1.875rem] text-[0.9375rem] text-ink-2">{siguiente}</p>}
          {abierto && estado.ultimo && <p className="mt-1 pl-[1.875rem] text-[0.9375rem] text-ink-2">{x.lastEntry(estado.ultimo)}</p>}
        </div>
      )}

      {hechos.length > 0 && (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          {hechos.map(({ Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <Icon className="w-5 h-5 mt-0.5 text-jade-ink shrink-0" strokeWidth={1.9} aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-[0.8125rem] text-ink-3">{label}</dt>
                <dd className="text-[1rem] font-semibold text-ink">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}

      {(llevame.maps || compartir) && (
        <div>
          <div className="flex flex-wrap gap-2.5">
            {llevame.maps && (
              <a href={llevame.maps} target="_blank" rel="noopener noreferrer" className={boton}>
                <Navigation className="w-4 h-4" aria-hidden="true" />
                {x.takeMe} · Google Maps
              </a>
            )}
            {llevame.uber && (
              <a href={llevame.uber} target="_blank" rel="noopener noreferrer" className={boton}>
                <MapPin className="w-4 h-4" aria-hidden="true" />
                Uber
              </a>
            )}
            {llevame.direccion && (
              <button type="button" onClick={copiar} className={boton}>
                <Copy className="w-4 h-4" aria-hidden="true" />
                {copiado ? x.copied : x.copy}
              </button>
            )}
            {compartir && (
              <a href={compartir} target="_blank" rel="noopener noreferrer" className={boton}>
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                {x.whatsapp}
              </a>
            )}
          </div>
          {llevame.direccion && <p className="mt-2 text-[0.8125rem] text-ink-3">{llevame.direccion} · {x.didiHint}</p>}
        </div>
      )}

      {(visit.hours || (visit.prices && visit.prices.length > 0)) && (
        <div className="border-t border-line">
          {visit.hours && (
            <details className="border-b border-line group">
              <summary className={resumen}>
                <Clock className="w-5 h-5 text-jade-ink shrink-0" strokeWidth={1.9} aria-hidden="true" />
                <span className="min-w-0 flex-1 text-[1.0625rem] font-bold text-ink">{x.hours}</span>
                <ChevronDown className="w-5 h-5 text-ink-3 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <ul className="pl-[2.125rem] pb-4 space-y-1.5 text-[1rem] text-ink-2">
                {DIAS_ORDEN.map((d) => {
                  const h = visit.hours![d];
                  const nota = h ? t(h as Record<string, unknown>, 'nota', lang) : '';
                  return (
                    <li key={d} className={`flex flex-wrap justify-between gap-x-4 ${d === hoy ? 'font-bold text-ink' : ''}`}>
                      <span>{dayName(d)}</span>
                      <span>{h ? `${h.open} – ${h.close}` : x.closedDay}</span>
                      {nota && <span className="w-full text-[0.875rem] font-normal text-ink-3">{nota}</span>}
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
          {visit.prices && visit.prices.length > 0 && (
            <details className="border-b border-line group">
              <summary className={resumen}>
                <Ticket className="w-5 h-5 text-jade-ink shrink-0" strokeWidth={1.9} aria-hidden="true" />
                <span className="min-w-0 flex-1 text-[1.0625rem] font-bold text-ink">{x.prices}</span>
                <ChevronDown className="w-5 h-5 text-ink-3 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pl-[2.125rem] pb-4 space-y-2 text-[1rem] text-ink-2">
                <ul className="space-y-1.5">
                  {visit.prices.map((p) => {
                    const nota = t(p as unknown as Record<string, unknown>, 'nota', lang);
                    return (
                      <li key={p.kind} className="flex flex-wrap justify-between gap-x-4">
                        <span>{x.kinds[p.kind]}</span>
                        <span className="font-semibold text-ink">{p.mxn > 0 ? `$${p.mxn} MXN` : x.free}</span>
                        {nota && <span className="w-full text-[0.875rem] text-ink-3">{nota}</span>}
                      </li>
                    );
                  })}
                </ul>
                {[...new Set(visit.prices.map((p) => p.free_sunday).filter(Boolean))].map((q) => (
                  <p key={q} className="text-[0.9375rem]">{x.freeSunday[q!]}</p>
                ))}
                {visit.buy_url && (
                  <a href={visit.buy_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 min-h-10 text-ui font-semibold text-jade-ink">
                    {x.buy}
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </details>
          )}
        </div>
      )}

      {visit.plan_b && visit.plan_b.length > 0 && (
        <div>
          <h3 className="font-serif text-[1.25rem] font-medium leading-tight">{x.planB}</h3>
          <p className="text-[0.9375rem] text-ink-3">{x.planBSub}</p>
          <ul className="mt-3 space-y-2.5">
            {visit.plan_b.map((p: VisitPlanB, i) => {
              const rec = p as unknown as Record<string, unknown>;
              const nombre = t(rec, 'nombre', lang);
              const nota = t(rec, 'nota', lang);
              const audio = p.kind === 'audioguia' && p.site_id;
              const enlace = audio
                ? rutaDe(p.site_id)
                : enlacesLlevame({ lat: p.lat, lng: p.lng, nombre }).maps;
              const cuerpo = (
                <>
                  <span className="block text-[1.0625rem] font-bold text-ink">{nombre}</span>
                  <span className="block text-[0.8125rem] font-semibold text-jade-ink">{audio ? x.planBAudio : x.planBPlace}</span>
                  {nota && <span className="block mt-0.5 text-[0.9375rem] text-ink-2">{nota}</span>}
                </>
              );
              return (
                <li key={`${p.kind}-${i}`} className="rounded-2xl border border-line bg-surface">
                  {enlace ? (
                    <a href={enlace} {...(audio ? {} : { target: '_blank', rel: 'noopener noreferrer' })} className="block px-4 py-3.5 active:bg-raised rounded-2xl">{cuerpo}</a>
                  ) : (
                    <div className="px-4 py-3.5">{cuerpo}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {guia && (
        <a
          href={enIdioma(guia.url, lang)}
          data-testid="prepare-guide-link"
          className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface px-4 py-3.5 active:bg-raised"
          style={{ borderLeft: `4px solid ${guia.color}` }}
        >
          <BookOpen className="w-5 h-5 shrink-0" style={{ color: guia.color }} strokeWidth={1.9} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-[0.8125rem] font-semibold text-ink-3">{x.guideTitle}</span>
            <span className="block text-[1.0625rem] font-bold text-ink">{enIdioma(guia.titulo, lang)}</span>
            <span className="block text-[0.9375rem] text-ink-2">{x.guideSub}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-ink-3 shrink-0" aria-hidden="true" />
        </a>
      )}

      <p className="text-[0.8125rem] leading-snug text-ink-3">
        {mes && <span>{x.verified(mes)}. </span>}
        {viejo && <span className="font-semibold">{x.stale} </span>}
        {x.confirm}
      </p>
    </div>
  );
};
