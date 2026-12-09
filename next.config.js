/** @type {import('next').NextConfig} */
const devDomain = process.env.REPLIT_DEV_DOMAIN;

const nextConfig = {
  allowedDevOrigins: [devDomain, '*.replit.dev', '*.worf.replit.dev', '127.0.0.1', 'localhost'].filter(Boolean),
  outputFileTracingIncludes: {
    '/api/election-map': ['./public/irev-geography/boundaries/**/*.json', './public/irev-geography/boundaries/**/*.geojson', './public/irev-geography/polling/*.json'],
    '/api/donations-map': ['./public/irev-geography/boundaries/**/*.json', './public/irev-geography/boundaries/**/*.geojson', './public/irev-geography/polling/*.json', './src/data/pus/*.json'],
    '/api/irev-geography': ['./public/irev-geography/boundaries/**/*.json', './public/irev-geography/boundaries/**/*.geojson', './public/irev-geography/polling/*.json'],
    '/*': [
      './src/data/edonkastLegislativeBoundaries.json',
      './src/data/mundxLegislativeBoundaries.json',
    ],
  },
};

export default nextConfig;
