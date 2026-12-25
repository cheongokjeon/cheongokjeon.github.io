// Runs before every render (see _quarto.yml). Turns data/*.yml into the page
// fragments, RSS feed and sitemap. Uses only what ships with Quarto.
import { parse } from "stdlib/yaml";

const SITE = "https://cheongokjeon.github.io/";
const read = (file: string) => {
  try {
    return parse(Deno.readTextFileSync(file)) as any;
  } catch (e) {
    throw new Error(`${file} could not be read. Check its indentation and quotes.\n${(e as Error).message}`);
  }
};
const esc = (s: unknown) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const need = (item: any, keys: string[], file: string) => {
  for (const k of keys) {
    if (!item[k]) throw new Error(`${file}: an entry has no "${k}": ${JSON.stringify(item).slice(0, 120)}`);
  }
};
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

// News
const news = read("data/news.yml") as any[];
for (const n of news) {
  need(n, ["date", "kind", "text"], "data/news.yml");
  n.date = String(n.date);
  if (!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(n.date)) {
    throw new Error(`data/news.yml: write the date as YYYY or YYYY-MM, not "${n.date}"`);
  }
}
const year = (n: any) => n.date.slice(0, 4);
const month = (n: any) => n.date.length > 4 ? MONTHS[Number(n.date.slice(5)) - 1] : "";
const newsId = (n: any) => {
  const same = news.filter((m) => m.date === n.date);
  return n.date + (same.length > 1 ? "-" + (same.length - same.indexOf(n)) : "");
};
const newsItem = (n: any, showYear: boolean) => {
  const when = [month(n), showYear ? year(n) : ""].filter(Boolean).join(" ");
  const text = n.link ? `<a href="${esc(n.link)}">${esc(n.text)}</a>` : esc(n.text);
  const photo = n.photo && !showYear
    ? `<img src="${esc(n.photo)}" alt="${esc(n.alt ?? "")}" loading="lazy">` : "";
  const id = showYear ? "" : ` id="n-${newsId(n)}"`;
  return `<li${id}><div class="when"><time datetime="${n.date}">${when}</time>${n.logo && !showYear ? `<img src="${esc(n.logo)}" alt="" loading="lazy">` : ""}</div><div><span class="kind">${esc(n.kind)}</span><p>${text}</p>${photo}</div></li>`;
};
const years = [...new Set(news.map(year))];
const newsHome = `<ul class="news">\n${news.slice(0, 4).map((n) => newsItem(n, true)).join("\n")}\n</ul>\n`;
const newsAll = years.map((y) =>
  `<section class="year"><h2>${y}</h2><ul class="news">\n${
    news.filter((n) => year(n) === y).map((n) => newsItem(n, false)).join("\n")
  }\n</ul></section>`
).join("\n") + "\n";

// Publications
const side = (e: any) =>
  `<div class="venue">${e.logo ? `<img src="${esc(e.logo)}" alt="" loading="lazy">` : ""}<span>${e.year}</span></div>`;
const pubs = read("data/publications.yml");
const people = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const doi = (p: any) => "https://doi.org/" + p.doi;
const kci = (p: any) =>
  "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=" + p.kci;
const links = (list: (string | false | undefined)[]) => {
  const some = list.filter(Boolean);
  return some.length ? `<p class="links">${some.join("")}</p>` : "";
};
const papers = pubs.papers.map((p: any) => {
  need(p, ["id", "year", "title", "authors", "journal", "doi"], "data/publications.yml");
  return `<article class="paper" id="${esc(p.id)}">
${side(p)}
<h3>${esc(p.title)}</h3>
${p.korean ? `<p class="korean" lang="ko">${esc(p.korean)}</p>` : ""}
<p>${people(p.authors)}${p.role ? ` (${esc(p.role.toLowerCase())})` : ""}</p>
<p><i>${esc(p.journal)}</i>${p.pages ? ", " + esc(p.pages) : ""}</p>
${p.summary ? `<p class="finding">${esc(p.summary)}</p>` : ""}
${links([
    `<a href="${doi(p)}">DOI ↗</a>`,
    p.kci && `<a href="${kci(p)}">KCI ↗</a>`,
    p.code && `<a href="${esc(p.code)}">Code ↗</a>`,
    p.data && `<a href="${esc(p.data)}">Data ↗</a>`,
    p.demo && `<a href="${esc(p.demo)}">Interactive example</a>`,
  ])}
</article>`;
}).join("\n") + "\n";
const talks = pubs.talks.map((t: any) => {
  need(t, ["id", "year", "title", "authors", "event"], "data/publications.yml");
  const thumb = t.poster && t.image
    ? `<a class="thumb" href="${esc(t.poster)}" tabindex="-1" aria-hidden="true"><img src="${esc(t.image)}" alt="" width="640" height="905" loading="lazy"></a>\n` : "";
  return `<article class="paper${thumb ? " with-thumb" : ""}" id="${esc(t.id)}">
${side(t)}
${thumb}<h3>${esc(t.title)}</h3>
<p>${people(t.authors)}${t.role ? `. ${esc(t.role)}` : ""}</p>
<p>${esc(t.event)}</p>
${t.summary ? `<p class="finding">${esc(t.summary)}</p>` : ""}
${links([
    t.poster && `<a href="${esc(t.poster)}">Poster PDF${t.size ? ` (${esc(t.size)})` : ""}</a>`,
    t.slides && `<a href="${esc(t.slides)}">Slides${t.size ? ` (${esc(t.size)})` : ""}</a>`,
  ])}
</article>`;
}).join("\n") + "\n";
const selected = pubs.papers.filter((p: any) => p.selected).map((p: any) =>
  `<a class="entry" href="publications.html#${esc(p.id)}"><b>${esc(p.short ?? p.title)}</b><span>${esc(p.journal)}, ${p.year}</span>${p.logo ? `<img src="${esc(p.logo)}" alt="" loading="lazy">` : ""}</a>`
).join("\n") + "\n";

// Search index: papers, talks, news, and the headed parts of every other page.
type Entry = { t: string; u: string; k: string; x: string };
const index: Entry[] = [];
const plain = (html: string) =>
  html.replace(/<(script|style|noscript|svg|pre|dl|select)\b[\s\S]*?<\/\1>/g, " ").replace(/\{\{<.*?>\}\}|<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\{#[^}]*\}|:::.*|[*`]/g, "").replace(/\s+/g, " ").trim();
for (const p of pubs.papers) {
  index.push({ t: p.title, u: `publications.html#${p.id}`, k: "Paper", x: plain([p.short, p.summary, p.korean, p.authors, p.journal, p.year, p.keywords].filter(Boolean).map((v) => String(v).replace(/\.$/, "")).join(". ")) });
}
for (const t of pubs.talks) {
  index.push({ t: t.title, u: `publications.html#${t.id}`, k: /^Poster/.test(t.role ?? "") ? "Poster" : "Talk", x: plain([t.summary, t.event, t.year, t.korean, t.authors, t.keywords].filter(Boolean).map((v) => String(v).replace(/\.$/, "")).join(". ")) });
}
for (const n of news) index.push({ t: n.text, u: `news.html#n-${newsId(n)}`, k: "News", x: `${n.kind}. ${month(n)} ${year(n)}` });
const KINDS: Record<string, string> = { research: "Research", about: "About" };
for (const f of [...Deno.readDirSync(".")].map((d) => d.name).filter((d) => d.endsWith(".qmd")).sort()) {
  const slug = f.replace(/\.qmd$/, "");
  if (["index", "404", "news", "publications", "notes", "credits"].includes(slug)) continue;
  const [, head, body] = Deno.readTextFileSync(f).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)!;
  const meta = parse(head) as any, page = slug + ".html", kind = KINDS[slug] ?? "Note";
  const html = body.replace(/```(\{=html\})?/g, "").replace(/^(#{1,2}) (.+?)(?: \{#([\w-]+)\})?$/gm, (_, h, t, id) => `<h${h.length}${id ? ` id="${id}"` : ""}>${t}</h${h.length}>`);
  let anchor = "";
  const parts = html.split(/(?=<section\b|<h2\b|<article\b)/);
  let intro = "";
  for (const part of parts) {
    const id = part.match(/^<(?:section|h2|article)\b[^>]*\bid="([\w-]+)"/)?.[1];
    if (part.startsWith("<section")) anchor = id ?? "";
    const h2 = part.match(part.startsWith("<article") ? /<h3\b[^>]*>([\s\S]*?)<\/h3>/ : /<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    const text = plain(h2 ? part.slice(part.indexOf(h2[0]) + h2[0].length) : part.replace(/<h1[\s\S]*?<\/h1>/, ""));
    if (h2) {
      const to = id && !part.startsWith("<section") ? id : anchor;
      index.push({ t: plain(h2[1]), u: page + (to ? "#" + to : ""), k: kind, x: text });
    } else intro += " " + text;
  }
  index.push({ t: meta.title, u: page, k: kind, x: plain([meta.description, intro, meta.keywords].filter(Boolean).join(" ")) });
}

// Write only what changed, so that `quarto preview` does not loop.
const write = (file: string, text: string) => {
  try {
    if (Deno.readTextFileSync(file) === text) return;
  } catch { /* new file */ }
  Deno.writeTextFileSync(file, text);
};
Deno.mkdirSync("_generated", { recursive: true });
write("_generated/news-home.html", newsHome);
write("_generated/news-all.html", newsAll);
write("_generated/papers.html", papers);
write("_generated/talks.html", talks);
write("_generated/selected.html", selected);
write("assets/search-index.js", "// Made by scripts/build.ts\nwindow.searchIndex=" + JSON.stringify(index).replace(/</g, "\\u003c") + ";\n");

// RSS feed
const absolute = (link: string) => new URL(link, SITE).href;
const items = news.map((n) => {
  const when = new Date(Date.UTC(Number(year(n)), n.date.length > 4 ? Number(n.date.slice(5)) - 1 : 0, 1));
  const title = n.text.length > 90 ? n.text.slice(0, 87).replace(/\s+\S*$/, "") + "…" : n.text;
  return `<item><title>${esc(title)}</title><link>${esc(absolute(n.link ?? "news.html"))}</link>` +
    `<guid isPermaLink="false">${esc(n.date + ": " + title)}</guid><pubDate>${when.toUTCString()}</pubDate>` +
    `<category>${esc(n.kind)}</category><description>${esc(n.text)}</description></item>`;
}).join("\n");
write("index.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Cheongok Jeon: news</title><link>${SITE}news.html</link>
<description>Papers, talks and milestones from Cheongok Jeon</description>
${items}
</channel></rss>
`);

// Sitemap: every page except the 404
const pages = [...Deno.readDirSync(".")].map((f) => f.name)
  .filter((f) => f.endsWith(".qmd") && !f.startsWith("_") && f !== "404.qmd")
  .map((f) => f === "index.qmd" ? "" : f.replace(/\.qmd$/, ".html")).sort();
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join("\n")}
</urlset>
`);
