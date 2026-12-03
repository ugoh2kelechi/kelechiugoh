import { describe, expect, it } from "vitest";
import { readingMinutes, slugify } from "@/lib/utils";

describe("editorial utilities", () => {
  it("creates stable readable slugs", () => {
    expect(slugify("  Kéléchi Ugoh — Global & Local  ")).toBe("kelechi-ugoh-global-local");
  });

  it("uses at least one minute and rounds long reads up", () => {
    expect(readingMinutes("brief")).toBe(1);
    expect(readingMinutes(Array.from({ length: 226 }, () => "word").join(" "))).toBe(2);
  });
});
