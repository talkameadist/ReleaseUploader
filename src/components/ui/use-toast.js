import * as React from "react";

// Simple toast hook (you can expand this later)
export const useToast = () => {
  return {
    toast: ({ title, description, variant }) => {
      // For now, just use alert. Can be replaced with a proper toast library later
      if (variant === "destructive") {
        alert(`Error: ${title}\n${description || ''}`);
      } else {
        alert(`${title}\n${description || ''}`);
      }
    }
  };
};
