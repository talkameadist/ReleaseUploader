import React from 'react';
import { Input } from "@/components/ui/input";

/**
 * DateInput component with native date picker
 * Uses the browser's native date picker for better UX
 */
export function DateInput({ value, onChange, ...props }) {
  return (
    <Input
      {...props}
      type="date"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
