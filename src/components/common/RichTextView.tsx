'use client';
import React, { useEffect, useState } from 'react';
import { Box, type SxProps, type Theme } from '@mui/material';
import DOMPurify from 'dompurify';
import { isRichHtml, richTextToPlain } from '../../utils/richText';

// Muestra una descripción con formato (FLOWS.md §110). El servidor ya la guarda saneada (api_conmomet/helpers/richText.js); acá se vuelve a pasar por
// DOMPurify como segunda barrera. Es el ÚNICO lugar de la app con dangerouslySetInnerHTML, y solo recibe lo que sale de DOMPurify con una lista blanca.
// Un texto sin etiquetas (descripciones de antes del editor) se muestra tal cual, respetando sus saltos de línea.
const ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'u', 'h3', 'h4', 'ul', 'ol', 'li', 'span'];
// Lo único que se deja pasar de `style` (mismo criterio que api_conmomet/helpers/richText.js): un color y uno de los tamaños del editor.
const COLOR_RE = /^(?:#(?:[0-9a-f]{3}|[0-9a-f]{6})|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/i;
const SIZE_RE = /^(?:12|18|24)px$/;

let hookInstalled = false;
function installStyleHook() {
  if (hookInstalled) return;
  hookInstalled = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (!(node instanceof HTMLElement) || !node.hasAttribute('style')) return;
    const color = node.style.color;
    const size = node.style.fontSize;
    node.removeAttribute('style');
    if (color && COLOR_RE.test(color)) node.style.color = color;
    if (size && SIZE_RE.test(size)) node.style.fontSize = size;
    if (!node.getAttribute('style')) node.removeAttribute('style');
  });
}

interface Props {
  value: string | null | undefined;
  sx?: SxProps<Theme>;
}

export default function RichTextView({ value, sx }: Props) {
  // DOMPurify necesita el DOM: hasta montar (render del servidor) se muestra el texto plano, nunca el HTML sin filtrar.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!value) return null;
  if (!isRichHtml(value) || !mounted) {
    return <Box sx={{ whiteSpace: 'pre-line', ...sx }}>{richTextToPlain(value)}</Box>;
  }
  installStyleHook();
  const clean = DOMPurify.sanitize(value, { ALLOWED_TAGS, ALLOWED_ATTR: ['style'] });
  return (
    <Box
      className="rich-text"
      sx={{
        '& p': { m: 0, minHeight: '1.2em' },
        '& h3': { fontSize: '1.05rem', fontWeight: 700, m: '0.6em 0 0.2em' },
        '& h4': { fontSize: '0.95rem', fontWeight: 700, m: '0.5em 0 0.2em' },
        '& ul, & ol': { m: '0.3em 0', pl: 3 },
        '& li > p': { m: 0 },
        ...sx,
      }}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
