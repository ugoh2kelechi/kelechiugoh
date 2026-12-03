import sanitizeHtml from "sanitize-html";

export function sanitizeArticleHtml(input: string) {
  return sanitizeHtml(input, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "iframe",
      "video",
      "source",
      "h1",
      "h2",
      "h3",
      "h4",
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ["src", "alt", "width", "height", "loading"],
      iframe: ["src", "title", "width", "height", "allow", "allowfullscreen"],
      video: ["src", "controls", "poster", "width", "height"],
      source: ["src", "type"],
      a: ["href", "name", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "player.vimeo.com"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "nofollow noopener noreferrer",
      }),
    },
  });
}

export function splitBodyParagraphs(html: string) {
  return sanitizeArticleHtml(html)
    .split(/(?=<p[\s>])|(?<=<\/p>)/gi)
    .map((part) => part.trim())
    .filter(Boolean);
}
