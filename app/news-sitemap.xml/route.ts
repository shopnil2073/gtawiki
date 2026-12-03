import { getAllPosts } from "@/lib/posts";
import { siteConfig, postPath } from "@/lib/site";

export const dynamic = "force-dynamic";

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "&": return "&amp;";
      case "'": return "&apos;";
      case '"': return "&quot;";
      default: return c;
    }
  });
}

export async function GET() {
  const posts = getAllPosts();
  const now = Date.now();
  const fortyEightHoursMs = 48 * 60 * 60 * 1000;

  // শুধু গত ৪৮ ঘণ্টার পোস্ট ফিল্টার করা হচ্ছে
  const recentPosts = posts.filter((post: any) => {
    const rawDate = post.updatedAt || post.publishedAt || post.date;
    if (!rawDate) return false;
    const postTime = new Date(rawDate).getTime();
    return !isNaN(postTime) && now - postTime <= fortyEightHoursMs;
  });

  // যদি গত ৪৮ ঘণ্টায় কোনো পোস্ট না থাকে, তবে সর্বশেষ ২টি পোস্ট দেখাবে যাতে ফাইলটি খালি না থাকে
  const targetPosts = recentPosts.length > 0 ? recentPosts : posts.slice(0, 2);

  const itemsXml = targetPosts
    .map((post: any) => {
      const rawDate = post.updatedAt || post.publishedAt || post.date || new Date().toISOString();
      const pubDate = new Date(rawDate).toISOString();
      const url = `${siteConfig.url}${postPath(post.slug)}`;

      return `
  <url>
    <loc>${escapeXml(url)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(siteConfig.name)}</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${escapeXml(post.title)}</news:title>
    </news:news>
  </url>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${itemsXml}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300",
    },
  });
}