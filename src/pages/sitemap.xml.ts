import type { APIRoute } from 'astro';
import categories from '../data/categories.json';
import products from '../data/products.json';

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site?.toString() || 'https://agrivexglobalimpex.com').replace(/\/$/, '');

  const staticRoutes = [
    '/',
    '/about/',
    '/products/',
    '/global-markets/',
    '/quality-assurance/',
    '/certificates/',
    '/gallery/',
    '/contact/',
    '/request-quote/',
    '/privacy-policy/',
    '/terms/',
  ];

  const categoryRoutes = categories.map((c) => `/products/category/${c.slug}/`);
  const productRoutes = products.map((p) => `/products/${p.slug}/`);

  const allRoutes = [...staticRoutes, ...categoryRoutes, ...productRoutes];

  const urls = allRoutes
    .map(
      (route) => `  <url>
    <loc>${baseUrl}${route}</loc>
    <changefreq>${route === '/' || route === '/products' ? 'weekly' : 'monthly'}</changefreq>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
