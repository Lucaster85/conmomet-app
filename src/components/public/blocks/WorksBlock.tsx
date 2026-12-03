import { BLOCK_ANCHORS } from '../../../config/landing';
import type { BlockProps } from './types';
import WorksSlider from './WorksSlider';

// Las obras salen del módulo Artículos y llegan con la página (`GET /public/site`, FLOWS.md §90 Etapa 7): están en el
// HTML, sin spinner, y Google las ve. El slider es cliente solo por las flechas; recibe todo por props (el ancla
// también, porque config/landing usa `fs` y no puede ir al bundle cliente). Si la API no respondió, no hay obras y se
// muestra el texto de "vacío" del manifiesto.
export default function WorksBlock({ block }: BlockProps<'works'>) {
  const { eyebrow, title, empty, items } = block.content;
  return (
    <WorksSlider
      id={BLOCK_ANCHORS.works}
      eyebrow={eyebrow}
      title={title}
      works={items}
      placeholder={
        <p className="rounded-2xl border border-dashed border-pub-line bg-white/60 px-6 py-12 text-center text-pub-muted">
          {empty}
        </p>
      }
    />
  );
}
