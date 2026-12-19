import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pekeling — jajanan keliling di sekitar Anda',
    short_name: 'Pekeling',
    description:
      'Temukan pedagang siomay, batagor, dan jajanan keliling di sekitar Anda — lengkap dengan posisi terkini.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'id',
    dir: 'ltr',
    background_color: '#fdfcfb',
    theme_color: '#e2683a',
    categories: ['food', 'navigation', 'lifestyle'],
    icons: [
      // {
      //   src: '/icons/icon-192.png',
      //   sizes: '192x192',
      //   type: 'image/png',
      //   purpose: 'any',
      // },
      // {
      //   src: '/icons/icon-512.png',
      //   sizes: '512x512',
      //   type: 'image/png',
      //   purpose: 'any',
      // },
      // {
      //   src: '/icons/maskable-512.png',
      //   sizes: '512x512',
      //   type: 'image/png',
      //   purpose: 'maskable',
      // },
    ],
  };
}
