import React, { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X, Plus, GripVertical } from "lucide-react";
import { cn } from "@/utils";
import ContributorAutocomplete from "@/components/ui/contributor-autocomplete";

export default function ArtistListInput({ value, onChange, onBlur, placeholder = "שם אמן", className, customParticipants }) {
  // Parse initial value into array
  const parseValue = (val) => {
    if (!val || val.trim() === '') return [''];
    return val.split(',').map(name => name.trim());
  };

  // Local state for artists array
  const [artists, setArtists] = useState(() => parseValue(value));

  // Track if we're the source of the change
  const isInternalUpdate = React.useRef(false);

  // Sync with external value changes (but not our own updates)
  useEffect(() => {
    if (!isInternalUpdate.current) {
      setArtists(parseValue(value));
    }
    isInternalUpdate.current = false;
  }, [value]);

  // Update parent with comma-separated string
  const updateParent = (newArtists) => {
    isInternalUpdate.current = true;
    const filtered = newArtists.filter(a => a.trim() !== '');
    const newValue = filtered.join(', ');
    onChange(newValue);
  };

  const handleArtistChange = (index, newValue) => {
    const newArtists = [...artists];
    newArtists[index] = newValue;
    setArtists(newArtists);
    updateParent(newArtists);
  };

  const addArtist = () => {
    const newArtists = [...artists, ''];
    setArtists(newArtists);
    // Don't update parent yet - wait for user to type
  };

  const removeArtist = (index) => {
    const newArtists = artists.filter((_, i) => i !== index);
    // Ensure at least one empty field
    if (newArtists.length === 0) {
      newArtists.push('');
    }
    setArtists(newArtists);
    updateParent(newArtists);
  };

  const moveArtist = (fromIndex, toIndex) => {
    const newArtists = [...artists];
    const [movedArtist] = newArtists.splice(fromIndex, 1);
    newArtists.splice(toIndex, 0, movedArtist);
    setArtists(newArtists);
    updateParent(newArtists);
  };

  return (
    <div className={cn("space-y-2", className)}>
      {artists.map((artist, index) => (
        <div
          key={index}
          draggable={artists.length > 1}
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
              moveArtist(fromIndex, index);
            }
          }}
          className="flex items-center gap-2"
        >
          {artists.length > 1 && (
            <GripVertical className="w-4 h-4 text-neutral-400 cursor-move flex-shrink-0" />
          )}
          <ContributorAutocomplete
            value={artist}
            onChange={(newValue) => handleArtistChange(index, newValue)}
            onBlur={onBlur}
            placeholder={placeholder}
            className="flex-1"
            customParticipants={customParticipants}
          />
          {artists.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeArtist(index)}
              className="text-neutral-400 hover:text-red-500 flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={addArtist}
        className="w-full border-dashed"
      >
        <Plus className="w-4 h-4 ml-1" /> הוסף אמן
      </Button>
    </div>
  );
}
