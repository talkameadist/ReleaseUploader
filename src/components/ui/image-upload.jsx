import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, X, Image as ImageIcon, AlertCircle } from "lucide-react";
import { cn } from "@/utils";

/**
 * ImageUpload component with validation
 * Validates:
 * - Format: JPG only
 * - Size: 1440x1440px to 3000x3000px
 * - Aspect ratio: 1:1 (square)
 */
export default function ImageUpload({
  value,
  onChange,
  label = "העלה תמונה",
  minWidth = 1440,
  minHeight = 1440,
  maxWidth = 3000,
  maxHeight = 3000,
  className
}) {
  const [error, setError] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const fileInputRef = useRef(null);

  const validateImage = (file) => {
    return new Promise((resolve, reject) => {
      // Check file type - JPG only
      const validTypes = ['image/jpeg', 'image/jpg'];
      if (!validTypes.includes(file.type)) {
        reject('פורמט לא נתמך. אנא העלה תמונה בפורמט JPG בלבד');
        return;
      }

      // Check file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        reject('הקובץ גדול מדי. גודל מקסימלי: 10MB');
        return;
      }

      // Check image dimensions
      const img = new Image();
      const reader = new FileReader();

      reader.onload = (e) => {
        img.onload = () => {
          // Check minimum dimensions
          if (img.width < minWidth || img.height < minHeight) {
            reject(`התמונה קטנה מדי. גודל מינימלי: ${minWidth}x${minHeight}px. התמונה שלך: ${img.width}x${img.height}px`);
            return;
          }

          // Check maximum dimensions
          if (img.width > maxWidth || img.height > maxHeight) {
            reject(`התמונה גדולה מדי. גודל מקסימלי: ${maxWidth}x${maxHeight}px. התמונה שלך: ${img.width}x${img.height}px`);
            return;
          }

          // Check aspect ratio (should be square)
          const aspectRatio = img.width / img.height;
          if (Math.abs(aspectRatio - 1) > 0.01) {
            reject('התמונה חייבת להיות מרובעת (יחס גובה-רוחב 1:1)');
            return;
          }

          // All validations passed
          resolve(e.target.result);
        };

        img.onerror = () => {
          reject('שגיאה בטעינת התמונה');
        };

        img.src = e.target.result;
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
    setIsValidating(true);

    try {
      const imageUrl = await validateImage(file);
      onChange(imageUrl);
    } catch (err) {
      setError(err);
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
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg"
        onChange={handleFileSelect}
        className="hidden"
      />

      {value ? (
        <Card className="relative group overflow-hidden aspect-square max-w-sm">
          <img
            src={value}
            alt="Preview"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleClick}
              disabled={isValidating}
            >
              <Upload className="w-4 h-4 ml-1" />
              החלף תמונה
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleRemove}
            >
              <X className="w-4 h-4 ml-1" />
              הסר
            </Button>
          </div>
        </Card>
      ) : (
        <Card
          className="border-2 border-dashed border-neutral-300 hover:border-neutral-400 transition-colors cursor-pointer"
          onClick={handleClick}
        >
          <div className="p-8 text-center">
            <ImageIcon className="w-12 h-12 mx-auto mb-3 text-neutral-400" />
            <p className="text-sm font-medium text-neutral-700 mb-1">{label}</p>
            <p className="text-xs text-neutral-500">
              JPG בלבד, {minWidth}x{minHeight}px עד {maxWidth}x{maxHeight}px, מרובע
            </p>
            {isValidating && (
              <p className="text-xs text-blue-600 mt-2">בודק תמונה...</p>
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

      <p className="text-xs text-neutral-500">
        <strong>דרישות:</strong> תמונה מרובעת, {minWidth}x{minHeight}px עד {maxWidth}x{maxHeight}px, בפורמט JPG בלבד
      </p>
    </div>
  );
}
