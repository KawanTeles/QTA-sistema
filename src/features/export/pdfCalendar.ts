import { jsPDF } from 'jspdf';
import type { ExportEvent } from './shared';
import { buildMonthMatrix, MONTH_NAMES } from '../../lib/dateUtils';

const MARGIN = 10;
const PAGE_W = 210;
const PAGE_H = 297;
const COLS = 7;

function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '');
  const num = parseInt(m, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function exportPDFCalendar(
  eventsByMonth: ExportEvent[][],
  categoryColors: Map<string, string>,
  headerText: string,
  year: number,
  filename = 'qta-calendario.pdf'
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  for (let month = 0; month < 12; month++) {
    if (month > 0) doc.addPage();

    let y = MARGIN;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(13, 28, 27);
    doc.text(headerText, MARGIN, y + 5);
    doc.setFontSize(12);
    doc.text(`${MONTH_NAMES[month]} ${year}`, PAGE_W - MARGIN, y + 5, { align: 'right' });
    y += 12;

    const gridTop = y;
    const gridBottom = PAGE_H - MARGIN;
    const headerRowH = 7;
    const rows = 6;
    const colW = (PAGE_W - 2 * MARGIN) / COLS;
    const rowH = (gridBottom - gridTop - headerRowH) / rows;

    doc.setFillColor(13, 28, 27);
    doc.rect(MARGIN, gridTop, PAGE_W - 2 * MARGIN, headerRowH, 'F');
    doc.setFontSize(8);
    doc.setTextColor(244, 245, 243);
    const weekdayFull = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    for (let c = 0; c < COLS; c++) {
      doc.text(weekdayFull[c], MARGIN + c * colW + colW / 2, gridTop + headerRowH - 2.3, { align: 'center' });
    }

    const matrix = buildMonthMatrix(year, month);
    const monthEvents = eventsByMonth[month] ?? [];

    doc.setDrawColor(221, 226, 224);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = matrix[r][c];
        const cx = MARGIN + c * colW;
        const cy = gridTop + headerRowH + r * rowH;
        doc.rect(cx, cy, colW, rowH);

        doc.setFont('helvetica', cell.inMonth ? 'bold' : 'normal');
        doc.setFontSize(8);
        doc.setTextColor(cell.inMonth ? 13 : 169, cell.inMonth ? 28 : 187, cell.inMonth ? 27 : 184);
        doc.text(String(cell.day), cx + 1.5, cy + 4);

        if (cell.inMonth) {
          const dayEvents = monthEvents.filter((ev) => ev.start_date <= cell.iso && cell.iso <= ev.end_date);
          let ty = cy + 7.5;
          const maxLines = Math.max(1, Math.floor((rowH - 7.5) / 3.2));
          for (const ev of dayEvents.slice(0, maxLines)) {
            const color = ev.category_name ? categoryColors.get(ev.category_name) : null;
            if (color) {
              doc.setFillColor(...hexToRgb(color));
              doc.circle(cx + 2, ty - 0.8, 0.5, 'F');
            }
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6);
            doc.setTextColor(82, 96, 94);
            const text = doc.splitTextToSize(ev.title, colW - 4)[0] ?? '';
            doc.text(text, cx + 3.2, ty);
            ty += 3.2;
          }
          if (dayEvents.length > maxLines) {
            doc.setFontSize(6);
            doc.text(`+${dayEvents.length - maxLines}`, cx + 3.2, ty);
          }
        }
      }
    }
  }

  doc.save(filename);
}
