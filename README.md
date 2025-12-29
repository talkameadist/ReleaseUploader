# Release Uploader - Frontend Only Demo

A music release distribution platform built with React, featuring a complete UI without requiring a backend. All data is stored locally in the browser using localStorage.

## 🎯 What's Working (Frontend Only)

### ✅ Fully Functional Features

- **Release Type Selection**: Choose between Single or Album/EP releases
- **File Upload System**: Upload audio files and cover art (stored as base64 in localStorage)
- **Multi-Track Support**: Add multiple tracks to albums/EPs
- **Single Release Toggle**: Mark individual tracks as standalone singles
- **Release Management**: View all releases in a beautiful dashboard
- **Form Validation**: Complete metadata forms for releases and tracks
- **Data Persistence**: All data saved to localStorage (survives page refreshes)
- **Responsive UI**: Beautiful, modern interface with Tailwind CSS
- **Hebrew RTL Support**: Right-to-left layout for Hebrew text

### 🎨 Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool
- **React Router** - Routing
- **TanStack Query** - Data fetching & caching
- **Tailwind CSS** - Styling
- **Shadcn UI Components** - UI components
- **Framer Motion** - Animations (ready to use)
- **Lucide Icons** - Icon library
- **date-fns** - Date formatting

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

Open `http://localhost:5173` in your browser.

## 📁 Project Structure

```
src/
├── api/
│   └── mockApi.js           # Mock API that uses localStorage
├── components/
│   ├── ui/                  # Reusable UI components
│   │   ├── button.jsx
│   │   ├── input.jsx
│   │   ├── card.jsx
│   │   ├── badge.jsx
│   │   ├── switch.jsx
│   │   ├── select.jsx
│   │   ├── skeleton.jsx
│   │   └── accordion.jsx
│   ├── layout/
│   │   └── Layout.jsx       # Main layout wrapper
│   └── release/
│       ├── ReleaseForm.jsx  # Main release form
│       └── TrackForm.jsx    # Individual track form
├── pages/
│   ├── Releases.jsx         # Dashboard/list view
│   ├── ReleaseTypeSelection.jsx
│   ├── ReleaseUpload.jsx    # File upload interface
│   └── NewRelease.jsx       # Release creation form
├── utils/
│   └── index.js            # Utility functions
├── App.jsx                 # Main app component
├── main.jsx               # Entry point
└── index.css              # Global styles
```

## 🔌 Backend Integration Options

When you're ready to add a real backend, here are your options:

### Option 1: Supabase (Recommended - Easiest)

**Pros:**
- All-in-one solution (database + storage + auth)
- PostgreSQL database
- Generous free tier
- Auto-generated REST API
- Built-in file storage
- Real-time subscriptions

**Setup Steps:**
1. Create Supabase project at https://supabase.com
2. Install: `npm install @supabase/supabase-js`
3. Create tables for releases and tracks
4. Replace `mockApi.js` with Supabase client calls
5. Update file upload to use Supabase Storage

**Code Changes Needed:**
- Replace `mockApi.entities.Release.list()` with `supabase.from('releases').select()`
- Replace `mockApi.entities.Release.create()` with `supabase.from('releases').insert()`
- Replace `mockApi.integrations.Core.UploadFile()` with `supabase.storage.from('audio').upload()`

### Option 2: Firebase

**Pros:**
- Google infrastructure
- Firestore NoSQL database
- Firebase Storage for files
- Firebase Auth for authentication
- Good free tier

**Setup Steps:**
1. Create Firebase project at https://firebase.google.com
2. Install: `npm install firebase`
3. Configure Firestore collections
4. Replace mockApi calls with Firebase SDK

### Option 3: Custom Backend (Node.js + PostgreSQL)

**Pros:**
- Full control
- Custom business logic
- Can use any hosting provider

**Setup Steps:**
1. Create Express.js API
2. Set up PostgreSQL database
3. Use AWS S3 or Cloudinary for file storage
4. Implement REST endpoints:
   - `GET /api/releases` - List releases
   - `POST /api/releases` - Create release
   - `POST /api/uploads` - Upload files
   - `PUT /api/releases/:id` - Update release
   - `DELETE /api/releases/:id` - Delete release

**Example API Structure:**
```javascript
// Example backend endpoint
app.post('/api/releases', async (req, res) => {
  const release = await db.releases.create(req.body);
  res.json(release);
});

app.post('/api/uploads', upload.single('file'), async (req, res) => {
  const fileUrl = await uploadToS3(req.file);
  res.json({ file_url: fileUrl });
});
```

### Option 4: Cloudflare Workers + R2 + D1

**Pros:**
- Edge computing (fast globally)
- Very generous free tier
- R2 storage (S3-compatible, no egress fees)
- D1 SQLite database

**Setup Steps:**
1. Use Cloudflare Workers for API
2. D1 for database
3. R2 for file storage
4. Deploy on Cloudflare's edge network

## 🔄 Migration Checklist

When adding a real backend:

- [ ] Choose your backend solution
- [ ] Set up database schema for `releases` and `tracks` tables
- [ ] Configure file storage (for audio files and images)
- [ ] Set up authentication (if needed)
- [ ] Replace `src/api/mockApi.js` with real API client
- [ ] Update file upload to use real storage service
- [ ] Add error handling for network requests
- [ ] Add loading states for API calls
- [ ] Consider adding file upload progress indicators
- [ ] Add file size and type validation on backend
- [ ] Implement proper security (auth tokens, CORS, etc.)

## 📝 Database Schema (Reference)

### Releases Table
```sql
CREATE TABLE releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  release_type TEXT NOT NULL, -- 'single' | 'multi'
  cover_art_url TEXT,
  record_label TEXT,
  catalog_number TEXT,
  upc_ean TEXT,
  release_date DATE,
  original_release_date DATE,
  genre TEXT,
  subgenre TEXT,
  language TEXT,
  p_line TEXT,
  c_line TEXT,
  status TEXT DEFAULT 'draft', -- 'draft' | 'submitted'
  created_date TIMESTAMP DEFAULT NOW(),
  updated_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  release_id UUID REFERENCES releases(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  duration TEXT,
  primary_artists TEXT,
  is_single_release BOOLEAN DEFAULT false,
  single_cover_art_url TEXT,
  is_instrumental BOOLEAN DEFAULT false,
  production_year INTEGER,
  is_explicit BOOLEAN DEFAULT false,
  was_pre_released BOOLEAN DEFAULT false,
  track_number INTEGER,
  created_date TIMESTAMP DEFAULT NOW()
);
```

## 🎯 Current Limitations (Without Backend)

- **File Storage**: Files stored as base64 in localStorage (5-10MB limit)
- **Data Sharing**: Data only available on the same browser/device
- **Large Files**: Audio files will quickly fill localStorage
- **No Authentication**: No user accounts or access control
- **No Collaboration**: Can't share releases with others

## 🚀 Next Steps

1. **Test the app** - Run `npm run dev` and try creating a release
2. **Choose a backend** - Pick from the options above based on your needs
3. **Set up infrastructure** - Create accounts and configure services
4. **Migrate the code** - Replace mockApi with real API calls
5. **Deploy** - Deploy frontend to Vercel/Netlify and backend to your chosen platform

## 💡 Tips

- **Start Small**: Get Supabase working first, then optimize later
- **File Compression**: Consider compressing audio before upload
- **Metadata Extraction**: Use libraries to auto-extract duration, bitrate, etc.
- **Validation**: Add server-side validation for all inputs
- **Rate Limiting**: Protect your API with rate limits
- **CDN**: Serve uploaded files through a CDN for better performance

## 📧 Support

This is a demo project. For production use, ensure you:
- Add proper authentication
- Validate all user inputs
- Implement rate limiting
- Use environment variables for secrets
- Add comprehensive error handling
- Set up monitoring and logging

---

**Built with ❤️ using React + Vite**
