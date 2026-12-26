import React, { useState } from 'react';
import { useLanguage } from '../utils/LanguageContext';
import { operadorTexts } from '../i18n/operador';

export interface Operador {
  slug: string;
  nombre: string;
  sitio: string;
  muestra: boolean;
  logo: string;
  ancho: number;
  alto: number;
  fondo: string;
}

/** Superficie del logo en pantalla: uno alargado y uno redondo se ven del mismo peso. */
const AREA = 13500;

/** Franja con el logo de la empresa que da la guía, arriba de la foto del sitio. Sin logo (o si no carga) va su nombre. */
export const FranjaOperador: React.FC<{ operador: Operador }> = ({ operador: o }) => {
  const t = operadorTexts(useLanguage().currentLanguage);
  const [roto, setRoto] = useState(false);
  // Un nombre corto no se parte entre dos líneas («We Fly»)
  const nombre = o.nombre.length <= 20 ? o.nombre.replace(/ /g, '\u00a0') : o.nombre;
  const razon = o.logo ? o.ancho / o.alto : 1;
  const alto = Math.min(108, Math.sqrt(AREA / razon));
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
      <p className="px-5 py-2.5 text-cap text-ink-2 bg-raised text-center text-pretty">{o.muestra ? t.muestra(nombre) : t.cortesia(nombre)}</p>
    </section>
  );
};
