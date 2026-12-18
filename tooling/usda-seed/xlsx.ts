// Reads the first sheet of an Excel .xlsx file, the format usdalocalfoodportal.com downloads in.
// An .xlsx file is a zip of XML files, so this needs only Node's own zlib: no spreadsheet library.
import { inflateRawSync } from "node:zlib";
import { toRecords } from "./csv.ts";

/** Is this a zip file (and so possibly .xlsx), whatever its name says? */
export const isZip = (data: Buffer) => data.length > 4 && data.readUInt32LE(0) === 0x04034b50;

/** The files inside a zip, by name. Handles stored and deflated entries, which is all Excel writes. */
export function unzip(data: Buffer): Map<string, Buffer> {
  let end = data.length - 22;
  while (end >= 0 && data.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("This is not a complete .xlsx file. It may be cut short.");
  const count = data.readUInt16LE(end + 10);
  let at = data.readUInt32LE(end + 16);
  const files = new Map<string, Buffer>();
  for (let i = 0; i < count; i++) {
    if (data.readUInt32LE(at) !== 0x02014b50) throw new Error("The .xlsx file is damaged.");
    const method = data.readUInt16LE(at + 10);
    const size = data.readUInt32LE(at + 20);
    const nameLength = data.readUInt16LE(at + 28);
    const skip = nameLength + data.readUInt16LE(at + 30) + data.readUInt16LE(at + 32);
    const local = data.readUInt32LE(at + 42);
    const name = data.toString("utf8", at + 46, at + 46 + nameLength);
    if (size === 0xffffffff || local === 0xffffffff) throw new Error("The .xlsx file is too large to read here. Save it as CSV instead.");
    const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
    const body = data.subarray(start, start + size);
    if (method !== 0 && method !== 8) throw new Error(`The .xlsx file uses an unknown compression (${method}).`);
    files.set(name, method === 8 ? inflateRawSync(body) : body);
    at += 46 + skip;
  }
  return files;
}

const unescape = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, hex: string, dec: string, named: string) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[named.toLowerCase()]!,
  );
/** The text of every <t> inside a piece of XML: rich text splits one cell's text into several. */
const textOf = (xml: string) => unescape([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

/** "C7" --> 2 */
function column(ref: string): number {
  let n = 0;
  for (const ch of /^[A-Z]+/.exec(ref)?.[0] ?? "") n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
}

/** The first sheet as rows of text, the way parseTable returns a CSV file. */
export function parseXlsx(data: Buffer): Record<string, string>[] {
  const files = unzip(data);
  const read = (name: string) => files.get(name)?.toString("utf8");
  const shared = [...(read("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]!));

  // The first sheet in the workbook's own order, which need not be sheet1.xml.
  const firstId = attr(/<sheet\s[^>]*>/.exec(read("xl/workbook.xml") ?? "")?.[0] ?? "", "r:id");
  const rels = [...(read("xl/_rels/workbook.xml.rels") ?? "").matchAll(/<Relationship\s[^>]*>/g)].map((m) => m[0]);
  const target = rels.find((r) => attr(r, "Id") === firstId);
  const path = target ? `xl/${attr(target, "Target")!.replace(/^\/?xl\//, "")}` : "xl/worksheets/sheet1.xml";
  const sheet = read(path);
  if (!sheet) throw new Error("The .xlsx file has no sheet to read.");

  const rows: string[][] = [];
  for (const [, rowXml] of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const [, open, inner = ""] of rowXml!.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const type = attr(open!, "t");
      const value = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(inner)?.[1];
      const text = type === "s" ? (shared[Number(value)] ?? "") : type === "inlineStr" ? textOf(inner) : unescape(value ?? "");
      const ref = attr(open!, "r");
      row[ref ? column(ref) : row.length] = text;
    }
    rows.push(Array.from(row, (c) => c ?? ""));
  }
  return toRecords(rows);
}
