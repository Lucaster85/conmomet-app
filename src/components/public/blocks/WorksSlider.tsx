'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '../icons';
import Reveal from '../Reveal';
import Section from '../Section';

export interface Work {
  id: number;
  title: string;
  description: string;
  image: string;
}

interface WorksSliderProps {
  id: string;
  eyebrow: string;
  title: string;
  /** Lo que se muestra en lugar del carril (spinner o el texto de "vacío"). */
  placeholder?: ReactNode;
  works: Work[];
}

/**
 * "Nuestro trabajo" como carril horizontal en todos los tamaños, sin librería: CSS `scroll-snap` y dos
 * flechas que avanzan de a una tarjeta. En desktop entran 3 y asoma la 4ª; en tablet ~2,3; en celular ~1,2.
 * Si todo entra sin desbordar, no hay flechas ni asomado (mismo criterio que Clientes: nada de controles
 * muertos). Las flechas se deshabilitan en los extremos escuchando el `scroll` del carril.
 */
export default function WorksSlider({ id, eyebrow, title, placeholder, works }: WorksSliderProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const overflows = canPrev || canNext;

  const update = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanPrev(rail.scrollLeft > 4);
    setCanNext(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    update();
    rail.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(rail);
    return () => {
      rail.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, [update, works.length]);

  /** Avanza o retrocede exactamente una tarjeta (su ancho + el gap). */
  const step = (direction: 1 | -1) => {
    const rail = railRef.current;
    const card = rail?.querySelector('li');
    if (!rail || !card) return;
    const gap = parseFloat(getComputedStyle(card.parentElement as Element).columnGap) || 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: reduced ? 'auto' : 'smooth' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    }
  };

  const arrowClass =
    'grid size-11 place-items-center rounded-full border border-pub-line bg-white text-pub-navy transition-colors hover:border-pub-brand hover:text-pub-brand disabled:cursor-default disabled:opacity-40 disabled:hover:border-pub-line disabled:hover:text-pub-navy';

  const actions =
    works.length > 0 && overflows ? (
      <div className="hidden shrink-0 gap-2 sm:flex">
        <button type="button" className={arrowClass} onClick={() => step(-1)} disabled={!canPrev} aria-label="Obra anterior">
          <ChevronLeftIcon width={20} height={20} />
        </button>
        <button type="button" className={arrowClass} onClick={() => step(1)} disabled={!canNext} aria-label="Obra siguiente">
          <ChevronRightIcon width={20} height={20} />
        </button>
      </div>
    ) : null;

  // Ancho de cada tarjeta según cuántas hay: con desborde asoma la siguiente; sin desborde, columnas justas.
  const widthClass = [
    'w-[80%]',
    works.length > 2 ? 'sm:w-[calc((100%-2rem)/2.3)]' : 'sm:w-[calc((100%-1rem)/2)]',
    works.length > 3 ? 'md:w-[calc((100%-4.5rem)/3.3)]' : 'md:w-[calc((100%-3rem)/3)]',
  ].join(' ');

  return (
    <Section id={id} eyebrow={eyebrow} title={title} className="bg-white/50" actions={actions}>
      {works.length === 0 ? (
        placeholder
      ) : (
        <div
          ref={railRef}
          role="region"
          aria-label={title}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="-mx-5 snap-x snap-mandatory scroll-px-5 overflow-x-auto px-5 outline-none focus-visible:ring-2 focus-visible:ring-pub-brand md:mx-0 md:scroll-px-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          // Degradado en el borde derecho mientras haya más tarjetas
          style={
            canNext
              ? {
                  maskImage: 'linear-gradient(to right, black 88%, transparent)',
                  WebkitMaskImage: 'linear-gradient(to right, black 88%, transparent)',
                }
              : undefined
          }
        >
          {/* El padding vertical deja lugar a la elevación y la sombra del hover dentro del carril */}
          <ul className="flex gap-4 pb-8 pt-2 md:gap-6">
            {works.map((work, i) => (
              <Reveal
                as="li"
                key={work.id}
                delay={Math.min(i, 3) * 0.07}
                className={`${widthClass} shrink-0 snap-center overflow-hidden rounded-2xl border border-pub-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-pub-brand hover:shadow-[0_24px_50px_-24px_rgba(11,37,69,0.35)] sm:snap-start`}
              >
                {/* Las URLs de las obras vienen de la API y su dominio cambia por ambiente: next/image no aplica */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={work.image}
                  alt={work.title || 'Trabajo realizado'}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                {(work.title || work.description) && (
                  <div className="p-5">
                    {work.title && (
                      <h3 className="font-display text-lg font-bold tracking-tight text-pub-navy">{work.title}</h3>
                    )}
                    {work.description && <p className="mt-2 leading-relaxed text-pub-muted">{work.description}</p>}
                  </div>
                )}
              </Reveal>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
