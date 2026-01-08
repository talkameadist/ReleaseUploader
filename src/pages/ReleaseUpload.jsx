import React, { useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { UploadCloud, Music, Image as ImageIcon, X, Loader2, ArrowLeft } from "lucide-react";
import { mockApi } from "@/api/mockApi";
import { createPageUrl } from '@/utils';

export default function ReleaseUpload() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const type = searchParams.get('type') || 'single';
  const isMulti = type === 'multi';

  const [releaseTitle, setReleaseTitle] = useState("");
  const [mainCover, setMainCover] = useState(null);
  const [audioFiles, setAudioFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const mainCoverInputRef = useRef(null);
  const audioInputRef = useRef(null);

  const handleMainCoverSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Convert to base64 for persistence
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Url = event.target.result;
      setMainCover({ file, preview: base64Url, url: base64Url, isUploading: false });
    };
    reader.readAsDataURL(file);
  };

  const handleAudioSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const newFiles = files.map(file => ({
      file,
      name: file.name.replace(/\.[^/.]+$/, ""),
      isSingle: false,
      singleCover: null,
      isUploading: false,
      url: `audio-${file.name}`
    }));

    if (isMulti) {
      setAudioFiles(prev => [...prev, ...newFiles]);
    } else {
      setAudioFiles([newFiles[0]]);
    }
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    // Filter for WAV files only
    const wavFiles = files.filter(file => {
      const fileName = file.name.toLowerCase();
      return fileName.endsWith('.wav') || file.type === 'audio/wav' || file.type === 'audio/x-wav';
    });

    if (wavFiles.length === 0) {
      alert('אנא גרור קבצי WAV בלבד');
      return;
    }

    const newFiles = wavFiles.map(file => ({
      file,
      name: file.name.replace(/\.[^/.]+$/, ""),
      isSingle: false,
      singleCover: null,
      isUploading: false,
      url: `audio-${file.name}`
    }));

    if (isMulti) {
      setAudioFiles(prev => [...prev, ...newFiles]);
    } else {
      setAudioFiles([newFiles[0]]);
    }
  };

  const handleSingleCoverSelect = (trackIndex, e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Convert to base64 for persistence
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Url = event.target.result;
      setAudioFiles(prev => {
        const newFiles = [...prev];
        newFiles[trackIndex].singleCover = { file, preview: base64Url, url: base64Url, isUploading: false };
        return newFiles;
      });
    };
    reader.readAsDataURL(file);
  };

  const removeTrack = (index) => {
    setAudioFiles(prev => prev.filter((_, i) => i !== index));
  };

  const toggleSingle = (index) => {
    setAudioFiles(prev => {
      const newFiles = [...prev];
      newFiles[index].isSingle = !newFiles[index].isSingle;
      return newFiles;
    });
  };

  const handleContinue = () => {
    if (!mainCover?.preview) {
      alert("חובה להעלות עטיפה ראשית");
      return;
    }
    if (audioFiles.length === 0) {
      alert("חובה להעלות לפחות קובץ שמע אחד");
      return;
    }
    if (isMulti && !releaseTitle) {
      alert("חובה לתת שם לאלבום");
      return;
    }

    if (isMulti) {
      const missingCovers = audioFiles.some(f => f.isSingle && !f.singleCover?.preview);
      if (missingCovers) {
        alert("סימנת שירים כסינגלים אך לא העלית להם עטיפה");
        return;
      }
    }

    const releaseData = {
      release_type: type,
      title: isMulti ? releaseTitle : audioFiles[0].name,
      cover_art_url: mainCover.preview,
      primary_artists: '',
      featured_artists: '',
      tracks: audioFiles.map(f => ({
        title: f.name,
        version: "",
        file_url: f.url,
        is_single_release: f.isSingle,
        single_cover_art_url: f.singleCover?.preview || null,
        duration: "",
        primary_artists: "",
        featured_artists: "",
        author: "",
        composer: "",
        producer: "",
        arranger: "",
        is_instrumental: false,
        production_year: new Date().getFullYear(),
        is_explicit: false,
        was_pre_released: false
      }))
    };

    navigate(createPageUrl('NewRelease'), { state: releaseData });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-4 border-b border-neutral-200 pb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            {isMulti ? "העלאת אלבום / EP" : "העלאת סינגל"}
          </h1>
          <p className="text-neutral-500">
            {isMulti
              ? "תן שם לאלבום, העלה עטיפה ראשית, וגרור את כל קבצי ה-WAV"
              : "העלה את קובץ ה-WAV ואת תמונת העטיפה"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          {isMulti && (
            <div className="space-y-2">
              <Label>שם האלבום</Label>
              <Input
                value={releaseTitle}
                onChange={(e) => setReleaseTitle(e.target.value)}
                placeholder="שם האלבום..."
                className="font-medium"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>עטיפה ראשית (3000x3000px)</Label>
            <div
              onClick={() => mainCoverInputRef.current?.click()}
              className={`
                aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative
                ${mainCover ? 'border-neutral-200' : 'border-neutral-300 hover:border-neutral-900 bg-neutral-50 hover:bg-neutral-100'}
              `}
            >
              {mainCover ? (
                <>
                  <img src={mainCover.preview} alt="Cover" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/40 transition-colors flex items-center justify-center group">
                    <span className="text-white opacity-0 group-hover:opacity-100 font-medium">החלף תמונה</span>
                  </div>
                </>
              ) : (
                <div className="text-center p-4">
                  <ImageIcon className="w-10 h-10 text-neutral-400 mx-auto mb-2" />
                  <span className="text-sm text-neutral-500">לחץ להעלאה</span>
                </div>
              )}
              <input
                type="file"
                ref={mainCoverInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleMainCoverSelect}
              />
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-6">
          <div className="space-y-2">
            <Label>קבצי שמע (WAV)</Label>

            {(!isMulti && audioFiles.length > 0) ? null : (
              <div
                onClick={() => audioInputRef.current?.click()}
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-neutral-900 bg-neutral-200'
                    : 'border-neutral-300 bg-neutral-50 hover:bg-neutral-100 hover:border-neutral-900'
                }`}
              >
                <UploadCloud className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
                <h3 className="font-medium text-neutral-900">
                  {isMulti ? "גרור לכאן שירים או לחץ להעלאה" : "לחץ להעלאת קובץ השמע"}
                </h3>
                <p className="text-xs text-neutral-500 mt-1">קבצי WAV בלבד</p>
                <input
                  type="file"
                  ref={audioInputRef}
                  className="hidden"
                  accept=".wav,audio/wav,audio/x-wav"
                  multiple={isMulti}
                  onChange={handleAudioSelect}
                />
              </div>
            )}

            <div className="space-y-3 mt-4">
              {audioFiles.map((track, index) => (
                <Card key={index} className="overflow-hidden">
                  <div className="p-4 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-neutral-100 flex items-center justify-center flex-shrink-0">
                          <Music className="w-5 h-5 text-neutral-900" />
                        </div>
                        <div className="overflow-hidden">
                          <p className="font-medium text-sm truncate max-w-[200px]">{track.name}</p>
                          <p className="text-xs text-neutral-400">
                            מוכן
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => removeTrack(index)} className="text-neutral-400 hover:text-red-500">
                        <X className="w-4 h-4" />
                      </Button>
                    </div>

                    {isMulti && (
                      <div className="bg-neutral-50 rounded-lg p-3 flex items-center justify-between border border-neutral-100">
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={track.isSingle}
                            onCheckedChange={(checked) => {
                              setAudioFiles(prev => {
                                const newFiles = [...prev];
                                newFiles[index].isSingle = checked;
                                return newFiles;
                              });
                            }}
                          />
                          <div>
                            <p className="text-sm font-medium">לשחרר גם כסינגל?</p>
                            <p className="text-[10px] text-neutral-500">ידרוש עטיפה נפרדת</p>
                          </div>
                        </div>

                        {track.isSingle && (
                          <div className="flex items-center gap-3">
                            {track.singleCover ? (
                              <div className="relative w-10 h-10 rounded overflow-hidden group cursor-pointer border border-neutral-200">
                                <img src={track.singleCover.preview} className="w-full h-full object-cover" alt="Single Cover" />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center transition-all">
                                  <input
                                    type="file"
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                    accept="image/*"
                                    onChange={(e) => handleSingleCoverSelect(index, e)}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="relative">
                                <Button variant="outline" size="sm" className="h-8 text-xs border-dashed border-neutral-300">
                                  <ImageIcon className="w-3 h-3 mr-1" /> העלה עטיפה
                                </Button>
                                <input
                                  type="file"
                                  className="absolute inset-0 opacity-0 cursor-pointer"
                                  accept="image/*"
                                  onChange={(e) => handleSingleCoverSelect(index, e)}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-end gap-3 pt-6 border-t border-neutral-200">
        {(audioFiles.length === 0 || !mainCover) && (
          <p className="text-sm text-neutral-500">
            {audioFiles.length === 0 && "אנא העלה לפחות קובץ שמע אחד"}
            {!mainCover && audioFiles.length > 0 && "אנא העלה עטיפה ראשית"}
          </p>
        )}
        <Button
          onClick={handleContinue}
          className="bg-neutral-900 text-white px-8 py-2 text-lg h-12"
          disabled={audioFiles.length === 0 || !mainCover}
        >
          המשך לעריכת פרטים
        </Button>
      </div>
    </div>
  );
}
