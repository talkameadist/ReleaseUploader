import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import TrackForm from "./TrackForm";
import { mockApi } from "@/api/mockApi";
import { createPageUrl } from '@/utils';
import { getArtistPreview } from '@/utils/artistHelpers';
import { cacheContributorsFromRelease } from '@/utils/contributorCache';
import { Loader2, CheckCircle2, Music2, Copy } from "lucide-react";
import ArtistListInput from "@/components/ui/artist-list-input";
import { DateInput } from "@/components/ui/date-input";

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
    tracks: initialData.tracks,
  });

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

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleTrackChange = (index, updatedTrack) => {
    const newTracks = [...formData.tracks];
    newTracks[index] = updatedTrack;
    setFormData(prev => ({ ...prev, tracks: newTracks }));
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

  // Copy release-level field to all tracks
  const copyToAllTracks = (field, value) => {
    setFormData(prev => ({
      ...prev,
      tracks: prev.tracks.map(track => ({ ...track, [field]: value }))
    }));
  };

  const handleSubmit = (status) => {
    const releaseData = {
      ...formData,
      status,
    };

    // Cache contributors before submission
    cacheContributorsFromRelease(releaseData);

    createReleaseMutation.mutate(releaseData);
  };

  return (
    <div className="space-y-8">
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
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>אמנים ראשיים</Label>
              {formData.primary_artists && !isSingleMode && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToAllTracks('primary_artists', formData.primary_artists)}
                  className="text-xs h-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                >
                  <Copy className="w-3 h-3 ml-1" />
                  העתק לכל הרצועות
                </Button>
              )}
            </div>
            {USE_MULTI_LINE_ARTIST_INPUT ? (
              <ArtistListInput
                value={formData.primary_artists}
                onChange={(value) => handleChange('primary_artists', value)}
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
            <div className="flex items-center justify-between">
              <Label>אמנים אורחים (אופציונלי)</Label>
              {formData.featured_artists && !isSingleMode && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToAllTracks('featured_artists', formData.featured_artists)}
                  className="text-xs h-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                >
                  <Copy className="w-3 h-3 ml-1" />
                  העתק לכל הרצועות
                </Button>
              )}
            </div>
            {USE_MULTI_LINE_ARTIST_INPUT ? (
              <ArtistListInput
                value={formData.featured_artists}
                onChange={(value) => handleChange('featured_artists', value)}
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
                releaseParticipants={getReleaseParticipants()}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-4 pt-6 border-t border-neutral-200">
        <Button
          variant="outline"
          onClick={() => handleSubmit('draft')}
          disabled={createReleaseMutation.isPending}
          className="flex-1"
        >
          {createReleaseMutation.isPending ? (
            <><Loader2 className="w-4 h-4 ml-2 animate-spin" /> שומר...</>
          ) : (
            'שמור כטיוטה'
          )}
        </Button>
        <Button
          onClick={() => handleSubmit('submitted')}
          disabled={createReleaseMutation.isPending}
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
