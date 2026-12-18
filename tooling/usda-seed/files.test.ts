import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { parseTowns, parseZips } from "./census.ts";
import { parseTable } from "./csv.ts";
import { isZip, parseXlsx } from "./xlsx.ts";

describe("reading tables", () => {
  it("handles quotes, commas, line breaks, blank rows and Windows endings", () => {
    expect(parseTable('﻿Name,Note\r\n"A, B","say ""hi""\nthere"\r\n\r\nC,\r\n')).toEqual([{ name: "A, B", note: 'say "hi"\nthere' }, { name: "C", note: "" }]);
  });
  it("notices a file that was cut short", () => expect(() => parseTable('a\n"half')).toThrow(/cut short/));
  it("handles an empty file", () => expect(parseTable("")).toEqual([]));
});

// Lines copied from the 2025 Census files.
const places = `USPS|GEOID|NAME|INTPTLAT|INTPTLONG
NY|1|Ithaca city|42.44|-76.50
NY|2|Clinton village|43.04|-75.38
TN|3|Nashville-Davidson metropolitan government (balance)|36.17|-86.78
ID|4|Boise City city|43.60|-116.23
AL|5|Mount Olive CDP|33.67|-86.87
AL|6|Mount Olive CDP|32.9|-86.2`;
const townships = `USPS|GEOID|NAME|INTPTLAT|INTPTLONG
NY|7|Ithaca town|42.41|-76.53
NY|8|Enfield town|42.43|-76.63
PA|9|Washington township|40|-77
PA|10|Washington township|41|-78
AL|11|Autaugaville CCD|32.4|-86.7`;

it("keeps one honest center for each town name", () => {
  const towns = parseTowns(places, townships).map((t) => `${t.name} ${t.state} ${t.lat}`);
  expect(towns).toEqual(["Ithaca NY 42.44", "Clinton NY 43.04", "Nashville-Davidson TN 36.17", "Nashville TN 36.17", "Boise City ID 43.6", "Boise ID 43.6", "Enfield NY 42.43"]);
});
it("stops if the Census changes its columns", () => expect(() => parseTowns("A|B\n1|2", townships)).toThrow(/has changed/));
it("reads ZIP codes", () => expect(parseZips("GEOID|INTPTLAT|INTPTLONG\n14850|42.44|-76.49\nbad|1|1")).toEqual([{ code: "14850", lat: 42.44, lng: -76.49 }]));

/** A minimal .xlsx: a zip holding the given files, deflated the way Excel writes them. */
function zip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const body = deflateRawSync(Buffer.from(text));
    const n = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, n, body);
    centrals.push(central, n);
    offset += 30 + n.length + body.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

describe("reading .xlsx files", () => {
  const book = zip({
    "xl/workbook.xml": '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId3"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="rId3" Target="worksheets/data.xml"/></Relationships>',
    "xl/sharedStrings.xml": "<sst><si><t>Listing_ID</t></si><si><r><t>Farm </t></r><r><t>&amp; Co</t></r></si></sst>",
    "xl/worksheets/data.xml":
      '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>Name</t></is></c><c r="C1" t="str"><v>Note</v></c></row>' +
      '<row r="2"><c r="A2"><v>7</v></c><c r="B2" t="s"><v>1</v></c><c r="C2" t="str" xml:space="preserve"><v xml:space="preserve"> a &lt;b&gt; </v></c></row>' +
      '<row r="3"><c r="A3" s="1"/><c r="C3" t="str"><v>gap</v></c></row></sheetData></worksheet>',
  });
  it("reads shared, inline and plain cells, in the workbook's first sheet", () => {
    expect(parseXlsx(book)).toEqual([
      { listing_id: "7", name: "Farm & Co", note: " a <b> " },
      { listing_id: "", name: "", note: "gap" },
    ]);
  });
  it("tells an .xlsx file from a CSV by its contents", () => {
    expect([isZip(book), isZip(Buffer.from("a,b\n1,2"))]).toEqual([true, false]);
  });
  it("notices a file that was cut short", () => expect(() => parseXlsx(book.subarray(0, 40))).toThrow(/cut short/));
});
