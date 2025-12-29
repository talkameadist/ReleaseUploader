// Mock API to replace base44 client
// Uses localStorage for persistence

const STORAGE_KEYS = {
  RELEASES: 'releases_data',
  FILES: 'uploaded_files',
  CONTRIBUTORS: 'contributor_cache',
};

// Initialize storage if empty
const initStorage = () => {
  if (!localStorage.getItem(STORAGE_KEYS.RELEASES)) {
    localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.FILES)) {
    localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify({}));
  }
};

// Simulate network delay
const delay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms));

// Generate unique ID
const generateId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Mock file upload - stores file as data URL in localStorage
const uploadFile = async ({ file }) => {
  await delay(500);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const fileId = generateId();
      const fileData = {
        id: fileId,
        url: reader.result, // base64 data URL
        name: file.name,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      };

      // Store in localStorage
      const files = JSON.parse(localStorage.getItem(STORAGE_KEYS.FILES) || '{}');
      files[fileId] = fileData;
      localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(files));

      resolve({ file_url: fileData.url, file_id: fileId });
    };

    reader.onerror = () => reject(new Error('File upload failed'));
    reader.readAsDataURL(file);
  });
};

// Mock Release entity operations
const ReleaseEntity = {
  list: async ({ sort = {} } = {}) => {
    await delay();
    initStorage();

    let releases = JSON.parse(localStorage.getItem(STORAGE_KEYS.RELEASES) || '[]');

    // Simple sort by created_date if specified
    if (sort.created_date) {
      releases.sort((a, b) => {
        const comparison = new Date(b.created_date) - new Date(a.created_date);
        return sort.created_date === -1 ? comparison : -comparison;
      });
    }

    return releases;
  },

  create: async (releaseData) => {
    await delay(400);
    initStorage();

    const newRelease = {
      ...releaseData,
      id: generateId(),
      created_date: new Date().toISOString(),
      updated_date: new Date().toISOString(),
      status: releaseData.status || 'draft',
    };

    const releases = JSON.parse(localStorage.getItem(STORAGE_KEYS.RELEASES) || '[]');
    releases.push(newRelease);
    localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(releases));

    return newRelease;
  },

  update: async (id, updates) => {
    await delay(300);
    initStorage();

    const releases = JSON.parse(localStorage.getItem(STORAGE_KEYS.RELEASES) || '[]');
    const index = releases.findIndex(r => r.id === id);

    if (index === -1) throw new Error('Release not found');

    releases[index] = {
      ...releases[index],
      ...updates,
      updated_date: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(releases));
    return releases[index];
  },

  delete: async (id) => {
    await delay(200);
    initStorage();

    const releases = JSON.parse(localStorage.getItem(STORAGE_KEYS.RELEASES) || '[]');
    const filtered = releases.filter(r => r.id !== id);
    localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(filtered));
    return { success: true };
  },
};

// Export mock API that matches base44 structure
export const mockApi = {
  entities: {
    Release: ReleaseEntity,
  },
  integrations: {
    Core: {
      UploadFile: uploadFile,
    },
  },
};

// Helper to clear all data (for testing)
export const clearAllData = () => {
  localStorage.removeItem(STORAGE_KEYS.RELEASES);
  localStorage.removeItem(STORAGE_KEYS.FILES);
  initStorage();
};
