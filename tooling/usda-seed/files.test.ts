import { describe, expect, it } from "vitest";
import { parseTowns, parseZips } from "./census.ts";
import { parseTable } from "./csv.ts";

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
