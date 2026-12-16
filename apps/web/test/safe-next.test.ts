import { expect, it } from "vitest";
import { safeNext } from "../lib/safe-next.ts";

it.each(["//evil.test", "/\\evil.test", "https://evil.test", "javascript:alert(1)", "/a\nb", "/a\\b", "", undefined, ["/a"]])("sends %j home instead", (next) => expect(safeNext(next)).toBe("/"));
it.each(["/sell", "/claim/a-farm?review=1", "/"])("allows %s", (next) => expect(safeNext(next)).toBe(next));
