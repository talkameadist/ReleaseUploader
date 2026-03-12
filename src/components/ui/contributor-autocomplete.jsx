import React, { useState, useEffect, useRef } from 'react';
import { Input } from "@/components/ui/input";
import { getContributorCache, addContributor } from '@/utils/contributorCache';
import { cn } from "@/utils";
import { Plus } from "lucide-react";

/**
 * Autocomplete component for contributor selection
 * Shows dropdown with cached contributors, supports keyboard navigation
 */
export default function ContributorAutocomplete({
  value,
  onChange,
  onBlur,
  placeholder = "שם משתתף",
  className,
  customParticipants
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Get suggestions - use custom participants if provided, otherwise use global cache
  const allContributors = customParticipants || getContributorCache();
  const query = value?.toLowerCase() || '';

  // Filter cached contributors based on input
  const matchingContributors = allContributors.filter(name =>
    name.toLowerCase().includes(query)
  ).sort((a, b) => {
    // Prioritize matches at the start
    const aStarts = a.toLowerCase().startsWith(query);
    const bStarts = b.toLowerCase().startsWith(query);
    if (aStarts && !bStarts) return -1;
    if (!aStarts && bStarts) return 1;
    return a.localeCompare(b, 'he');
  });

  // Check if current value exactly matches an existing contributor
  const isExactMatch = allContributors.some(
    name => name.toLowerCase() === query
  );

  // Build dropdown items: "Add New" + matching contributors
  const dropdownItems = [];

  // Add "Add New" option if user has typed something and it's not an exact match
  if (value && value.trim() && !isExactMatch) {
    dropdownItems.push({
      type: 'add-new',
      label: value.trim(),
      display: `הוסף חדש: "${value.trim()}"`
    });
  }

  // Add matching contributors
  matchingContributors.forEach(name => {
    dropdownItems.push({
      type: 'existing',
      label: name,
      display: name
    });
  });

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  const handleFocus = () => {
    setIsOpen(true);
    setHighlightedIndex(-1);
  };

  const handleChange = (e) => {
    onChange(e.target.value);
    if (!isOpen) {
      setIsOpen(true);
    }
    setHighlightedIndex(-1);
  };

  const handleBlur = () => {
    // Cache the contributor when user leaves the field (only if using global cache)
    if (value && value.trim() && !customParticipants) {
      addContributor(value.trim());
    }
    // Notify parent so it can add fully-typed names to its own pool
    onBlur?.();
  };

  const handleSelectItem = (item) => {
    const contributorName = item.label;
    onChange(contributorName);

    // Cache the contributor immediately (only if using global cache)
    if (contributorName && contributorName.trim() && !customParticipants) {
      addContributor(contributorName.trim());
    }

    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      e.preventDefault();
      return;
    }

    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev =>
          prev < dropdownItems.length - 1 ? prev + 1 : prev
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;

      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < dropdownItems.length) {
          handleSelectItem(dropdownItems[highlightedIndex]);
        } else {
          // User pressed enter with no selection - keep typed value and cache it (only if using global cache)
          if (value && value.trim() && !customParticipants) {
            addContributor(value.trim());
          }
          setIsOpen(false);
          inputRef.current?.blur();
        }
        break;

      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        inputRef.current?.blur();
        break;

      default:
        break;
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && isOpen) {
      const dropdown = containerRef.current?.querySelector('[role="listbox"]');
      const highlightedElement = dropdown?.children[highlightedIndex];

      if (highlightedElement) {
        highlightedElement.scrollIntoView({
          block: 'nearest',
          behavior: 'smooth'
        });
      }
    }
  }, [highlightedIndex, isOpen]);

  const showDropdown = isOpen && dropdownItems.length > 0;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <Input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls="contributor-suggestions"
      />

      {showDropdown && (
        <div
          id="contributor-suggestions"
          role="listbox"
          className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-md shadow-lg max-h-60 overflow-auto"
        >
          {dropdownItems.map((item, index) => (
            <div
              key={`${item.type}-${item.label}`}
              role="option"
              aria-selected={index === highlightedIndex}
              className={cn(
                "px-3 py-2 cursor-pointer text-sm transition-colors flex items-center gap-2",
                index === highlightedIndex
                  ? "bg-neutral-100 text-neutral-900"
                  : "text-neutral-700 hover:bg-neutral-50",
                item.type === 'add-new' && "font-medium border-b border-neutral-200"
              )}
              onClick={() => handleSelectItem(item)}
              onMouseEnter={() => setHighlightedIndex(index)}
            >
              {item.type === 'add-new' && (
                <Plus className="w-4 h-4 text-neutral-500 flex-shrink-0" />
              )}
              <span className={item.type === 'add-new' ? 'text-neutral-900' : ''}>
                {item.display}
              </span>
            </div>
          ))}
        </div>
      )}

      {isOpen && dropdownItems.length === 0 && (
        <div
          className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-md shadow-lg px-3 py-2 text-sm text-neutral-400 text-center"
        >
          התחל להקליד כדי להוסיף משתתף
        </div>
      )}
    </div>
  );
}
