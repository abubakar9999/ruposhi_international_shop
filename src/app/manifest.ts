import type { MetadataRoute } from 'next';

// Lets shoppers add the shop to their phone's home screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ruposhi International — TIA’M skincare',
    short_name: 'Ruposhi',
    description: 'Genuine TIA’M skincare. Cash on delivery all over Bangladesh.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff7f9',
    theme_color: '#C2185B',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
