import { readFileSync } from 'fs';
import { join } from 'path';

// Test de l'extraction de texte réelle comme dans le contrôleur
async function testRealTextExtraction() {
  console.log('🔬 Test avancé: Extraction de texte réelle...\n');

  const cvPath = join(process.cwd(), 'uploads', 'MonCV.pdf');

  try {
    const buffer = readFileSync(cvPath);
    console.log(`📄 Buffer chargé: ${buffer.length} bytes`);

    // Utiliser la même logique que le QueueService
    const header = buffer.slice(0, 4).toString('utf8');
    let extractedText = '';

    if (header === '%PDF') {
      console.log('📑 PDF détecté - Extraction avec pdf-parse...');
      try {
        // Utiliser require comme dans le vrai code
        const pdfParse = require('pdf-parse');
        const data: any = await pdfParse(buffer);
        extractedText = data.text;
        console.log(`📝 Texte extrait (${extractedText.length} caractères):`);
        console.log('--- DÉBUT ---');
        console.log(extractedText.substring(0, 500) + (extractedText.length > 500 ? '...' : ''));
        console.log('--- FIN ---');
      } catch (pdfError) {
        console.warn('⚠️  Erreur extraction PDF:', pdfError);
        extractedText = '[Erreur extraction PDF]';
      }
    } else if (buffer.slice(0, 4).toString('binary') === 'PK\u0003\u0004') {
      console.log('📄 DOCX détecté - Extraction avec mammoth...');
      try {
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ buffer });
        extractedText = result.value;
        console.log(`📝 Texte extrait (${extractedText.length} caractères):`);
        console.log(extractedText.substring(0, 300) + '...');
      } catch (docxError) {
        console.warn('⚠️  Erreur extraction DOCX:', docxError);
        extractedText = '[Erreur extraction DOCX]';
      }
    } else {
      console.log('📄 Fichier texte détecté...');
      extractedText = buffer.toString('utf8');
      console.log(`📝 Texte brut (${extractedText.length} caractères):`);
      console.log(extractedText.substring(0, 300) + '...');
    }

    // Test d'extraction de nom
    console.log('\n🧠 Test extraction de nom...');
    if (extractedText.length > 10) {
      // Simulation simple d'extraction de nom
      const nameMatch = extractedText.match(/([A-Z][a-z]+)\s+([A-Z][a-z]+)/);
      if (nameMatch) {
        const firstName = nameMatch[1];
        const lastName = nameMatch[2];
        console.log(`✅ Nom détecté: ${firstName} ${lastName}`);
      } else {
        console.log('❌ Aucun nom détecté dans le texte');
      }
    } else {
      console.log('⚠️  Texte trop court pour extraction de nom');
    }

    console.log('\n🎯 Test d\'extraction de texte terminé !');

  } catch (error) {
    console.error('💥 Erreur lors du test:', error);
  }
}

// Deprecated: moved to scripts/deprecated-tests/test-text-extraction.ts
console.log('This manual test has been archived and moved to scripts/deprecated-tests/test-text-extraction.ts');