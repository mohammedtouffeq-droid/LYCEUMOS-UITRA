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
};
export default nextConfig;

