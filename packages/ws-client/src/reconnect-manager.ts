/**
 * Gestionnaire de reconnexion avec backoff exponentiel
 */

export interface ReconnectManagerOptions {
  enabled: boolean;
  maxAttempts: number;
  delay: number;
}

export class ReconnectManager {
  private enabled: boolean;
  private maxAttempts: number;
  private baseDelay: number;
  private attempts = 0;

  constructor(options: ReconnectManagerOptions) {
    this.enabled = options.enabled;
    this.maxAttempts = options.maxAttempts;
    this.baseDelay = options.delay;
  }

  /**
   * Vérifie si on doit tenter une reconnexion
   */
  shouldReconnect(): boolean {
    return this.enabled && this.attempts < this.maxAttempts;
  }

  /**
   * Calcule le délai avant la prochaine tentative (backoff exponentiel)
   */
  getNextDelay(): number {
    const delay = this.baseDelay * Math.pow(2, this.attempts);
    this.attempts++;
    return Math.min(delay, 30000); // Max 30 secondes
  }

  /**
   * Réinitialise le compteur de tentatives
   */
  reset(): void {
    this.attempts = 0;
  }

  /**
   * Désactive la reconnexion
   */
  disable(): void {
    this.enabled = false;
  }

  /**
   * Active la reconnexion
   */
  enable(): void {
    this.enabled = true;
  }
}
