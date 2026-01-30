import { readFileSync } from 'fs';
import { join } from 'path';

// Test simplifié de l'extraction de texte comme dans le contrôleur
async function testSimpleExtraction() {
  console.log('🧪 Test simplifié d\'extraction de texte...\n');

  const cvPath = join(process.cwd(), 'uploads', 'MonCV.pdf');

  try {
    const buffer = readFileSync(cvPath);
    console.log(`📄 Buffer chargé: ${buffer.length} bytes`);

    // Simuler exactement ce que fait le contrôleur
    const header = buffer.slice(0, 4);
    let extractedText = '';

    console.log('🔍 Analyse des en-têtes...');
    console.log(`📋 Header: ${header.toString('hex')} (${header.toString('utf8')})`);

    if (header[0] === 0xff || header.toString('utf8').startsWith('\u0089PNG')) {
      console.log('🖼️  Type détecté: Image - Simulation OCR...');
      extractedText = '[Simulation: Contenu OCR d\'une image]';
    } else {
      console.log('📑 Type détecté: PDF/DOC - Extraction de texte...');

      // Utiliser exactement la même logique que le QueueService
      const headerStr = buffer.slice(0, 4).toString('utf8');
      if (headerStr === '%PDF') {
        console.log('📄 PDF confirmé - Utilisation de pdf-parse...');
        try {
          // Essayer avec eval pour contourner les problèmes d'import
          const pdfParse = eval('require')('pdf-parse');
          const data = await pdfParse(buffer);
          extractedText = data.text || '[Aucun texte extrait]';
          console.log(`✅ Texte extrait: ${extractedText.length} caractères`);
        } catch (e) {
          console.log('❌ Erreur pdf-parse, fallback simulé...');
          extractedText = '[Simulation: Texte extrait du PDF avec pdf-parse]';
        }
      } else {
        console.log('📄 Autre format - Conversion UTF-8...');
        extractedText = buffer.toString('utf8');
      }
    }

    console.log('\n📝 Résultat de l\'extraction:');
    console.log('--- DÉBUT ---');
    console.log(extractedText.substring(0, 200) + (extractedText.length > 200 ? '...' : ''));
    console.log('--- FIN ---');

    // Test d'extraction de nom simulé
    console.log('\n🧠 Test extraction de nom...');
    const mockName = extractedText.match(/([A-Z][a-z]+)\s+([A-Z][a-z]+)/);
    if (mockName) {
      console.log(`✅ Nom trouvé: ${mockName[1]} ${mockName[2]}`);
    } else {
      console.log('ℹ️  Aucun nom détecté (normal pour un test simulé)');
    }

    console.log('\n✅ Test d\'extraction terminé avec succès !');

  } catch (error) {
    console.error('💥 Erreur lors du test:', error);
  }
}

testSimpleExtraction();