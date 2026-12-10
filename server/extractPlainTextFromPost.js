import * as cheerio from "cheerio";

const extractPlainTextFromPost = (html) => {

    const $ = cheerio.load(html);

    // Remove embedded content and elements that shouldn't contribute text
    $("img, video, iframe, svg, script, style, audio, canvas").remove();

    // Extract text, preserving paragraph boundaries
    $("br").replaceWith("\n");

    $("p, div, h1, h2, h3, h4, h5, h6, li, blockquote, pre").each((_, el) => {
        $(el).append("\n");
    });

    return $("body")
        .text()
        .replace(/[ \t]+/g, " ")
        .replace(/\n[ \t]+/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
};

export { extractPlainTextFromPost }