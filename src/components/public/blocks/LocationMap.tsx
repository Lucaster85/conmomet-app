interface LocationMapProps {
  /** Qué busca el mapa: una dirección o coordenadas («-38.56,-58.71»). */
  query: string;
  /** Texto para lectores de pantalla. */
  title: string;
}

// Mapa embebido de Google SIN clave (`maps?q=…&output=embed`): ya trae la tarjeta con el nombre, la dirección,
// «Abrir en Maps» y «Cómo llegar». Se ve gris (filtro CSS sobre el iframe) con un velo del azul de la marca
// para combinar con la sección; al pasar el mouse vuelve el color. La CSP lo permite con
// `frame-src https://www.google.com` (src/utils/securityHeaders.ts). Server component.
export default function LocationMap({ query, title }: LocationMapProps) {
  const src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&hl=es&output=embed`;

  return (
    <div className="group relative h-80 w-full overflow-hidden bg-pub-navy-2 md:h-[420px]">
      <iframe
        src={src}
        title={title}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0 grayscale transition duration-500 group-hover:grayscale-0"
      />
      {/* Velo de marca: no atrapa el mouse, así el mapa se puede arrastrar y los botones de Google funcionan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-pub-brand/10 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-0"
      />
    </div>
  );
}
