/**
 * Générateur de codes PIN pour les sessions de jeu
 */

import { LIMITS } from '../constants';

const PIN_CHARSET = '0123456789';

/**
 * Génère un code PIN aléatoire de 6 chiffres
 */
export function generatePin(): string {
  let pin = '';
  for (let i = 0; i < LIMITS.PIN_LENGTH; i++) {
    pin += PIN_CHARSET.charAt(Math.floor(Math.random() * PIN_CHARSET.length));
  }
  return pin;
}

/**
 * Vérifie si un PIN est valide
 */
export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

/**
 * Génère un PIN unique (vérifie qu'il n'existe pas déjà)
 */
export async function generateUniquePin(
  checkExists: (pin: string) => Promise<boolean>
): Promise<string> {
  let pin: string;
  let attempts = 0;
  const maxAttempts = 100;

  do {
    pin = generatePin();
    attempts++;

    if (attempts >= maxAttempts) {
      throw new Error('Unable to generate unique PIN after maximum attempts');
    }
  } while (await checkExists(pin));

  return pin;
}
