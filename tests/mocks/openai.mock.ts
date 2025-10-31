import { vi } from 'vitest';
import { SAMPLE_PDF_SUMMARY, SAMPLE_QUESTIONS } from '../fixtures/sample-data';

/**
 * Mock OpenAI API responses
 */

export const mockOpenAIGenerate = vi.fn().mockResolvedValue({
  text: SAMPLE_PDF_SUMMARY,
  finishReason: 'stop',
  usage: {
    promptTokens: 100,
    completionTokens: 150,
    totalTokens: 250,
  },
});

export const mockOpenAIStream = vi.fn().mockImplementation(async function* () {
  const responseText = SAMPLE_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n');

  // Simulate streaming by yielding chunks
  for (const char of responseText) {
    yield char;
  }
});

export const createMockAgent = (name: string, generateResponse: any) => ({
  name,
  generate: vi.fn().mockResolvedValue({
    text: generateResponse,
    finishReason: 'stop',
  }),
  stream: vi.fn().mockImplementation(async function* () {
    for (const char of generateResponse) {
      yield char;
    }
  }),
});

export const mockPdfSummarizationAgent = createMockAgent(
  'pdfSummarizationAgent',
  SAMPLE_PDF_SUMMARY
);

export const mockTextQuestionAgent = createMockAgent(
  'textQuestionAgent',
  SAMPLE_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')
);
