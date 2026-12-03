// Textos de las dos pestañas de Sitio web público que trabajan sobre Media (FLOWS.md §90 Etapa 4): «Artículos»
// (`slider`, las obras de «Nuestro trabajo») y «Portada» (`banner`, el carrusel del inicio). Mismo componente,
// mismo permiso (media_*), distinto texto.
export type SiteMediaType = 'slider' | 'banner';

interface MediaTabTexts {
  tabTitle: string;
  intro: string;
  newLabel: string;
  createLabel: string;
  editTitle: string;
  emptyTitle: string;
  /** Sustantivo para «eliminar este …» y el `alt` de respaldo. */
  noun: string;
  /** Ayuda en el formulario; null = sin aviso. */
  formHelp: string | null;
  sortTitle: string;
}

export const MEDIA_TAB_TEXTS: Record<SiteMediaType, MediaTabTexts> = {
  slider: {
    tabTitle: 'Artículos',
    intro: 'Las imágenes de la sección «Nuestro trabajo» de la web, con su título y descripción.',
    newLabel: 'Nuevo artículo',
    createLabel: 'Crear artículo',
    editTitle: 'Editar artículo',
    emptyTitle: 'No hay artículos todavía',
    noun: 'este artículo',
    formHelp: null,
    sortTitle: 'Ordenar artículos',
  },
  banner: {
    tabTitle: 'Portada',
    intro:
      'Las imágenes del carrusel del inicio de la web, al lado del título. Mientras no cargues ninguna, se muestra la foto original.',
    newLabel: 'Nueva imagen',
    createLabel: 'Agregar imagen',
    editTitle: 'Editar imagen',
    emptyTitle: 'No hay imágenes en la portada',
    noun: 'esta imagen',
    formHelp: 'Fotos verticales o cuadradas se ven mejor (la tarjeta es 4:5). Se pasan cada 5 segundos.',
    sortTitle: 'Ordenar imágenes de la portada',
  },
};
