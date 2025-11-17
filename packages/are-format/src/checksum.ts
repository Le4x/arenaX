/**
 * Utilitaires de calcul de checksum
 */

import { sha256 } from '@arena/shared';

/**
 * Calcule le checksum SHA-256 d'un fichier
 */
export async function calculateChecksum(data: ArrayBuffer | string): Promise<string> {
  return await sha256(data);
}

/**
 * Vérifie qu'un checksum correspond
 */
export async function verifyChecksum(
  data: ArrayBuffer | string,
  expectedChecksum: string
): Promise<boolean> {
  const actualChecksum = await calculateChecksum(data);
  return actualChecksum === expectedChecksum;
}

/**
 * Calcule les checksums de plusieurs fichiers
 */
export async function calculateChecksums(
  files: Record<string, ArrayBuffer | string>
): Promise<Record<string, string>> {
  const checksums: Record<string, string> = {};

  await Promise.all(
    Object.entries(files).map(async ([filename, data]) => {
      checksums[filename] = await calculateChecksum(data);
    })
  );

  return checksums;
}
