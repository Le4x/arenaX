/**
 * Utilitaires cryptographiques
 */

// Déclaration globale pour window (compatible browser/Node.js)
declare const window: any | undefined;

/**
 * Calcule le hash SHA-256 d'un buffer
 * Compatible navigateur et Node.js
 */
export async function sha256(data: ArrayBuffer | string): Promise<string> {
  const buffer = typeof data === 'string' ? new TextEncoder().encode(data) : data;

  // Navigateur
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Node.js
  if (typeof require !== 'undefined') {
    const crypto = require('crypto');
    // @ts-ignore - Buffer.from accepts ArrayBuffer/Uint8Array
    return crypto.createHash('sha256').update(Buffer.from(buffer)).digest('hex');
  }

  throw new Error('No crypto implementation available');
}

/**
 * Génère un ID unique (UUID v4)
 */
export function generateId(): string {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }

  // Fallback pour environnements sans crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Génère des bytes aléatoires sécurisés
 */
export function randomBytes(length: number): Uint8Array {
  if (typeof window !== 'undefined' && window.crypto) {
    return window.crypto.getRandomValues(new Uint8Array(length));
  }

  if (typeof require !== 'undefined') {
    const crypto = require('crypto');
    return new Uint8Array(crypto.randomBytes(length));
  }

  throw new Error('No crypto implementation available');
}
