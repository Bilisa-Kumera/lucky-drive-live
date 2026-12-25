/** @type {import('next').NextConfig} */
export default { output: 'export', images: { unoptimized: true }, basePath: process.env.NEXT_PUBLIC_BASE_PATH || '' };
