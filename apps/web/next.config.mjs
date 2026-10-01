/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'on-device-speech-recognition=(self), microphone=(self)',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:8000/api/:path*',
      },
      {
        source: '/health',
        destination: 'http://127.0.0.1:8000/health',
      },
    ];
  },
  experimental: {
    allowedDevOrigins: ['*.trycloudflare.com', 'named-triangle-powell-sales.trycloudflare.com', 'localhost:3000'],
  },
};
export default nextConfig;

