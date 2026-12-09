import Head from 'next/head';
import { useRouter } from 'next/router';
import { SITE_CONFIG } from '@/lib/seo';

export interface SEOHeadProps {
  title: string;
  description: string;
  canonical?: string;
  noindex?: boolean;
  ogType?: 'website' | 'article' | 'profile';
  ogImage?: string;
  keywords?: string[];
  author?: string;
  publishedAt?: string;
  modifiedAt?: string;
}

const SITE_NAME = 'AppointPanda';
// The UAE site shares the brand, so share previews say which country this one is.
const SITE_LABEL = 'AppointPanda USA';
const BASE_URL = SITE_CONFIG.baseUrl;
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`;

export const SEOHead = ({
  title,
  description,
  canonical,
  noindex = false,
  ogType = 'website',
  ogImage,
  keywords,
  author,
  publishedAt,
  modifiedAt,
}: SEOHeadProps) => {
  // Add the brand only where it fits: search results cut titles at about 65 characters.
  const branded = `${title} | ${SITE_NAME}`;
  const fullTitle = title.includes(SITE_NAME) || branded.length > 65 ? title : branded;
  // Long descriptions are cut at a word boundary rather than mid-word by the search engine.
  if (description && description.length > 170) description = `${description.slice(0, 166).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…`;
  
  // next/head renders these tags into the server HTML, so everything here must be
  // computed from the router, never from window.
  const router = useRouter();
  const currentPath = (router.asPath || '/').split(/[?#]/)[0];
  const path = canonical ? (canonical.startsWith('/') ? canonical : `/${canonical}`) : currentPath;
  // No trailing slash (the site redirects those). Unresolved "[param]" paths get no canonical.
  const trimmed = path.replace(/\/+$/, '');
  const canonicalUrl = trimmed.includes('[') ? null : `${BASE_URL}${trimmed || '/'}`;

  const imageUrl = ogImage || DEFAULT_OG_IMAGE;

  return (
    <Head>
      {/* Primary Meta Tags - These are CRITICAL for SEO */}
      <title key="title">{fullTitle}</title>
      <meta key="description" name="description" content={description} />
      <meta key="robots" name="robots" content={noindex ? 'noindex, follow' : 'index, follow'} />
      
      {/* Canonical URL - Prevents duplicate content */}
      {canonicalUrl && <link key="canonical" rel="canonical" href={canonicalUrl} />}

      {/* Sitemap reference (helps external tools discover sitemap from any page) */}
      <link rel="sitemap" type="application/xml" href={`${BASE_URL}/sitemap.xml`} />
      
      {/* Keywords */}
      {keywords && keywords.length > 0 && (
        <meta name="keywords" content={keywords.join(', ')} />
      )}
      
      {/* Author */}
      {author && <meta name="author" content={author} />}
      
      {/* Open Graph / Facebook */}
      <meta key="og:type" property="og:type" content={ogType} />
      <meta key="og:url" property="og:url" content={canonicalUrl ?? BASE_URL} />
      <meta key="og:title" property="og:title" content={fullTitle} />
      <meta key="og:description" property="og:description" content={description} />
      <meta key="og:image" property="og:image" content={imageUrl} />
      <meta key="og:site_name" property="og:site_name" content={SITE_LABEL} />
      
      {/* Twitter */}
      <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
      <meta key="twitter:url" name="twitter:url" content={canonicalUrl ?? BASE_URL} />
      <meta key="twitter:title" name="twitter:title" content={fullTitle} />
      <meta key="twitter:description" name="twitter:description" content={description} />
      <meta key="twitter:image" name="twitter:image" content={imageUrl} />
      
      {/* Article specific (for blog posts) */}
      {ogType === 'article' && publishedAt && (
        <meta property="article:published_time" content={publishedAt} />
      )}
      {ogType === 'article' && modifiedAt && (
        <meta property="article:modified_time" content={modifiedAt} />
      )}
    </Head>
  );
};

export default SEOHead;
