const STORAGE_KEY = 'contributor_cache';

/**
 * Get all cached contributors from localStorage
 * @returns {string[]} Array of contributor names
 */
export const getContributorCache = () => {
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    return cached ? JSON.parse(cached) : [];
  } catch (error) {
    console.error('Error reading contributor cache:', error);
    return [];
  }
};

/**
 * Save contributor cache to localStorage
 * @param {string[]} cache - Array of contributor names
 */
export const saveContributorCache = (cache) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.error('Error saving contributor cache:', error);
  }
};

/**
 * Add a single contributor to the cache with deduplication
 * @param {string} name - Contributor name to add
 */
export const addContributor = (name) => {
  if (!name || !name.trim()) return;

  const cache = getContributorCache();
  const normalized = name.trim().toLowerCase();

  // Check if already exists (case-insensitive)
  const exists = cache.some(cached =>
    cached.toLowerCase() === normalized
  );

  if (!exists) {
    cache.push(name.trim());
    saveContributorCache(cache);
    console.log('➕ Added contributor:', name.trim());
  }
};

/**
 * Add multiple contributors from a comma-separated string
 * @param {string} str - Comma-separated contributor names
 */
export const addContributorsFromString = (str) => {
  if (!str || !str.trim()) return;

  const names = str.split(',')
    .map(name => name.trim())
    .filter(Boolean);

  names.forEach(addContributor);
};

/**
 * Extract and cache all contributors from release data
 * @param {Object} releaseData - Release object with contributor fields
 */
export const cacheContributorsFromRelease = (releaseData) => {
  console.log('📝 Caching contributors from release:', releaseData);

  // Release-level artists
  addContributorsFromString(releaseData.primary_artists);
  addContributorsFromString(releaseData.featured_artists);

  // Track-level contributors
  if (releaseData.tracks && Array.isArray(releaseData.tracks)) {
    releaseData.tracks.forEach(track => {
      addContributorsFromString(track.primary_artists);
      addContributorsFromString(track.featured_artists);
      addContributor(track.author);
      addContributor(track.composer);
      addContributor(track.producer);
      addContributor(track.arranger);
    });
  }

  const cached = getContributorCache();
  console.log('✅ Cached contributors:', cached);
};

/**
 * Remove a contributor from the cache
 * @param {string} name - Contributor name to remove
 */
export const removeContributor = (name) => {
  const cache = getContributorCache();
  const filtered = cache.filter(cached => cached !== name);
  saveContributorCache(filtered);
};

/**
 * Search and filter contributors from cache
 * @param {string} query - Search query
 * @returns {string[]} Filtered and sorted array of contributor names
 */
export const searchContributors = (query) => {
  const cache = getContributorCache();

  if (!query || !query.trim()) {
    return cache.sort((a, b) => a.localeCompare(b, 'he'));
  }

  const lowerQuery = query.toLowerCase();

  return cache.filter(name =>
    name.toLowerCase().includes(lowerQuery)
  ).sort((a, b) => {
    // Prioritize matches at the start
    const aStarts = a.toLowerCase().startsWith(lowerQuery);
    const bStarts = b.toLowerCase().startsWith(lowerQuery);

    if (aStarts && !bStarts) return -1;
    if (!aStarts && bStarts) return 1;
    return a.localeCompare(b, 'he'); // Hebrew locale sort
  });
};

/**
 * Clear all cached contributors
 */
export const clearContributorCache = () => {
  saveContributorCache([]);
};

/**
 * Get the total count of cached contributors
 * @returns {number} Number of cached contributors
 */
export const getContributorCount = () => {
  return getContributorCache().length;
};
