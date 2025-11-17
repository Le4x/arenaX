/**
 * File d'attente pour les messages WebSocket
 */

import type { WSMessage } from '@arena/shared';

export class MessageQueue {
  private queue: WSMessage[] = [];
  private maxSize = 100;

  /**
   * Ajoute un message à la file
   */
  enqueue(message: WSMessage): void {
    if (this.queue.length >= this.maxSize) {
      // Retire le plus ancien message si la file est pleine
      this.queue.shift();
    }
    this.queue.push(message);
  }

  /**
   * Vide la file et envoie tous les messages
   */
  flush(sendFn: (message: WSMessage) => void): void {
    while (this.queue.length > 0) {
      const message = this.queue.shift();
      if (message) {
        sendFn(message);
      }
    }
  }

  /**
   * Vide la file sans envoyer
   */
  clear(): void {
    this.queue = [];
  }

  /**
   * Retourne la taille de la file
   */
  size(): number {
    return this.queue.length;
  }

  /**
   * Vérifie si la file est vide
   */
  isEmpty(): boolean {
    return this.queue.length === 0;
  }
}
