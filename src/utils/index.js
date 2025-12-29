import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function createPageUrl(pageName) {
  const routes = {
    'Releases': '/releases',
    'NewRelease': '/new-release',
    'ReleaseTypeSelection': '/release-type',
    'ReleaseUpload': '/release-upload',
    'ContributorSettings': '/settings/contributors',
  };
  return routes[pageName] || '/';
}
