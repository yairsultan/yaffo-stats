// Player photos from the official IBBA player gallery (ibasketball.co.il).
// Three rostered players have no photo there, so their row shows their initials instead.
export const PLAYER_PHOTOS = {
  'א. שטרוזברג': 'shtruzberg.jpg',
  'י. הדס': 'hadas.jpg',
  'ד. בניש': 'banish.jpg',
  'ט. סולטן': 'soltan-t.jpg',
  'א. מנור': 'manor.jpg',
  'ד. מרינה': 'marina.jpg',
  'א. ארנוביץ': 'arnovitz-a.jpg',
  'א. בן יאיר': 'ben-yair.jpg',
  'ד. ששון': 'sasson.jpg',
  'י. סולטן': 'soltan-y.jpg',
  'ע. אשכר': 'eshchar.jpg',
  'י. מוראדי': 'muradi.jpg',
};
export const photoOf = name => PLAYER_PHOTOS[name] || null;
export const photoURL = name => photoOf(name) ? `${import.meta.env.BASE_URL}players/${photoOf(name)}` : null;
// "י. שטרית" -> "יש": the two initials the IBBA gallery itself uses for a player without a photo.
export const initialsOf = name => String(name).replace(/[.\s]/g, '').slice(0, 2);
