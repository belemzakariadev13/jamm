// Test de l'extraction de noms corrigée
function extractCandidateNameRegex(cvText: string) {
  const text = cvText.substring(0, 1000);

  // Look for common name patterns (case sensitive)
  const namePatterns = [
    // "John Smith" or "John Doe" - at start of text or after common prefixes
    /(?:^|\n|\r|\s)([A-Z][a-z]+)\s+([A-Z][a-z]+)(?:\s|$|\n|\r)/,
    // "Smith, John"
    /([A-Z][a-z]+),\s*([A-Z][a-z]+)/,
    // Look for names after common CV headers
    /(?:nom|name|prénom|firstname|lastname|surname)[\s:]+([A-Z][a-z]+)\s+([A-Z][a-z]+)/i,
  ];

  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match && match[1] && match[2]) {
      const firstName = match[1].trim();
      const lastName = match[2].trim();

      // Skip if names are too short or look like common words
      const commonWords = ['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'its', 'may', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'has', 'let', 'put', 'say', 'she', 'too', 'use'];
      if (firstName.length < 2 || lastName.length < 2 ||
          commonWords.includes(firstName.toLowerCase()) ||
          commonWords.includes(lastName.toLowerCase())) {
        continue;
      }

      console.log(`Regex extracted name: ${firstName} ${lastName}`);
      return { firstName, lastName };
    }
  }

  // Try a simpler approach - look for capitalized words at the beginning
  const lines = text.split(/[\n\r]+/).filter(line => line.trim().length > 0);
  for (const line of lines.slice(0, 5)) { // Check first 5 lines
    const words = line.trim().split(/\s+/).filter(word => word.length > 1);
    if (words.length >= 2) {
      const firstWord = words[0];
      const secondWord = words[1];

      // Check if they look like names (start with capital, not numbers, etc.)
      if (/^[A-Z][a-z]+$/.test(firstWord) && /^[A-Z][a-z]+$/.test(secondWord)) {
        // Skip common non-name patterns
        if (!/^(The|And|For|This|That|With|From|When|What|How|Why|Who|Where|Here|There|Then|Than|So|As|At|By|In|On|Of|To|Up|It|Is|Be|Do|Go|No|Yes|Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Co|Corp|Ltd|GmbH|SARL|SA|LLC|Inc)$/i.test(firstWord) &&
            !/^(The|And|For|This|That|With|From|When|What|How|Why|Who|Where|Here|There|Then|Than|So|As|At|By|In|On|Of|To|Up|It|Is|Be|Do|Go|No|Yes|Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Co|Corp|Ltd|GmbH|SARL|SA|LLC|Inc)$/i.test(secondWord)) {
          console.log(`Simple extraction found name: ${firstWord} ${secondWord}`);
          return { firstName: firstWord, lastName: secondWord };
        }
      }
    }
  }

  console.log('No name found with regex fallback');
  return { firstName: null, lastName: null };
}

// Test avec un extrait de CV
const testText = `Zakaria BELEM
+226 5488 4207

Développeur Full Stack
`;

console.log('Test avec extrait CV:');
const result = extractCandidateNameRegex(testText);
console.log('Résultat:', result);