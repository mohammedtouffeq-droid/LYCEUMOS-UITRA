import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lyceum',
    short_name: 'Lyceum',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b1020',
    theme_color: '#0b1020',
    shortcuts: [
      { name: 'Today Plan', short_name: 'Today', url: '/today' },
      { name: 'AI Tutor', short_name: 'Tutor', url: '/tutor' },
      { name: 'Learn & Lectures', short_name: 'Learn', url: '/learn' },
    ],
  };
}
