/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_BUILD_DIR || '.next',
  // Zwiększony timeout dla dużych stron (default: 60s)
  staticPageGenerationTimeout: 180,
  
  // Furgonetka „własna integracja" dokleja /orders i /orders/{id}/tracking_number
  // do „Adresu sklepu". Gdy bazą jest goła domena (https://serwis-zebry.pl),
  // przepisujemy te ścieżki na faktyczne endpointy pod /api/furgonetka.
  /**
   * Nagłówki bezpieczeństwa dla całego serwisu (audyt ZT421 2026-09-02: poza HSTS
   * od Vercela nie było żadnego). Bez CSP — inline skrypty zgód, GTM i Clarity
   * wymagałyby nonce'ów; frame-ancestors załatwia X-Frame-Options.
   */
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
        ],
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/orders',
        destination: '/api/furgonetka/orders',
      },
      {
        source: '/orders/:id/tracking_number',
        destination: '/api/furgonetka/orders/:id/tracking_number',
      },
    ]
  },

  // Redirecty 301 dla zmienionych URL-i
  async redirects() {
    return [
      ...Object.entries(require('./lib/terminal-accessory-urls.json')).map(([slug, destination]) => ({
        source: `/sklep/${slug}`,
        destination,
        permanent: true,
      })),
      ...require('./lib/terminals.json').map((model) => ({
        source: `/sklep/${model.slug}`,
        destination: `/sklep/terminale-mobilne/${model.slug}`,
        permanent: true,
      })),
      // Drukarki kart mają product_type 'drukarka', więc szablon /sklep/drukarki-etykiet/[slug]
      // renderował je pod drugim adresem z własnym canonicalem (duplikat, audyt SEO 9.10.2026).
      // Lista z katalogu — nowa drukarka kart dostaje przekierowanie sama; ?pn= przechodzi dalej.
      ...require('./lib/card-printers.json').map((m) => ({
        source: `/sklep/drukarki-etykiet/${m.slug}`,
        destination: `/sklep/drukarki-kart-zebra/${m.slug}`,
        permanent: true,
      })),
      {
        source: '/blog/zebra-tc501-tc701-terminal-mobilny-ai-premiera-2026',
        destination: '/blog/zebra-tc501-tc701-specyfikacja-cena-premiera',
        statusCode: 301,
      },
      {
        source: '/drukarki',
        destination: '/serwis-drukarek-zebra',
        statusCode: 301,
      },
      {
        source: '/terminale',
        destination: '/serwis-terminali-zebra',
        statusCode: 301,
      },
      {
        source: '/skanery',
        destination: '/serwis-skanerow-zebra',
        statusCode: 301,
      },
      {
        source: '/tablety',
        destination: '/serwis-tabletow-zebra',
        statusCode: 301,
      },
      // Martwe adresy z linków wewnętrznych (Ahrefs 2.09.2026, GSC 6.09.2026)
      { source: '/cennik', destination: '/#cennik', statusCode: 301 },
      { source: '/zgloszenie', destination: '/formularz', statusCode: 301 },
      // Stare adresy instrukcji, gdy modele w bazie miały spację („ZQ310 Plus")
      { source: '/instrukcje/zebra-zq210%20plus', destination: '/instrukcje/zebra-zq210plus', statusCode: 301 },
      { source: '/instrukcje/zebra-zq220%20plus', destination: '/instrukcje/zebra-zq220plus', statusCode: 301 },
      { source: '/instrukcje/zebra-zq310%20plus', destination: '/instrukcje/zebra-zq310plus', statusCode: 301 },
      { source: '/instrukcje/zebra-zq320%20plus', destination: '/instrukcje/zebra-zq320plus', statusCode: 301 },
      { source: '/instrukcje/zebra-zq610%20plus', destination: '/instrukcje/zebra-zq610plus', statusCode: 301 },
      { source: '/instrukcje/zebra-zq620%20plus', destination: '/instrukcje/zebra-zq620plus', statusCode: 301 },
      { source: '/instrukcje/zebra-zq630%20plus', destination: '/instrukcje/zebra-zq630plus', statusCode: 301 },
      // Drukarka opasek ZD510 była w bazie wpisana z literówką jako „ZC510" (19.12.2026)
      { source: '/instrukcje/zebra-zc510', destination: '/instrukcje/zebra-zd510', statusCode: 301 },
      { source: '/instrukcje/zebra-zc510/:typ', destination: '/instrukcje/zebra-zd510/:typ', statusCode: 301 },
      { source: '/instrukcje/zc510', destination: '/instrukcje/zebra-zd510', statusCode: 301 },
      { source: '/instrukcje/zc510/:typ', destination: '/instrukcje/zebra-zd510/:typ', statusCode: 301 },
    ]
  },
  
  images: {
    // Formaty z lepszą kompresją
    formats: ['image/avif', 'image/webp'],
    // Rozmiary dla responsive images
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Minimalizuj czas ładowania
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 dni cache
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'iivrcn6hzy1qdquuhksu.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'fivrcnshzylqdquuhkeu.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.worldvectorlogo.com',
      },
      {
        protocol: 'https',
        hostname: 'static.przelewy24.pl',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
      },
    ],
  },
}

module.exports = nextConfig
