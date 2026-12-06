import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function buildSitemapXml(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  const urls = ['/', '/en', '/fr', '/ar'];
  const entries = urls
    .map(
      (path) => `  <url>
    <loc>${base}${path}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${base}/en" />
    <xhtml:link rel="alternate" hreflang="fr" href="${base}/fr" />
    <xhtml:link rel="alternate" hreflang="ar" href="${base}/ar" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${base}/" />
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`;
}

function sitemapPlugin(siteUrl: string): Plugin {
  const xml = buildSitemapXml(siteUrl);
  return {
    name: 'tamam-sitemap-generator',
    configureServer(server) {
      server.middlewares.use('/sitemap.xml', (_req, res) => {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.end(xml);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: xml,
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = env.VITE_SITE_URL || '';

  return {
    plugins: [react(), sitemapPlugin(siteUrl)],
    server: {
      watch: {
        ignored: ['**/backend/**', '**/dist/**', '**/*.dll', '**/*.exe', '**/.system_generated/**'],
      },
    },
  };
});
