import { describe, expect, it } from "vitest";
import { sanitizeArticleHtml, splitBodyParagraphs } from "@/lib/html";

describe("editorial HTML sanitization", () => {
  it("removes executable markup while preserving editorial formatting", () => {
    const result = sanitizeArticleHtml(
      '<p onclick="alert(1)">Verified <strong>facts</strong>.</p><script>alert(1)</script>',
    );
    expect(result).toContain("<p>Verified <strong>facts</strong>.</p>");
    expect(result).not.toContain("<script");
    expect(result).not.toContain("onclick");
  });

  it("allows only trusted embedded video hosts", () => {
    const result = sanitizeArticleHtml(
      '<iframe src="https://www.youtube.com/embed/abc"></iframe><iframe src="https://evil.example/embed"></iframe>',
    );
    expect(result).toContain("www.youtube.com");
    expect(result).not.toContain("evil.example");
  });

  it("splits body markup into injectable paragraph blocks", () => {
    const parts = splitBodyParagraphs("<p>One</p><p>Two</p><h2>Context</h2>");
    expect(parts).toEqual(["<p>One</p>", "<p>Two</p>", "<h2>Context</h2>"]);
  });
});
