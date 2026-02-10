import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { z } from 'zod';

// Zod schema matching AI_FORMAT.md (partial, for validation)
const AiResponseSchema = z.object({
  application_id: z.string().optional(),
  score: z.number(),
  confidence: z.number().optional(),
  summary: z.string().optional(),
  extracted: z.object({
    email: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    first_name: z.string().nullable().optional(),
    last_name: z.string().nullable().optional(),
    total_experience_years: z.number().nullable().optional(),
  }).optional(),
  breakdown: z.record(z.string(), z.number()).optional(),
  raw_report: z.any().optional(),
});

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly openRouterKey = process.env.OPENROUTER_API_KEY;
  private readonly openRouterUrl = process.env.OPENROUTER_API_URL || 'https://openrouter.ai/api/v1/chat/completions';
  // Default OpenRouter model switched to Groq ('groq-1') — override with OPENROUTER_MODEL in .env if needed
  private readonly openRouterModel = process.env.OPENROUTER_MODEL || 'groq-1';
  private readonly deepSeekKey = process.env.DEEPSEEK_API_KEY || 'sk-b40f71a0ea1748e7b472cd2402e5aa60';
  private readonly deepSeekUrl = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1/chat/completions';

  // Quick name extraction for immediate display after text extraction
  async extractCandidateName(cvText: string): Promise<{ firstName: string | null; lastName: string | null }> {
    // Try OpenRouter first for name extraction
    if (this.openRouterKey) {
      try {
        this.logger.log('Using OpenRouter for quick name extraction');
        const messages = [
          { role: 'system', content: 'You are a CV parser. Extract only the candidate\'s first and last name from the CV text. Return a JSON object with firstName and lastName fields.' },
          { role: 'user', content: `Extract the candidate's name from this CV text. Return only a JSON object like {"firstName": "John", "lastName": "Smith"} or {"firstName": null, "lastName": null} if no name found.

CV Text: ${cvText.substring(0, 2000)}` },
        ];

        const resp = await axios.post(
          this.openRouterUrl,
          {
            model: this.openRouterModel,
            messages,
            temperature: 0.1,
            max_tokens: 100,
          },
          {
            headers: {
              Authorization: `Bearer ${this.openRouterKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 15_000, // Shorter timeout for quick extraction
          },
        );

        const content = resp?.data?.choices?.[0]?.message?.content ?? '';
        try {
          const parsed = JSON.parse(content);
          if (parsed && typeof parsed === 'object' && 'firstName' in parsed && 'lastName' in parsed) {
            return {
              firstName: parsed.firstName || null,
              lastName: parsed.lastName || null,
            };
          }
        } catch (e) {
          this.logger.warn('Failed to parse name extraction response', content);
        }
      } catch (err: any) {
        this.logger.error('OpenRouter name extraction failed', err?.message ?? err);
      }
    }

    // Try DeepSeek as fallback
    if (this.deepSeekKey) {
      try {
        this.logger.log('Using DeepSeek for quick name extraction');
        const messages = [
          { role: 'system', content: 'You are a CV parser. Extract only the candidate\'s first and last name from the CV text. Return a JSON object with firstName and lastName fields.' },
          { role: 'user', content: `Extract the candidate's name from this CV text. Return only a JSON object like {"firstName": "John", "lastName": "Smith"} or {"firstName": null, "lastName": null} if no name found.

CV Text: ${cvText.substring(0, 2000)}` },
        ];

        const resp = await axios.post(
          this.deepSeekUrl,
          {
            model: 'deepseek-chat',
            messages,
            temperature: 0.1,
            max_tokens: 100,
          },
          {
            headers: {
              Authorization: `Bearer ${this.deepSeekKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 15_000,
          },
        );

        const content = resp?.data?.choices?.[0]?.message?.content ?? '';
        try {
          const parsed = JSON.parse(content);
          if (parsed && typeof parsed === 'object' && 'firstName' in parsed && 'lastName' in parsed) {
            return {
              firstName: parsed.firstName || null,
              lastName: parsed.lastName || null,
            };
          }
        } catch (e) {
          this.logger.warn('Failed to parse DeepSeek name extraction response', content);
        }
      } catch (err: any) {
        this.logger.error('DeepSeek name extraction failed', err?.message ?? err);
      }
    }

    // Fallback: improved regex extraction
    this.logger.log('Using regex fallback for name extraction');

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
            this.logger.log(`Found name at document start: ${potentialFirst} ${potentialLast}`);
            return { firstName: potentialFirst, lastName: potentialLast };
          }
        }
      }
    }

    // Priority 2: Look for names after common headers
    const text = cvText.substring(0, 1000);
    const headerPatterns = [
      /(?:nom|name|prénom|firstname|lastname|surname|contact|personne|candidat|candidate|applicant)[\s:]+([A-Z][a-z]{1,14})\s+([A-Z][a-z]{1,14})/i,
      /(?:cv|resume|curriculum)[\s:]+([A-Z][a-z]{1,14})\s+([A-Z][a-z]{1,14})/i,
    ];

    for (const pattern of headerPatterns) {
      const match = text.match(pattern);
      if (match && match[1] && match[2]) {
        const firstName = match[1];
        const lastName = match[2];

        const jobTitles = /^(Développeur|Developer|Ingénieur|Engineer|Chef|Manager|Directeur|Director|Consultant|Analyst|Specialist|Expert|Senior|Junior|Lead|Full|Stack|Front|Back|Web|Mobile|Dev|Ops)$/i;

        if (!jobTitles.test(firstName) && !jobTitles.test(lastName)) {
          this.logger.log(`Found name after header: ${firstName} ${lastName}`);
          return { firstName, lastName };
        }
      }
    }

    // Priority 3: General pattern search (last resort)
    const generalPatterns = [
      /(?:^|\n|\r|\s)([A-Z][a-z]{1,14})\s+([A-Z][a-z]{1,14})(?:\s|$|\n|\r|,|\.)/,
      /([A-Z][a-z]{1,14}),\s*([A-Z][a-z]{1,14})/,
    ];

    for (const pattern of generalPatterns) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        if (match[1] && match[2]) {
          const firstName = match[1];
          const lastName = match[2];

          // Strict filtering for job titles and common words
          const skipWords = /^(The|And|For|This|That|With|From|When|What|How|Why|Who|Where|Here|There|Then|Than|So|As|At|By|In|On|Of|To|Up|It|Is|Be|Do|Go|No|Yes|Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Co|Corp|Ltd|GmbH|SARL|SA|LLC|Inc|Développeur|Developer|Ingénieur|Engineer|Chef|Manager|Directeur|Director|Consultant|Analyst|Specialist|Expert|Senior|Junior|Lead|Full|Stack|Front|Back|Web|Mobile|Dev|Ops|Project|System|Data|Software|Application|Service|Platform|Solution|Team|Group|Department|Company|Organization|Experience|Skills|Education|Formation|Contact|Phone|Email|Address)$/i;

          if (!skipWords.test(firstName) && !skipWords.test(lastName)) {
            this.logger.log(`Found name with general pattern: ${firstName} ${lastName}`);
            return { firstName, lastName };
          }
        }
      }
    }

    this.logger.log('No valid name found with improved regex extraction');
    return { firstName: null, lastName: null };
  }

  async score(payload: any) {
    if (this.openRouterKey) {
      try {
        this.logger.log(`Using OpenRouter AI provider with model: ${this.openRouterModel}`);
        const messages = [
          { role: 'system', content: 'You are a CV analysis assistant. Analyze the provided CV text and job offer, then return a JSON response with candidate information extraction and scoring.' },
          { role: 'user', content: `Please analyze this CV for the job position. Extract the candidate's name, email, phone, experience, and give a score from 0-100 on how well they match the job.

Job Offer: ${JSON.stringify(payload.job_offer ?? {})}

CV Text: ${payload.cv?.text ?? ''}

Return your response as a JSON object with this exact structure:
{
  "application_id": "${payload.application_id}",
  "score": <number 0-100>,
  "confidence": <number 0-1>,
  "summary": "<brief summary>",
  "extracted": {
    "first_name": "<extracted first name or null>",
    "last_name": "<extracted last name or null>",
    "email": "<extracted email or null>",
    "phone": "<extracted phone or null>",
    "total_experience_years": <number or null>
  },
  "breakdown": {
    "skills_match": <number 0-100>,
    "experience_match": <number 0-100>
  },
  "raw_report": "<any additional notes>"
}` },
        ];

        const resp = await axios.post(
          this.openRouterUrl,
          {
            model: this.openRouterModel,
            messages,
            temperature: 0.1,
            max_tokens: 1000,
          },
          {
            headers: {
              Authorization: `Bearer ${this.openRouterKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 45_000,
          },
        );

        // OpenRouter/OpenAI-style response parsing
        const content = resp?.data?.choices?.[0]?.message?.content ?? resp?.data?.choices?.[0]?.text ?? '';

        // Attempt to parse JSON from content
        let parsed: any;
        try {
          parsed = JSON.parse(content);
        } catch (parseErr) {
          // Try to extract JSON substring
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            try {
              parsed = JSON.parse(jsonMatch[0]);
            } catch (e) {
              this.logger.error('Failed to parse JSON from OpenRouter response', content);
              throw new Error('Could not parse JSON from model output');
            }
          } else {
            this.logger.error('No JSON found in OpenRouter response', content);
            throw new Error('Could not parse JSON from model output');
          }
        }

        // Validate response shape with zod
        const valid = AiResponseSchema.safeParse(parsed);
        if (!valid.success) {
          this.logger.warn('OpenRouter response did not validate against schema', JSON.stringify(valid.error.format()));
          // fallback to return raw parsed result with a low confidence
          parsed.confidence = parsed.confidence ?? 0.3;
          parsed.score = parsed.score ?? 0;
          return parsed;
        }

        this.logger.log(`OpenRouter scoring done for ${payload.application_id ?? '(no id)'} -> ${valid.data.score}`);
        return valid.data as any;
      } catch (err: any) {
        this.logger.error('OpenRouter scoring failed', err?.message ?? err);
        // fallback to other providers below
      }
    }

    // Try DeepSeek as fallback
    if (this.deepSeekKey) {
      try {
        this.logger.log('Using DeepSeek AI provider');
        const messages = [
          { role: 'system', content: 'You are a CV analysis assistant. Analyze the provided CV text and job offer, then return a JSON response with candidate information extraction and scoring.' },
          { role: 'user', content: `Please analyze this CV for the job position. Extract the candidate's name, email, phone, experience, and give a score from 0-100 on how well they match the job.

Job Offer: ${JSON.stringify(payload.job_offer ?? {})}

CV Text: ${payload.cv?.text ?? ''}

Return your response as a JSON object with this exact structure:
{
  "application_id": "${payload.application_id}",
  "score": <number 0-100>,
  "confidence": <number 0-1>,
  "summary": "<brief summary>",
  "extracted": {
    "first_name": "<extracted first name or null>",
    "last_name": "<extracted last name or null>",
    "email": "<extracted email or null>",
    "phone": "<extracted phone or null>",
    "total_experience_years": <number or null>
  },
  "breakdown": {
    "skills_match": <number 0-100>,
    "experience_match": <number 0-100>
  },
  "raw_report": "<any additional notes>"
}` },
        ];

        const resp = await axios.post(
          this.deepSeekUrl,
          {
            model: 'deepseek-chat',
            messages,
            temperature: 0.1,
            max_tokens: 1000,
          },
          {
            headers: {
              Authorization: `Bearer ${this.deepSeekKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 45_000,
          },
        );

        // DeepSeek/OpenAI-style response parsing
        const content = resp?.data?.choices?.[0]?.message?.content ?? resp?.data?.choices?.[0]?.text ?? '';

        // Attempt to parse JSON from content
        let parsed: any;
        try {
          parsed = JSON.parse(content);
        } catch (parseErr) {
          // Try to extract JSON substring
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            try {
              parsed = JSON.parse(jsonMatch[0]);
            } catch (e) {
              this.logger.error('Failed to parse JSON from DeepSeek response', content);
              throw new Error('Could not parse JSON from model output');
            }
          } else {
            this.logger.error('No JSON found in DeepSeek response', content);
            throw new Error('Could not parse JSON from model output');
          }
        }

        // Validate response shape with zod
        const valid = AiResponseSchema.safeParse(parsed);
        if (!valid.success) {
          this.logger.warn('DeepSeek response did not validate against schema', JSON.stringify(valid.error.format()));
          // fallback to return raw parsed result with a low confidence
          parsed.confidence = parsed.confidence ?? 0.3;
          parsed.score = parsed.score ?? 0;
          return parsed;
        }

        this.logger.log(`DeepSeek scoring done for ${payload.application_id ?? '(no id)'} -> ${valid.data.score}`);
        return valid.data as any;
      } catch (err: any) {
        this.logger.error('DeepSeek scoring failed', err?.message ?? err);
        // fallback to mocked behavior
      }
    }

    // Fallback to mocked behavior
    this.logger.warn('No AI API keys set or DeepSeek failed — using mocked AI');
    const score = Math.round(Math.random() * 10000) / 100;

    // Extract candidate name from filename if available
    let firstName: string | null = null;
    let lastName: string | null = null;
    const filename = payload.cv?.filename ?? '';
    if (filename) {
      // Try to extract name from filename like "cv_john_doe.pdf" -> "John Doe"
      const nameMatch = filename.match(/cv_([a-zA-Z]+)_([a-zA-Z]+)\./i);
      if (nameMatch) {
        firstName = nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1).toLowerCase();
        lastName = nameMatch[2].charAt(0).toUpperCase() + nameMatch[2].slice(1).toLowerCase();
      } else {
        // Fallback: generate random names
        const firstNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
        const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'];
        firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
        lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      }
    }

    return {
      application_id: payload.application_id,
      score,
      confidence: 0.5,
      summary: 'Mocked AI result (no API key provided)',
      extracted: {
        email: null,
        first_name: firstName,
        last_name: lastName,
        phone: null,
        linkedinUrl: null,
        total_experience_years: Math.floor(Math.random() * 10) + 1
      },
      breakdown: { skills_match: 50, experience_match: 30 },
      raw_report: { notes: 'mock' },
    };
  }
}