/** Reads CSV, tab or pipe separated text, including quoted cells with line breaks. */
export function parseTable(text: string, separator = ","): Record<string, string>[] {
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') cell += s[++i];
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === separator || ch === "\n") {
      rows.at(-1)?.push(cell.replace(/\r$/, ""));
      cell = "";
      if (ch === "\n") rows.push([]);
    } else cell += ch;
  }
  if (quoted) throw new Error("The file ends inside a quoted cell. It may be cut short.");
  rows.at(-1)?.push(cell);
  return toRecords(rows);
}

/** First row = column names (trimmed, lower case); blank rows dropped. */
export function toRecords(rows: string[][]): Record<string, string>[] {
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim() !== ""));
  if (!header) return [];
  const names = header.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(names.map((name, i) => [name, r[i] ?? ""])));
}
