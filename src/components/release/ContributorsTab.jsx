import React, { useState, useRef, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Plus, Users, Pencil, Check } from "lucide-react";

const ROLES = [
  { field: 'primary_artists', label: 'אמן ראשי' },
  { field: 'featured_artists', label: 'אמן אורח' },
  { field: 'author', label: 'מחבר' },
  { field: 'composer', label: 'מלחין' },
  { field: 'producer', label: 'מפיק' },
  { field: 'arranger', label: 'מעבד' },
];

function parseNames(str) {
  if (!str) return [];
  return str.split(',').map(s => s.trim()).filter(Boolean);
}

function serializeNames(arr) {
  return arr.join(', ');
}

export default function ContributorsTab({ contributors, onChange, onRemoveContributor, onReplaceContributor, releaseData, onTrackChange, onAddToAllTracks }) {
  const [newContributor, setNewContributor] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingValue, setEditingValue] = useState('');
  const [originalValue, setOriginalValue] = useState('');
  const [openDropdown, setOpenDropdown] = useState(null); // { trackIndex, field }
  const dropdownRef = useRef(null);

  const tracks = releaseData.tracks || [];

  // Close dropdown on outside click
  useEffect(() => {
    if (!openDropdown) return;
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [openDropdown]);

  // ── Pool management ──────────────────────────────────────────────

  const handleAddContributor = () => {
    const trimmed = newContributor.trim();
    if (!trimmed) return;
    if (contributors.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setNewContributor('');
      return;
    }
    onChange([...contributors, trimmed]);
    setNewContributor('');
  };

  const handleRemoveContributor = (name) => {
    // Delegates to parent so it can remove from pool AND all track cells in one state update
    if (onRemoveContributor) {
      onRemoveContributor(name);
    } else {
      onChange(contributors.filter(c => c !== name));
    }
  };

  const handleStartEdit = (index, name) => {
    setEditingIndex(index);
    setEditingValue(name);
    setOriginalValue(name);
  };

  const handleSaveEdit = (index) => {
    const trimmed = editingValue.trim();
    if (!trimmed || trimmed.toLowerCase() === originalValue.toLowerCase()) {
      setEditingIndex(null);
      return;
    }
    if (contributors.some((c, i) => i !== index && c.toLowerCase() === trimmed.toLowerCase())) {
      setEditingIndex(null);
      return;
    }
    const updated = [...contributors];
    updated[index] = trimmed;
    onChange(updated);
    if (onReplaceContributor) onReplaceContributor(originalValue, trimmed);
    setEditingIndex(null);
    setOriginalValue('');
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditingValue('');
    setOriginalValue('');
  };

  // ── Matrix helpers ───────────────────────────────────────────────

  const handleAddToCell = (trackIndex, field, name) => {
    const track = tracks[trackIndex];
    const current = parseNames(track[field]);
    if (current.some(n => n.toLowerCase() === name.toLowerCase())) return;
    let updatedTrack = { ...track, [field]: serializeNames([...current, name]) };
    // Enforce mutual exclusivity: Primary ↔ Featuring (same track)
    if (field === 'primary_artists') {
      updatedTrack.featured_artists = serializeNames(
        parseNames(updatedTrack.featured_artists).filter(n => n.toLowerCase() !== name.toLowerCase())
      );
    } else if (field === 'featured_artists') {
      updatedTrack.primary_artists = serializeNames(
        parseNames(updatedTrack.primary_artists).filter(n => n.toLowerCase() !== name.toLowerCase())
      );
    }
    onTrackChange(trackIndex, updatedTrack);
    setOpenDropdown(null);
  };

  const handleRemoveFromCell = (trackIndex, field, name) => {
    const track = tracks[trackIndex];
    const updated = parseNames(track[field]).filter(n => n.toLowerCase() !== name.toLowerCase());
    onTrackChange(trackIndex, { ...track, [field]: serializeNames(updated) });
  };

  const getAvailable = (trackIndex, field) => {
    const current = parseNames(tracks[trackIndex][field]).map(n => n.toLowerCase());
    // For primary/featured, also exclude those already in the opposite role on this track
    const oppositeField = field === 'primary_artists' ? 'featured_artists'
                        : field === 'featured_artists' ? 'primary_artists'
                        : null;
    const opposite = oppositeField
      ? parseNames(tracks[trackIndex][oppositeField]).map(n => n.toLowerCase())
      : [];
    return contributors.filter(c => !current.includes(c.toLowerCase()) && !opposite.includes(c.toLowerCase()));
  };

  const sortedContributors = [...contributors].sort((a, b) => a.localeCompare(b, 'he'));

  return (
    <div className="space-y-6">
      {/* ── Contributor pool ──────────────────────────────────── */}
      <Card className="p-6 bg-white border-neutral-200">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-neutral-700" />
          <h3 className="text-lg font-semibold text-neutral-900">רשימת תורמים</h3>
        </div>

        {/* Add input */}
        <div className="flex gap-2 mb-4">
          <Input
            value={newContributor}
            onChange={(e) => setNewContributor(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddContributor(); } }}
            placeholder="הוסף תורם חדש..."
            className="flex-1"
          />
          <Button type="button" onClick={handleAddContributor} disabled={!newContributor.trim()} size="sm">
            <Plus className="w-4 h-4 ml-1" />
            הוסף
          </Button>
        </div>

        {/* Pool pills */}
        {sortedContributors.length === 0 ? (
          <div className="text-center py-8 text-neutral-400">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">אין תורמים — הוסף אחד למעלה</p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sortedContributors.map((contributor, index) => {
              const isEditing = editingIndex === index;
              if (isEditing) {
                return (
                  <div key={contributor} className="flex items-center gap-1 bg-white border border-neutral-300 rounded-full px-3 py-1">
                    <Input
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); handleSaveEdit(index); }
                        if (e.key === 'Escape') { e.preventDefault(); handleCancelEdit(); }
                      }}
                      onBlur={() => handleSaveEdit(index)}
                      autoFocus
                      className="h-5 text-sm border-0 p-0 w-28 focus-visible:ring-0"
                    />
                    <button onClick={() => handleSaveEdit(index)} className="text-green-600 hover:text-green-700 ml-1">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              }
              return (
                <div key={contributor} className="flex items-center gap-1 bg-neutral-100 border border-neutral-200 rounded-full px-3 py-1 group">
                  <span className="text-sm text-neutral-800">{contributor}</span>
                  <button
                    onClick={() => handleStartEdit(index, contributor)}
                    className="text-neutral-400 hover:text-blue-600 ml-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleRemoveContributor(contributor)}
                    className="text-neutral-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ── Matrix ────────────────────────────────────────────── */}
      {tracks.length > 0 && (
        <Card className="bg-white border-neutral-200 overflow-hidden">
          <div className="p-4 border-b border-neutral-100">
            <h3 className="text-lg font-semibold text-neutral-900">שיוך תפקידים לרצועות</h3>
            <p className="text-sm text-neutral-500 mt-0.5">לחץ על + כדי לשייך תורם לתפקיד ברצועה</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px]" dir="rtl">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="text-right p-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider w-36 border-l border-neutral-200">
                    רצועה
                  </th>
                  {ROLES.map(role => (
                    <th key={role.field} className="text-center p-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider border-l border-neutral-200">
                      {role.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tracks.map((track, trackIndex) => (
                  <tr key={trackIndex} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50/50 transition-colors">
                    {/* Track name */}
                    <td className="p-3 border-l border-neutral-200">
                      <div className="flex items-center gap-2">
                        <span className="flex-shrink-0 flex items-center justify-center w-5 h-5 rounded-full bg-neutral-900 text-white text-[10px] font-bold">
                          {trackIndex + 1}
                        </span>
                        <span className="text-sm font-medium text-neutral-800 truncate">
                          {track.title || 'ללא שם'}
                        </span>
                      </div>
                    </td>

                    {/* Role cells */}
                    {ROLES.map(role => {
                      const assigned = parseNames(track[role.field]);
                      const isOpen = openDropdown?.trackIndex === trackIndex && openDropdown?.field === role.field;
                      const available = isOpen ? getAvailable(trackIndex, role.field) : [];

                      return (
                        <td key={role.field} className="p-3 border-l border-neutral-200 align-top min-w-[120px]">
                          <div className="flex flex-col gap-1">
                            {/* Assigned chips */}
                            {assigned.map(name => (
                              <div
                                key={name}
                                className="flex items-center gap-1 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5 group w-fit max-w-full"
                              >
                                <span className="text-xs text-blue-800 truncate">{name}</span>
                                <button
                                  onClick={() => handleRemoveFromCell(trackIndex, role.field, name)}
                                  className="flex-shrink-0 text-blue-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            ))}

                            {/* + button */}
                            <div className="relative" ref={isOpen ? dropdownRef : undefined}>
                              <button
                                onClick={() => setOpenDropdown(isOpen ? null : { trackIndex, field: role.field })}
                                className="flex items-center justify-center w-5 h-5 rounded-full border border-dashed border-neutral-300 text-neutral-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-colors mt-0.5"
                                title="הוסף תורם"
                              >
                                <Plus className="w-3 h-3" />
                              </button>

                              {isOpen && (
                                <div className="absolute top-6 right-0 z-50 bg-white border border-neutral-200 rounded-lg shadow-lg min-w-[160px] py-1 overflow-hidden">
                                  {contributors.length === 0 ? (
                                    <p className="text-xs text-neutral-400 px-3 py-2 text-center">הוסף תורמים למעלה תחילה</p>
                                  ) : available.length === 0 ? (
                                    <p className="text-xs text-neutral-400 px-3 py-2 text-center">כל התורמים כבר שויכו</p>
                                  ) : (
                                    available.map(name => (
                                      <div key={name} className="flex items-stretch border-b border-neutral-50 last:border-0">
                                        {/* Add to this track only */}
                                        <button
                                          onClick={() => handleAddToCell(trackIndex, role.field, name)}
                                          className="flex-1 text-right px-3 py-1.5 text-sm text-neutral-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                                        >
                                          {name}
                                        </button>
                                        {/* Add to ALL tracks — only shown when there are multiple tracks */}
                                        {tracks.length > 1 && onAddToAllTracks && (
                                          <>
                                            <div className="w-px bg-neutral-100 flex-shrink-0" />
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                onAddToAllTracks(role.field, name);
                                                setOpenDropdown(null);
                                              }}
                                              className="px-2 py-1.5 text-[10px] text-neutral-400 hover:text-blue-600 hover:bg-blue-50 transition-colors whitespace-nowrap flex-shrink-0"
                                              title="הוסף לכל הרצועות"
                                            >
                                              לכל הרצועות
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
