import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import TrackForm from "./TrackForm";
import ContributorsTab from "./ContributorsTab";
import { mockApi } from "@/api/mockApi";
import { createPageUrl } from '@/utils';
import { getArtistPreview } from '@/utils/artistHelpers';
import { Loader2, CheckCircle2, Music2 } from "lucide-react";
import ArtistListInput from "@/components/ui/artist-list-input";
import { DateInput } from "@/components/ui/date-input";
import ImageUpload from "@/components/ui/image-upload";

// Toggle between old (comma-separated) and new (multi-line) artist input
const USE_MULTI_LINE_ARTIST_INPUT = true; // Fixed with proper state management

export default function ReleaseForm() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const trackRefs = React.useRef([]);

  const initialData = location.state || {
    release_type: 'single',
    title: '',
    cover_art_url: '',
    primary_artists: '',
    featured_artists: '',
    production_year: new Date().getFullYear(),
    was_released_elsewhere: false,
    original_release_date: '',
    contributors: [], // Per-release contributor cache
    tracks: [{
      title: '',
      version: '',
      file_url: '',
      is_single_release: false,
      single_cover_art_url: null,
      duration: '',
      primary_artists: '',
      featured_artists: '',
      author: '',
      composer: '',
      producer: '',
      arranger: '',
      is_instrumental: false,
      is_explicit: false,
      was_pre_released: false,
      manual_isrc_entry: false,
      tiktok_timing: '',
    }]
  };

  const [formData, setFormData] = useState({
    id: initialData.id || null,
    title: initialData.title,
    release_type: initialData.release_type,
    cover_art_url: initialData.cover_art_url,
    primary_artists: initialData.primary_artists || '',
    featured_artists: initialData.featured_artists || '',
    release_date: initialData.release_date || '',
    genre: initialData.genre || '',
    language: initialData.language || 'Hebrew',
    production_year: initialData.production_year || new Date().getFullYear(),
    was_released_elsewhere: initialData.was_released_elsewhere || false,
    original_release_date: initialData.original_release_date || '',
    contributors: initialData.contributors || [],
    tracks: initialData.tracks,
  });

  const [activeTab, setActiveTab] = useState('release-info');
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saving', 'saved', 'error'
  const [lastSaveTime, setLastSaveTime] = useState(null);
  const [isManualSave, setIsManualSave] = useState(false); // Track if save was manual
  const autoSaveTimerRef = React.useRef(null);

  const isSingleMode = formData.release_type === 'single';
  const isEditMode = !!formData.id;

  // Auto-update production_year when original_release_date changes
  useEffect(() => {
    if (formData.original_release_date) {
      const year = new Date(formData.original_release_date).getFullYear();
      if (!isNaN(year) && year !== formData.production_year) {
        setFormData(prev => ({ ...prev, production_year: year }));
      }
    }
  }, [formData.original_release_date]);

  const createReleaseMutation = useMutation({
    mutationFn: (data) => {
      if (isEditMode) {
        return mockApi.entities.Release.update(data.id, data);
      }
      return mockApi.entities.Release.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['releases']);
      navigate(createPageUrl('Releases'));
    },
  });

  // Auto-save mutation - saves without navigating away
  const autoSaveMutation = useMutation({
    mutationFn: (data) => {
      if (data.id) {
        return mockApi.entities.Release.update(data.id, data);
      }
      return mockApi.entities.Release.create(data);
    },
    onSuccess: (savedRelease) => {
      // Update the form with the saved release ID if it was a new draft
      if (!formData.id && savedRelease.id) {
        setFormData(prev => ({ ...prev, id: savedRelease.id }));
      }
      // Only show save status if it was a manual save
      if (isManualSave) {
        setSaveStatus('saved');
        setLastSaveTime(new Date());

        // Hide the save indicator after 3 seconds
        setTimeout(() => {
          setIsManualSave(false);
        }, 3000);
      }
      queryClient.invalidateQueries(['releases']);
    },
    onError: (error) => {
      console.error('Auto-save error:', error);
      if (isManualSave) {
        setSaveStatus('error');

        // Hide the error indicator after 5 seconds
        setTimeout(() => {
          setIsManualSave(false);
        }, 5000);
      }
    },
  });

  // Auto-save to database
  const performAutoSave = React.useCallback(() => {
    // Prepare the release data
    const releaseData = {
      ...formData,
      status: 'draft', // Always save as draft for auto-save
    };

    // Mark as automatic save (don't show indicator)
    setIsManualSave(false);

    // Save to database
    autoSaveMutation.mutate(releaseData);
  }, [formData, autoSaveMutation]);

  // Auto-save effect with debouncing
  useEffect(() => {
    // Clear existing timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    // Don't auto-save if form is essentially empty
    if (!formData.title && formData.tracks.length === 1 && !formData.tracks[0].title) {
      return;
    }

    // Don't auto-save if already saving
    if (autoSaveMutation.isPending || createReleaseMutation.isPending) {
      return;
    }

    // Don't show "saving" indicator for auto-save
    // Debounce: save after 30 seconds of no changes
    autoSaveTimerRef.current = setTimeout(() => {
      performAutoSave();
    }, 30000);

    // Cleanup
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [formData, performAutoSave, autoSaveMutation.isPending, createReleaseMutation.isPending]);

  const handleChange = (field, value) => {
    if (field === 'primary_artists' || field === 'featured_artists') {
      setFormData(prev => {
        // Mirror the value into every track (no contributor pool update here — that
        // happens on blur via addArtistsToContributors to avoid caching partial input)
        const updatedTracks = prev.tracks.map(track => ({
          ...track,
          [field]: value,
        }));

        return {
          ...prev,
          [field]: value,
          tracks: updatedTracks,
        };
      });
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  // Called on blur/Enter — adds fully-typed names to the contributors pool
  // Also enforces mutual exclusivity: if a name appears in primary_artists it is
  // removed from featured_artists (and vice versa) at both release and track level.
  const addArtistsToContributors = (field) => {
    const oppositeField = field === 'primary_artists' ? 'featured_artists'
                        : field === 'featured_artists' ? 'primary_artists'
                        : null;
    setFormData(prev => {
      const value = prev[field];
      const incomingNames = (value || '').split(',').map(s => s.trim()).filter(Boolean);
      const incomingLower = new Set(incomingNames.map(n => n.toLowerCase()));

      // 1. Add to contributors pool
      const existingLower = new Set(prev.contributors.map(c => c.toLowerCase()));
      const updatedContributors = [...prev.contributors];
      incomingNames.forEach(name => {
        if (!existingLower.has(name.toLowerCase())) {
          updatedContributors.push(name);
          existingLower.add(name.toLowerCase());
        }
      });

      // 2. Mutual exclusivity — clean opposite release-level field and tracks
      let newOppositeValue = prev[oppositeField] ?? '';
      let updatedTracks = prev.tracks;
      if (oppositeField && incomingLower.size > 0) {
        const oppNames = (prev[oppositeField] || '').split(',').map(s => s.trim()).filter(Boolean);
        const filteredOpp = oppNames.filter(n => !incomingLower.has(n.toLowerCase()));
        newOppositeValue = filteredOpp.join(', ');

        if (filteredOpp.length !== oppNames.length) {
          updatedTracks = prev.tracks.map(track => {
            const trackOpp = (track[oppositeField] || '').split(',').map(s => s.trim()).filter(Boolean);
            const filteredTrackOpp = trackOpp.filter(n => !incomingLower.has(n.toLowerCase()));
            if (filteredTrackOpp.length === trackOpp.length) return track;
            return { ...track, [oppositeField]: filteredTrackOpp.join(', ') };
          });
        }
      }

      const poolChanged = updatedContributors.length !== prev.contributors.length;
      const oppositeChanged = oppositeField && newOppositeValue !== (prev[oppositeField] || '');
      if (!poolChanged && !oppositeChanged) return prev;

      return {
        ...prev,
        contributors: updatedContributors,
        ...(oppositeField ? { [oppositeField]: newOppositeValue } : {}),
        tracks: updatedTracks,
      };
    });
  };

  const handleTrackChange = (index, updatedTrack) => {
    const newTracks = [...formData.tracks];
    newTracks[index] = updatedTrack;
    setFormData(prev => ({ ...prev, tracks: newTracks }));
  };

  // Remove a contributor from the pool AND cascade-remove from every track cell — single state update
  const contributorFields = ['primary_artists', 'featured_artists', 'author', 'composer', 'producer', 'arranger'];
  const handleRemoveContributor = (name) => {
    const nameLower = name.toLowerCase();
    setFormData(prev => {
      const updatedContributors = prev.contributors.filter(c => c !== name);
      const updatedTracks = prev.tracks.map(track => {
        const updatedTrack = { ...track };
        contributorFields.forEach(field => {
          const parts = (track[field] || '').split(',').map(s => s.trim()).filter(Boolean);
          if (parts.some(n => n.toLowerCase() === nameLower)) {
            updatedTrack[field] = parts.filter(n => n.toLowerCase() !== nameLower).join(', ');
          }
        });
        return updatedTrack;
      });
      return { ...prev, contributors: updatedContributors, tracks: updatedTracks };
    });
  };

  // Add a contributor to ALL tracks for a given role field — single state update
  // Enforces mutual exclusivity: adding as Primary removes from Featured, and vice versa
  const handleAddToAllTracks = (field, name) => {
    const nameLower = name.toLowerCase();
    const oppositeField = field === 'primary_artists' ? 'featured_artists'
                        : field === 'featured_artists' ? 'primary_artists'
                        : null;
    setFormData(prev => {
      const updatedTracks = prev.tracks.map(track => {
        const parts = (track[field] || '').split(',').map(s => s.trim()).filter(Boolean);
        if (parts.some(n => n.toLowerCase() === nameLower)) return track;
        let updatedTrack = { ...track, [field]: [...parts, name].join(', ') };
        if (oppositeField) {
          const oppParts = (updatedTrack[oppositeField] || '')
            .split(',').map(s => s.trim()).filter(s => s && s.toLowerCase() !== nameLower);
          updatedTrack[oppositeField] = oppParts.join(', ');
        }
        return updatedTrack;
      });
      return { ...prev, tracks: updatedTracks };
    });
  };

  const handleRemoveTrack = (index) => {
    setFormData(prev => ({
      ...prev,
      tracks: prev.tracks.filter((_, i) => i !== index)
    }));
  };

  const handleReorderTracks = (fromIndex, toIndex) => {
    setFormData(prev => {
      const newTracks = [...prev.tracks];
      const [movedTrack] = newTracks.splice(fromIndex, 1);
      newTracks.splice(toIndex, 0, movedTrack);
      return { ...prev, tracks: newTracks };
    });
  };

  const scrollToTrack = (index) => {
    if (trackRefs.current[index]) {
      trackRefs.current[index].scrollIntoView({
        behavior: 'smooth',
        block: 'start',
        inline: 'nearest'
      });
    }
  };

  // Extract all participants from current release for autocomplete
  const getReleaseParticipants = () => {
    const participants = new Set();

    // Add from contributors array first (this is the cached list)
    formData.contributors.forEach(name => {
      if (name && name.trim()) {
        participants.add(name.trim());
      }
    });

    // Add release-level artists
    if (formData.primary_artists) {
      formData.primary_artists.split(',').forEach(name => {
        const trimmed = name.trim();
        if (trimmed) participants.add(trimmed);
      });
    }
    if (formData.featured_artists) {
      formData.featured_artists.split(',').forEach(name => {
        const trimmed = name.trim();
        if (trimmed) participants.add(trimmed);
      });
    }

    // Add track-level participants
    formData.tracks.forEach(track => {
      [track.primary_artists, track.featured_artists, track.author,
       track.composer, track.producer, track.arranger].forEach(field => {
        if (field) {
          field.split(',').forEach(name => {
            const trimmed = name.trim();
            if (trimmed) participants.add(trimmed);
          });
        }
      });
    });

    return Array.from(participants).sort((a, b) => a.localeCompare(b, 'he'));
  };

  // Sync contributors from release data to contributors array
  const syncContributorsFromReleaseData = () => {
    const participants = getReleaseParticipants();
    const currentContributors = new Set(formData.contributors.map(c => c.toLowerCase()));
    const newContributors = [...formData.contributors];

    participants.forEach(participant => {
      if (!currentContributors.has(participant.toLowerCase())) {
        newContributors.push(participant);
      }
    });

    if (newContributors.length !== formData.contributors.length) {
      setFormData(prev => ({ ...prev, contributors: newContributors }));
    }
  };

  // Replace all occurrences of a contributor name throughout the release
  const replaceContributorName = (oldName, newName) => {
    const replaceInString = (str) => {
      if (!str) return str;

      // Split by comma, replace matching names (case-insensitive), and rejoin
      return str.split(',')
        .map(name => {
          const trimmed = name.trim();
          return trimmed.toLowerCase() === oldName.toLowerCase() ? newName : trimmed;
        })
        .join(', ');
    };

    setFormData(prev => ({
      ...prev,
      // Replace in release-level fields
      primary_artists: replaceInString(prev.primary_artists),
      featured_artists: replaceInString(prev.featured_artists),
      // Replace in all tracks
      tracks: prev.tracks.map(track => ({
        ...track,
        primary_artists: replaceInString(track.primary_artists),
        featured_artists: replaceInString(track.featured_artists),
        author: track.author?.toLowerCase() === oldName.toLowerCase() ? newName : track.author,
        composer: track.composer?.toLowerCase() === oldName.toLowerCase() ? newName : track.composer,
        producer: track.producer?.toLowerCase() === oldName.toLowerCase() ? newName : track.producer,
        arranger: track.arranger?.toLowerCase() === oldName.toLowerCase() ? newName : track.arranger,
      }))
    }));
  };

  // Sync contributors when switching to Contributors tab
  const handleTabChange = (newTab) => {
    if (newTab === 'contributors') {
      syncContributorsFromReleaseData();
    }
    setActiveTab(newTab);
  };

  const handleSubmit = (status) => {
    // Sync contributors before saving
    syncContributorsFromReleaseData();

    const releaseData = {
      ...formData,
      status,
    };

    // Mark as manual save (show indicator)
    setIsManualSave(true);
    setSaveStatus('saving');

    // If saving as draft, use auto-save mutation (doesn't navigate away)
    if (status === 'draft') {
      autoSaveMutation.mutate(releaseData);
    } else {
      // If submitting, use normal mutation (navigates away)
      createReleaseMutation.mutate(releaseData);
    }
  };

  return (
    <div className="space-y-8">
      {/* Save status indicator - only shown for manual saves */}
      {isManualSave && (
        <div className="fixed top-4 left-4 z-50">
          {saveStatus === 'saving' && (
            <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg shadow-md border border-blue-200">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm font-medium">שומר...</span>
            </div>
          )}
          {saveStatus === 'saved' && lastSaveTime && (
            <div className="flex items-center gap-2 bg-green-50 text-green-700 px-3 py-2 rounded-lg shadow-md border border-green-200">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">
                נשמר {lastSaveTime.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )}
          {saveStatus === 'error' && (
            <div className="flex items-center gap-2 bg-red-50 text-red-700 px-3 py-2 rounded-lg shadow-md border border-red-200">
              <span className="text-sm font-medium">שגיאה בשמירה</span>
            </div>
          )}
        </div>
      )}

      {/* Release Preview */}
      <div>
        <h2 className="text-xl font-bold mb-4 text-neutral-900">תצוגה מקדימה</h2>
        <Card className="p-6 bg-gradient-to-br from-neutral-50 to-white border-neutral-200">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
            {/* Album Cover */}
            <div className="w-32 h-32 rounded-lg overflow-hidden bg-neutral-100 flex items-center justify-center flex-shrink-0 shadow-md">
              {formData.cover_art_url ? (
                <img src={formData.cover_art_url} alt={formData.title} className="w-full h-full object-cover" />
              ) : (
                <Music2 className="w-12 h-12 text-neutral-300" />
              )}
            </div>

            {/* Release Info */}
            <div className="flex-1 min-w-0">
              <Badge variant="secondary" className="mb-2 uppercase tracking-wider text-[10px]">
                {formData.release_type === 'single' ? 'סינגל' : 'אלבום'}
              </Badge>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2 truncate">
                {formData.title || 'שם הריליס'}
              </h1>
              {(formData.primary_artists || formData.featured_artists) && (
                <div className="text-lg text-neutral-600">
                  {formData.primary_artists && (
                    <span className="font-semibold">{formData.primary_artists}</span>
                  )}
                  {formData.primary_artists && formData.featured_artists && (
                    <span>, </span>
                  )}
                  {formData.featured_artists && (
                    <span>{formData.featured_artists}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Tabbed Content */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="release-info">פרטי ריליס</TabsTrigger>
          <TabsTrigger value="tracks">רצועות</TabsTrigger>
          <TabsTrigger value="contributors">תורמים</TabsTrigger>
        </TabsList>

        {/* Release Info Tab */}
        <TabsContent value="release-info">
          <Card className="p-8 bg-white border-neutral-200">
        <h2 className="text-2xl font-bold mb-6 text-neutral-900">ריליס</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>שם הריליס</Label>
            <Input
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="שם האלבום/סינגל"
            />
          </div>

          <div className="space-y-2">
            <Label>תאריך שחרור</Label>
            <DateInput
              value={formData.release_date}
              onChange={(value) => handleChange('release_date', value)}
              minDate={new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
              showDayWarnings={true}
            />
          </div>

          <div className="space-y-2">
            <Label>אמנים ראשיים</Label>
            {USE_MULTI_LINE_ARTIST_INPUT ? (
              <ArtistListInput
                value={formData.primary_artists}
                onChange={(value) => handleChange('primary_artists', value)}
                onBlur={() => addArtistsToContributors('primary_artists')}
                placeholder="שם אמן"
                customParticipants={getReleaseParticipants()}
              />
            ) : (
              // OLD VERSION: Comma-separated input
              <>
                <Input
                  value={formData.primary_artists}
                  onChange={(e) => handleChange('primary_artists', e.target.value)}
                  placeholder="שמות האמנים מופרדים בפסיק"
                />
                {formData.primary_artists && (
                  <p className="text-xs text-neutral-500">
                    {getArtistPreview(formData.primary_artists, 'אמן', 'אמנים')}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="space-y-2">
            <Label>אמנים אורחים (אופציונלי)</Label>
            {USE_MULTI_LINE_ARTIST_INPUT ? (
              <ArtistListInput
                value={formData.featured_artists}
                onChange={(value) => handleChange('featured_artists', value)}
                onBlur={() => addArtistsToContributors('featured_artists')}
                placeholder="שם אמן אורח"
                customParticipants={getReleaseParticipants()}
              />
            ) : (
              // OLD VERSION: Comma-separated input
              <>
                <Input
                  value={formData.featured_artists}
                  onChange={(e) => handleChange('featured_artists', e.target.value)}
                  placeholder="אמנים משתפי פעולה"
                />
                {formData.featured_artists && (
                  <p className="text-xs text-neutral-500">
                    {getArtistPreview(formData.featured_artists, 'אמן אורח', 'אמנים אורחים')}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="space-y-2">
            <Label>ז'אנר</Label>
            <Input
              value={formData.genre}
              onChange={(e) => handleChange('genre', e.target.value)}
              placeholder="ז'אנר מוזיקלי"
            />
          </div>

          <div className="space-y-2">
            <Label>שפה</Label>
            <Input
              value={formData.language}
              onChange={(e) => handleChange('language', e.target.value)}
              placeholder="Hebrew"
            />
          </div>
        </div>

        {/* Album Cover Upload */}
        <div className="pt-6 border-t border-neutral-100">
          <Label className="block mb-3">עטיפת אלבום</Label>
          <ImageUpload
            value={formData.cover_art_url}
            onChange={(url) => handleChange('cover_art_url', url)}
            label="העלה עטיפת אלבום"
          />
        </div>

        <div className="pt-4 border-t border-neutral-100">
          <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
            <div>
              <Label className="font-medium">האם הריליס כבר יצא באופן פיזי או דיגיטלי במקום אחר</Label>
              <p className="text-xs text-neutral-500">שוחרר בעבר תחת הפצה אחרת</p>
            </div>
            <Switch
              checked={formData.was_released_elsewhere}
              onCheckedChange={(checked) => handleChange('was_released_elsewhere', checked)}
            />
          </div>
        </div>

        {formData.was_released_elsewhere && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-100">
            <div className="space-y-2">
              <Label>תאריך יציאה מקורי</Label>
              <DateInput
                value={formData.original_release_date}
                onChange={(value) => handleChange('original_release_date', value)}
              />
              <p className="text-xs text-neutral-400">שנת ההפקה תתעדכן אוטומטית לפי תאריך זה</p>
            </div>
          </div>
        )}
          </Card>
        </TabsContent>

        {/* Tracks Tab */}
        <TabsContent value="tracks">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-neutral-900">מבט על</h2>
          {formData.tracks.length > 1 && (
            <p className="text-sm text-neutral-500">גרור לשינוי סדר</p>
          )}
        </div>

        {/* Compact reorder list */}
        {formData.tracks.length > 1 && (
          <Card className="p-4 bg-neutral-50 border-neutral-200">
            <div className="space-y-2">
              {formData.tracks.map((track, index) => (
                <div
                  key={index}
                  draggable
                  onClick={() => scrollToTrack(index)}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', index.toString());
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
                    if (fromIndex !== index) {
                      handleReorderTracks(fromIndex, index);
                    }
                  }}
                  className="flex items-center gap-3 p-3 bg-white rounded-lg border border-neutral-200 cursor-pointer hover:border-neutral-400 hover:shadow-sm transition-all"
                >
                  <div className="flex items-center gap-2 text-neutral-400">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <circle cx="4" cy="4" r="1.5"/>
                      <circle cx="4" cy="8" r="1.5"/>
                      <circle cx="4" cy="12" r="1.5"/>
                      <circle cx="8" cy="4" r="1.5"/>
                      <circle cx="8" cy="8" r="1.5"/>
                      <circle cx="8" cy="12" r="1.5"/>
                    </svg>
                    <span className="font-bold text-sm">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">
                      {track.title || "רצועה ללא שם"}
                      {track.version && <span className="text-neutral-500"> - {track.version}</span>}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Detailed track forms */}
        <div className="space-y-4">
          {formData.tracks.map((track, index) => (
            <div key={index} ref={(el) => trackRefs.current[index] = el}>
              <TrackForm
                track={track}
                index={index}
                onChange={handleTrackChange}
                onRemove={handleRemoveTrack}
                isSingleMode={isSingleMode}
              />
            </div>
          ))}
            </div>
          </div>
        </TabsContent>

        {/* Contributors Tab */}
        <TabsContent value="contributors">
          <ContributorsTab
            contributors={formData.contributors}
            onChange={(newContributors) => handleChange('contributors', newContributors)}
            onRemoveContributor={handleRemoveContributor}
            onReplaceContributor={replaceContributorName}
            releaseData={formData}
            onTrackChange={handleTrackChange}
            onAddToAllTracks={handleAddToAllTracks}
          />
        </TabsContent>
      </Tabs>

      <div className="flex gap-4 pt-6 border-t border-neutral-200">
        <Button
          variant="outline"
          onClick={() => handleSubmit('draft')}
          disabled={autoSaveMutation.isPending || createReleaseMutation.isPending}
          className="flex-1"
        >
          {autoSaveMutation.isPending ? (
            <><Loader2 className="w-4 h-4 ml-2 animate-spin" /> שומר...</>
          ) : (
            'שמור כטיוטה'
          )}
        </Button>
        <Button
          onClick={() => handleSubmit('submitted')}
          disabled={autoSaveMutation.isPending || createReleaseMutation.isPending}
          className="flex-1 bg-neutral-900 hover:bg-neutral-800 text-white"
        >
          {createReleaseMutation.isPending ? (
            <><Loader2 className="w-4 h-4 ml-2 animate-spin" /> {isEditMode ? 'מעדכן...' : 'שולח...'}</>
          ) : (
            <><CheckCircle2 className="w-4 h-4 ml-2" /> {isEditMode ? 'עדכן והפץ' : 'שלח להפצה'}</>
          )}
        </Button>
      </div>
    </div>
  );
}
