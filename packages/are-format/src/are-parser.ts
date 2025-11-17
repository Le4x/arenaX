/**
 * Parser de fichiers .ARE
 */

import JSZip from 'jszip';
import type {
  AREManifest,
  AREChecksums,
  AREImportResult,
  AREFileStructure,
} from '@arena/shared';
import { calculateChecksum } from './checksum';
import { validateARE } from './are-validator';

export class AREParser {
  private zip: JSZip | null = null;
  private manifest: AREManifest | null = null;
  private checksums: AREChecksums | null = null;

  /**
   * Charge un fichier .ARE
   */
  async load(file: File | Blob | ArrayBuffer): Promise<void> {
    this.zip = await JSZip.loadAsync(file);

    // Charge le manifest
    const manifestFile = this.zip.file('manifest.json');
    if (!manifestFile) {
      throw new Error('Manifest not found in ARE file');
    }
    const manifestStr = await manifestFile.async('string');
    this.manifest = JSON.parse(manifestStr);

    // Charge les checksums
    const checksumsFile = this.zip.file('checksums.json');
    if (checksumsFile) {
      const checksumsStr = await checksumsFile.async('string');
      this.checksums = JSON.parse(checksumsStr);
    }
  }

  /**
   * Récupère le manifest
   */
  getManifest(): AREManifest {
    if (!this.manifest) {
      throw new Error('Manifest not loaded. Call load() first.');
    }
    return this.manifest;
  }

  /**
   * Récupère la base de données SQLite
   */
  async getDatabase(): Promise<ArrayBuffer> {
    if (!this.zip) {
      throw new Error('ARE file not loaded. Call load() first.');
    }

    const dbFile = this.zip.file('db/arena.sqlite');
    if (!dbFile) {
      throw new Error('Database not found in ARE file');
    }

    return await dbFile.async('arraybuffer');
  }

  /**
   * Récupère un fichier média
   */
  async getMediaFile(filename: string): Promise<ArrayBuffer | null> {
    if (!this.zip) {
      throw new Error('ARE file not loaded. Call load() first.');
    }

    const mediaFile = this.zip.file(`media/${filename}`);
    if (!mediaFile) {
      return null;
    }

    return await mediaFile.async('arraybuffer');
  }

  /**
   * Liste tous les fichiers média
   */
  async listMediaFiles(): Promise<string[]> {
    if (!this.zip) {
      throw new Error('ARE file not loaded. Call load() first.');
    }

    const mediaFiles: string[] = [];
    this.zip.folder('media')?.forEach(relativePath => {
      mediaFiles.push(relativePath);
    });

    return mediaFiles;
  }

  /**
   * Vérifie l'intégrité du fichier
   */
  async verify(): Promise<{ valid: boolean; errors: string[] }> {
    if (!this.zip || !this.manifest || !this.checksums) {
      return {
        valid: false,
        errors: ['ARE file not fully loaded'],
      };
    }

    const errors: string[] = [];

    // Vérifie le manifest
    const manifestFile = this.zip.file('manifest.json');
    if (manifestFile) {
      const manifestStr = await manifestFile.async('string');
      const manifestChecksum = await calculateChecksum(manifestStr);
      if (manifestChecksum !== this.checksums.manifest) {
        errors.push('Manifest checksum mismatch');
      }
    }

    // Vérifie la base de données
    const dbFile = this.zip.file('db/arena.sqlite');
    if (dbFile) {
      const dbData = await dbFile.async('arraybuffer');
      const dbChecksum = await calculateChecksum(dbData);
      if (dbChecksum !== this.checksums.database) {
        errors.push('Database checksum mismatch');
      }
    }

    // Vérifie les médias
    for (const [filename, expectedChecksum] of Object.entries(this.checksums.media)) {
      const mediaFile = this.zip.file(`media/${filename}`);
      if (mediaFile) {
        const mediaData = await mediaFile.async('arraybuffer');
        const actualChecksum = await calculateChecksum(mediaData);
        if (actualChecksum !== expectedChecksum) {
          errors.push(`Media file checksum mismatch: ${filename}`);
        }
      } else {
        errors.push(`Media file missing: ${filename}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Extrait tout le contenu
   */
  async extractAll(): Promise<AREFileStructure> {
    if (!this.zip || !this.manifest || !this.checksums) {
      throw new Error('ARE file not fully loaded');
    }

    const structure: any = {
      'manifest.json': this.manifest,
      'checksums.json': this.checksums,
      db: {
        'arena.sqlite': await this.getDatabase(),
      },
      media: {
        audio: {},
        images: {},
        jingles: {},
      },
    };

    // Extrait les médias
    const mediaFiles = await this.listMediaFiles();
    for (const filename of mediaFiles) {
      const data = await this.getMediaFile(filename);
      if (data) {
        if (filename.match(/\.(mp3|wav|ogg|m4a)$/i)) {
          if (filename.match(/^jingle/i)) {
            structure.media.jingles[filename] = data;
          } else {
            structure.media.audio[filename] = data;
          }
        } else if (filename.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
          structure.media.images[filename] = data;
        }
      }
    }

    return structure;
  }

  /**
   * Valide et importe un fichier .ARE
   */
  async import(): Promise<AREImportResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Validation
      const validation = await validateARE(this.zip!);
      if (!validation.valid) {
        return {
          success: false,
          quizId: '',
          manifest: this.manifest!,
          errors: validation.errors,
          warnings: validation.warnings,
          importedFiles: { audio: 0, images: 0, questions: 0 },
        };
      }

      // Vérification de l'intégrité
      const verification = await this.verify();
      if (!verification.valid) {
        warnings.push(...verification.errors);
      }

      // Compte les fichiers importés
      const mediaFiles = await this.listMediaFiles();
      const audioCount = mediaFiles.filter(f =>
        f.match(/\.(mp3|wav|ogg|m4a)$/i)
      ).length;
      const imageCount = mediaFiles.filter(f =>
        f.match(/\.(jpg|jpeg|png|gif|webp)$/i)
      ).length;

      return {
        success: true,
        quizId: this.manifest!.quizId,
        manifest: this.manifest!,
        errors,
        warnings,
        importedFiles: {
          audio: audioCount,
          images: imageCount,
          questions: this.manifest!.questionCount,
        },
      };
    } catch (error) {
      return {
        success: false,
        quizId: '',
        manifest: this.manifest!,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        warnings,
        importedFiles: { audio: 0, images: 0, questions: 0 },
      };
    }
  }
}
