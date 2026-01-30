// Test de l'extraction de nom avec différents formats de CV
import { AiService } from './src/ai/ai.service';

const aiService = new AiService();

const testCases = [
  {
    name: "Format standard avec nom au début",
    text: `Zakaria BELEM
+226 5488 4207

Développeur Full Stack
Expérience: 3 ans
`
  },
  {
    name: "Nom en majuscules",
    text: `JOHN DOE
Phone: +1 234 567 890

Software Engineer
Skills: JavaScript, React
`
  },
  {
    name: "Nom après un titre",
    text: `CV - Candidature Développeur

Marie MARTIN
Email: marie.martin@email.com
Téléphone: 06 12 34 56 78

Profil
Développeuse web passionnée...
`
  },
  {
    name: "Nom au milieu du document",
    text: `Objectif professionnel
Chercher un poste de développeur frontend

Informations personnelles
Nom: Pierre DUPONT
Prénom: Pierre
Email: pierre@email.com

Compétences
- React
- JavaScript
`
  },
  {
    name: "Format avec titre de poste d'abord",
    text: `Ingénieur Logiciel

Sophie LEBLANC
sophie.leblanc@company.com
+33 1 23 45 67 89

Expérience professionnelle
`
  }
];

async function runTests() {
  for (const testCase of testCases) {
    console.log(`\n=== Test: ${testCase.name} ===`);
    console.log('Texte:');
    console.log(testCase.text.substring(0, 200) + (testCase.text.length > 200 ? '...' : ''));

    try {
      const result = await aiService.extractCandidateName(testCase.text);
      console.log('Résultat:', result);
    } catch (error) {
      console.error('Erreur:', error);
    }
  }
}

runTests().catch(console.error);