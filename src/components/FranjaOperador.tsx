import React, { useState } from 'react';
import { useLanguage } from '../utils/LanguageContext';
import { operadorTexts } from '../i18n/operador';
import { PASS_DAYS } from '../config/pass';

export interface Operador {
  slug: string;
  nombre: string;
  sitio: string;
  muestra: boolean;
  logo: string;
  ancho: number;
  alto: number;
  fondo: string;
  /** Código de pases que trae su enlace. Vacío si solo es la página de muestra. */
  codigo: string;
}

/** Cómo va el pase de regalo: por activar, activándose, activado o con un aviso de por qué no se pudo. */
export type EstadoRegalo = { paso: 'listo' | 'activando' | 'activado' } | { paso: 'error'; error: string };

/** Superficie del logo en pantalla: uno alargado y uno redondo se ven del mismo peso. */
const AREA = 13500;

/**
 * Franja con el logo de la empresa que da la guía, arriba de la foto del sitio. Sin logo (o si no carga) va su nombre.
 * Si su enlace trae pases y este teléfono todavía no tiene uno, abajo sale el botón para activarlo.
 */
export const FranjaOperador: React.FC<{ operador: Operador; regalo?: EstadoRegalo | null; onActivar?: () => void }> = ({ operador: o, regalo, onActivar }) => {
  const { currentLanguage, strings } = useLanguage();
  const t = operadorTexts(currentLanguage);
  const [roto, setRoto] = useState(false);
  // Un nombre corto no se parte entre dos líneas («We Fly»)
  const nombre = o.nombre.length <= 20 ? o.nombre.replace(/ /g, '\u00a0') : o.nombre;
  const razon = o.logo ? o.ancho / o.alto : 1;
  const alto = Math.min(108, Math.sqrt(AREA / razon));
  const errores = strings.paywall.errors as Record<string, string>;
  const aviso = regalo?.paso !== 'error' ? '' : regalo.error === 'code_exhausted' ? t.agotado(nombre) : regalo.error === 'code_expired' ? t.vencido(nombre) : errores[regalo.error] || errores.network;
  const sinRemedio = regalo?.paso === 'error' && (regalo.error === 'code_exhausted' || regalo.error === 'code_expired');
  return (
    <section id="franja-operador" aria-label={t.cortesia(o.nombre)}>
      <div className="px-5 py-4 min-h-[5.5rem] grid place-items-center" style={{ backgroundColor: o.fondo }}>
        {o.logo && !roto ? (
          <img
            src={o.logo}
            alt={o.nombre}
            width={o.ancho}
            height={o.alto}
            onError={() => setRoto(true)}
            className="block max-w-full object-contain rounded-[6px]"
            style={{ width: Math.round(alto * razon), height: 'auto' }}
          />
        ) : (
          <p className="font-serif text-[1.75rem] leading-tight font-medium text-center text-balance text-[#1a1a1a]">{o.nombre}</p>
        )}
      </div>
      {regalo ? (
        <div id="regalo-operador" className="px-5 py-4 bg-raised text-center">
          {regalo.paso === 'activado' ? (
            <p role="status" className="text-ui font-semibold text-ink text-pretty">{t.activado(PASS_DAYS)}</p>
          ) : (
            <>
              <p className="font-serif text-h3 leading-tight font-medium text-ink text-balance">{t.regalo(nombre)}</p>
              {!sinRemedio && <p className="mt-1.5 text-cap text-ink-2 text-pretty">{t.regaloTexto(PASS_DAYS)}</p>}
              {aviso && <p role="alert" className="mt-2 text-ui font-semibold text-tezontle text-pretty">{aviso}</p>}
              {!sinRemedio && (
                <button type="button" id="btn-activar-regalo" disabled={regalo.paso === 'activando'} onClick={onActivar} className="btn-primary w-full mt-3">
                  {regalo.paso === 'activando' ? t.activando : t.activar}
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <p className="px-5 py-2.5 text-cap text-ink-2 bg-raised text-center text-pretty">{o.muestra && !o.codigo ? t.muestra(nombre) : t.cortesia(nombre)}</p>
      )}
    </section>
  );
};
