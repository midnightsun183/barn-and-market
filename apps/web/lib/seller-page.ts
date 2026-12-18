import "server-only";
import { getSellerToEdit } from "@bam/domain";
import { notFound } from "next/navigation";
import { db, requirePerson } from "./server.ts";

export const isId = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);

/**
 * Every /sell/[id]/* page starts here: a well-formed id, a signed-in person who runs
 * this page, or a 404. Strangers get the same 404 as a missing page.
 */
export async function loadSeller(id: string, path: string, ...otherIds: string[]) {
  if (!isId(id) || !otherIds.every(isId)) notFound();
  const person = await requirePerson(path);
  const seller = await getSellerToEdit(db(), person.id, id);
  if (!seller) notFound();
  return { person, seller };
}
