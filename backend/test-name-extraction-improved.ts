// Test de l'extraction de noms améliorée
function extractCandidateNameRegex(cvText: string) {
  console.log('Testing improved name extraction...');

  // Priority 1: Look for names at the very beginning of the document
  const firstLines = cvText.substring(0, 300).split(/[\n\r]+/).filter(line => line.trim().length > 0);

  for (const line of firstLines.slice(0, 3)) { // Check first 3 lines
    const words = line.trim().split(/\s+/).filter(word => word.length > 1 && word.length <= 15);

    if (words.length >= 2) {
      const potentialFirst = words[0];
      const potentialLast = words[1];

      // Must start with capital letter and be reasonable name length
      if (/^[A-Z][a-zA-Z]{0,14}$/.test(potentialFirst) && /^[A-Z][a-zA-Z]{0,14}$/.test(potentialLast)) {
        // Skip job titles and common non-name words
const jobTitles = /^(Développeur|Developer|Ingénieur|Engineer|Chef|Manager|Directeur|Director|Consultant|Analyst|Specialist|Expert|Senior|Junior|Lead|Full|Stack|Front|Back|Web|Mobile|Dev|Ops|Project|System|Data|Software|Application|Service|Platform|Solution|Team|Group|Department|Company|Organization|The|And|For|This|That|With|From|When|What|How|Why|Who|Where|Here|There|Then|Than|So|As|At|By|In|On|Of|To|Up|It|Is|Be|Do|Go|No|Yes|Mr|Mrs|Ms|Dr|Prof|CV|Resume|Curriculum|Vitae|Candidature|Application|Poste|Job|Position|Profile|Profil|Objectif|Goal|Summary|Experience|Skills|Compétences|Formation|Education|Contact|Informations|Personal|Details)$/i;

        if (!jobTitles.test(potentialFirst) && !jobTitles.test(potentialLast)) {
          console.log(`Found name at document start: ${potentialFirst} ${potentialLast}`);
          return { firstName: potentialFirst, lastName: potentialLast };
        }
      }
    }
  }

  console.log('No valid name found with improved regex extraction');
  return { firstName: null, lastName: null };
}

// Test avec un extrait de CV
const testText = `Zakaria BELEM
+226 5488 4207

Développeur Full Stack
Expérience professionnelle
`;

console.log('Test avec extrait CV:');
const result = extractCandidateNameRegex(testText);
console.log('Résultat:', result);