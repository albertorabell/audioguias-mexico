import React, { useEffect, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { SiteSummary } from '../types';
import { useLanguage } from '../utils/LanguageContext';
import { localizeSite } from '../i18n/content';
import { aliadoTexts } from '../i18n/aliado';
import { isFreeAccess } from '../utils/license';
import { aliadoGuardado, bienvenidaCerrada, cerrarBienvenida, EVENTO_ALIADO, sitiosDelAliado } from '../utils/aliado';

interface Props {
  /** Sitios visibles en la portada (para recomendar solo los que existen) */
  sites: SiteSummary[];
  onSelectSite: (site: SiteSummary) => void;
}

/**
 * Bienvenida de un hotel, Airbnb o tour cuyo enlace o QR (xolotli.com/h/<slug>) abrió la persona:
 * su nombre y logo, su saludo, el descuento de huésped (o el aviso de que hoy todo es gratis) y sus sitios recomendados.
 * Se queda mientras el aliado siga guardado (30 días) y hasta que la persona la cierre.
 */
export const AliadoBienvenida: React.FC<Props> = ({ sites, onSelectSite }) => {
  const { currentLanguage } = useLanguage();
  const t = aliadoTexts(currentLanguage);
  const [aliado, setAliado] = useState(() => aliadoGuardado());
  const [cerrada, setCerrada] = useState(() => (aliado ? bienvenidaCerrada(aliado.slug) : false));
  const [logoRoto, setLogoRoto] = useState(false);

  // El aliado llega del servidor unos instantes después de abrir el enlace
  useEffect(() => {
    const leer = () => {
      const a = aliadoGuardado();
      setAliado(a);
      setCerrada(a ? bienvenidaCerrada(a.slug) : false);
      setLogoRoto(false);
    };
    window.addEventListener(EVENTO_ALIADO, leer);
    return () => window.removeEventListener(EVENTO_ALIADO, leer);
  }, []);

  if (!aliado || cerrada) return null;

  const saludo = currentLanguage === 'es' ? aliado.saludo || t.saludo(aliado.nombre) : aliado.saludo_en || t.saludo(aliado.nombre);
  const recomendados = sitiosDelAliado(aliado, sites.map((s) => s.id))
    .map((id: string) => sites.find((s) => s.id.toUpperCase() === id))
    .filter((s: SiteSummary | undefined): s is SiteSummary => !!s);
  const oferta = isFreeAccess() ? t.gratis : aliado.percentOff > 0 ? t.descuento(aliado.percentOff) : '';

  return (
    <section aria-label={t.recomendado(aliado.nombre)} className="mt-5 relative rounded-[16px] border border-jade/30 bg-jade/10 px-4 py-3.5">
      <button
        type="button"
        onClick={() => {
          cerrarBienvenida(aliado.slug);
          setCerrada(true);
        }}
        aria-label={t.cerrar}
        className="absolute top-1.5 right-1.5 w-9 h-9 flex items-center justify-center rounded-full text-ink-3 active:bg-jade/15"
      >
        <X className="w-4 h-4" strokeWidth={2} />
      </button>
      <div className="flex items-center gap-3 pr-8">
        {aliado.logo && !logoRoto && (
          <img
            src={aliado.logo}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setLogoRoto(true)}
            className="h-10 w-auto max-w-[7rem] object-contain rounded-md bg-white p-1"
            draggable={false}
          />
        )}
        <p className="text-cap font-semibold text-jade-ink">{t.recomendado(aliado.nombre)}</p>
      </div>
      <p className="mt-2 text-[0.9375rem] leading-snug text-ink">{saludo}</p>
      {oferta && <p className="mt-2 text-ui font-semibold text-jade-ink">{oferta}</p>}
      {recomendados.length > 0 && (
        <div className="mt-3">
          <p className="text-cap font-semibold text-ink-2">{t.empezar}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {recomendados.map((s: SiteSummary) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onSelectSite(s)}
                  className="flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[0.8125rem] font-semibold text-ink active:scale-[0.98] transition-transform"
                >
                  <MapPin className="w-3 h-3 shrink-0" strokeWidth={2} />
                  {localizeSite(s, currentLanguage).name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default AliadoBienvenida;
