/**
 * Constructeur de fichiers .ARE
 */

import JSZip from 'jszip';
import type {
  AREManifest,
  AREChecksums,
  AREExportOptions,
  Quiz,
} from '@arena/shared';
import { VERSIONS } from '@arena/shared';
import { calculateChecksum } from './checksum';

export class AREBuilder {
  private zip: JSZip;
  private manifest: AREManifest;
  private mediaFiles: Map<string, ArrayBuffer> = new Map();

  constructor(quiz: Quiz, author: string) {
    this.zip = new JSZip();
    this.manifest = this.createManifest(quiz, author);
  }

  /**
   * Crée le manifest à partir d'un quiz
   */
  private createManifest(quiz: Quiz, author: string): AREManifest {
    const hasAudio = quiz.questions.some(q => q.audio);
    const hasImages = quiz.questions.some(q => q.image) || !!quiz.coverImage;
    const totalDuration = quiz.questions.reduce((acc, q) => acc + q.duration, 0);

    return {
      version: VERSIONS.ARE_FORMAT,
      name: quiz.name,
      description: quiz.description,
      author,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      quizId: quiz.id,
      questionCount: quiz.questions.length,
      totalDuration,
      hasAudio,
      hasImages,
      tags: quiz.tags,
      metadata: {
        coverImage: quiz.coverImage,
        language: 'fr',
        category: quiz.questions[0]?.category || 'general',
        estimatedDuration: Math.ceil(totalDuration / 60),
      },
    };
  }

  /**
   * Ajoute un fichier média
   */
  addMedia(filename: string, data: ArrayBuffer): void {
    this.mediaFiles.set(filename, data);
  }

  /**
   * Ajoute la base de données SQLite
   */
  addDatabase(sqliteData: ArrayBuffer): void {
    this.zip.folder('db')?.file('arena.sqlite', sqliteData);
  }

  /**
   * Build le fichier .ARE
   */
  async build(options: Partial<AREExportOptions> = {}): Promise<Blob> {
    const opts: AREExportOptions = {
      includeAudio: true,
      includeImages: true,
      compress: true,
      compressionLevel: 6,
      validate: true,
      ...options,
    };

    // Ajoute les fichiers média
    const mediaFolder = this.zip.folder('media');
    const mediaChecksums: Record<string, string> = {};

    for (const [filename, data] of this.mediaFiles) {
      const shouldInclude =
        (filename.match(/\.(mp3|wav|ogg|m4a)$/i) && opts.includeAudio) ||
        (filename.match(/\.(jpg|jpeg|png|gif|webp)$/i) && opts.includeImages) ||
        filename.match(/^jingle/i);

      if (shouldInclude && mediaFolder) {
        mediaFolder.file(filename, data);
        mediaChecksums[filename] = await calculateChecksum(data);
      }
    }

    // Calcule les checksums
    const dbData = this.zip.file('db/arena.sqlite')?.async('arraybuffer');
    const manifestStr = JSON.stringify(this.manifest, null, 2);

    const checksums: AREChecksums = {
      manifest: await calculateChecksum(manifestStr),
      database: dbData ? await calculateChecksum(await dbData) : '',
      media: mediaChecksums,
    };

    // Ajoute le manifest et checksums
    this.zip.file('manifest.json', manifestStr);
    this.zip.file('checksums.json', JSON.stringify(checksums, null, 2));

    // Génère le fichier ZIP
    const compression = opts.compress ? 'DEFLATE' : 'STORE';
    const blob = await this.zip.generateAsync({
      type: 'blob',
      compression,
      compressionOptions: {
        level: opts.compressionLevel,
      },
    });

    return blob;
  }

  /**
   * Sauvegarde le fichier .ARE
   */
  async save(filename: string, options?: Partial<AREExportOptions>): Promise<Blob> {
    const blob = await this.build(options);

    // Download automatique dans le navigateur
    if (typeof window !== 'undefined') {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename.endsWith('.are') ? filename : `${filename}.are`;
      a.click();
      URL.revokeObjectURL(url);
    }

    return blob;
  }
}
