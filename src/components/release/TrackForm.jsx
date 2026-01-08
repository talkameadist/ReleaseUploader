import React from 'react';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Trash2 } from "lucide-react";
import { getArtistPreview } from '@/utils/artistHelpers';
import ArtistListInput from "@/components/ui/artist-list-input";
import { DateInput } from "@/components/ui/date-input";
import ContributorAutocomplete from "@/components/ui/contributor-autocomplete";
import AudioUpload from "@/components/ui/audio-upload";
import ImageUpload from "@/components/ui/image-upload";

// Toggle between old (comma-separated) and new (multi-line) artist input
const USE_MULTI_LINE_ARTIST_INPUT = true; // Fixed with proper state management

export default function TrackForm({ track, index, onChange, onRemove, isSingleMode, releaseParticipants = [] }) {
  const handleChange = (field, value) => {
    onChange(index, { ...track, [field]: value });
  };

  // Helper function to convert duration (M:SS or MM:SS) to seconds
  const durationToSeconds = (duration) => {
    if (!duration || typeof duration !== 'string') return 0;
    const parts = duration.split(':');
    if (parts.length !== 2) return 0;
    const minutes = parseInt(parts[0], 10) || 0;
    const seconds = parseInt(parts[1], 10) || 0;
    return minutes * 60 + seconds;
  };

  // Validate TikTok timing
  const validateTikTokTiming = () => {
    if (!track.tiktok_timing || !track.duration) return null;

    const durationSeconds = durationToSeconds(track.duration);
    const timingSeconds = durationToSeconds(track.tiktok_timing);

    if (durationSeconds === 0) return null;

    // Check if timing is at least 60 seconds before the end
    if (timingSeconds > durationSeconds - 60) {
      return 'תזמון הסאונד צריך להיות יותר מדקה לפני סוף הרצועה';
    }

    return null;
  };

  const tiktokTimingError = validateTikTokTiming();

  return (
    <Card className="border-neutral-200 shadow-sm overflow-hidden bg-white">
      <Accordion type="single" collapsible defaultValue="details" className="w-full">
        <AccordionItem value="details" className="border-none">
          <div className="px-6 py-4 flex items-center justify-between bg-neutral-50/50 border-b border-neutral-100">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-neutral-900 text-white text-xs font-bold">
                {index + 1}
              </span>
              <div className="flex flex-col gap-1">
                <div>
                  <span className="font-medium text-neutral-900">
                    {track.title || "רצועה ללא שם"}
                  </span>
                  {track.version && (
                    <span className="text-neutral-500 font-normal"> - {track.version}</span>
                  )}
                </div>
                {(track.primary_artists || track.featured_artists) && (
                  <div className="text-xs text-neutral-600">
                    {track.primary_artists && (
                      <span className="font-semibold">{track.primary_artists}</span>
                    )}
                    {track.primary_artists && track.featured_artists && (
                      <span className="font-normal">, </span>
                    )}
                    {track.featured_artists && (
                      <span className="font-normal">{track.featured_artists}</span>
                    )}
                  </div>
                )}
                {track.is_single_release && (
                  <span className="text-[10px] text-blue-600 font-medium">יוצא גם כסינגל</span>
                )}
              </div>
            </div>
            {!isSingleMode && (
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm('האם אתה בטוח שברצונך למחוק את הרצועה?')) {
                    onRemove(index);
                  }
                }}
                className="text-neutral-400 hover:text-red-500 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>

          <AccordionTrigger className="px-6">
            <span className="text-sm text-neutral-500">לחץ לעריכת פרטי הרצועה</span>
          </AccordionTrigger>

          <AccordionContent className="px-6 pb-6">
            <div className="grid gap-6 pt-4">
              {/* Audio Upload */}
              <div className="pb-6 border-b border-neutral-100">
                <Label className="text-xs uppercase tracking-wider text-neutral-500 block mb-3">קובץ אודיו</Label>
                <AudioUpload
                  value={track.file_url}
                  onChange={(url) => handleChange('file_url', url)}
                  onDurationExtracted={(duration) => handleChange('duration', duration)}
                  expectedDuration={track.duration}
                  label="העלה קובץ אודיו לרצועה"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">שם הרצועה</Label>
                  <Input
                    value={track.title}
                    onChange={(e) => handleChange('title', e.target.value)}
                    placeholder="הזן שם רצועה"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">גרסא</Label>
                  <Input
                    value={track.version || ''}
                    onChange={(e) => handleChange('version', e.target.value)}
                    placeholder="לדוגמא: בהופעה חיה"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">אמנים ראשיים</Label>
                  {USE_MULTI_LINE_ARTIST_INPUT ? (
                    <ArtistListInput
                      value={track.primary_artists}
                      onChange={(value) => handleChange('primary_artists', value)}
                      placeholder="שם אמן"
                      customParticipants={releaseParticipants}
                    />
                  ) : (
                    // OLD VERSION: Comma-separated input
                    <>
                      <Input
                        value={track.primary_artists}
                        onChange={(e) => handleChange('primary_artists', e.target.value)}
                        placeholder="שמות האמנים מופרדים בפסיק"
                      />
                      {track.primary_artists && (
                        <p className="text-[10px] text-neutral-400">
                          {getArtistPreview(track.primary_artists, 'אמן', 'אמנים')}
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">אמנים אורחים</Label>
                  {USE_MULTI_LINE_ARTIST_INPUT ? (
                    <ArtistListInput
                      value={track.featured_artists || ''}
                      onChange={(value) => handleChange('featured_artists', value)}
                      placeholder="שם אמן אורח"
                      customParticipants={releaseParticipants}
                    />
                  ) : (
                    // OLD VERSION: Comma-separated input
                    <>
                      <Input
                        value={track.featured_artists || ''}
                        onChange={(e) => handleChange('featured_artists', e.target.value)}
                        placeholder="שמות האמנים האורחים מופרדים בפסיק"
                      />
                      {track.featured_artists && (
                        <p className="text-[10px] text-neutral-400">
                          {getArtistPreview(track.featured_artists, 'אמן אורח', 'אמנים אורחים')}
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">מחבר</Label>
                  <ArtistListInput
                    value={track.author || ''}
                    onChange={(value) => handleChange('author', value)}
                    placeholder="שם המחבר"
                    customParticipants={releaseParticipants}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">מלחין</Label>
                  <ArtistListInput
                    value={track.composer || ''}
                    onChange={(value) => handleChange('composer', value)}
                    placeholder="שם המלחין"
                    customParticipants={releaseParticipants}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">מפיק</Label>
                  <ArtistListInput
                    value={track.producer || ''}
                    onChange={(value) => handleChange('producer', value)}
                    placeholder="שם המפיק"
                    customParticipants={releaseParticipants}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">מעבד</Label>
                  <ArtistListInput
                    value={track.arranger || ''}
                    onChange={(value) => handleChange('arranger', value)}
                    placeholder="שם המעבד"
                    customParticipants={releaseParticipants}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">משך (דקות:שניות)</Label>
                  <Input
                    value={track.duration}
                    onChange={(e) => handleChange('duration', e.target.value)}
                    placeholder="3:45"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500">תזמון לטיקטוק</Label>
                  <Input
                    value={track.tiktok_timing || ''}
                    onChange={(e) => handleChange('tiktok_timing', e.target.value)}
                    placeholder="0:30"
                    className={tiktokTimingError ? 'border-red-500' : ''}
                  />
                  <p className="text-xs text-neutral-400">באיזו שנייה תרצו שהסאונד שלכם בטיקטוק יתחיל. חייב להיות יותר מדקה לפני סוף הרצועה</p>
                  {tiktokTimingError && (
                    <p className="text-xs text-red-500">{tiktokTimingError}</p>
                  )}
                </div>

                {!track.is_instrumental && (
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-wider text-neutral-500">שפה</Label>
                    <Input
                      value={track.language || ''}
                      onChange={(e) => handleChange('language', e.target.value)}
                      placeholder="עברית"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-neutral-100">
                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                  <div>
                    <Label className="font-medium">אינסטרומנטלי</Label>
                    <p className="text-xs text-neutral-500">אין מילים בשיר</p>
                  </div>
                  <Switch
                    checked={track.is_instrumental}
                    onCheckedChange={(checked) => handleChange('is_instrumental', checked)}
                  />
                </div>

                {!track.is_instrumental && (
                  <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                    <div>
                      <Label className="font-medium">תוכן מפורש</Label>
                      <p className="text-xs text-neutral-500">מכיל שפה או תוכן לא מתאים</p>
                    </div>
                    <Switch
                      checked={track.is_explicit}
                      onCheckedChange={(checked) => handleChange('is_explicit', checked)}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                  <div>
                    <Label className="font-medium">כבר שוחרר בעבר</Label>
                    <p className="text-xs text-neutral-500">יצא כבר בפלטפורמות תחת הפצה אחרת</p>
                  </div>
                  <Switch
                    checked={track.was_pre_released}
                    onCheckedChange={(checked) => handleChange('was_pre_released', checked)}
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                  <div className="text-right" dir="rtl">
                    <Label className="font-medium">אשמח להזין ISRC ידנית</Label>
                    <p className="text-xs text-neutral-500">אם אתם לא מבינים מה זה, אפשר להתעלם</p>
                  </div>
                  <Switch
                    checked={track.manual_isrc_entry || false}
                    onCheckedChange={(checked) => handleChange('manual_isrc_entry', checked)}
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                  <div>
                    <Label className="font-medium">שחרור כסינגל נפרד</Label>
                    <p className="text-xs text-neutral-500">הרצועה תשוחרר גם כסינגל עצמאי</p>
                  </div>
                  <Switch
                    checked={track.is_single_release || false}
                    onCheckedChange={(checked) => handleChange('is_single_release', checked)}
                  />
                </div>
              </div>

              {/* Single Cover Upload */}
              {track.is_single_release && (
                <div className="pt-6 border-t border-neutral-100">
                  <Label className="text-xs uppercase tracking-wider text-neutral-500 block mb-3">עטיפת סינגל</Label>
                  <ImageUpload
                    value={track.single_cover_art_url}
                    onChange={(url) => handleChange('single_cover_art_url', url)}
                    label="העלה עטיפה לסינגל (אם שונה מעטיפת האלבום)"
                  />
                  <p className="text-xs text-neutral-500 mt-2">
                    אם הרצועה משוחררת גם כסינגל, אפשר להעלות עטיפה נפרדת עבורה
                  </p>
                </div>
              )}

              {track.was_pre_released && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-100">
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-wider text-neutral-500">תאריך הוצאה מקורי</Label>
                    <DateInput
                      value={track.original_release_date || ''}
                      onChange={(value) => handleChange('original_release_date', value)}
                    />
                  </div>
                </div>
              )}

              {(track.manual_isrc_entry || track.was_pre_released) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-100">
                  <div className="space-y-2" dir="rtl">
                    <Label className="text-xs uppercase tracking-wider text-neutral-500">ISRC</Label>
                    <Input
                      value={track.isrc || ''}
                      onChange={(e) => handleChange('isrc', e.target.value)}
                      placeholder="XX-XXX-YY-NNNNN"
                    />
                    <p className="text-xs text-neutral-400 text-right">קוד זיהוי בינלאומי לרצועה</p>
                  </div>
                </div>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </Card>
  );
}
