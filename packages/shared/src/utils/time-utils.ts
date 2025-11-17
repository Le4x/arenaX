/**
 * Utilitaires pour la gestion du temps
 */

/**
 * Formate un temps en secondes en format MM:SS
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Formate une durée en format lisible (ex: "2h 30m")
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/**
 * Calcule le temps restant jusqu'à une date
 */
export function getTimeRemaining(endTime: Date | number): number {
  const end = typeof endTime === 'number' ? endTime : endTime.getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((end - now) / 1000));
}

/**
 * Vérifie si une date est expirée
 */
export function isExpired(date: Date | number): boolean {
  const timestamp = typeof date === 'number' ? date : date.getTime();
  return timestamp < Date.now();
}

/**
 * Ajoute des secondes à une date
 */
export function addSeconds(date: Date, seconds: number): Date {
  return new Date(date.getTime() + seconds * 1000);
}

/**
 * Formate une date relative (ex: "il y a 5 minutes")
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'à l\'instant';
  if (diffInSeconds < 3600) return `il y a ${Math.floor(diffInSeconds / 60)} min`;
  if (diffInSeconds < 86400) return `il y a ${Math.floor(diffInSeconds / 3600)}h`;
  if (diffInSeconds < 604800) return `il y a ${Math.floor(diffInSeconds / 86400)}j`;

  return date.toLocaleDateString('fr-FR');
}
