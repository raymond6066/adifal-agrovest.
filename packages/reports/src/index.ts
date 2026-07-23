import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type ReportCell = string | number | boolean | Date | null;

export interface ReportDefinition {
  title: string;
  reference: string;
  generatedAt: Date;
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, ReportCell>>;
  demonstration: boolean;
}

function escapeCsv(value: ReportCell): string {
  if (value === null) return "";
  const text = value instanceof Date ? value.toISOString() : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function safePdfText(value: string): string {
  return value.replaceAll("₦", "NGN ").replace(/[^\x20-\x7E]/g, "?");
}

export function generateCsv(report: ReportDefinition): Uint8Array {
  const lines = [
    report.columns.map((column) => escapeCsv(column.label)).join(","),
    ...report.rows.map((row) =>
      report.columns.map((column) => escapeCsv(row[column.key] ?? null)).join(","),
    ),
  ];
  return new TextEncoder().encode(`\uFEFF${lines.join("\r\n")}\r\n`);
}

export async function generateXlsx(report: ReportDefinition): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ADIFAL AGROVEST";
  workbook.created = report.generatedAt;
  const worksheet = workbook.addWorksheet("Report", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  worksheet.columns = report.columns.map((column) => ({
    header: column.label,
    key: column.key,
    width: Math.max(14, column.label.length + 4),
  }));
  worksheet.addRows(report.rows);
  const header = worksheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B1F36" } };
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, report.rows.length + 1), column: report.columns.length },
  };
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

export async function generateReportPdf(report: ReportDefinition): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const rowsPerPage = 28;
  const pages = Math.max(1, Math.ceil(report.rows.length / rowsPerPage));
  for (let pageIndex = 0; pageIndex < pages; pageIndex += 1) {
    const page = document.addPage([841.89, 595.28]);
    page.drawRectangle({ x: 0, y: 535, width: 841.89, height: 60, color: rgb(0.035, 0.102, 0.18) });
    page.drawText("ADIFAL AGROVEST", { x: 34, y: 563, size: 17, font: bold, color: rgb(1, 1, 1) });
    page.drawText(safePdfText(report.title), {
      x: 250,
      y: 563,
      size: 15,
      font: bold,
      color: rgb(1, 1, 1),
    });
    page.drawText(`${report.reference} | ${report.generatedAt.toISOString()}`, {
      x: 34,
      y: 515,
      size: 8,
      font: regular,
      color: rgb(0.2, 0.2, 0.2),
    });
    const pageRows = report.rows.slice(pageIndex * rowsPerPage, (pageIndex + 1) * rowsPerPage);
    const columnWidth = 770 / Math.max(report.columns.length, 1);
    let y = 488;
    for (const [columnIndex, column] of report.columns.entries()) {
      page.drawText(safePdfText(column.label).slice(0, 20), {
        x: 34 + columnIndex * columnWidth,
        y,
        size: 8,
        font: bold,
        color: rgb(0.035, 0.102, 0.18),
      });
    }
    y -= 18;
    for (const row of pageRows) {
      for (const [columnIndex, column] of report.columns.entries()) {
        const value = row[column.key];
        const text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? "");
        page.drawText(safePdfText(text).slice(0, 22), {
          x: 34 + columnIndex * columnWidth,
          y,
          size: 7,
          font: regular,
          color: rgb(0.1, 0.1, 0.1),
        });
      }
      y -= 15;
    }
    if (report.demonstration) {
      page.drawText("DEMONSTRATION DATA", {
        x: 34,
        y: 26,
        size: 8,
        font: bold,
        color: rgb(0.65, 0.32, 0.02),
      });
    }
    page.drawText(`Page ${pageIndex + 1} of ${pages}`, {
      x: 750,
      y: 26,
      size: 8,
      font: regular,
      color: rgb(0.3, 0.3, 0.3),
    });
  }
  return document.save();
}
