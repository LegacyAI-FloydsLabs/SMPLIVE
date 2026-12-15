import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDirectory = path.join(siteRoot, "public");
const indianapolisCity = {
  "@type": "City",
  name: "Indianapolis",
  containedInPlace: { "@type": "AdministrativeArea", name: "Marion County, IN" },
};
// Broad Ripple, Castleton and Keystone at the Crossing are Indianapolis
// neighborhoods, not municipalities, so they are typed Place inside the city.
const neighborhoods = new Set(["Broad Ripple", "Castleton", "Keystone at the Crossing"]);
const serviceAreas = [
  ["Indianapolis", "Marion County, IN"],
  ["Carmel", "Hamilton County, IN"],
  ["Fishers", "Hamilton County, IN"],
  ["Westfield", "Hamilton County, IN"],
  ["Noblesville", "Hamilton County, IN"],
  ["Broad Ripple", "Marion County, IN"],
  ["Castleton", "Marion County, IN"],
  ["Keystone at the Crossing", "Marion County, IN"],
  ["Pendleton", "Madison County, IN"],
  ["Greenwood", "Johnson County, IN"],
  ["Zionsville", "Boone County, IN"],
  ["Fortville", "Hancock County, IN"],
  ["McCordsville", "Hancock County, IN"],
].map(([name, county]) => areaNode(name, county));

function areaNode(name, county) {
  return neighborhoods.has(name)
    ? { "@type": "Place", name, containedInPlace: indianapolisCity }
    : { "@type": "City", name, containedInPlace: { "@type": "AdministrativeArea", name: county } };
}

const canonicalBase = "https://simplemanplumbing.tech";
const sameAs = [
  "https://www.bbb.org/us/in/fortville/profile/plumber/simple-man-plumbing-llc-0382-90071735",
  "https://www.facebook.com/profile.php?id=61587407382560",
  "https://nextdoor.com/pages/simple-man-plumbing-fortville-in/",
  // Google Business Profile, verified 2026-12-14 by name, phone, website and 24-hour hours.
  "https://www.google.com/maps?cid=17278441355743478638",
  // Profile pages only. The kgmid search URL and the unconfirmed Yelp listing
  // stay in the registry (google_business_profile, other_listings_2026_12_14).
];
// Locality only: no street address is published (registry: business_identity).
const businessAddress = {
  "@type": "PostalAddress",
  addressLocality: "Fortville",
  addressRegion: "IN",
  addressCountry: "US",
};
const davidCredential = {
  "@type": "EducationalOccupationalCredential",
  credentialCategory: "Indiana Plumbing Contractor license",
  identifier: "PC12300114",
  expires: "2027-12-31",
  recognizedBy: {
    "@type": "Organization",
    name: "Indiana Professional Licensing Agency",
    url: "https://www.in.gov/pla/",
  },
};
const davidExpertise = [
  "Residential plumbing",
  "Plumbing repair",
  "Water heater installation",
  "Sump pump systems",
  "Drainage and flood prevention",
  "Water softeners and filtration",
];

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&middot;/gi, "·")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"');
}

function textFromHtml(value) {
  return decodeEntities(value.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function hasType(node, expected) {
  return (Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]]).includes(expected);
}

function visibleFaqs(html) {
  return [...html.matchAll(/<details\b[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<div[^>]*>([\s\S]*?)<\/div>\s*<\/details>/gi)]
    .map((match) => ({ question: textFromHtml(match[1]), answer: textFromHtml(match[2]) }))
    .filter(({ question, answer }) => question && answer);
}

function metaDescription(html) {
  const tag = /<meta\s+[^>]*name=["']description["'][^>]*>/i.exec(html)?.[0] ?? "";
  return decodeEntities(/content=(["'])([\s\S]*?)\1/i.exec(tag)?.[2] ?? "");
}

function pageTitle(html) {
  return textFromHtml(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "");
}

function visibleUpdatedDate(html) {
  const match = /Last updated:\s*([A-Z][a-z]+)\s+(\d{1,2}),\s+(\d{4})/i.exec(textFromHtml(html));
  if (!match) return null;
  const months = {
    january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
    july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
  };
  const month = months[match[1].toLowerCase()];
  return month ? `${match[3]}-${month}-${match[2].padStart(2, "0")}` : null;
}

function mainWordCount(html) {
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] ?? "";
  return textFromHtml(main).match(/[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*/g)?.length ?? 0;
}

function sitemapDates(xml) {
  const dates = new Map();
  for (const [, loc, lastmod] of xml.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)) {
    const file = loc.replace(`${canonicalBase}/`, "") || "index.html";
    dates.set(file, lastmod);
  }
  return dates;
}

function glossaries(html) {
  return [...html.matchAll(/<dl class="glossary" data-glossary="([^"]+)">([\s\S]*?)<\/dl>/gi)].map((match) => ({
    name: decodeEntities(match[1]),
    terms: [...match[2].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/gi)].map((term) => ({
      name: textFromHtml(term[1]),
      description: textFromHtml(term[2]).replace(/\s+([.,;:!?])/g, "$1"),
    })),
  }));
}

function howTos(html) {
  return [...html.matchAll(/<ol class="steps-list" data-howto="([^"]+)">([\s\S]*?)<\/ol>/gi)].map((match) => ({
    name: decodeEntities(match[1]),
    steps: [...match[2].matchAll(/<li>\s*<strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/li>/gi)].map((step) => ({
      name: textFromHtml(step[1]).replace(/\.$/, ""),
      text: textFromHtml(`${step[1]} ${step[2]}`).replace(/\s+([.,;:!?])/g, "$1"),
    })),
  }));
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Google rating: one source of truth in the registry, written into every
// <span data-gbp="..."> so the visible rating, count and date never drift apart.
const registry = JSON.parse(await readFile(path.join(siteRoot, "data", "site-facts.json"), "utf8"));
const googleRating = registry.google_business_profile.rating;
const ratingText = {
  rating: googleRating.stars.toFixed(1),
  count: String(googleRating.review_count),
  "as-of": new Date(`${googleRating.as_of}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }),
  stars: "&#9733;".repeat(Math.round(googleRating.stars)) + "&#9734;".repeat(5 - Math.round(googleRating.stars)),
};
let ratingFiles = 0;
for (const file of (await readdir(publicDirectory)).filter((name) => name.endsWith(".html"))) {
  const sourcePath = path.join(publicDirectory, file);
  const html = await readFile(sourcePath, "utf8");
  const updated = html.replace(/(<span\b[^>]*\bdata-gbp="([a-z-]+)"[^>]*>)[^<]*(<\/span>)/g, (whole, open, key, close) => {
    if (!(key in ratingText)) throw new Error(`${file}: unknown data-gbp field "${key}"`);
    return open + ratingText[key] + close;
  });
  if (updated !== html) {
    await writeFile(sourcePath, updated);
    ratingFiles += 1;
  }
}
console.log(`Synchronized the Google rating in ${ratingFiles} page(s).`);

const lastModified = sitemapDates(await readFile(path.join(publicDirectory, "sitemap.xml"), "utf8"));
const files = (await readdir(publicDirectory)).filter((file) => file.endsWith(".html"));
let changedFiles = 0;

for (const file of files) {
  const sourcePath = path.join(publicDirectory, file);
  const html = await readFile(sourcePath, "utf8");
  const match = /(<script\s+type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/i.exec(html);
  if (!match) continue;

  const document = JSON.parse(match[2]);
  let graph = document["@graph"] ?? [];
  let changed = false;

  const webPage = graph.find((node) => hasType(node, "WebPage"));
  const title = pageTitle(html);
  const description = metaDescription(html);
  if (webPage) {
    if (title) webPage.name = title;
    if (description) webPage.description = description;
    const modified = lastModified.get(file);
    if (modified) webPage.dateModified = modified;
    if (/<p class="byline">/.test(html)) {
      webPage.author = { "@id": `${canonicalBase}/#david-kropczynski` };
      webPage.reviewedBy = { "@id": `${canonicalBase}/#david-kropczynski` };
    }
    changed = true;
  }

  for (const organization of graph.filter((node) => hasType(node, "Organization"))) {
    organization.description = "Licensed, owner-led residential plumber based in Fortville, Indiana, serving Indianapolis and the Northside. Open 24 hours, 7 days a week.";
    delete organization.priceRange;
    organization.address = businessAddress;
    organization.areaServed = serviceAreas;
    organization.sameAs = sameAs;
    organization.knowsAbout = davidExpertise;
    // Open 24 hours, 7 days a week, matching the Google Business Profile (directive 2026-12-11).
    organization.openingHoursSpecification = {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "00:00",
      closes: "23:59",
    };
    changed = true;
  }

  // Estimates are deliberately kept out of search markup until the owner has
  // approved an effective date, scope, and terms for every published price.
  if (file === "services.html") {
    graph = graph.filter((node) => !hasType(node, "OfferCatalog"));
    for (const service of graph.filter((node) => hasType(node, "Service"))) {
      delete service.hasOfferCatalog;
    }
    document["@graph"] = graph;
    changed = true;
  }

  for (const person of graph.filter((node) => hasType(node, "Person") && node.name === "David Kropczynski")) {
    person.knowsAbout = davidExpertise;
    person.url = `${canonicalBase}/about.html`;
    person.image = `${canonicalBase}/assets/dave-portrait.jpg`;
    changed = true;
  }

  // Neighborhood pages describe an Indianapolis neighborhood, not a city.
  for (const service of graph.filter((node) => hasType(node, "Service"))) {
    const area = service.areaServed;
    if (Array.isArray(area)) {
      service.areaServed = serviceAreas;
      changed = true;
    } else if (area && neighborhoods.has(area.name)) {
      service.areaServed = areaNode(area.name);
      changed = true;
    }
  }

  const pageId = webPage?.["@id"];
  const generatedIds = new Set();
  for (const glossary of glossaries(html)) {
    const id = `${webPage?.url}#terms-${slug(glossary.name)}`;
    generatedIds.add(id);
    graph = graph.filter((node) => node["@id"] !== id);
    graph.push({
      "@type": "DefinedTermSet",
      "@id": id,
      name: glossary.name,
      isPartOf: pageId ? { "@id": pageId } : undefined,
      hasDefinedTerm: glossary.terms.map((term) => ({ "@type": "DefinedTerm", name: term.name, description: term.description })),
    });
  }
  for (const howTo of howTos(html)) {
    const id = `${webPage?.url}#howto-${slug(howTo.name)}`;
    generatedIds.add(id);
    graph = graph.filter((node) => node["@id"] !== id);
    graph.push({
      "@type": "HowTo",
      "@id": id,
      name: howTo.name,
      isPartOf: pageId ? { "@id": pageId } : undefined,
      step: howTo.steps.map((step, index) => ({ "@type": "HowToStep", position: index + 1, name: step.name, text: step.text })),
    });
  }
  // Drop generated nodes whose source block no longer exists on the page.
  graph = graph.filter((node) => !(hasType(node, "DefinedTermSet") || hasType(node, "HowTo")) || generatedIds.has(node["@id"]));
  document["@graph"] = graph;
  changed = true;

  let faqPage = graph.find((node) => hasType(node, "FAQPage"));
  const faqs = visibleFaqs(html);
  if (faqs.length > 0) {
    if (!faqPage) {
      const pageUrl = webPage?.url;
      faqPage = {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntityOfPage: webPage?.["@id"] ? { "@id": webPage["@id"] } : undefined,
      };
      graph.push(faqPage);
    }
    faqPage.mainEntity = faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    }));
    changed = true;
  }

  const article = graph.find((node) => hasType(node, "BlogPosting") || hasType(node, "Article"));
  if (article) {
    const headline = textFromHtml(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? "");
    const dateModified = visibleUpdatedDate(html);
    if (headline) article.headline = headline;
    if (description) article.description = description;
    if (dateModified) article.dateModified = dateModified;
    article.wordCount = String(mainWordCount(html));
    changed = true;
  }

  if (file === "flood-prevention-sump-pumps.html") {
    const person = graph.find((node) => hasType(node, "Person") && node.name === "David Kropczynski");
    const service = graph.find((node) => hasType(node, "Service"));
    if (person) person.hasCredential = davidCredential;
    if (service) service.areaServed = serviceAreas;
    changed = true;
  }

  if (changed) {
    const indentation = file === "flood-prevention-sump-pumps.html" ? 2 : undefined;
    const serializedDocument = JSON.stringify(document, null, indentation);
    if (serializedDocument !== match[2]) {
      const updatedHtml = html.replace(match[0], `${match[1]}${serializedDocument}${match[3]}`);
      await writeFile(sourcePath, updatedHtml);
      changedFiles += 1;
    }
  }
}

console.log(`Synchronized visible FAQ and article schema content in ${changedFiles} page(s).`);
