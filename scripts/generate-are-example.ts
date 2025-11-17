/**
 * Script de génération d'un fichier .ARE de démonstration
 */

import { AREBuilder } from '../packages/are-format/src/are-builder';
import type { Quiz } from '../packages/shared/src/types';
import { writeFileSync } from 'fs';
import { join } from 'path';

async function generateExampleARE() {
  console.log('🎮 Generating example .ARE file...');

  // Quiz de démonstration : Culture Générale 2024
  const exampleQuiz: Quiz = {
    id: 'example-quiz-2024',
    name: 'Culture Générale 2024',
    description: 'Un quiz varié pour tester vos connaissances !',
    coverImage: 'cover.jpg',
    authorId: 'demo-author',
    questions: [
      // Question 1 : QCM
      {
        id: 'q1',
        type: 'mcq',
        title: 'Question 1',
        text: 'Quelle est la capitale de la France ?',
        duration: 15,
        points: 100,
        category: 'Géographie',
        difficulty: 'easy',
        options: [
          { id: 'a', text: 'Paris', isCorrect: true },
          { id: 'b', text: 'Lyon', isCorrect: false },
          { id: 'c', text: 'Marseille', isCorrect: false },
          { id: 'd', text: 'Bordeaux', isCorrect: false },
        ],
        correctAnswer: 'a',
      },

      // Question 2 : Buzzer
      {
        id: 'q2',
        type: 'buzzer',
        title: 'Question 2',
        text: 'Quel est le plus grand océan du monde ?',
        duration: 20,
        points: 150,
        category: 'Géographie',
        difficulty: 'medium',
        correctAnswer: 'Pacifique',
        acceptedAnswers: ['Pacifique', 'Océan Pacifique', 'Pacific'],
      },

      // Question 3 : Texte libre
      {
        id: 'q3',
        type: 'text',
        title: 'Question 3',
        text: 'En quelle année a eu lieu la Révolution française ?',
        duration: 15,
        points: 100,
        category: 'Histoire',
        difficulty: 'easy',
        correctAnswer: '1789',
        acceptedAnswers: ['1789'],
      },

      // Question 4 : QCM difficile
      {
        id: 'q4',
        type: 'mcq',
        title: 'Question 4',
        text: 'Combien y a-t-il de planètes dans le système solaire ?',
        duration: 15,
        points: 100,
        category: 'Science',
        difficulty: 'medium',
        options: [
          { id: 'a', text: '7', isCorrect: false },
          { id: 'b', text: '8', isCorrect: true },
          { id: 'c', text: '9', isCorrect: false },
          { id: 'd', text: '10', isCorrect: false },
        ],
        correctAnswer: 'b',
      },

      // Question 5 : Finale
      {
        id: 'q5',
        type: 'finale',
        title: 'Question Finale',
        text: 'Quel est le plus haut sommet du monde ?',
        duration: 30,
        points: 500,
        category: 'Géographie',
        difficulty: 'hard',
        correctAnswer: 'Everest',
        acceptedAnswers: ['Everest', 'Mont Everest', 'Mount Everest'],
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
    isPublic: true,
    isPremium: false,
    tags: ['culture', 'générale', 'démo'],
    playCount: 0,
  };

  // Créer le builder
  const builder = new AREBuilder(exampleQuiz, 'Arena Demo Team');

  // Ajouter une base de données SQLite simulée (à remplacer par vraie DB)
  const fakeDbBuffer = Buffer.from('SQLite fake database');
  builder.addDatabase(fakeDbBuffer);

  // Générer le fichier
  const blob = await builder.build({
    includeAudio: false,
    includeImages: false,
    compress: true,
    compressionLevel: 6,
    validate: true,
  });

  // Sauvegarder
  const outputPath = join(__dirname, '..', 'examples', 'culture-generale-2024.are');
  const buffer = await blob.arrayBuffer();
  writeFileSync(outputPath, Buffer.from(buffer));

  console.log(`✅ Example .ARE file generated: ${outputPath}`);
  console.log(`📊 Quiz: ${exampleQuiz.name}`);
  console.log(`📝 Questions: ${exampleQuiz.questions.length}`);
  console.log(`📦 File size: ${(buffer.byteLength / 1024).toFixed(2)} KB`);
}

generateExampleARE().catch(console.error);
