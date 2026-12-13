import { Shape } from 'react-konva';
import type Konva from 'konva';
import type { CellEditObject } from '../types/objects';
import type { PageInfo } from '../types/pdf';
import { cellGlyphBox } from '../engines/PdfExporter';
import { faceForText, faceOf } from '../engines/PdfFaces';
import { cssFamily, resolvePdfFont } from '../engines/FontManager';
import { pageCanvases } from '../engines/PdfRenderer';
import { ensureLedgerFonts } from '../store/ledgerActions';
import { samplePageColors } from '../utils/canvasUtils';

/** Paper colour behind each changed cell, read from the rendered page once it is on screen. */
const paper = new Map<string, string>();

function maskColor(o: CellEditObject, page: PageInfo): string {
  const canvas = pageCanvases.get(page.id);
  if (!canvas?.width || !o.orig) return o.maskColor;
  const key = `${page.id}:${o.orig.x}:${o.baseline}:${canvas.width}`;
  let c = paper.get(key);
  if (!c) {
    const b = cellGlyphBox(o);
    c = samplePageColors(page.id, b, page.width).background;
    paper.set(key, c);
  }
  return c;
}

/**
 * A changed table cell: the old glyphs are covered with the paper colour and the new text
 * is drawn with the very font PDF.js uses for the page, so it looks as it will in the file.
 */
export function CellEditNode({ o, page, fontVersion }: { o: CellEditObject; page: PageInfo; fontVersion: number }) {
  return (
    <Shape
      key={`${o.id}:${fontVersion}`}
      listening={false}
      sceneFunc={(ctx: Konva.Context) => {
        const c = (ctx as any)._context as CanvasRenderingContext2D;
        if (o.orig) {
          const b = cellGlyphBox(o);
          c.fillStyle = maskColor(o, page);
          c.fillRect(b.x + 0.25, b.y, b.width - 0.5, b.height);
        }
        if (!o.text) return;
        c.fillStyle = o.color;
        c.textBaseline = 'alphabetic';
        c.textAlign = 'left';
        // On a scan there is no font in the file: the standard font closest to the printed type.
        const found = o.scan ? null : faceForText(o.fontName, o.text);
        if (found) {
          // Glyph by glyph, at the widths the PDF gives them: exactly what PDF.js draws.
          const glyphs = [...o.text].map((ch) => found.face.chars.get(ch)!);
          const width = glyphs.reduce((s, g) => s + (g.width * o.fontSize) / 1000, 0);
          let x = o.align === 'right' ? o.right - width : o.align === 'center' ? (o.left + o.right) / 2 - width / 2 : o.left;
          c.font = found.face.css(o.fontSize);
          if (found.fakeBold) {
            c.strokeStyle = o.color;
            c.lineWidth = o.fontSize * 0.048;
            c.lineJoin = 'round';
          }
          for (const g of glyphs) {
            c.fillText(g.fontChar, x, o.baseline);
            if (found.fakeBold) c.strokeText(g.fontChar, x, o.baseline);
            x += (g.width * o.fontSize) / 1000;
          }
          return;
        }
        if (!o.scan && !faceOf(o.fontName)) ensureLedgerFonts();
        // The font lacks a character (or the text is on a scan): the closest font, as the exporter will use.
        const fam = resolvePdfFont(o.realFontName, o.generic).family;
        c.font = `${o.italic ? 'italic ' : ''}${o.bold ? 'bold ' : ''}${o.fontSize}px ${cssFamily(fam)}`;
        const width = c.measureText(o.text).width;
        const x = o.align === 'right' ? o.right - width : o.align === 'center' ? (o.left + o.right) / 2 - width / 2 : o.left;
        c.fillText(o.text, x, o.baseline);
      }}
    />
  );
}
