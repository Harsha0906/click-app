// Generate a random 6-character uppercase event code
export function generateEventCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No confusable chars (0,O,1,I)
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Format time remaining as human-readable string
export function formatTimeRemaining(expiresAt: number): string {
  const now = Date.now();
  const diff = expiresAt - now;
  if (diff <= 0) return 'Expired';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `${days}d ${hours}h remaining`;
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
}

// Format file size
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Check if event is expired
export function isEventExpired(expiresAt: number): boolean {
  return Date.now() > expiresAt;
}

// Get expiry urgency level
export function getExpiryLevel(expiresAt: number): 'safe' | 'warning' | 'danger' {
  const diff = expiresAt - Date.now();
  const hours = diff / (1000 * 60 * 60);
  if (hours < 0) return 'danger';
  if (hours < 24) return 'danger';
  if (hours < 72) return 'warning';
  return 'safe';
}

// Copy text to clipboard
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Get event URL
export function getEventUrl(eventId: string): string {
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  return `${base}/event/${eventId}/join`;
}
