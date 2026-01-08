import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Users, Pencil, Check } from "lucide-react";

export default function ContributorsTab({ contributors, onChange, onReplaceContributor, releaseData }) {
  const [newContributor, setNewContributor] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingValue, setEditingValue] = useState('');
  const [originalValue, setOriginalValue] = useState('');

  // Get contributor roles from release data
  const getContributorRoles = (contributorName) => {
    const roles = new Set();
    const name = contributorName.toLowerCase().trim();

    // Check release-level artists
    if (releaseData.primary_artists?.toLowerCase().includes(name)) {
      roles.add('אמן ראשי');
    }
    if (releaseData.featured_artists?.toLowerCase().includes(name)) {
      roles.add('אמן אורח');
    }

    // Check track-level contributors
    releaseData.tracks?.forEach(track => {
      if (track.primary_artists?.toLowerCase().includes(name)) {
        roles.add('אמן ראשי');
      }
      if (track.featured_artists?.toLowerCase().includes(name)) {
        roles.add('אמן אורח');
      }
      if (track.author?.toLowerCase().includes(name)) {
        roles.add('מחבר');
      }
      if (track.composer?.toLowerCase().includes(name)) {
        roles.add('מלחין');
      }
      if (track.producer?.toLowerCase().includes(name)) {
        roles.add('מפיק');
      }
      if (track.arranger?.toLowerCase().includes(name)) {
        roles.add('מעבד');
      }
    });

    return Array.from(roles);
  };

  const handleAddContributor = () => {
    const trimmed = newContributor.trim();
    if (!trimmed) return;

    // Check if already exists (case-insensitive)
    const exists = contributors.some(c => c.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setNewContributor('');
      return;
    }

    onChange([...contributors, trimmed]);
    setNewContributor('');
  };

  const handleRemoveContributor = (contributorToRemove) => {
    onChange(contributors.filter(c => c !== contributorToRemove));
  };

  const handleStartEdit = (index, currentName) => {
    setEditingIndex(index);
    setEditingValue(currentName);
    setOriginalValue(currentName); // Store original for replacement
  };

  const handleSaveEdit = (index) => {
    const trimmed = editingValue.trim();
    if (!trimmed) {
      setEditingIndex(null);
      return;
    }

    // If name hasn't changed, just cancel
    if (trimmed.toLowerCase() === originalValue.toLowerCase()) {
      setEditingIndex(null);
      return;
    }

    // Check if new name already exists (case-insensitive, excluding current item)
    const exists = contributors.some((c, i) =>
      i !== index && c.toLowerCase() === trimmed.toLowerCase()
    );

    if (exists) {
      // Just cancel the edit if duplicate
      setEditingIndex(null);
      return;
    }

    // Update the contributors array
    const newContributors = [...contributors];
    newContributors[index] = trimmed;
    onChange(newContributors);

    // Replace all occurrences in the release data
    if (onReplaceContributor) {
      onReplaceContributor(originalValue, trimmed);
    }

    setEditingIndex(null);
    setOriginalValue('');
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditingValue('');
    setOriginalValue('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddContributor();
    }
  };

  const handleEditKeyPress = (e, index) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveEdit(index);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancelEdit();
    }
  };

  const sortedContributors = [...contributors].sort((a, b) => a.localeCompare(b, 'he'));

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-white border-neutral-200">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-neutral-700" />
          <h3 className="text-lg font-semibold text-neutral-900">מאגר תורמים לריליס זה</h3>
        </div>
        <p className="text-sm text-neutral-600 mb-6">
          רשימת כל התורמים שמופיעים בריליס זה. שמות נוספים אוטומטית כאשר אתה מזין אותם בשדות האמנים והתפקידים.
        </p>

        {/* Add contributor input */}
        <div className="flex gap-2 mb-6">
          <Input
            value={newContributor}
            onChange={(e) => setNewContributor(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="הוסף תורם חדש..."
            className="flex-1"
          />
          <Button
            type="button"
            onClick={handleAddContributor}
            disabled={!newContributor.trim()}
            size="sm"
          >
            <Plus className="w-4 h-4 ml-1" />
            הוסף
          </Button>
        </div>

        {/* Contributors list */}
        {sortedContributors.length === 0 ? (
          <div className="text-center py-12 text-neutral-400">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">אין תורמים בריליס זה</p>
            <p className="text-xs mt-1">הוסף תורמים ידנית או הם יתווספו אוטומטית כשתמלא את פרטי הריליס</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedContributors.map((contributor, index) => {
              const roles = getContributorRoles(contributor);
              const isEditing = editingIndex === index;

              return (
                <Card
                  key={contributor}
                  className="p-4 bg-neutral-50 border-neutral-200 hover:border-neutral-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <Input
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => handleEditKeyPress(e, index)}
                          onBlur={() => handleSaveEdit(index)}
                          autoFocus
                          className="mb-2"
                        />
                      ) : (
                        <p className="font-medium text-neutral-900 truncate mb-2">
                          {contributor}
                        </p>
                      )}
                      {roles.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {roles.map((role) => (
                            <Badge
                              key={role}
                              variant="secondary"
                              className="text-xs"
                            >
                              {role}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      {isEditing ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSaveEdit(index)}
                          className="h-8 w-8 p-0 hover:bg-green-50 hover:text-green-600"
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStartEdit(index, contributor)}
                          className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveContributor(contributor)}
                        className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900">
            <strong>טיפ:</strong> תורמים מתווספים אוטומטית כאשר אתה עובר ללשונית זו או כאשר אתה שומר את הריליס.
            לחץ על כפתור העריכה (עיפרון) כדי לתקן שמות, ועל X כדי להסיר תורם.
          </p>
        </div>
      </Card>
    </div>
  );
}
