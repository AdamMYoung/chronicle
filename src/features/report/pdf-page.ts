/**
 * The few things a page of the PDF is made of: headings, text, lists, tables,
 * number boxes and body maps. Everything flows down A4 and onto the next page.
 */
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { regionLabel, type MapDef, type Shape } from "@/lib/body-map";

/** The fonts as base64. */
export interface Fonts {
  regular: string;
  bold: string;
}

const MARGIN = 14;
const PAGE = { w: 210, h: 297 };
const WIDTH = PAGE.w - MARGIN * 2;
const BOTTOM = PAGE.h - MARGIN;
const PT = 0.3528; // mm
const GREY = 95;
const FONT = "NotoSans";

type RGB = [number, number, number];
const BLUE: RGB = [37, 105, 180];
const BODY: RGB = [238, 240, 243];
/** A colour at some strength on white, because printers handle that better than transparency. */
const tint = (c: RGB, strength: number) => c.map((x) => Math.round(255 - (255 - x) * strength)) as RGB;

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F]/gu;

export class PdfPage {
  readonly doc: jsPDF;
  y = MARGIN;
  /** Something was written in letters the font doesn't have, such as Arabic. */
  missingLetters = false;
  private readonly has: (code: number) => boolean;

  /** `zoom` makes writing and the space around it smaller, to fit more on a page. */
  constructor(fonts: Fonts, title: string, public zoom = 1) {
    this.doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
    for (const [style, data] of [["normal", fonts.regular], ["bold", fonts.bold]] as const) {
      this.doc.addFileToVFS(`${style}.ttf`, data);
      this.doc.addFont(`${style}.ttf`, FONT, style);
    }
    this.font("normal", 10);
    this.doc.setProperties({ title, creator: "Chronicle" });
    this.doc.setLanguage("en-GB");
    const { metadata } = this.doc.getFont() as unknown as { metadata: { cmap: { unicode: { codeMap: Record<number, number> } } } };
    this.has = (code) => !!metadata.cmap.unicode.codeMap[code];
  }

  /** Text the font can draw. Emoji are left out. Other letters it lacks become "?", and are reported. */
  clean(s: string) {
    const text = s.normalize("NFC").replace(/→/g, "to").replace(/\t/g, " ").replace(/\r/g, "").replace(EMOJI, "");
    return [...text]
      .map((c) => {
        if (c === "\n" || this.has(c.codePointAt(0)!)) return c;
        if (/\p{L}|\p{M}|\p{N}/u.test(c)) this.missingLetters = true;
        else if (/\p{C}/u.test(c)) return "";
        return "?";
      })
      .join("");
  }

  private font(style: "normal" | "bold", size: number, grey = 0) {
    this.doc.setFont(FONT, style).setFontSize(size * this.zoom).setTextColor(grey);
  }

  /** Start a new page unless this much still fits. */
  room(mm: number) {
    if (this.y + mm > BOTTOM) this.newPage();
  }
  newPage() {
    this.doc.addPage();
    this.y = MARGIN;
  }

  text(s: string, { size = 10, bold = false, grey = false, indent = 0, gap = 1 }: { size?: number; bold?: boolean; grey?: boolean; indent?: number; gap?: number } = {}) {
    const line = size * PT * 1.3 * this.zoom;
    this.font(bold ? "bold" : "normal", size, grey ? GREY : 0);
    for (const part of this.doc.splitTextToSize(this.clean(s), WIDTH - indent) as string[]) {
      if (this.y + line > BOTTOM) {
        this.newPage();
        this.font(bold ? "bold" : "normal", size, grey ? GREY : 0);
      }
      this.doc.text(part, MARGIN + indent, this.y, { baseline: "top" });
      this.y += line;
    }
    this.y += gap;
  }

  /** A section title, kept with at least the start of what follows. */
  heading(s: string, { size = 12, note = "" } = {}) {
    if (this.y > MARGIN) this.y += (size > 12 ? 5 : 2.5) * this.zoom;
    this.room(24 * this.zoom);
    this.font("bold", size);
    const title = this.clean(s);
    this.doc.text(title, MARGIN, this.y, { baseline: "top" });
    if (note) {
      const x = MARGIN + this.doc.getTextWidth(title) + 2;
      this.font("normal", 9, GREY);
      this.doc.text(this.clean(note), x, this.y + 0.6, { baseline: "top" });
    }
    this.y += size * PT * 1.3 * this.zoom + 0.6;
    this.doc.setDrawColor(205).setLineWidth(0.2).line(MARGIN, this.y, MARGIN + WIDTH, this.y);
    this.y += 1.6 * this.zoom;
  }

  list(items: string[], numbered = false) {
    items.forEach((item, i) => {
      this.room(5);
      this.font("normal", 10);
      this.doc.text(numbered ? `${i + 1}.` : "•", MARGIN + 1, this.y, { baseline: "top" });
      this.text(item, { indent: 6, gap: 0.4 });
    });
  }

  /** `right` lists the columns of numbers. A row is never split across pages unless it's longer than one. */
  table(head: string[] | null, rows: string[][], { right = [], widths = {}, size = 9, bold = [] }: { right?: number[]; widths?: Record<number, number>; size?: number; bold?: number[] } = {}) {
    if (!rows.length) return;
    const columnStyles = Object.fromEntries(
      rows[0].map((_, i) => [i, { ...(right.includes(i) ? { halign: "right" as const } : {}), ...(widths[i] ? { cellWidth: widths[i] } : {}), ...(bold.includes(i) ? { fontStyle: "bold" as const } : {}) }]),
    );
    autoTable(this.doc, {
      startY: this.y,
      margin: MARGIN,
      theme: "plain",
      head: head ? [head.map((content, i) => ({ content: this.clean(content), styles: right.includes(i) ? { halign: "right" as const } : {} }))] : undefined,
      body: rows.map((r) => r.map((c) => this.clean(c))),
      rowPageBreak: "avoid",
      styles: { font: FONT, fontSize: size * this.zoom, cellPadding: { vertical: 0.8 * this.zoom, left: 0, right: 3 }, textColor: 0, overflow: "linebreak", lineColor: 220, lineWidth: { top: 0.15 } },
      headStyles: { fontStyle: "normal", textColor: GREY, lineWidth: 0 },
      columnStyles,
    });
    this.y = (this.doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2;
  }

  /** Numbers in boxes, four to a row. */
  stats(items: [label: string, value: string | number][]) {
    const gap = 2;
    const w = (WIDTH - gap * 3) / 4;
    for (let i = 0; i < items.length; i += 4) {
      const row = items.slice(i, i + 4).map(([label, value]) => {
        this.font("normal", 8);
        return { value: this.clean(String(value)), lines: this.doc.splitTextToSize(this.clean(label), w - 4) as string[] };
      });
      const labels = Math.max(...row.map((r) => r.lines.length)) * 3.6;
      const h = labels + 10;
      this.room(h + gap);
      row.forEach(({ value, lines }, n) => {
        const x = MARGIN + n * (w + gap);
        this.doc.setDrawColor(205).setLineWidth(0.2).roundedRect(x, this.y, w, h, 1.5, 1.5, "S");
        this.font("normal", 8, GREY);
        lines.forEach((l, k) => this.doc.text(l, x + 2, this.y + 1.8 + k * 3.6, { baseline: "top" }));
        this.font("bold", 13);
        this.doc.text(value, x + 2, this.y + labels + 2.6, { baseline: "top" });
      });
      this.y += h + gap;
    }
  }

  /** Lines in a box: what someone wants to ask. */
  box(title: string, items: string[]) {
    const top = this.y;
    this.y += 2.5;
    // Drawn inside the box, so everything moves in a little.
    this.font("bold", 11);
    this.doc.text(this.clean(title), MARGIN + 3, this.y, { baseline: "top" });
    this.y += 5.6 * this.zoom;
    items.forEach((item, i) => {
      this.font("normal", 10);
      const lines = this.doc.splitTextToSize(this.clean(item), WIDTH - 12) as string[];
      this.doc.text(`${i + 1}.`, MARGIN + 3, this.y, { baseline: "top" });
      for (const l of lines) {
        this.doc.text(l, MARGIN + 8, this.y, { baseline: "top" });
        this.y += 4.6 * this.zoom;
      }
    });
    this.y += 1.5;
    this.doc.setDrawColor(...BLUE).setLineWidth(0.5).roundedRect(MARGIN, top, WIDTH, this.y - top, 2, 2, "S");
    this.y += 1;
  }

  /** Front and back, darker where it was logged more, with the counts beside them. */
  heatMap(map: MapDef, counts: Record<string, number>) {
    const scale = 0.18; // 200 units wide becomes 36mm
    const viewW = 200 * scale;
    const height = Math.max(...map.views.map((v) => v.height)) * scale;
    this.room(height + 8);
    const max = Math.max(1, ...Object.values(counts));
    const top = this.y;
    map.views.forEach((view, i) => {
      const x0 = MARGIN + i * (viewW + 4);
      const draw = (shape: Shape, fill: RGB) => {
        this.doc.setFillColor(...fill).setDrawColor(190).setLineWidth(0.15);
        drawShape(this.doc, shape, x0, top, scale, "FD");
      };
      for (const s of view.outlineExtras ?? []) draw(s, BODY);
      if (view.outline) draw(view.outline, BODY);
      for (const r of view.regions) {
        const n = counts[r.id] ?? 0;
        draw(r.shape, n ? tint(BLUE, 0.25 + 0.75 * (n / max)) : BODY);
      }
      if (view.decoration) {
        this.doc.setDrawColor(130).setLineWidth(0.35);
        drawShape(this.doc, { kind: "path", d: view.decoration }, x0, top, scale, "S");
      }
      const [l, r] = view.leftSide === "viewer-left" ? ["L", "R"] : ["R", "L"];
      this.font("bold", 7, GREY);
      this.doc.text(l, x0 + 1, top + height, { baseline: "bottom" });
      this.doc.text(r, x0 + viewW - 1, top + height, { baseline: "bottom", align: "right" });
      this.font("normal", 8, GREY);
      this.doc.text(view.name, x0 + viewW / 2, top + height + 1, { baseline: "top", align: "center" });
    });
    const x = MARGIN + 2 * (viewW + 4) + 6;
    const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10);
    let y = top;
    this.font("normal", 9, GREY);
    this.doc.text("Where", x, y, { baseline: "top" }).text("Times", MARGIN + WIDTH, y, { baseline: "top", align: "right" });
    this.font("normal", 9);
    for (const [id, n] of ranked) {
      y += 4.7;
      this.doc.setDrawColor(220).setLineWidth(0.15).line(x, y - 0.5, MARGIN + WIDTH, y - 0.5);
      this.doc.text(this.clean(regionLabel(map, id)), x, y, { baseline: "top" }).text(String(n), MARGIN + WIDTH, y, { baseline: "top", align: "right" });
    }
    this.y = Math.max(top + height + 6, y + 6);
  }

  /** Page numbers, once there's nothing more to add. */
  finish(footer: string) {
    const pages = this.doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      this.doc.setPage(i);
      this.font("normal", 8, GREY);
      this.doc.text(this.clean(footer), MARGIN, PAGE.h - 7);
      this.doc.text(`${i} of ${pages}`, MARGIN + WIDTH, PAGE.h - 7, { align: "right" });
    }
  }
}

function drawShape(doc: jsPDF, s: Shape, x0: number, y0: number, k: number, style: "FD" | "S") {
  if (s.kind === "rect") doc.roundedRect(x0 + s.x * k, y0 + s.y * k, s.w * k, s.h * k, s.r * k, s.r * k, style);
  else if (s.kind === "ellipse") doc.ellipse(x0 + s.cx * k, y0 + s.cy * k, s.rx * k, s.ry * k, style);
  else {
    doc.path(pathOps(s.d, (x, y) => [x0 + (s.mirrored ? 200 - x : x) * k, y0 + y * k]));
    if (style === "FD") doc.fillStroke();
    else doc.stroke();
  }
}

/** The path commands the maps use (M, L, C, Q and Z, all absolute) as the PDF's own. */
export function pathOps(d: string, at: (x: number, y: number) => [number, number]) {
  const ops: { op: string; c: number[] }[] = [];
  let here: [number, number] = [0, 0];
  for (const [, cmd, args] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = (args.match(/-?[\d.]+/g) ?? []).map(Number);
    const points = Array.from({ length: n.length / 2 }, (_, i) => at(n[i * 2], n[i * 2 + 1]));
    const step = { M: 1, L: 1, Q: 2, C: 3 }[cmd];
    if (cmd === "Z") ops.push({ op: "h", c: [] });
    else if (!step) throw new Error(`Path command ${cmd} isn't supported`);
    else
      for (let i = 0; i < points.length; i += step) {
        let p = points.slice(i, i + step);
        const end = p.at(-1)!;
        // PDF curves have two control points. A quadratic curve's one becomes two.
        if (cmd === "Q") p = [here, end].map((q) => [q[0] + (2 / 3) * (p[0][0] - q[0]), q[1] + (2 / 3) * (p[0][1] - q[1])] as [number, number]).concat([end]);
        ops.push({ op: cmd === "M" ? "m" : cmd === "L" ? "l" : "c", c: p.flat() });
        here = end;
      }
  }
  return ops;
}
