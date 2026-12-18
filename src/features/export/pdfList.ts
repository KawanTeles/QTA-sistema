import { jsPDF } from 'jspdf';
import type { ExportEvent } from './shared';
import { formatRange, MONTH_NAMES } from '../../lib/dateUtils';

const MARGIN = 15;
const PAGE_W = 210;
const PAGE_H = 297;

export function exportPDFList(events: ExportEvent[], headerText: string, year: number, filename = 'qta-lista.pdf') {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGIN;

  function newPageIfNeeded(lineHeight: number) {
    if (y + lineHeight > PAGE_H - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  }

  function printHeader() {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(headerText, MARGIN, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(82, 96, 94);
    doc.text(`Lista de eventos — ${year}`, MARGIN, y);
    doc.setTextColor(13, 28, 27);
    y += 8;
  }

  printHeader();

  const byMonth: ExportEvent[][] = Array.from({ length: 12 }, () => []);
  for (const ev of events) {
    const m = Number(ev.start_date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) byMonth[m].push(ev);
  }

  for (let m = 0; m < 12; m++) {
    const group = byMonth[m];
    if (group.length === 0) continue;

    newPageIfNeeded(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`${MONTH_NAMES[m]} de ${year}`, MARGIN, y);
    y += 6;
    doc.setDrawColor(221, 226, 224);
    doc.line(MARGIN, y - 2, PAGE_W - MARGIN, y - 2);

    for (const ev of group) {
      newPageIfNeeded(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(13, 28, 27);
      doc.text(ev.title, MARGIN, y);
      doc.setFont('helvetica', 'normal');
      const dateLabel = formatRange(ev.start_date, ev.end_date);
      doc.text(dateLabel, PAGE_W - MARGIN, y, { align: 'right' });
      y += 4.5;

      doc.setFontSize(8.5);
      doc.setTextColor(82, 96, 94);
      const details = [ev.category_name, ev.start_time?.slice(0, 5), ev.location, ev.responsible_names].filter(Boolean).join('  ·  ');
      if (details) {
        doc.text(details, MARGIN, y);
        y += 4.5;
      }
      doc.setTextColor(13, 28, 27);
      y += 2;
    }
    y += 3;
  }

  doc.save(filename);
}
