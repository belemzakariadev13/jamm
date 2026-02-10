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
  // Prefer GROQ configuration; fall back to legacy OPENROUTER_* env vars for compatibility
  private readonly groqKey = process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY;
  private readonly groqUrl = process.env.GROQ_API_URL || process.env.OPENROUTER_API_URL || 'https://api.groq.com/openai/v1/responses';
  private readonly groqModel = process.env.GROQ_MODEL || process.env.OPENROUTER_MODEL || 'llama-3.1-8b-instant';
  private readonly deepSeekKey = process.env.DEEPSEEK_API_KEY || 'sk-b40f71a0ea1748e7b472cd2402e5aa60';
  private readonly deepSeekUrl = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1/chat/completions';

  // Quick name extraction for immediate display after text extraction
  async extractCandidateName(cvText: string): Promise<{ firstName: string | null; lastName: string | null }> {
    // Try GROQ first for name extraction (falls back to OpenRouter env if present)
    if (this.groqKey) {
      try {
        this.logger.log('Using Groq for quick name extraction');
        const messages = [
          { role: 'system', content: 'You are a CV parser. Extract only the candidate\'s first and last name from the CV text. Return a JSON object with firstName and lastName fields.' },
          { role: 'user', content: `Extract the candidate's name from this CV text. Return only a JSON object like {"firstName": "John", "lastName": "Smith"} or {"firstName": null, "lastName": null} if no name found.

CV Text: ${cvText.substring(0, 2000)}` },
        ];

        const resp = await axios.post(
          this.groqUrl,
          {
            model: this.groqModel,
            input: messages,
            temperature: 0.1,
            max_output_tokens: 100,
          },
          {
            headers: {
              Authorization: `Bearer ${this.groqKey}`,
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
        this.logger.error('Groq name extraction failed', err?.message ?? err);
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

  // Summarize CV text in one sentence (French)
  async summarize(text: string) {
    if (!text || text.trim().length === 0) return '';
    if (this.groqKey) {
      try {
        this.logger.log('Using Groq to summarize CV');
        const messages = [
          { role: 'system', content: 'Vous êtes un assistant qui résume des CV en une phrase en français.' },
          { role: 'user', content: `Résume en une seule phrase (français) le texte suivant :\n\n${text.substring(0, 4000)}` },
        ];

        const resp = await axios.post(
          this.groqUrl,
          {
            model: this.groqModel,
            input: messages,
            temperature: 0.2,
            max_output_tokens: 120,
          },
          { headers: { Authorization: `Bearer ${this.groqKey}`, 'Content-Type': 'application/json' }, timeout: 45000 },
        );

        const content = resp?.data?.output?.find((o: any) => o.type === 'message')?.content?.[0]?.text ?? '';
        // If content is JSON or contains the text, return text
        if (typeof content === 'string' && content.trim().length > 0) return content.trim();
      } catch (err: any) {
        this.logger.error('Groq summarization failed', err?.message ?? err);
      }
    }

    // Fallback: simple heuristic summary (first meaningful line)
    const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean);
    if (lines.length > 0) return lines[0].slice(0, 300);
    return text.slice(0, 300);
  }

  async score(payload: any) {
    if (this.groqKey) {
      try {
        this.logger.log(`Using Groq AI provider with model: ${this.groqModel}`);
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
          this.groqUrl,
          {
            model: this.groqModel,
            input: messages,
            temperature: 0.1,
            max_output_tokens: 1000,
          },
          {
            headers: {
              Authorization: `Bearer ${this.groqKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 45_000,
          },
        );

        // Groq/OpenAI-style response parsing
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
              this.logger.error('Failed to parse JSON from Groq response', content);
              throw new Error('Could not parse JSON from model output');
            }
          } else {
            this.logger.error('No JSON found in Groq response', content);
            throw new Error('Could not parse JSON from model output');
          }
        }

        // Validate response shape with zod
        const valid = AiResponseSchema.safeParse(parsed);
        if (!valid.success) {
          this.logger.warn('Groq response did not validate against schema', JSON.stringify(valid.error.format()));
          // fallback to return raw parsed result with a low confidence
          parsed.confidence = parsed.confidence ?? 0.3;
          parsed.score = parsed.score ?? 0;
          return parsed;
        }

        this.logger.log(`Groq scoring done for ${payload.application_id ?? '(no id)'} -> ${valid.data.score}`);
        return valid.data as any;
      } catch (err: any) {
        this.logger.error('Groq scoring failed', err?.message ?? err);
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

    // Helpers moved to class scope (implemented below)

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

  // --- AI helper methods ---
  async extractKeySkills(jobDescription: string, count = 4) {
    const prompt = `Extract ${count} key skills from the following job description. Return a JSON array of objects with keys "name" and "weight" (integers), total weights should sum to 100. Return ONLY valid JSON. Job: ${jobDescription.substring(0, 4000)}`;

    const normalize = (items: Array<{ name: string; weight: number }>) => {
      if (!items || items.length === 0) return [];
      let total = items.reduce((s, i) => s + (i.weight ?? 0), 0);
      if (total === 0) total = 1;
      return items.map(i => ({ name: i.name, weight: Math.round(((i.weight ?? 0) / total) * 100) }));
    };

    if (this.groqKey) {
      try {
        this.logger.log('Using Groq to extract key skills');
        const messages = [
          { role: 'system', content: 'You extract top skills and return strict JSON only.' },
          { role: 'user', content: prompt }
        ];

        const resp = await axios.post(this.groqUrl, { model: this.groqModel, input: messages, temperature: 0.1, max_output_tokens: 300 }, { headers: { Authorization: `Bearer ${this.groqKey}`, 'Content-Type': 'application/json' }, timeout: 30000 });
        const content = resp?.data?.choices?.[0]?.message?.content ?? resp?.data?.choices?.[0]?.text ?? '';
        let parsed;
        try { parsed = JSON.parse(content); } catch (e) {
          const jsonMatch = content.match(/\[[\s\S]*\]/);
          if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
        }
        if (Array.isArray(parsed)) return normalize(parsed.slice(0, count));
      } catch (err: any) {
        this.logger.warn('Groq extractKeySkills failed: ' + (err?.message ?? err));
      }
    }

    // Fallback: simple heuristic from description (split on sentences/commas and guess weights)
    const candidates = Array.from(new Set(jobDescription.split(/[\.\n,;:\-]|\brequirements\b|\bskills\b/i).map(s => s.trim()).filter(Boolean))).slice(0, count);
    if (candidates.length === 0) return [];
    const base = Math.floor(100 / candidates.length);
    const rest = 100 - base * candidates.length;
    const result = candidates.map((c, i) => ({ name: c.split('\n').map(p => p.trim()).filter(Boolean)[0].slice(0, 80), weight: base + (i === 0 ? rest : 0) }));
    return normalize(result).slice(0, count);
  }

  async generateJobDocument(jobOffer: any) {
    const title = jobOffer?.title ?? 'Job Posting';
    const description = jobOffer?.rawDescription ?? jobOffer?.description ?? '';
    const prompt = `Create a clean, printable HTML job posting for HR from this job title and description. Include sections: Title, Short Summary, Responsibilities, Required Skills, Nice to Have, Benefits, How to Apply. Return HTML only.\n\nTitle: ${title}\nDescription:\n${description.substring(0, 6000)}`;

    if (this.groqKey) {
      try {
        this.logger.log('Using Groq to generate job document HTML');
        const messages = [
          { role: 'system', content: 'You produce a clean, print-ready HTML document (no inline scripts).' },
          { role: 'user', content: prompt }
        ];

        const resp = await axios.post(this.groqUrl, { model: this.groqModel, input: messages, temperature: 0.2, max_output_tokens: 1500 }, { headers: { Authorization: `Bearer ${this.groqKey}`, 'Content-Type': 'application/json' }, timeout: 60000 });
        const content = resp?.data?.choices?.[0]?.message?.content ?? resp?.data?.choices?.[0]?.text ?? '';
        // Prefer returning raw HTML string
        if (typeof content === 'string' && content.trim().length > 0) return content;
      } catch (err: any) {
        this.logger.warn('Groq generateJobDocument failed: ' + (err?.message ?? err));
      }
    }

    // Fallback: simple HTML template
    const safeDesc = (description || '').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');
    return `<!doctype html><html><head><meta charset=\"utf-8\"><style>body{font-family:Arial,Helvetica,sans-serif;padding:20px;line-height:1.4}h1{font-size:20px}h2{font-size:16px;margin-top:12px}section{margin-bottom:12px}</style></head><body><h1>${title}</h1><section><h2>Short Summary</h2><p>${safeDesc.substring(0,300)}</p></section><section><h2>Responsibilities</h2><p>See job description</p></section><section><h2>Required Skills</h2><p>Please refer to the job description</p></section><section><h2>How to Apply</h2><p>Submit your application via the company portal</p></section></body></html>`;
  }
}