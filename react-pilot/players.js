// Player photos, checked face by face with the squad on 1 Jan 2027: the file name
// names the player the photo actually shows, and the hash suffix changes whenever
// the pixels do. Eleven come from the player's own IBBA profile page
// (ibasketball.co.il); three were supplied by the team. Initials are the fallback
// if a rostered player ever has no photo.
export const PLAYER_PHOTOS = {
  'א. שטרוזברג': 'shtruzberg-3306f240.jpg',
  'י. הדס': 'hadas-74a711d6.jpg',
  'ד. בניש': 'banish-81d1dc30.jpg',
  'ט. סולטן': 'soltan-t-16b31fa3.jpg',
  'א. מנור': 'manor-ad9e9a6e.jpg',
  'א. ארנוביץ': 'arnovitz-a-6fa6ee46.jpg',
  'ר. ארנוביץ': 'arnovitz-r-342aa85d.jpg',
  'ג. לבהר': 'lehar-9f9fc1c6.jpg',
  'א. בן יאיר': 'ben-yair-dc08e8b2.jpg',
  'י. שטרית': 'shtirit-f1caf669.jpg',
  'י. סולטן': 'soltan-y-16ef823f.jpg',
  'ע. אשכר': 'eshchar-7bfb7675.jpg',
  'י. מוראדי': 'muradi-d04d24f8.jpg',
  'ד. ששון': 'sasson-5b331893.jpg',
  'ד. מרינה': 'marina-ca436067.jpg',
};
export const photoOf = name => PLAYER_PHOTOS[name] || null;
// Bump whenever a photo file is replaced: the URL changes so no browser or CDN can serve the old face.
export const PHOTO_VERSION = '2027-01-01d';
export const photoURL = name =>
  photoOf(name) ? `${import.meta.env.BASE_URL}players/${photoOf(name)}?v=${PHOTO_VERSION}` : null;
// "י. שטרית" -> "יש": the two initials the IBBA gallery itself uses for a player without a photo.
export const initialsOf = name => String(name).replace(/[.\s]/g, '').slice(0, 2);
