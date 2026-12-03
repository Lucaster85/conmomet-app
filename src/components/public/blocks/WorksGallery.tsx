'use client';

import { useEffect, useState } from 'react';
import type { WorksContent } from '../../../config/landing';
import GearSpinner from '../../GearSpinner';
import WorksSlider from './WorksSlider';
import type { Work } from './WorksSlider';

const API_BASE_URL =
  (typeof window !== 'undefined' && (window as { __ENV__?: { API_BASE_URL?: string } }).__ENV__?.API_BASE_URL) ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000';

interface SliderMedia {
  id: number;
  title?: string;
  description?: string;
  url: string;
  // URL para mostrar que resuelve la API (pública fija o firmada si es una imagen vieja): `view_url ?? url`.
  view_url?: string | null;
  order?: number;
}

// Trae las obras de `/public/media/type/slider` (ordenadas por `order`) y las dibuja con WorksSlider.
// Es el único bloque cliente: los textos y el ancla le llegan por props desde WorksBlock (server).
// No importa BLOCK_ANCHORS de config/landing porque ese módulo usa `fs` y no puede ir al bundle cliente.
export default function WorksGallery({ id, eyebrow, title, empty }: WorksContent & { id: string }) {
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/public/media/type/slider`)
      .then((res) => res.json())
      .then((data) => {
        const items: SliderMedia[] = Array.isArray(data) ? data : data.data || [];
        const sorted = [...items].sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
        setWorks(
          sorted.map((item) => ({
            id: item.id,
            title: item.title || '',
            description: item.description || '',
            image: item.view_url ?? item.url,
          })),
        );
      })
      .catch(() => setWorks([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <WorksSlider
      id={id}
      eyebrow={eyebrow}
      title={title}
      works={works}
      placeholder={
        loading ? (
          <div className="flex justify-center py-10">
            <GearSpinner />
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-pub-line bg-white/60 px-6 py-12 text-center text-pub-muted">
            {empty}
          </p>
        )
      }
    />
  );
}
