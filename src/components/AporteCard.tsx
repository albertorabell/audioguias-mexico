import React, { useEffect, useRef, useState } from 'react';
import { HandCoins } from 'lucide-react';
import { useLanguage } from '../utils/LanguageContext';
import { aporteTexts } from '../i18n/aporte';
import { aliadoGuardado } from '../utils/aliado';
import { getAnalyticsSite, track } from '../utils/analytics';
import { fetchAportes, iniciarAporte, MontosAporte } from '../utils/payments';
import { hasActivePass, isFreeAccess, isFreeSite } from '../utils/license';
import { tocaAporte } from '../utils/aporteReglas';
import { paradasOidas } from './ReviewCard';

const KEY = 'xolo_aporte_visto';

function vistos(): string[] {
  try {
    return (localStorage.getItem(KEY) || '').split(',').filter(Boolean);
  } catch {
    return [];
  }
}

function marcarVisto(site: string): void {
  try {
    const v = vistos();
    if (!v.includes(site)) localStorage.setItem(KEY, [...v, site].join(','));
  } catch {
    /* sin almacenamiento: puede volver a salir, no pasa nada */
  }
}

/**
 * «Paga lo que valió»: tres montos voluntarios al terminar una ruta o después de 8 paradas. No abre ni cierra nada.
 * Solo sale si el servidor lo tiene encendido (APORTES en pagos/wrangler.toml); sin internet o apagado, no aparece.
 */
export const AporteCard: React.FC<{ finDeRuta?: boolean }> = ({ finDeRuta = false }) => {
  const { currentLanguage } = useLanguage();
  const x = aporteTexts(currentLanguage);
  const site = getAnalyticsSite() || '';
  const [montos, setMontos] = useState<MontosAporte | null>(null);
  const [cerrada, setCerrada] = useState(false);
  const [estado, setEstado] = useState<'listo' | 'abriendo' | 'fallo'>('listo');
  const contada = useRef(false);

  useEffect(() => {
    let vivo = true;
    void fetchAportes().then((m) => { if (vivo) setMontos(m); });
    return () => { vivo = false; };
  }, []);

  const visible = !cerrada && tocaAporte({ encendido: !!montos, sitio: site, vistos: vistos(), aliado: !!aliadoGuardado(), finDeRuta, oidas: paradasOidas(site), dePago: !isFreeAccess() && !isFreeSite(site), conPase: !!site && hasActivePass(site) });
  useEffect(() => {
    if (!visible || contada.current) return;
    contada.current = true;
    track('aporte_ver', { k: finDeRuta ? 'fin' : 'media' });
  }, [visible, finDeRuta]);
  if (!visible || !montos) return null;

  const moneda: 'mxn' | 'usd' = currentLanguage === 'es' ? 'mxn' : 'usd';
  const pagar = async (monto: number) => {
    if (estado === 'abriendo') return;
    setEstado('abriendo');
    track('aporte_ir', { k: `${moneda}${monto}` });
    const r = await iniciarAporte(site, monto, moneda, currentLanguage);
    if (r.ok) window.location.assign(r.data.url);
    else setEstado('fallo');
  };

  return (
    <section id="aporte-card" aria-labelledby="aporte-titulo" className="mt-6 rounded-2xl border border-line bg-surface p-4">
      <h2 id="aporte-titulo" className="flex items-center gap-2.5 font-serif text-h3 font-medium">
        <HandCoins className="w-5 h-5 shrink-0 text-jade-ink" strokeWidth={1.9} aria-hidden="true" />
        {x.titulo}
      </h2>
      <p className="mt-1.5 text-ui leading-relaxed text-ink-2">{x.texto}</p>
      <div className="mt-3.5 grid grid-cols-3 gap-2">
        {montos[moneda].map((m) => (
          <button key={m} type="button" onClick={() => void pagar(m)} disabled={estado === 'abriendo'} className="btn-secondary h-12 px-2 tabular-nums">
            {moneda === 'usd' ? `US$${m}` : `$${m} MXN`}
          </button>
        ))}
      </div>
      <p role="status" className="text-ui text-ink-2">{estado === 'abriendo' ? x.abriendo : estado === 'fallo' ? x.fallo : ''}</p>
      <button type="button" onClick={() => { marcarVisto(site); setCerrada(true); }} className="mt-1 h-11 w-full text-ui font-semibold text-ink-3 cursor-pointer rounded-full active:bg-raised">
        {x.ahoraNo}
      </button>
    </section>
  );
};

/** Después de pagar en un sitio ya no se vuelve a ofrecer ahí. */
export const marcarAportado = marcarVisto;
