// Posts and reels from the public @poppinflea grid, newest first.
// Shown with Instagram's official embed, so the original post plays on the site
// and credit stays with the author. Add new posts at the top by copying their link.
//
// `kind`: 'reel' or 'post'. `by`: the account that published it (collab posts
// appear on both @poppinflea and the partner's grid). `edition`: which event.

export const INSTAGRAM_POSTS = [
  // ---- Poppin Winter Carnival 2026 (on the @poppinflea grid, checked 14 Dec 2026)
  { url: 'https://www.instagram.com/reel/DgrYj2fTK2X/', kind: 'reel', by: 'gardapatna', date: '2026-12-07', edition: '2026' },
  { url: 'https://www.instagram.com/reel/DgXyho8vs60/', kind: 'reel', by: 'poppinflea', date: '2026-11-30', edition: '2026' },
  { url: 'https://www.instagram.com/reel/DgXxfBiPwCP/', kind: 'reel', by: 'poppinflea', date: '2026-11-30', edition: '2026' },
  { url: 'https://www.instagram.com/reel/DgXPyb-Ix9F/', kind: 'reel', by: 'gardapatna', date: '2026-11-30', edition: '2026' },
  { url: 'https://www.instagram.com/reel/DgMxllhICu3/', kind: 'reel', by: 'gardapatna', date: '2026-11-26', edition: '2026' },
  { url: 'https://www.instagram.com/p/DgpLDY9OY_Q/', kind: 'post', by: 'gardapatna', date: '2026-12-07', edition: '2026' },
  { url: 'https://www.instagram.com/p/DgezsfaIsXH/', kind: 'post', by: 'gardapatna', date: '2026-12-03', edition: '2026' },
  { url: 'https://www.instagram.com/p/DgM_JL5zuVw/', kind: 'post', by: 'gardapatna', date: '2026-11-26', edition: '2026' },
  // ---- Poppin Christmas 2025
  { url: 'https://www.instagram.com/reel/DSrtb9wj5km/', kind: 'reel', by: 'poppinflea', date: '2025-12-25', edition: '2025' },
  { url: 'https://www.instagram.com/reel/DSuCfWdjypB/', kind: 'reel', by: 'poppinflea', date: '2025-12-26', edition: '2025' },
  { url: 'https://www.instagram.com/reel/DSrru_UE6GM/', kind: 'reel', by: 'gardapatna', date: '2025-12-25', edition: '2025' },
  { url: 'https://www.instagram.com/reel/DSzs9kTEbJy/', kind: 'reel', by: 'houseofherjewels', date: '2025-12-28', edition: '2025' },
  { url: 'https://www.instagram.com/reel/DStoGjqEYZT/', kind: 'reel', by: 'greesuz_slice_of_art', date: '2025-12-25', edition: '2025' },
  { url: 'https://www.instagram.com/reel/DSssAa_E1Wp/', kind: 'reel', by: 'being._.manya', date: '2025-12-25', edition: '2025' },
  { url: 'https://www.instagram.com/reel/DSrammfEpdQ/', kind: 'reel', by: 'pinkjournalpages', date: '2025-12-24', edition: '2025' },
  { url: 'https://www.instagram.com/p/DSzk4P1EYN2/', kind: 'post', by: 'houseofherjewels', date: '2025-12-28', edition: '2025' },
  { url: 'https://www.instagram.com/p/DSvSzbnk5Ef/', kind: 'post', by: 'nehashares_', date: '2025-12-26', edition: '2025' },
  { url: 'https://www.instagram.com/p/DSSP08nE3Mp/', kind: 'post', by: 'gardapatna', date: '2025-12-15', edition: '2025' },
  { url: 'https://www.instagram.com/p/DR4po6vE2PC/', kind: 'post', by: 'gardapatna', date: '2025-12-05', edition: '2025' },
  { url: 'https://www.instagram.com/p/DRKhl6Zky0s/', kind: 'post', by: 'gardapatna', date: '2025-11-17', edition: '2025' },
];

export const postsFor = (edition) => INSTAGRAM_POSTS.filter((p) => p.edition === edition);
