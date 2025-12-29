// Count number of artists based on commas
export const getArtistCount = (artistString) => {
  if (!artistString || !artistString.trim()) return 0;

  // Split by comma and count non-empty entries
  const artists = artistString.split(',').map(name => name.trim()).filter(Boolean);
  return artists.length;
};

// Get formatted artist preview with count and names
export const getArtistPreview = (artistString, singularLabel = 'אמן', pluralLabel = 'אמנים') => {
  if (!artistString || !artistString.trim()) return '';

  const artists = artistString.split(',').map(name => name.trim()).filter(Boolean);
  const count = artists.length;
  const label = count === 1 ? singularLabel : pluralLabel;

  return `${count} ${label}: ${artists.join(', ')}`;
};
