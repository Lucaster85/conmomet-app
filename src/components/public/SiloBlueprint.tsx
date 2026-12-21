import type { SVGProps } from 'react';

/**
 * Fondo del hero ("del plano a la obra"): una lámina de plano completa, apaisada, de una planta de
 * acopio. SVG inline, server-rendered y sin JS: cada trazo se autodibuja con la animación `draw` de
 * globals.css (hace falta `pathLength={1}`) y los puntos de unión laten con `pulse-node`. Los trazos son
 * finitos y de color `--pub-line` para que lea como textura, no como ilustración.
 *
 * Composición (viewBox 1600×900): el dibujo está pensado para que lo pesado caiga a la izquierda, detrás del
 * texto del hero, y el carrusel de la portada (a la derecha) tape solo la planta, que es lo más liviano.
 * Las coordenadas de abajo están escritas "al derecho" (la elevación a la derecha, la planta a la izquierda) y
 * desde `sm` el grupo `.blueprint-flip` (globals.css) lo espeja con un `transform`:
 * - Elevación (a la izquierda, espejada): silo principal con su escalera, dos silos chicos, galería de
 *   transporte, noria y fosa de descarga, más cotas y marcas de nivel.
 * - Planta de los silos (a la derecha, espejada, más tenue): círculos con radios y cotas.
 * - Sin espejar (grupo `FRAME`): el norte y el rótulo de la lámina, abajo a la derecha / arriba a la derecha.
 * - Los textos tampoco se espejan (quedarían al revés): están escritos ya en la posición espejada
 *   (x' = 1600 − x, `textAnchor` start↔end).
 *
 * En mobile no se espeja: el mismo grupo se corre con `translateX` para mostrar el silo principal (el SVG se
 * ancla a la izquierda, `xMinYMid slice`, ver HeroBlock). Ahí la planta, la escalera, las cotas, el norte, el
 * rótulo y los textos van dentro de grupos `hidden sm:block` porque a 375 px son ilegibles.
 */

/** Segundos que tarda en arrancar el último trazo: el retardo entre trazos sale de la cantidad. */
const DRAW_SPAN = 2.4;

const GROUND = 780;

// ---------------------------------------------------------------------------------------------
// Trazos, agrupados por capa. Se calculan una sola vez al cargar el módulo.

const range = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let v = from; v <= to; v += step) out.push(v);
  return out;
};

/** Círculo como path (para poder autodibujarlo con pathLength). */
const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Radios de una planta de silo: `count` líneas desde el anillo central hasta la pared. */
const radials = (cx: number, cy: number, rIn: number, rOut: number, count: number) =>
  range(0, count - 1, 1).map((i) => {
    const a = (i * 2 * Math.PI) / count;
    const p = (r: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    return `M${p(rIn)} L${p(rOut)}`;
  });

/** Silo chico de fondo plano, apoyado en su platea. */
const smallSilo = (left: number, right: number) => {
  const cx = (left + right) / 2;
  return [
    `M${left - 8} ${GROUND - 10} H${right + 8} V${GROUND} H${left - 8} Z`,
    `M${left} 470 L${cx} 420 L${right} 470`,
    `M${left} 470 V${GROUND - 10}`,
    `M${right} 470 V${GROUND - 10}`,
    ...[530, 590, 650, 710].map((y) => `M${left} ${y} H${right}`),
  ];
};

/** Zigzag entre dos rectas verticales (arriostramiento de una torre). */
const lattice = (x1: number, x2: number, yBottom: number, yTop: number, step: number) => {
  let d = `M${x1} ${yBottom}`;
  let left = false;
  for (let y = yBottom - step; y >= yTop; y -= step) {
    d += ` L${left ? x1 : x2} ${y}`;
    left = !left;
  }
  return d;
};

/** Marca de nivel: triángulo apoyado sobre la línea, con el texto arriba (el texto va aparte). */
const levelMark = (x: number, y: number) => [`M${x - 14} ${y} H${x + 40}`, `M${x - 6} ${y - 10} L${x} ${y} L${x + 6} ${y - 10} Z`];

/** Cota horizontal con trazos de extremo y flechas. */
const hDim = (x1: number, x2: number, y: number) => [
  `M${x1} ${y} H${x2}`,
  `M${x1} ${y - 8} V${y + 8}`,
  `M${x2} ${y - 8} V${y + 8}`,
  `M${x1 + 10} ${y - 4} L${x1} ${y} L${x1 + 10} ${y + 4}`,
  `M${x2 - 10} ${y - 4} L${x2} ${y} L${x2 - 10} ${y + 4}`,
];

/** Cota vertical con trazos de extremo y flechas. */
const vDim = (x: number, y1: number, y2: number) => [
  `M${x} ${y1} V${y2}`,
  `M${x - 8} ${y1} H${x + 8}`,
  `M${x - 8} ${y2} H${x + 8}`,
  `M${x - 4} ${y1 + 10} L${x} ${y1} L${x + 4} ${y1 + 10}`,
  `M${x - 4} ${y2 - 10} L${x} ${y2} L${x + 4} ${y2 - 10}`,
];

// Grilla de la lámina: las líneas cada 100 se dibujan; las de cada 20 son un pattern estático.
const GRID = [...range(100, 1500, 100).map((x) => `M${x} 0 V900`), ...range(100, 800, 100).map((y) => `M0 ${y} H1600`)];

// Silueta de la planta en elevación: es lo único que se ve en mobile.
const ELEVATION = [
  // Línea de tierra
  `M640 ${GROUND} H1590`,

  // Silo principal (elevado, con tolva): techo cónico, remate, cuerpo y anillos de chapa
  'M1220 370 L1340 290 L1460 370 Z',
  'M1332 290 V272 H1348 V290',
  'M1230 370 V580',
  'M1450 370 V580',
  ...[410, 450, 490, 530].map((y) => `M1230 ${y} H1450`),
  // Cono de descarga y boca de salida
  'M1230 580 L1310 660 H1370 L1450 580 Z',
  'M1310 660 V690 H1370 V660',
  // Patas y arriostramientos
  `M1250 580 L1230 ${GROUND}`,
  `M1430 580 L1450 ${GROUND}`,
  `M1300 650 V${GROUND}`,
  `M1380 650 V${GROUND}`,
  'M1240 700 L1300 760',
  'M1300 700 L1240 760',
  'M1380 700 L1440 760',
  'M1440 700 L1380 760',

  // Batería de dos silos chicos
  ...smallSilo(920, 1030),
  ...smallSilo(1060, 1170),

  // Noria: torre reticulada, las dos ramas del elevador, cabezal con su motor y la bota en la fosa
  `M812 ${GROUND} V230`,
  `M868 ${GROUND} V230`,
  lattice(812, 868, GROUND, 230, 55),
  'M800 230 H880',
  'M832 860 V200',
  'M848 860 V200',
  'M820 200 V160 L840 145 L860 160 V200 Z',
  'M862 168 H880 V186 H862',
  'M860 192 L880 225',

  // Galería de transporte sobre los techos (cordones, celosía) y bajadas a cada silo
  'M880 225 H1360',
  'M880 245 H1360',
  'M880 245' + range(900, 1360, 20).map((x) => ` L${x} ${(x - 880) % 40 === 0 ? 245 : 225}`).join(''),
  'M975 245 V420',
  'M1115 245 V420',
  'M1340 245 V272',
  // Caballete de apoyo de la galería entre los silos
  `M1185 245 V${GROUND}`,
  `M1205 245 V${GROUND}`,
  lattice(1185, 1205, GROUND, 245, 45),

  // Fosa de descarga: el pozo, la tolva con su reja y la cinta hasta la bota de la noria
  `M700 ${GROUND} V888 H866 V${GROUND}`,
  `M708 ${GROUND} L748 840 H776 L800 ${GROUND}`,
  ...[720, 736, 752, 768, 784].map((x) => `M${x} ${GROUND - 8} V${GROUND}`),
  'M776 852 H822',
  'M822 860 H858 V880 H822 Z',
];

// Planta de los silos (vista desde arriba), detrás del carrusel una vez espejada: más tenue.
const PLAN = [
  circle(200, 700, 50),
  circle(200, 700, 8),
  ...radials(200, 700, 8, 50, 8),
  circle(330, 700, 50),
  circle(330, 700, 8),
  ...radials(330, 700, 8, 50, 8),
  circle(520, 700, 100),
  circle(520, 700, 92),
  circle(520, 700, 15),
  ...radials(520, 700, 15, 92, 12),
  // Noria en planta y el eje de la galería
  'M672 692 H688 V708 H672 Z',
  'M250 700 H280',
  'M380 700 H420',
  'M620 700 H672',
  // Corte A–A
  'M520 600 V800',
  'M508 592 H532',
  'M508 808 H532',
  'M508 592 L500 600',
  'M508 808 L500 800',
  // Cotas sueltas
  ...hDim(150, 620, 568),
  ...vDim(120, 650, 750),
];

// Detalle de la elevación que solo se lee en pantallas grandes.
const DETAIL = [
  // Escalera con guardahombre
  `M1488 ${GROUND} V380`,
  `M1510 ${GROUND} V380`,
  ...range(420, 760, 20).map((y) => `M1488 ${y} H1510`),
  'M1450 430 H1488',
  'M1450 530 H1488',
  ...[440, 520, 600, 680].map((y) => `M1488 ${y} Q1530 ${y + 30} 1510 ${y + 60}`),

  // Hachurado del terreno
  ...range(890, 1580, 30).map((x) => `M${x} ${GROUND} L${x - 10} ${GROUND + 12}`),

  // Cadena de cotas entre silos
  ...hDim(920, 1030, 808),
  ...hDim(1060, 1170, 808),
  ...hDim(1230, 1450, 808),
  'M1030 800 V816',
  'M1060 800 V816',
  'M1030 808 H1060',
  'M1170 808 H1230',

  // Cota de altura del silo principal
  ...vDim(1570, 272, GROUND),

  // Marcas de nivel
  ...levelMark(1525, GROUND),
  ...levelMark(1525, 370),
  `M1460 370 H1511`,
  ...levelMark(760, 245),
  'M800 245 H880',
];

// Norte y rótulo de la lámina: no se espejan (el rótulo queda siempre abajo a la derecha).
const FRAME = [
  // Norte
  circle(1520, 110, 22),
  'M1520 132 V84',
  'M1512 100 L1520 84 L1528 100',

  // Rótulo de la lámina
  'M1300 830 H1585 V888 H1300 Z',
  'M1300 852 H1585',
  'M1480 852 V888',
];

/**
 * Camino del grano (coordenadas originales, sin espejar): tolva de la fosa → cinta → bota → sube por la rama de
 * la noria → cabezal → bajada a la galería → cordón inferior hasta el silo principal → techo → pared → cono y
 * boca de salida. Pisa trazos que ya existen (salvo tramos de pocas unidades que unen piezas que en el dibujo
 * no se tocan), así que el destello parece correr por las líneas del plano. No pasa por los silos chicos: un
 * solo `path` no puede ramificar sin repetir tramo.
 */
const GRAIN_ROUTE =
  'M708 780 L748 840 H776 V852 H822 V860 H848 V200 H860 V192 L880 225 V245 H1340 V290 L1460 370 H1450 V580 L1370 660 V690';

const NODES = [
  [1340, 290],
  [1220, 370],
  [1460, 370],
  [1230, 580],
  [1450, 580],
  [1310, 660],
  [1370, 660],
  [840, 145],
  [975, 420],
  [1115, 420],
];

// Orden del autodibujado: grilla, silueta, planta, detalle y marco.
const STEP = DRAW_SPAN / (GRID.length + ELEVATION.length + PLAN.length + DETAIL.length + FRAME.length);
const OFFSETS = {
  grid: 0,
  elevation: GRID.length,
  plan: GRID.length + ELEVATION.length,
  detail: GRID.length + ELEVATION.length + PLAN.length,
  frame: GRID.length + ELEVATION.length + PLAN.length + DETAIL.length,
};

function Strokes({ paths, offset }: { paths: string[]; offset: number }) {
  return paths.map((d, i) => (
    <path
      key={`${i}-${d}`}
      d={d}
      pathLength={1}
      className="draw-line"
      style={{ animationDelay: `${((offset + i) * STEP).toFixed(3)}s` }}
    />
  ));
}

interface SiloBlueprintProps {
  className?: string;
  /** `slice` rellena el contenedor recortando los bordes; `meet` muestra el plano entero. */
  preserveAspectRatio?: SVGProps<SVGSVGElement>['preserveAspectRatio'];
}

export default function SiloBlueprint({ className, preserveAspectRatio = 'xMinYMid slice' }: SiloBlueprintProps) {
  return (
    <svg
      viewBox="0 0 1600 900"
      className={className}
      preserveAspectRatio={preserveAspectRatio}
      fill="none"
      stroke="var(--pub-line)"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="silo-blueprint-fine-grid" width={20} height={20} patternUnits="userSpaceOnUse">
          <path d="M20 0 H0 V20" strokeWidth={0.6} />
        </pattern>
      </defs>

      {/* Grilla de la lámina: fina cada 20 (estática) y marcada cada 100 (se dibuja) */}
      <rect width={1600} height={900} fill="url(#silo-blueprint-fine-grid)" stroke="none" opacity={0.55} />
      <g strokeWidth={1} opacity={0.85}>
        <Strokes paths={GRID} offset={OFFSETS.grid} />
      </g>

      {/* Elevación, planta, detalle y nodos: un solo grupo para espejarlo desde `sm` (ver globals.css) */}
      <g className="blueprint-flip">
        <Strokes paths={ELEVATION} offset={OFFSETS.elevation} />

        {/* Planta y detalle: solo en pantallas grandes. La planta queda a la derecha, más tenue. */}
        <g className="hidden sm:block" opacity={0.67} strokeWidth={1.5}>
          <Strokes paths={PLAN} offset={OFFSETS.plan} />
        </g>
        <g className="hidden sm:block" strokeWidth={1.5}>
          <Strokes paths={DETAIL} offset={OFFSETS.detail} />
        </g>

        {/* Puntos de unión */}
        {NODES.map(([cx, cy]) => (
          <circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r={5}
            fill="var(--pub-brand)"
            stroke="none"
            className="pulse-node"
            style={{ animationDelay: `${((cx + cy) % 7) * 0.4}s` }}
          />
        ))}

        {/* Destello del camino del grano: tres capas del mismo path (halo, estela y punta), mismo ritmo */}
        <g fill="none" stroke="var(--pub-brand)" strokeLinecap="butt" aria-hidden="true">
          <path d={GRAIN_ROUTE} pathLength={1} className="spark-line spark-halo" strokeWidth={9} />
          <path d={GRAIN_ROUTE} pathLength={1} className="spark-line spark-trail" strokeWidth={4} />
          <path d={GRAIN_ROUTE} pathLength={1} className="spark-line spark-head" strokeWidth={2.6} />
        </g>
      </g>

      {/* Norte y rótulo: fuera del grupo espejado */}
      <g className="hidden sm:block" strokeWidth={1.5}>
        <Strokes paths={FRAME} offset={OFFSETS.frame} />
      </g>

      {/* Textos: ya en la posición espejada (x' = 1600 − x), por eso no se espejan con el grupo */}
      <g
        className="hidden sm:block"
        fill="var(--pub-muted)"
        stroke="none"
        fontFamily="ui-monospace, monospace"
        fontSize={13}
        opacity={0.67}
      >
        {/* Elevación */}
        <text x={24} y={526} transform="rotate(-90 24 526)" textAnchor="middle">
          H = 22,80 m
        </text>
        <text x={625} y={800} textAnchor="middle">
          Ø 4,90
        </text>
        <text x={485} y={800} textAnchor="middle">
          Ø 4,90
        </text>
        <text x={260} y={800} textAnchor="middle">
          Ø 9,90
        </text>
        <text x={71} y={GROUND - 14} textAnchor="end">
          ±0,00
        </text>
        <text x={71} y={356} textAnchor="end">
          +18,40
        </text>
        <text x={836} y={231} textAnchor="end">
          +24,00
        </text>
        <text x={760} y={130} textAnchor="middle">
          NORIA
        </text>
        <text x={846} y={876} textAnchor="middle">
          FOSA
        </text>

        {/* Planta */}
        <text x={1215} y={558} textAnchor="middle">
          21,10
        </text>
        <text x={1490} y={700} transform="rotate(-90 1490 700)" textAnchor="middle">
          Ø 4,90
        </text>
        <text x={1104} y={588}>
          A
        </text>
        <text x={1104} y={824}>
          A
        </text>
        <text x={1280} y={850} textAnchor="end">
          PLANTA · CORTE A–A · ESC 1:200
        </text>

        {/* Norte y rótulo (sin espejar) */}
        <text x={1520} y={76} textAnchor="middle">
          N
        </text>
        <text x={1310} y={846} fontSize={12}>
          PLANTA DE ACOPIO · ELEVACIÓN
        </text>
        <text x={1310} y={875} fontSize={12}>
          ESC 1:200
        </text>
        <text x={1490} y={875} fontSize={12}>
          LÁMINA 01
        </text>
      </g>
    </svg>
  );
}
