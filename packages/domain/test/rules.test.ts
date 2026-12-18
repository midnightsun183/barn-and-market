import { describe, expect, it } from "vitest";
import { formatDistance, parseWhere, publicLocation, slugify, stateCode } from "../src/rules/index.ts";
import * as s from "../src/rules/shop.ts";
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
    // Forms found in USDA's farmers market and CSA files
    ["247 Waverly Road, Shelton, Connecticut 6484", { town: "Shelton", state: "CT" }],
    ["1435 E Main St Kent, Ohio 44240", { town: "Kent", state: "OH" }],
    ["7278 Ladysmith Road Ruther Glen, Virginia 22546", { town: "Ruther Glen", state: "VA" }],
    ["7th and Main Street North Little Rock, AR 72114", { town: "North Little Rock", state: "AR" }],
    ["1009 Liberty Dr. De Witt, AR 72042", { town: "De Witt", state: "AR" }],
    ["12 Main St St. Louis, MO 63101", { town: "St. Louis", state: "MO" }],
    ["Koreshan State Park, 3800 Corkscrew Rd, Estero FL 33928", { town: "Estero", state: "FL" }],
    ["49th St and Chowen Ave, Minneapolis MN 55410", { town: "Minneapolis", state: "MN" }],
    ["511 Woodland Street, Nashville, Tennessee TN", { town: "Nashville", state: "TN" }],
    ["Beaumont Texas 77707", { town: "Beaumont", state: "TX" }],
    ["Main St, Kent Oh", null],
    ["1001 Northwest 4th Street, Gainesville, FL, USA 32601", { town: "Gainesville", state: "FL" }],
    ["Pine AZ 85544, US", { town: "Pine", state: "AZ" }],
    ["3916 Pearl Rd Medina, OH 44256 Located at Medina VFW Post #5137 Parking available next door.", { town: "Medina", state: "OH" }],
    ["90 Holden St, Worcester, Massachussetts 01606", { town: "Worcester", state: "MA" }],
    ["631 Hwy 293 Emerson, GA 30137", { town: "Emerson", state: "GA" }],
    ["3106 Highway 70 West Efland, NC 27243", { town: "Efland", state: "NC" }],
    ["1st St. NW & 1st Ave. NW Hampton, IA 50441", { town: "Hampton", state: "IA" }],
    ["392 East Kentucky Dr, Hwy 60 La Center, KY 42056", { town: "La Center", state: "KY" }],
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

describe("shop rules", () => {
  it.each([["3.50", 350], ["$3.50", 350], ["3", 300], ["3.5", 350], [" 12.05 ", 1205], ["0", 0], ["9999.99", 999999]] as const)("reads %s as %i cents", (text, cents) => {
    expect(s.toCents(text)).toBe(cents);
  });
  it.each(["", "abc", "3.505", "-1", "10000", "1,000", "3.", "$"])("refuses the price %j", (text) => expect(s.toCents(text)).toBeNull());
  it("formats money and prices", () => {
    expect(s.formatCents(350)).toBe("$3.50");
    expect(s.formatCents(123456)).toBe("$1,234.56");
    expect(s.formatPrice(600, "half_dozen")).toBe("$6.00 / half dozen");
  });
  it("formats a pickup time without shifting the day", () => {
    expect(s.formatPickup({ pickupOn: "2026-12-19", startsAt: "09:00:00", endsAt: "12:00" })).toBe("Saturday, December 19 · 9:00 AM to 12:00 PM");
    expect(s.formatTime("00:30")).toBe("12:30 AM");
    expect(s.formatTime("13:05:00")).toBe("1:05 PM");
  });
  it("finds today in US Eastern time", () => {
    expect(s.todayEastern(new Date("2026-12-20T03:00:00Z"))).toBe("2026-12-19");
    expect(s.todayEastern(new Date("2026-12-20T06:00:00Z"))).toBe("2026-12-20");
    expect(s.addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  const allowed = [
    ["requested", "confirmed", "farm"], ["requested", "declined", "farm"], ["requested", "cancelled", "shopper"],
    ["confirmed", "picked_up", "farm"], ["confirmed", "cancelled", "farm"], ["confirmed", "cancelled", "shopper"],
  ];
  it("allows exactly the moves in the table, and no others", () => {
    for (const from of s.ORDER_STATUSES) for (const to of s.ORDER_STATUSES) for (const by of ["farm", "shopper"] as const) {
      const expected = allowed.some(([f, t, b]) => f === from && t === to && b === by);
      expect(s.canMove(from, to, by), `${from} -> ${to} by ${by}`).toBe(expected);
    }
  });
  it("calls an unanswered request for a past day 'Not confirmed'", () => {
    expect(s.statusLabel("requested", "2026-12-19", "2026-12-20")).toBe("Not confirmed");
    expect(s.statusLabel("requested", "2026-12-20", "2026-12-20")).toBe("Waiting for the farm");
    expect(s.statusLabel("confirmed", "2026-12-19", "2026-12-20")).toBe("Confirmed");
  });
});
