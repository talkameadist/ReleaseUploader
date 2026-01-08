import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, X, Music, AlertCircle, CheckCircle } from "lucide-react";
import { cn } from "@/utils";
import { readWavFileInfo, validateWavFile } from "@/utils/wavValidator";

/**
 * AudioUpload component with validation
 * Validates:
 * - Format: WAV, FLAC only (MP3 not accepted)
 * - Quality: Minimum 16-bit/44.1kHz
 * - Extracts duration automatically
 */
export default function AudioUpload({
  value,
  onChange,
  onDurationExtracted,
  onFileSelect, // Callback to pass the actual File object for cross-track validation
  label = "העלה קובץ אודיו",
  expectedDuration,
  trackData,
  releaseData,
  className
}) {
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [audioInfo, setAudioInfo] = useState(null);
  const [wavInfo, setWavInfo] = useState(null);
  const fileInputRef = useRef(null);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const validateAudio = (file) => {
    return new Promise((resolve, reject) => {
      // Check file type - WAV and FLAC only
      const validTypes = ['audio/wav', 'audio/x-wav', 'audio/flac', 'audio/x-flac'];
      const validExtensions = ['.wav', '.flac'];
      const fileName = file.name.toLowerCase();
      const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));

      if (!validTypes.includes(file.type) && !hasValidExtension) {
        reject('פורמט לא נתמך. אנא העלה קובץ WAV או FLAC בלבד');
        return;
      }

      // Check file size (max 500MB)
      const maxSize = 500 * 1024 * 1024; // 500MB
      if (file.size > maxSize) {
        reject('הקובץ גדול מדי. גודל מקסימלי: 500MB');
        return;
      }

      // Minimum file size check (very small files are likely corrupted)
      const minSize = 100 * 1024; // 100KB
      if (file.size < minSize) {
        reject('הקובץ קטן מדי. ייתכן שהוא פגום');
        return;
      }

      // Load audio to extract metadata
      const audio = new Audio();
      const reader = new FileReader();

      reader.onload = (e) => {
        audio.onloadedmetadata = () => {
          const duration = audio.duration;

          if (!duration || isNaN(duration) || duration === 0) {
            reject('לא ניתן לקרוא את משך הרצועה. הקובץ עשוי להיות פגום');
            return;
          }

          // Reasonable duration check (30 seconds to 20 minutes)
          if (duration < 30) {
            reject('הרצועה קצרה מדי (מינימום 30 שניות)');
            return;
          }

          if (duration > 1200) { // 20 minutes
            reject('הרצועה ארוכה מדי (מקסימום 20 דקות)');
            return;
          }

          const info = {
            duration: formatDuration(duration),
            durationSeconds: duration,
            size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
            format: fileName.split('.').pop().toUpperCase()
          };

          resolve({
            url: e.target.result,
            info
          });
        };

        audio.onerror = () => {
          reject('שגיאה בטעינת קובץ האודיו. הקובץ עשוי להיות פגום');
        };

        audio.src = e.target.result;
      };

      reader.onerror = () => {
        reject('שגיאה בקריאת הקובץ');
      };

      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setWarning('');
    setIsValidating(true);

    try {
      const result = await validateAudio(file);
      setAudioInfo(result.info);
      onChange(result.url);

      // Notify parent of extracted duration
      if (onDurationExtracted) {
        onDurationExtracted(result.info.duration);
      }

      // WAV validation for distribution
      if (file.name.toLowerCase().endsWith('.wav')) {
        try {
          const wavFileInfo = await readWavFileInfo(file);
          const validation = validateWavFile(wavFileInfo);

          setWavInfo(wavFileInfo);

          if (!validation.valid) {
            setWarning(`⚠️ בעיות באיכות הקובץ:\n${validation.errors.join('\n')}`);
          } else {
            // File is valid, pass to parent for cross-track validation
            if (onFileSelect) {
              onFileSelect(file);
            }
          }
        } catch (wavError) {
          setWarning(`⚠️ לא ניתן לבדוק איכות WAV: ${wavError}`);
        }
      } else {
        // FLAC files - can't validate detailed specs in browser
        setWarning('⚠️ קובץ FLAC - וודא ידנית: 16/24-bit, 44.1/48/96kHz, סטריאו');
        if (onFileSelect) {
          onFileSelect(file);
        }
      }

      // Check if duration matches expected
      if (expectedDuration && expectedDuration !== result.info.duration) {
        const durationWarning = `משך הרצועה (${result.info.duration}) שונה מהמשך שהוזן (${expectedDuration}). אנא וודא שהקובץ הנכון הועלה.`;
        setWarning(prev => prev ? `${prev}\n\n${durationWarning}` : durationWarning);
      }

    } catch (err) {
      setError(err);
      setAudioInfo(null);
      setWavInfo(null);
      onChange('');
    } finally {
      setIsValidating(false);
      // Reset input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = () => {
    onChange('');
    setError('');
    setWarning('');
    setAudioInfo(null);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/wav,audio/flac,.wav,.flac"
        onChange={handleFileSelect}
        className="hidden"
      />

      {value ? (
        <Card className="p-4 bg-neutral-50 border-neutral-200">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-lg bg-neutral-200 flex items-center justify-center flex-shrink-0">
              <Music className="w-6 h-6 text-neutral-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-neutral-900 mb-1">קובץ אודיו הועלה</p>
              {audioInfo && (
                <div className="space-y-1 text-xs text-neutral-600">
                  <p><strong>משך:</strong> {audioInfo.duration}</p>
                  <p><strong>גודל:</strong> {audioInfo.size}</p>
                  <p><strong>פורמט:</strong> {audioInfo.format}</p>
                  {wavInfo && (
                    <>
                      <p><strong>סיביות:</strong> {wavInfo.bitDepth}-bit</p>
                      <p><strong>קצב דגימה:</strong> {wavInfo.sampleRate} Hz</p>
                      <p><strong>ערוצים:</strong> {wavInfo.channels}</p>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClick}
                disabled={isValidating}
                className="h-8"
              >
                <Upload className="w-3.5 h-3.5 ml-1" />
                החלף
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRemove}
                className="h-8 hover:bg-red-50 hover:text-red-600"
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <Card
          className="border-2 border-dashed border-neutral-300 hover:border-neutral-400 transition-colors cursor-pointer"
          onClick={handleClick}
        >
          <div className="p-8 text-center">
            <Music className="w-12 h-12 mx-auto mb-3 text-neutral-400" />
            <p className="text-sm font-medium text-neutral-700 mb-1">{label}</p>
            <p className="text-xs text-neutral-500">
              WAV או FLAC בלבד, 16-bit/44.1kHz מינימום
            </p>
            {isValidating && (
              <p className="text-xs text-blue-600 mt-2">בודק קובץ...</p>
            )}
          </div>
        </Card>
      )}

      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {warning && !error && (
        <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
          <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800 whitespace-pre-line">{warning}</div>
        </div>
      )}

      <p className="text-xs text-neutral-500">
        <strong>דרישות:</strong> WAV או FLAC בלבד, 16-bit/44.1kHz מינימום, 30 שניות עד 20 דקות
      </p>
    </div>
  );
}
