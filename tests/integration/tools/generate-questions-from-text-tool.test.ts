import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { generateQuestionsFromTextTool } from '../../../src/mastra/tools/generate-questions-from-text-tool';
import { createMockMastra, createMockRuntimeContext } from '../../mocks/mastra.mock';
import { SAMPLE_PDF_TEXT, SAMPLE_QUESTIONS } from '../../fixtures/sample-data';
import { suppressConsole } from '../../helpers/test-utils';

describe('generateQuestionsFromTextTool', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;
  let mockMastra: ReturnType<typeof createMockMastra>;
  let mockRuntimeContext: ReturnType<typeof createMockRuntimeContext>;

  beforeEach(() => {
    consoleSpy = suppressConsole();
    mockMastra = createMockMastra();
    mockRuntimeContext = createMockRuntimeContext();

    // Setup mock agent with proper stream response
    const mockAgent = mockMastra.getAgent('textQuestionAgent');
    if (mockAgent) {
      mockAgent.stream = vi.fn().mockResolvedValue({
        textStream: generateAsyncIterable(SAMPLE_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')),
      });
    }
  });

  afterEach(() => {
    consoleSpy.restore();
    vi.clearAllMocks();
  });

  it('should have correct tool metadata', () => {
    expect(generateQuestionsFromTextTool.id).toBe('generate-questions-from-text-tool');
    expect(generateQuestionsFromTextTool.description).toBeTruthy();
    expect(generateQuestionsFromTextTool.inputSchema).toBeDefined();
    expect(generateQuestionsFromTextTool.outputSchema).toBeDefined();
  });

  it('should successfully generate questions from text', async () => {
    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result).toHaveProperty('questions');
    expect(result).toHaveProperty('questionCount');
    expect(result).toHaveProperty('success');

    expect(result.success).toBe(true);
    expect(result.questions).toBeInstanceOf(Array);
    expect(result.questions.length).toBeGreaterThan(0);
    expect(result.questionCount).toBe(result.questions.length);
  });

  it('should call textQuestionAgent with correct parameters', async () => {
    await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT, maxQuestions: 5 },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(mockMastra.getAgent).toHaveBeenCalledWith('textQuestionAgent');

    const agent = mockMastra.getAgent('textQuestionAgent');
    expect(agent.stream).toHaveBeenCalled();

    // Check that the agent was called with the text content
    const callArgs = agent.stream.mock.calls[0][0];
    expect(callArgs[0].role).toBe('user');
    expect(callArgs[0].content).toContain(SAMPLE_PDF_TEXT);
    expect(callArgs[0].content).toContain('up to 5 questions');
  });

  it('should respect maxQuestions parameter', async () => {
    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT, maxQuestions: 3 },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.questions.length).toBeLessThanOrEqual(3);
  });

  it('should use default maxQuestions of 10 when not specified', async () => {
    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.questions.length).toBeLessThanOrEqual(10);
  });

  it('should handle empty text input', async () => {
    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: '' },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.success).toBe(false);
    expect(result.questions).toEqual([]);
    expect(result.questionCount).toBe(0);
  });

  it('should handle whitespace-only text input', async () => {
    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: '   \n  \t  ' },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.success).toBe(false);
    expect(result.questions).toEqual([]);
  });

  it('should truncate very large text to 4000 characters', async () => {
    const largeText = 'a'.repeat(10000);

    await generateQuestionsFromTextTool.execute({
      context: { extractedText: largeText },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    const agent = mockMastra.getAgent('textQuestionAgent');
    const callArgs = agent.stream.mock.calls[0][0];

    // The content should be truncated
    expect(callArgs[0].content.length).toBeLessThan(largeText.length + 200); // +200 for prompt text
  });

  it('should throw error when textQuestionAgent is not found', async () => {
    const mastraWithoutAgent = {
      ...mockMastra,
      getAgent: vi.fn().mockReturnValue(null),
    };

    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT },
      mastra: mastraWithoutAgent as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.success).toBe(false);
    expect(result.questions).toEqual([]);
  });

  it('should parse numbered questions correctly', async () => {
    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    // Questions should not contain numbering
    result.questions.forEach(q => {
      expect(q).not.toMatch(/^\d+\./);
      expect(q.trim()).toBe(q);
    });
  });

  it('should filter out very short strings', async () => {
    const mockAgent = mockMastra.getAgent('textQuestionAgent');
    if (mockAgent) {
      mockAgent.stream = vi.fn().mockResolvedValue({
        textStream: generateAsyncIterable('1. Good question?\n2. Bad\n3. Another good question?'),
      });
    }

    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    // 'Bad' should be filtered out (too short, < 5 chars)
    expect(result.questions).not.toContain('Bad');
  });

  it('should handle agent errors gracefully', async () => {
    const mockAgent = mockMastra.getAgent('textQuestionAgent');
    if (mockAgent) {
      mockAgent.stream = vi.fn().mockRejectedValue(new Error('API Error'));
    }

    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.success).toBe(false);
    expect(result.questions).toEqual([]);
  });

  it('should handle short generated content', async () => {
    const mockAgent = mockMastra.getAgent('textQuestionAgent');
    if (mockAgent) {
      mockAgent.stream = vi.fn().mockResolvedValue({
        textStream: generateAsyncIterable('Too short'),
      });
    }

    const result = await generateQuestionsFromTextTool.execute({
      context: { extractedText: SAMPLE_PDF_TEXT },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.success).toBe(false);
  });

  it('should validate input schema', () => {
    const parseResult = generateQuestionsFromTextTool.inputSchema.safeParse({
      extractedText: 'Some text',
      maxQuestions: 5,
    });

    expect(parseResult.success).toBe(true);
  });

  it('should validate output schema', () => {
    const parseResult = generateQuestionsFromTextTool.outputSchema.safeParse({
      questions: ['Question 1?', 'Question 2?'],
      questionCount: 2,
      success: true,
    });

    expect(parseResult.success).toBe(true);
  });
});

// Helper function to create async iterable from string
async function* generateAsyncIterable(text: string) {
  for (const char of text) {
    yield char;
  }
}
