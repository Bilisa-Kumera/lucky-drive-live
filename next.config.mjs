/** @type {import('next').NextConfig} */
const backend = (process.env.BACKEND_ORIGIN || 'https://lottery-backend-crhn.onrender.com').replace(/\/+$/, '');
export default {
  ...(process.env.NEXT_EXPORT ? { output: 'export' } : {}),
  images: { unoptimized: true },
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  // Same-origin proxy: backend has no CORS, so browser calls /gech-api/api/v1/...
  ...(process.env.NEXT_EXPORT ? {} : { async rewrites() { return [{ source: '/gech-api/:path*', destination: `${backend}/:path*` }]; } }),
};
