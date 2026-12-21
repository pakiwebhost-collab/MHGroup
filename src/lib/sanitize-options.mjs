// Shared HTML sanitisation rules (used by the app and by the node seed scripts).
export const sanitizeOptions = {
  allowedTags: [
    "p", "br", "hr", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "sup", "sub", "span",
    "ul", "ol", "li", "blockquote", "a", "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td", "code", "pre",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesAppliedToAttributes: ["href", "src"],
  allowProtocolRelative: false,
  transformTags: {
    h1: "h2",
    a: (tagName, attribs) => {
      const href = attribs.href || "";
      const external = /^https?:\/\//i.test(href) && !/^https?:\/\/(www\.)?mhgroup\.com\.pk/i.test(href);
      const out = { ...attribs };
      if (external) {
        out.target = "_blank";
        out.rel = "noopener noreferrer";
      } else {
        delete out.target;
        delete out.rel;
        if (/^https?:\/\/(www\.)?mhgroup\.com\.pk/i.test(href)) out.href = href.replace(/^https?:\/\/(www\.)?mhgroup\.com\.pk/i, "") || "/";
      }
      return { tagName, attribs: out };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
  },
  exclusiveFilter: (frame) => frame.tag === "p" && !frame.text.trim() && !frame.mediaChildren?.length,
};
