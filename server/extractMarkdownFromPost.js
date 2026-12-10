
import * as cheerio from "cheerio";
import { NodeHtmlMarkdown } from "node-html-markdown";

const extractMarkdownFromPost = async (html) => {

    const $ = cheerio.load(html);

    // Remove embedded media and non-text content
    $(
        "img, picture, video, iframe, audio, svg, canvas, " +
        "script, style, noscript, object, embed"
    ).remove();

    // Remove embedded Discourse content
    $(
        ".youtube-onebox, .lazy-video-container, " +
        ".lightbox-wrapper, .onebox"
    ).remove();

    // Preserve visible hyperlink text, discard URLs
    $("a").each((_, el) => {
        $(el).replaceWith($(el).contents());
    });

    // Remove empty Discourse anchor elements
    $("a.anchor").remove();

    // Convert the cleaned HTML into Markdown
    const markdown = NodeHtmlMarkdown.translate(
        $("body").html() || ""
    );

    return markdown
        .replace(/\n{3,}/g, "\n\n")
        .trim();
};

export { extractMarkdownFromPost }