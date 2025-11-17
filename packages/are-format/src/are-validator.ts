/**
 * Validateur de fichiers .ARE
 */

import type JSZip from 'jszip';
import type { AREValidationResult, AREManifest } from '@arena/shared';
import { VERSIONS, LIMITS, FILE_EXTENSIONS } from '@arena/shared';

/**
 * Valide un fichier .ARE
 */
export async function validateARE(zip: JSZip): Promise<AREValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  let manifest: AREManifest | undefined;

  // Vérifie la présence du manifest
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) {
    errors.push('manifest.json is missing');
    return { valid: false, errors, warnings };
  }

  // Parse et valide le manifest
  try {
    const manifestStr = await manifestFile.async('string');
    manifest = JSON.parse(manifestStr) as AREManifest;

    // Vérifie la version
    if (manifest.version !== VERSIONS.ARE_FORMAT) {
      warnings.push(
        `ARE format version mismatch. Expected ${VERSIONS.ARE_FORMAT}, got ${manifest.version}`
      );
    }

    // Vérifie les champs requis
    const requiredFields = [
      'version',
      'name',
      'description',
      'author',
      'createdAt',
      'quizId',
      'questionCount',
    ];
    for (const field of requiredFields) {
      if (!(field in manifest)) {
        errors.push(`Manifest is missing required field: ${field}`);
      }
    }

    // Vérifie les limites
    if (manifest.questionCount > LIMITS.MAX_QUIZ_QUESTIONS) {
      errors.push(
        `Too many questions: ${manifest.questionCount} (max: ${LIMITS.MAX_QUIZ_QUESTIONS})`
      );
    }
  } catch (error) {
    errors.push('Failed to parse manifest.json');
    return { valid: false, errors, warnings };
  }

  // Vérifie la présence de la base de données
  const dbFile = zip.file('db/arena.sqlite');
  if (!dbFile) {
    errors.push('db/arena.sqlite is missing');
  } else {
    // Vérifie la taille de la DB
    const dbData = await dbFile.async('arraybuffer');
    const dbSizeMB = dbData.byteLength / (1024 * 1024);
    if (dbSizeMB > LIMITS.MAX_FILE_SIZE_MB) {
      errors.push(`Database file too large: ${dbSizeMB.toFixed(2)}MB`);
    }
  }

  // Vérifie les checksums
  const checksumsFile = zip.file('checksums.json');
  if (!checksumsFile) {
    warnings.push('checksums.json is missing (integrity cannot be verified)');
  }

  // Vérifie les fichiers média
  const mediaFolder = zip.folder('media');
  if (mediaFolder) {
    let totalMediaSize = 0;

    await Promise.all(
      Object.keys(zip.files).map(async filename => {
        if (!filename.startsWith('media/')) return;

        const file = zip.file(filename);
        if (!file) return;

        const data = await file.async('arraybuffer');
        const sizeMB = data.byteLength / (1024 * 1024);
        totalMediaSize += sizeMB;

        // Vérifie l'extension
        const ext = filename.toLowerCase().match(/\.[^.]+$/)?.[0];
        if (ext) {
          const isAudio = FILE_EXTENSIONS.AUDIO.includes(ext);
          const isImage = FILE_EXTENSIONS.IMAGE.includes(ext);

          if (!isAudio && !isImage) {
            warnings.push(`Unknown media file type: ${filename}`);
          }

          // Vérifie la taille individuelle
          if (isAudio && sizeMB > LIMITS.MAX_AUDIO_SIZE_MB) {
            errors.push(
              `Audio file too large: ${filename} (${sizeMB.toFixed(2)}MB, max: ${LIMITS.MAX_AUDIO_SIZE_MB}MB)`
            );
          }

          if (isImage && sizeMB > LIMITS.MAX_IMAGE_SIZE_MB) {
            errors.push(
              `Image file too large: ${filename} (${sizeMB.toFixed(2)}MB, max: ${LIMITS.MAX_IMAGE_SIZE_MB}MB)`
            );
          }
        }
      })
    );

    if (totalMediaSize > LIMITS.MAX_FILE_SIZE_MB) {
      errors.push(`Total media size too large: ${totalMediaSize.toFixed(2)}MB`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    manifest,
  };
}

/**
 * Valide un manifest
 */
export function validateManifest(manifest: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Type checking
  if (typeof manifest.version !== 'string') errors.push('version must be a string');
  if (typeof manifest.name !== 'string') errors.push('name must be a string');
  if (typeof manifest.description !== 'string')
    errors.push('description must be a string');
  if (typeof manifest.author !== 'string') errors.push('author must be a string');
  if (typeof manifest.quizId !== 'string') errors.push('quizId must be a string');
  if (typeof manifest.questionCount !== 'number')
    errors.push('questionCount must be a number');

  // Value validation
  if (manifest.questionCount < 1) errors.push('questionCount must be at least 1');
  if (manifest.questionCount > LIMITS.MAX_QUIZ_QUESTIONS)
    errors.push(`questionCount exceeds maximum (${LIMITS.MAX_QUIZ_QUESTIONS})`);

  return {
    valid: errors.length === 0,
    errors,
  };
}
