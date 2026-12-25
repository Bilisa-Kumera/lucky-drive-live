/** @type {import('next').NextConfig} */
export default { ...(process.env.NEXT_EXPORT ? { output: 'export' } : {}), images: { unoptimized: true }, basePath: process.env.NEXT_PUBLIC_BASE_PATH || '' };
