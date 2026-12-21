// Texto enriquecido de la descripción del presupuesto (FLOWS.md §110). Espejo de api_conmomet/helpers/richText.js: la descripción se guarda como HTML saneado
// (párrafos, saltos, negrita, cursiva, subrayado, títulos H3/H4 y listas); un texto que no empieza con una etiqueta es texto plano de antes del editor.

export const isRichHtml = (value: string | null | undefined): boolean => /^\s*</.test(value || '');

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Texto plano -> párrafos (una línea = un <p>). Lo que el editor abre cuando la descripción es texto de antes. */
export function plainToHtml(text: string | null | undefined): string {
  const value = (text || '').replace(/\r\n?/g, '\n').trim();
  if (!value) return '';
  return value.split('\n').map((line) => `<p>${escapeHtml(line)}</p>`).join('');
}

/** El HTML con el que abre el editor: el propio, o el texto viejo convertido a párrafos. */
export const toEditorHtml = (value: string | null | undefined): string => (isRichHtml(value) ? (value as string) : plainToHtml(value));

/** HTML saneado (o texto plano) -> texto plano con saltos de línea; las listas con "• " o "1. ". Lo usan el Excel y los lugares sin formato. */
export function richTextToPlain(value: string | null | undefined): string {
  if (!value) return '';
  if (!isRichHtml(value)) return value.replace(/\r\n?/g, '\n').trim();
  const html = value
    .replace(/<li>\s*<p>/gi, '<li>').replace(/<\/p>\s*<\/li>/gi, '</li>')
    .replace(/<ol>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
      let n = 0;
      return inner.replace(/<li>/gi, () => { n += 1; return `${n}. `; });
    })
    .replace(/<li>/gi, '• ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h3|h4|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  return html.replace(/\n{3,}/g, '\n\n').trim();
}
