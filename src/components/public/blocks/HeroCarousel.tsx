'use client';

import { useEffect, useState } from 'react';
import type { HeroImage } from '../../../config/landing';

const INTERVAL_MS = 5000;

/**
 * Carrusel de la portada (FLOWS.md §90 Etapa 4): la misma tarjeta de vidrio de la foto del hero, con las imágenes
 * cargadas en la pestaña Portada del ABM. Fundido cada 5 s; se pausa con el mouse encima, con foco de teclado
 * adentro o con la pestaña oculta. Con "reducir movimiento" no rota sola: solo con los puntos. Una sola imagen =
 * sin puntos ni rotación. En el celular va debajo del texto, 4:3 y sin flotar; desde desktop, 4:5 y flotando.
 *
 * Las URLs vienen de la API (bucket público o firmadas) y su dominio cambia por ambiente: `<img>`, no next/image.
 */
export default function HeroCarousel({ images }: { images: HeroImage[] }) {
  const [current, setCurrent] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const rotates = images.length > 1;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReducedMotion(media.matches);
    const onVisibility = () => setHidden(document.visibilityState === 'hidden');
    onMotion();
    onVisibility();
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      media.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const paused = !rotates || hovered || focused || hidden || reducedMotion;
  useEffect(() => {
    if (paused) return;
    // Se reprograma con cada cambio de imagen: saltar con un punto reinicia los 5 s.
    const timer = window.setTimeout(() => setCurrent((i) => (i + 1) % images.length), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [paused, current, images.length]);

  return (
    <div
      className="float-slow-lg"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Imágenes destacadas"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div className="rounded-3xl border border-pub-line bg-white/60 p-3 shadow-[0_30px_80px_-30px_rgba(11,37,69,0.35)] backdrop-blur">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-pub-line/40 lg:aspect-[4/5]">
          {images.map((image, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={image.url}
              src={image.url}
              alt={image.alt}
              aria-hidden={i !== current}
              // La primera es la imagen principal de la página; las demás no hace falta bajarlas de entrada
              fetchPriority={i === 0 ? 'high' : undefined}
              loading={i === 0 ? 'eager' : 'lazy'}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
                i === current ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}

          {rotates && (
            <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">
              {images.map((image, i) => (
                <button
                  key={image.url}
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={`Ver imagen ${i + 1} de ${images.length}`}
                  aria-current={i === current}
                  // El área clickeable es más grande que el punto, para el dedo
                  className="group grid h-6 place-items-center px-0.5"
                >
                  <span
                    className={`block h-2 rounded-full bg-white shadow transition-all ${
                      i === current ? 'w-6 opacity-100' : 'w-2 opacity-60 group-hover:opacity-90'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
