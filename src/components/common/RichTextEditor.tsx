'use client';
import React, { useEffect, useRef, useState } from 'react';
import { Box, Divider, IconButton, ListItemText, Menu, MenuItem, Tooltip, Typography } from '@mui/material';
import {
  FormatBold, FormatColorText, FormatItalic, FormatListBulleted, FormatListNumbered, FormatSize, FormatUnderlined,
} from '@mui/icons-material';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style';
import { toEditorHtml } from '../../utils/richText';

// Editor de texto con formato (FLOWS.md §110), reutilizable. Barra acotada a propósito: negrita, cursiva, subrayado, color y tamaño de letra (de una lista cerrada),
// títulos (H3/H4) y listas con viñetas o numeradas. Sin imágenes, tablas ni links: no hacen falta y complican el Excel y el saneado del servidor. Los colores y tamaños
// tienen que coincidir con lo que deja pasar el servidor (api_conmomet/helpers/richText.js): cualquier otro valor se descarta al guardar.
//
// `value` y `onChange` manejan HTML. Vacío = ''. Un `value` que no empieza con una etiqueta es texto de antes del editor: se abre convertido a párrafos.
// `onChange` se dispara solo cuando la persona edita (no al abrir): una descripción vieja sin tocar sigue guardada tal cual.
export const TEXT_COLORS: { label: string; value: string }[] = [
  { label: 'Negro', value: '#000000' },
  { label: 'Gris', value: '#616161' },
  { label: 'Rojo', value: '#d32f2f' },
  { label: 'Naranja', value: '#ed6c02' },
  { label: 'Verde', value: '#2e7d32' },
  { label: 'Azul', value: '#1565c0' },
  { label: 'Violeta', value: '#6a1b9a' },
];
export const FONT_SIZE_OPTIONS: { label: string; value: string | null }[] = [
  { label: 'Pequeño', value: '12px' },
  { label: 'Normal', value: null },
  { label: 'Grande', value: '18px' },
  { label: 'Muy grande', value: '24px' },
];

interface Props {
  value: string;
  onChange: (html: string) => void;
  label?: string;
  disabled?: boolean;
  minHeight?: number;
}

export default function RichTextEditor({ value, onChange, label, disabled = false, minHeight = 120 }: Props) {
  // Último HTML que salió del editor: sirve para no reescribir el contenido (y mover el cursor) cuando `value` es simplemente lo que acabamos de emitir.
  const lastEmitted = useRef<string>(value);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    content: toEditorHtml(value),
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
        blockquote: false, code: false, codeBlock: false, horizontalRule: false, strike: false, link: false, dropcursor: false, gapcursor: false,
      }),
      TextStyle, Color, FontSize,
    ],
    onUpdate: ({ editor: ed }) => {
      const html = ed.isEmpty ? '' : ed.getHTML();
      lastEmitted.current = html;
      onChange(html);
    },
  });

  // Cambios de afuera (recargar el presupuesto, abrir otro): el contenido del editor sigue a `value`.
  useEffect(() => {
    if (!editor || value === lastEmitted.current) return;
    lastEmitted.current = value;
    editor.commands.setContent(toEditorHtml(value), { emitUpdate: false });
  }, [value, editor]);

  useEffect(() => { editor?.setEditable(!disabled); }, [disabled, editor]);

  const [colorAnchor, setColorAnchor] = useState<HTMLElement | null>(null);
  const [sizeAnchor, setSizeAnchor] = useState<HTMLElement | null>(null);
  const currentColor = (editor?.getAttributes('textStyle').color as string | undefined) || null;
  const currentSize = (editor?.getAttributes('textStyle').fontSize as string | undefined) || null;

  const btn = (title: string, icon: React.ReactNode, active: boolean, run: () => void) => (
    <Tooltip title={title}>
      <span>
        <IconButton size="small" color={active ? 'primary' : 'default'} disabled={disabled || !editor} onClick={run} aria-label={title} aria-pressed={active}
          sx={{ bgcolor: active ? 'action.selected' : undefined }}>
          {icon}
        </IconButton>
      </span>
    </Tooltip>
  );
  const heading = (level: 3 | 4) => (
    <Tooltip title={`Título ${level === 3 ? 'grande' : 'chico'}`}>
      <span>
        <IconButton size="small" disabled={disabled || !editor} aria-label={`Título ${level === 3 ? 'grande' : 'chico'}`}
          aria-pressed={!!editor?.isActive('heading', { level })}
          onClick={() => editor?.chain().focus().toggleHeading({ level }).run()}
          sx={{ bgcolor: editor?.isActive('heading', { level }) ? 'action.selected' : undefined, fontWeight: 700, fontSize: level === 3 ? 14 : 12, width: 30, height: 30 }}>
          {level === 3 ? 'T1' : 'T2'}
        </IconButton>
      </span>
    </Tooltip>
  );

  return (
    <Box>
      {label && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>{label}</Typography>}
      <Menu anchorEl={colorAnchor} open={!!colorAnchor} onClose={() => setColorAnchor(null)}>
        <MenuItem selected={!currentColor} onClick={() => { editor?.chain().focus().unsetColor().run(); setColorAnchor(null); }}>
          <ListItemText>Automático</ListItemText>
        </MenuItem>
        {TEXT_COLORS.map((c) => (
          <MenuItem key={c.value} selected={currentColor?.toLowerCase() === c.value} onClick={() => { editor?.chain().focus().setColor(c.value).run(); setColorAnchor(null); }}>
            <Box component="span" sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: c.value, border: 1, borderColor: 'divider', mr: 1.5, flexShrink: 0 }} />
            <ListItemText>{c.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
      <Menu anchorEl={sizeAnchor} open={!!sizeAnchor} onClose={() => setSizeAnchor(null)}>
        {FONT_SIZE_OPTIONS.map((o) => (
          <MenuItem key={o.label} selected={currentSize === o.value} onClick={() => {
            const chain = editor?.chain().focus();
            if (o.value) chain?.setFontSize(o.value).run(); else chain?.unsetFontSize().run();
            setSizeAnchor(null);
          }}>
            <ListItemText>{o.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
      <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, opacity: disabled ? 0.6 : 1, '&:focus-within': { borderColor: 'primary.main' } }}>
        <Box display="flex" alignItems="center" gap={0.25} px={0.5} py={0.25} flexWrap="wrap" sx={{ borderBottom: 1, borderColor: 'divider' }}>
          {btn('Negrita', <FormatBold fontSize="small" />, !!editor?.isActive('bold'), () => editor?.chain().focus().toggleBold().run())}
          {btn('Cursiva', <FormatItalic fontSize="small" />, !!editor?.isActive('italic'), () => editor?.chain().focus().toggleItalic().run())}
          {btn('Subrayado', <FormatUnderlined fontSize="small" />, !!editor?.isActive('underline'), () => editor?.chain().focus().toggleUnderline().run())}
          <Tooltip title="Color del texto">
            <span>
              <IconButton size="small" disabled={disabled || !editor} aria-label="Color del texto" aria-haspopup="menu" onClick={(e) => setColorAnchor(e.currentTarget)}>
                <FormatColorText fontSize="small" sx={{ color: currentColor || undefined }} />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Tamaño del texto">
            <span>
              <IconButton size="small" disabled={disabled || !editor} aria-label="Tamaño del texto" aria-haspopup="menu" onClick={(e) => setSizeAnchor(e.currentTarget)}
                sx={{ bgcolor: currentSize ? 'action.selected' : undefined }}>
                <FormatSize fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
          {heading(3)}
          {heading(4)}
          <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
          {btn('Lista con viñetas', <FormatListBulleted fontSize="small" />, !!editor?.isActive('bulletList'), () => editor?.chain().focus().toggleBulletList().run())}
          {btn('Lista numerada', <FormatListNumbered fontSize="small" />, !!editor?.isActive('orderedList'), () => editor?.chain().focus().toggleOrderedList().run())}
        </Box>
        <Box
          sx={{
            px: 1.5, py: 1, minHeight, cursor: disabled ? 'default' : 'text',
            '& .ProseMirror': { outline: 'none', minHeight: minHeight - 16 },
            '& .ProseMirror p': { m: 0, minHeight: '1.2em' },
            '& .ProseMirror h3': { fontSize: '1.05rem', fontWeight: 700, m: '0.6em 0 0.2em' },
            '& .ProseMirror h4': { fontSize: '0.95rem', fontWeight: 700, m: '0.5em 0 0.2em' },
            '& .ProseMirror ul, & .ProseMirror ol': { m: '0.3em 0', pl: 3 },
            '& .ProseMirror li > p': { m: 0 },
          }}
          onClick={() => editor?.chain().focus().run()}
        >
          <EditorContent editor={editor} />
        </Box>
      </Box>
    </Box>
  );
}
