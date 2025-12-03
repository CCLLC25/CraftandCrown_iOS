import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Generate consistent avatar colors based on text
export function getAvatarColor(text: string): string {
  const colors = [
    'from-blue-500/20 to-blue-600/10 text-blue-700',
    'from-green-500/20 to-green-600/10 text-green-700',
    'from-purple-500/20 to-purple-600/10 text-purple-700',
    'from-pink-500/20 to-pink-600/10 text-pink-700',
    'from-indigo-500/20 to-indigo-600/10 text-indigo-700',
    'from-red-500/20 to-red-600/10 text-red-700',
    'from-yellow-500/20 to-yellow-600/10 text-yellow-700',
    'from-teal-500/20 to-teal-600/10 text-teal-700',
  ];
  
  // Simple hash function to get consistent color for same text
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  return colors[Math.abs(hash) % colors.length];
}

// Get user initials for avatar fallback
export function getUserInitials(name: string): string {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

// Get safe avatar source - ensures no hardcoded images are used
export function getSafeAvatarSrc(avatarUrl: string | null | undefined): string | undefined {
  // Only return the URL if it's a valid, non-hardcoded image
  if (!avatarUrl) return undefined;
  
  // Block any hardcoded admin images or suspicious URLs
  const blockedUrls = [
    'i.imgur.com/OSTbBeP.png',
    'imgur.com/OSTbBeP.png',
    'OSTbBeP.png'
  ];
  
  if (blockedUrls.some(blocked => avatarUrl.includes(blocked))) {
    return undefined;
  }
  
  return avatarUrl;
}
