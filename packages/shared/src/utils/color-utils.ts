/**
 * Utilitaires pour la gestion des couleurs
 */

import { TEAM_COLORS, TeamColor } from '../types/team';

/**
 * Récupère une couleur d'équipe disponible
 */
export function getAvailableTeamColor(usedColors: string[]): TeamColor {
  const available = TEAM_COLORS.find(color => !usedColors.includes(color));
  if (!available) {
    // Si toutes les couleurs sont utilisées, prendre une couleur aléatoire
    return TEAM_COLORS[Math.floor(Math.random() * TEAM_COLORS.length)];
  }
  return available;
}

/**
 * Convertit une couleur hex en RGB
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

/**
 * Calcule la luminosité d'une couleur (pour déterminer si le texte doit être clair ou foncé)
 */
export function getLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;

  const a = [rgb.r, rgb.g, rgb.b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

/**
 * Détermine si le texte doit être clair ou foncé sur un fond donné
 */
export function shouldUseLightText(backgroundColor: string): boolean {
  return getLuminance(backgroundColor) < 0.5;
}
