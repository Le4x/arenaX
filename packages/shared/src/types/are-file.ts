/**
 * Types relatifs au format de fichier .ARE
 * (Arena Runtime Environment)
 */

export interface AREManifest {
  version: string;
  name: string;
  description: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  quizId: string;
  questionCount: number;
  totalDuration: number; // en secondes
  hasAudio: boolean;
  hasImages: boolean;
  tags: string[];
  metadata: AREMetadata;
}

export interface AREMetadata {
  coverImage?: string;
  theme?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  language: string;
  category: string;
  minPlayers?: number;
  maxPlayers?: number;
  estimatedDuration?: number; // en minutes
}

export interface AREChecksums {
  manifest: string;
  database: string;
  media: {
    [filename: string]: string; // SHA256
  };
}

export interface AREFileStructure {
  'manifest.json': AREManifest;
  'checksums.json': AREChecksums;
  db: {
    'arena.sqlite': ArrayBuffer;
  };
  media: {
    audio?: { [filename: string]: ArrayBuffer };
    images?: { [filename: string]: ArrayBuffer };
    jingles?: { [filename: string]: ArrayBuffer };
  };
}

export interface AREValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  manifest?: AREManifest;
}

export interface AREExportOptions {
  includeAudio: boolean;
  includeImages: boolean;
  compress: boolean;
  compressionLevel: number; // 0-9
  validate: boolean;
}

export interface AREImportResult {
  success: boolean;
  quizId: string;
  manifest: AREManifest;
  errors: string[];
  warnings: string[];
  importedFiles: {
    audio: number;
    images: number;
    questions: number;
  };
}
