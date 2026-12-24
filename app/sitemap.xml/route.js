import { createClient } from "@/prismicio";
import getSitemapEntries from "@/lib/sitemap-entries";

export const revalidate = 60;

const escapeXml = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// The file uploaded to the Prismic "Sitemap" document, or null if there is none.
const getUploadedSitemap = async () => {
  try {
    const doc = await createClient().getSingle("sitemap");
    const url = doc.data.file?.url;
    if (!url) return null;

    const response = await fetch(url, { next: { revalidate } });
    if (!response.ok) return null;

    const xml = (await response.text()).trim();
    return xml.startsWith("<?xml") || xml.startsWith("<urlset") ? xml : null;
  } catch {
    return null;
  }
};

const getGeneratedSitemap = async () => {
  const entries = await getSitemapEntries();
  const urls = entries.map(
    ({ url, lastModified, changeFrequency, priority }) =>
      `<url><loc>${escapeXml(url)}</loc><lastmod>${lastModified.toISOString()}</lastmod><changefreq>${changeFrequency}</changefreq><priority>${priority}</priority></url>`,
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
};

export async function GET() {
  const xml = (await getUploadedSitemap()) ?? (await getGeneratedSitemap());

  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
