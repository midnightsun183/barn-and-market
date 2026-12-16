// Made-up farms for trying the site on this computer. Never load these anywhere public.
import { createDatabase } from "@bam/db";
import { execute, importUsdaBatch, parseUsda, saveTowns, type CommandOf } from "@bam/domain";

const url = process.env.DATABASE_URL ?? "";
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error("Sample data only goes into a database on this computer.");
const db = createDatabase(url, 1);
const run = async <T>(command: CommandOf<T>, input: unknown) => {
  const result = await execute({ db, secret: "" }, command, { type: "system", job: "sample" }, input);
  if (!result.ok) throw new Error(JSON.stringify(result.error));
};
await run(saveTowns, {
  towns: [
    ["Ithaca", "NY", 42.4439, -76.5019], ["Trumansburg", "NY", 42.5401, -76.6613], ["Lansing", "NY", 42.4903, -76.4867], ["Dryden", "NY", 42.4912, -76.2983],
    ["Groton", "NY", 42.5867, -76.3639], ["Newfield", "NY", 42.3593, -76.5929], ["Cortland", "NY", 42.6004, -76.1782], ["Springfield", "IL", 39.7911, -89.6446], ["Springfield", "MA", 42.1155, -72.54],
  ].map(([name, state, lat, lng]) => ({ name, state, lat, lng })),
  zips: [["14850", 42.4406, -76.4966], ["14886", 42.5311, -76.6579], ["13053", 42.4725, -76.2809]].map(([code, lat, lng]) => ({ code, lat, lng })),
});
const farms: [source: string, kind: string, name: string, town: string, about: string][] = [
  ["onfarmmarket", "stand", "Miller Hill Farm", "Lansing", "Sweet corn, peppers and tomatoes from the stand at the end of the drive."],
  ["csa", "csa", "Two Creeks CSA", "Trumansburg", "A 22-week vegetable share with weekly pickup."],
  ["csa", "csa", "Hollow Road Eggs & Greens", "Dryden", "Eggs and salad greens all year."],
  ["farmersmarket", "market", "Saturday Farmers Market", "Ithaca", "Growers and bakers from across the county."],
  ["agritourism", "farm", "Ridgeline Pastures", "Newfield", "Pork, chicken and beef raised on grass."],
  ["onfarmmarket", "stand", "Long View Orchard", "Groton", "Apples, pears and cider in the fall."],
  ["agritourism", "farm", "Fall Creek Berry Farm", "Dryden", "Pick your own strawberries and blueberries."],
  ["farmersmarket", "market", "Cortland Main Street Market", "Cortland", "Produce, honey and maple syrup."],
];
for (const [i, [source, kind, name, town, about]] of farms.entries()) {
  const { farms: parsed } = parseUsda([{
    listing_id: `sample-${i}`, listing_name: name, location_address: `${100 + i} Sample Rd, ${town}, NY`, listing_desc: about,
    location_x: String(-76.4 - i / 50), location_y: String(42.45 + i / 60), contact_email: i === 7 ? "" : `farm${i}@example.test`, media_website: i % 3 === 0 ? "example.com" : "",
  }]);
  await run(importUsdaBatch, { source, kind, farms: parsed });
}
console.log(`Added ${farms.length} made-up farms around Ithaca, NY.`);
await db.destroy();
