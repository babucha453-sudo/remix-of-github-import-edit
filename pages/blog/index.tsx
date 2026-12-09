import type { GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, JsonLd, SITE } from '@/dir/parts';
import { db } from '@/dir/data';

type Post = { slug: string; title: string; excerpt: string | null; category: string | null; date: string | null };

export default function BlogIndex({ posts }: { posts: Post[] }) {
  const groups = [...posts.reduce((map, p) => {
    const key = (p.category || 'Dental health').replace(/[-_]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
    return map.set(key, [...(map.get(key) ?? []), p]);
  }, new Map<string, Post[]>())].sort((a, b) => b[1].length - a[1].length);

  return (
    <Frame>
      <SEOHead title="Dental Health Guides and Articles" description="Articles on dental care, treatments and visiting the dentist, grouped by topic." canonical="/blog" />
      <JsonLd id="list" data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: 'Dental health guides',
        itemListElement: posts.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: `${SITE}/blog/${p.slug}` })),
      }} />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Guides', href: '/blog' }]} />
          <h1 className="x-h1">Dental health, <em>in plain words</em></h1>
          <p className="x-lead">{posts.length} articles. For a specific procedure, see the <A href="/services">treatment guides</A>.</p>
        </div>
        <div className="x-window">
          {groups.length === 0 && <p className="x-card">No articles yet.</p>}
          {groups.map(([name, list]) => (
            <section key={name} style={{ marginBottom: 24 }}>
              <div className="x-window-head">
                <h2>{name}</h2>
                <span className="x-chip solid">{list.length}</span>
              </div>
              <div className="x-tiles">
                {list.map((p) => (
                  <A key={p.slug} className="x-tile" href={`/blog/${p.slug}`}>
                    <h3>{p.title}</h3>
                    {p.excerpt && <p>{p.excerpt.length > 130 ? `${p.excerpt.slice(0, 127).trimEnd()}…` : p.excerpt}</p>}
                    {p.date && <p style={{ fontSize: 12 }}>{p.date}</p>}
                  </A>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<{ posts: Post[] }> = async () => {
  const rows = await db('blog_posts?select=slug,title,excerpt,category,published_at&status=eq.published&order=published_at.desc&limit=500');
  return {
    props: {
      posts: rows.map((r: any) => ({
        slug: r.slug, title: r.title, excerpt: r.excerpt ?? null, category: r.category ?? null,
        date: r.published_at ? new Date(r.published_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : null,
      })),
    },
    revalidate: 86400,
  };
};
