import { EMPLOYEE_CSV_HEADERS } from "../schema/employee";

export function parseCsv(text: string): {
  headers: string[];
  rows: Array<Record<string, string>>;
} {
  const records = parseCsvRecords(text);
  const headers = (records[0] ?? []).map((header) => header.trim());
  const rows = records.slice(1).map((record) => {
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = record[index] ?? "";
    });
    return row;
  });
  return { headers, rows };
}

export function toCsv(headers: string[], rows: string[][]): string {
  return [headers, ...rows]
    .map((record) => record.map(escapeCsvField).join(","))
    .join("\n");
}

export function employeeTemplateCsv(): string {
  return `${EMPLOYEE_CSV_HEADERS.join(",")}\n`;
}

function parseCsvRecords(text: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ",") {
      row.push(field);
      field = "";
      continue;
    }
    if (char === "\n") {
      row.push(field);
      if (row.some((value) => value.trim() !== "")) {
        records.push(row);
      }
      row = [];
      field = "";
      continue;
    }
    if (char === "\r") {
      continue;
    }
    field += char;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((value) => value.trim() !== "")) {
      records.push(row);
    }
  }

  return records;
}

function escapeCsvField(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}
