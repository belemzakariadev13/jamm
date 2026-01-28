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
  private readonly openRouterUrl = process.env.OPENROUTER_API_URL || 'https://api.openrouter.ai/v1/chat/completions';
  private readonly model = process.env.OPENROUTER_MODEL || 'o4-mini';
  private readonly groqKey = process.env.GROQ_API_KEY;
  private readonly groqUrl = process.env.GROQ_API_URL || 'https://api.groq.ai/v1';

  async score(payload: any) {
    // Prefer GROQ if available
    if (this.groqKey) {
      try {
        this.logger.log('Using GROQ AI provider');
        const resp = await axios.post(
          `${this.groqUrl}/score`,
          { text: payload.cv?.text ?? '', job_offer: payload.job_offer ?? {} },
          { headers: { Authorization: `Bearer ${this.groqKey}`, 'Content-Type': 'application/json' }, timeout: 30_000 },
        );
        const parsed = resp?.data ?? {};
        // minimal normalization
        parsed.application_id = parsed.application_id ?? payload.application_id;
        parsed.score = parsed.score ?? 0;
        return parsed;
      } catch (err: any) {
        this.logger.error('GROQ scoring failed', err?.message ?? err);
        // fallback to other providers below
      }
    }

    // If no OpenRouter API key, fallback to the previous mocked behavior
    if (!this.openRouterKey) {
      this.logger.warn('OPENROUTER_API_KEY not set — using mocked AI');
      const score = Math.round(Math.random() * 10000) / 100;
      return {
        application_id: payload.application_id,
        score,
        confidence: 0.5,
        summary: 'Mocked AI result (no API key provided)',
        extracted: payload.cv?.extracted ?? { email: null },
        breakdown: { skills_match: 50, experience_match: 30 },
        raw_report: { notes: 'mock' },
      };
    }

    // Build a system prompt instructing the model to return strict JSON matching AI_FORMAT
    const messages = [
      { role: 'system', content: 'You are a strict JSON generator for CV scoring. Return ONLY valid JSON matching the schema: {application_id, score (number 0-100), confidence (0-1), summary, extracted, breakdown, raw_report}.' },
      { role: 'user', content: `Analyze the candidate CV below for the job benchmarks and return JSON only. JOB OFFER: ${JSON.stringify(payload.job_offer ?? {})}\nCV TEXT: ${payload.cv?.text ?? ''}` },
    ];

    try {
      const resp = await axios.post(
        this.openRouterUrl,
        {
          model: this.model,
          messages,
          temperature: 0.0,
          max_tokens: 800,
        },
        {
          headers: {
            Authorization: `Bearer ${this.openRouterKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30_000,
        },
      );

      // OpenRouter/OpenAI-style response parsing (try to be flexible)
      const content = resp?.data?.choices?.[0]?.message?.content ?? resp?.data?.choices?.[0]?.text ?? JSON.stringify(resp?.data);

      // Attempt to parse JSON from content
      let parsed: any;
      try {
        parsed = JSON.parse(content);
      } catch (parseErr) {
        // Try to extract JSON substring
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
        else throw new Error('Could not parse JSON from model output');
      }

      // Validate response shape with zod
      const valid = AiResponseSchema.safeParse(parsed);
      if (!valid.success) {
        this.logger.warn('AI response did not validate against schema', JSON.stringify(valid.error.format()));
        // fallback to return raw parsed result with a low confidence
        parsed.confidence = parsed.confidence ?? 0.3;
        parsed.score = parsed.score ?? 0;
        return parsed;
      }

      this.logger.log(`AI scoring done for ${payload.application_id ?? '(no id)'} -> ${valid.data.score}`);
      return valid.data as any;
    } catch (err: any) {
      this.logger.error('AI scoring failed', err?.message ?? err);
      // Fallback: return mock with error note
      const score = Math.round(Math.random() * 10000) / 100;
      return {
        application_id: payload.application_id,
        score,
        confidence: 0.0,
        summary: 'Fallback mocked result due to AI error',
        extracted: payload.cv?.extracted ?? { email: null },
        breakdown: { skills_match: 0, experience_match: 0 },
        raw_report: { error: String(err?.message ?? err) },
      };
    }
  }
}
