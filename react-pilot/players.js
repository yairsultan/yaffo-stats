// Player photos, checked face by face with the squad on 1 Jan 2027: the file name
// names the player the photo actually shows, and the hash suffix changes whenever
// the pixels do. Eleven come from the player's own IBBA profile page
// (ibasketball.co.il); three were supplied by the team. Initials are the fallback
// if a rostered player ever has no photo.
export const PLAYER_PHOTOS = {
  'א. שטרוזברג': 'shtruzberg-24319fff.jpg',
  'י. הדס': 'hadas-b7e82807.jpg',
  'ד. בניש': 'banish-8076a976.jpg',
  'ט. סולטן': 'soltan-t-34d32b1f.jpg',
  'א. מנור': 'manor-902d642d.jpg',
  'א. ארנוביץ': 'arnovitz-a-56543c24.jpg',
  'ר. ארנוביץ': 'arnovitz-r-e97a87ea.jpg',
  'ג. לבהר': 'lehar-ad540291.jpg',
  'א. בן יאיר': 'ben-yair-93823d57.jpg',
  'י. שטרית': 'shtirit-4485b30a.jpg',
  'י. סולטן': 'soltan-y-845befc7.jpg',
  'ע. אשכר': 'eshchar-cf15784f.jpg',
  'י. מוראדי': 'muradi-6a146f05.jpg',
  'ד. ששון': 'sasson-44c7c546.jpg',
  'ד. מרינה': 'marina-068cf0f3.jpg',
};
export const photoOf = name => PLAYER_PHOTOS[name] || null;
// Bump whenever a photo file is replaced: the URL changes so no browser or CDN can serve the old face.
export const PHOTO_VERSION = '2027-01-01c';
export const photoURL = name =>
  photoOf(name) ? `${import.meta.env.BASE_URL}players/${photoOf(name)}?v=${PHOTO_VERSION}` : null;
// "י. שטרית" -> "יש": the two initials the IBBA gallery itself uses for a player without a photo.
export const initialsOf = name => String(name).replace(/[.\s]/g, '').slice(0, 2);
