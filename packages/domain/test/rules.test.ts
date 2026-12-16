import { describe, expect, it } from "vitest";
import { formatDistance, parseWhere, publicLocation, slugify, stateCode } from "../src/rules/index.ts";
import { parseUsda, redactContact, SeedSchemaError, townFromAddress } from "../src/usda/parse.ts";
import { renderNotice } from "../src/notices/templates.ts";
import { usdaRow } from "./setup.ts";

describe("what the public sees of a location", () => {
  const place = { address: "1 Mill Rd", exactPoint: { lat: 1, lng: 2 }, townPoint: { lat: 9, lng: 9 } };
  const hidden = { address: null, point: { lat: 9, lng: 9 }, pointIsExact: false };
  it.each([
    ["market is always exact", "market", false, "area", { address: "1 Mill Rd", pointIsExact: true }],
    ["unclaimed farm shows the town", "farm", false, "exact", hidden],
    ["unclaimed CSA shows the town", "csa", false, "exact", hidden],
    ["claimed farm may show its address", "farm", true, "exact", { address: "1 Mill Rd", pointIsExact: true }],
    ["claimed farm may hide it", "farm", true, "area", hidden],
    ["claimed farm may share after accepting", "farm", true, "on_acceptance", hidden],
    ["gardener can't publish a home address", "gardener", true, "exact", { ...hidden, visibility: "on_acceptance" }],
  ] as const)("%s", (_, kind, claimed, visibility, expected) => {
    expect(publicLocation({ ...place, kind, claimed, visibility })).toMatchObject(expected);
  });
  it("pins an address without coordinates to the town and says so", () => {
    expect(publicLocation({ ...place, exactPoint: null, kind: "farm", claimed: true, visibility: "exact" })).toMatchObject({ address: "1 Mill Rd", pointIsExact: false });
  });
});

it.each([
  [100, true, "Under a mile"],
  [100, false, "In your town"],
  [1700, true, "1 mile"],
  [8100, false, "About 5 miles"],
])("distance %s", (m, exact, text) => expect(formatDistance(m, exact)).toBe(text));

it.each([
  ["14850", { type: "zip", code: "14850" }],
  ["14850-1234", { type: "zip", code: "14850" }],
  ["Ithaca, NY", { type: "town", name: "Ithaca", state: "NY" }],
  ["ithaca new york", { type: "town", name: "ithaca", state: "NY" }],
  ["New York", { type: "town", name: "New York", state: null }],
  ["Ithaca", { type: "town", name: "Ithaca", state: null }],
  ["42.44, -76.5", { type: "point", lat: 42.44, lng: -76.5 }],
  ["99,-76", null], ["1485", null], ["Ithaca, ZZ", null], ["", null], [undefined, null],
])("where: %s", (text, expected) => expect(parseWhere(text)).toEqual(expected));

it.each([["Rosa's Garden & Eggs", "rosas-garden-and-eggs"], ["Ferme d'Été", "ferme-dete"], ["!!!", "farm"], ["  A  ", "a"]])("slug: %s", (a, b) => expect(slugify(a)).toBe(b));
it("state names", () => expect([stateCode("ny"), stateCode("New York"), stateCode("Narnia")]).toEqual(["NY", "NY", null]));

describe("reading USDA files", () => {
  it.each([
    ["12 Mill Rd, Ithaca, New York 14850", { town: "Ithaca", state: "NY" }],
    ["12 Mill Rd, Ithaca, NY, 14850", { town: "Ithaca", state: "NY" }],
    ["12 Mill Rd, Ithaca, NY 14850, USA", { town: "Ithaca", state: "NY" }],
    ["Ithaca, NY", { town: "Ithaca", state: "NY" }],
    ["12 Mill Rd Ithaca", null],
    ["", null],
  ])("%s", (address, expected) => expect(townFromAddress(address)).toEqual(expected));

  it("stops when a column is missing or the file is empty", () => {
    expect(() => parseUsda([{ listing_id: "1", listing_name: "A" }])).toThrow(SeedSchemaError);
    expect(() => parseUsda([])).toThrow(SeedSchemaError);
  });
  it("keeps good rows and explains bad ones", () => {
    const a = usdaRow();
    const { farms, issues } = parseUsda([a, { ...a }, usdaRow({ listing_name: "" }), usdaRow({ location_address: "somewhere" })]);
    expect(farms).toHaveLength(1);
    expect(issues).toEqual([
      { row: 3, reason: "Repeated ID" },
      { row: 4, reason: "No ID or name" },
      { row: 5, reason: "Can't read the town" },
    ]);
  });
  it("drops unsafe websites, HTML and impossible map points", () => {
    const { farms } = parseUsda([usdaRow({ media_website: "javascript:alert(1)", listing_desc: "<script>x</script>Hi", location_y: "0" })]);
    expect(farms[0]).toMatchObject({ website: null, description: "x Hi", point: null });
  });
  it("removes contact details from descriptions", () => {
    expect(redactContact("Visit 88 Secret Hollow Rd. or call (607) 555-0123, me@farm.com. Eggs!")).not.toMatch(/Secret|555|@/);
  });
});

describe("emails", () => {
  const site = { name: "Barn & Market", url: "https://x.test" };
  it("can't be given extra headers through a farm name", () => {
    expect(renderNotice("team_claim", { farm: "A\r\nBcc: x@y.z" }, site).subject).not.toMatch(/[\r\n]/);
  });
  it("fails loudly on an unknown kind", () => expect(() => renderNotice("nope", {}, site)).toThrow());
});
