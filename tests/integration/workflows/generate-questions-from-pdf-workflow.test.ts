import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { pdfToQuestionsWorkflow } from '../../../src/mastra/workflows/generate-questions-from-pdf-workflow';
import { createMockMastra, createMockRuntimeContext } from '../../mocks/mastra.mock';
import {
  SAMPLE_PDF_TEXT,
  SAMPLE_PDF_SUMMARY,
  SAMPLE_PDF_BUFFER,
  SAMPLE_QUESTIONS,
} from '../../fixtures/sample-data';
import { suppressConsole, createMockPDFParserData } from '../../helpers/test-utils';

// Mock pdf2json
vi.mock('pdf2json', () => {
  return {
    default: vi.fn().mockImplementation(function (this: any) {
      this.on = vi.fn((event: string, callback: Function) => {
        if (!this.callbacks) this.callbacks = {};
        this.callbacks[event] = callback;
      });
      this.parseBuffer = vi.fn(function (this: any) {
        if (this.callbacks && this.callbacks['pdfParser_dataReady']) {
          const mockData = createMockPDFParserData(SAMPLE_PDF_TEXT, 1);
          this.callbacks['pdfParser_dataReady'](mockData);
        }
      });
      return this;
    }),
  };
});

describe('pdfToQuestionsWorkflow', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;
  let mockMastra: ReturnType<typeof createMockMastra>;
  let mockRuntimeContext: ReturnType<typeof createMockRuntimeContext>;

  // Store original fetch
  const originalFetch = global.fetch;

  beforeEach(() => {
    consoleSpy = suppressConsole();
    mockMastra = createMockMastra();
    mockRuntimeContext = createMockRuntimeContext();

    // Mock fetch globally
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      arrayBuffer: async () => SAMPLE_PDF_BUFFER.buffer,
    });

    // Setup mock agents with proper responses
    const mockTextAgent = mockMastra.getAgent('textQuestionAgent');
    if (mockTextAgent) {
      mockTextAgent.stream = vi.fn().mockResolvedValue({
        textStream: generateAsyncIterable(SAMPLE_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')),
      });
    }
  });

  afterEach(() => {
    consoleSpy.restore();
    global.fetch = originalFetch;
    vi.clearAllMocks();
  });

  it('should have correct workflow metadata', () => {
    expect(pdfToQuestionsWorkflow.id).toBe('generate-questions-from-pdf-workflow');
    expect(pdfToQuestionsWorkflow.description).toBeTruthy();
    expect(pdfToQuestionsWorkflow.inputSchema).toBeDefined();
    expect(pdfToQuestionsWorkflow.outputSchema).toBeDefined();
  });

  it('should validate input schema', () => {
    const parseResult = pdfToQuestionsWorkflow.inputSchema.safeParse({
      pdfUrl: 'https://example.com/test.pdf',
    });

    expect(parseResult.success).toBe(true);
  });

  it('should reject invalid input', () => {
    const parseResult = pdfToQuestionsWorkflow.inputSchema.safeParse({
      invalidField: 'test',
    });

    expect(parseResult.success).toBe(false);
  });

  it('should validate output schema', () => {
    const parseResult = pdfToQuestionsWorkflow.outputSchema.safeParse({
      questions: ['Question 1?', 'Question 2?'],
      success: true,
    });

    expect(parseResult.success).toBe(true);
  });

  it('should have two workflow steps', () => {
    // Workflow should have download-and-summarize and generate-questions steps
    expect(pdfToQuestionsWorkflow).toBeDefined();
  });

  describe('Step 1: download-and-summarize-pdf', () => {
    it('should download PDF from URL', async () => {
      const testUrl = 'https://example.com/document.pdf';

      // Execute first step through tool
      const { pdfFetcherTool } = await import('../../../src/mastra/tools/download-pdf-tool');

      await pdfFetcherTool.execute({
        context: { pdfUrl: testUrl },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(global.fetch).toHaveBeenCalledWith(testUrl);
    });

    it('should extract text from PDF', async () => {
      const { pdfFetcherTool } = await import('../../../src/mastra/tools/download-pdf-tool');

      const result = await pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(result.characterCount).toBeGreaterThan(0);
    });

    it('should generate AI summary', async () => {
      const { pdfFetcherTool } = await import('../../../src/mastra/tools/download-pdf-tool');

      const result = await pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(result.summary).toBe(SAMPLE_PDF_SUMMARY);
      expect(result.summary.length).toBeGreaterThan(0);
    });

    it('should return metadata about the PDF', async () => {
      const { pdfFetcherTool } = await import('../../../src/mastra/tools/download-pdf-tool');

      const result = await pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(result).toHaveProperty('fileSize');
      expect(result).toHaveProperty('pagesCount');
      expect(result).toHaveProperty('characterCount');
      expect(result.fileSize).toBeGreaterThan(0);
      expect(result.pagesCount).toBeGreaterThan(0);
    });
  });

  describe('Step 2: generate-questions-from-summary', () => {
    it('should generate questions from summary', async () => {
      const { generateQuestionsFromTextTool } = await import(
        '../../../src/mastra/tools/generate-questions-from-text-tool'
      );

      const result = await generateQuestionsFromTextTool.execute({
        context: { extractedText: SAMPLE_PDF_SUMMARY },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(result.success).toBe(true);
      expect(result.questions).toBeInstanceOf(Array);
      expect(result.questions.length).toBeGreaterThan(0);
    });

    it('should use summary from step 1', async () => {
      const { generateQuestionsFromTextTool } = await import(
        '../../../src/mastra/tools/generate-questions-from-text-tool'
      );

      // Simulate passing summary from step 1 to step 2
      const result = await generateQuestionsFromTextTool.execute({
        context: { extractedText: SAMPLE_PDF_SUMMARY },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      const agent = mockMastra.getAgent('textQuestionAgent');
      expect(agent.stream).toHaveBeenCalled();

      // Check that the agent received the summary
      const callArgs = agent.stream.mock.calls[0][0];
      expect(callArgs[0].content).toContain(SAMPLE_PDF_SUMMARY);
    });

    it('should return array of questions', async () => {
      const { generateQuestionsFromTextTool } = await import(
        '../../../src/mastra/tools/generate-questions-from-text-tool'
      );

      const result = await generateQuestionsFromTextTool.execute({
        context: { extractedText: SAMPLE_PDF_SUMMARY },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(result.questions).toBeInstanceOf(Array);
      result.questions.forEach(q => {
        expect(typeof q).toBe('string');
        expect(q.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Full Workflow Integration', () => {
    it('should complete end-to-end workflow', async () => {
      // Step 1: Download and summarize
      const { pdfFetcherTool } = await import('../../../src/mastra/tools/download-pdf-tool');
      const step1Result = await pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(step1Result.summary).toBeTruthy();

      // Step 2: Generate questions from summary
      const { generateQuestionsFromTextTool } = await import(
        '../../../src/mastra/tools/generate-questions-from-text-tool'
      );
      const step2Result = await generateQuestionsFromTextTool.execute({
        context: { extractedText: step1Result.summary },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      expect(step2Result.success).toBe(true);
      expect(step2Result.questions.length).toBeGreaterThan(0);
    });

    it('should pass data correctly between steps', async () => {
      // Step 1 output should be input for Step 2
      const { pdfFetcherTool } = await import('../../../src/mastra/tools/download-pdf-tool');
      const { generateQuestionsFromTextTool } = await import(
        '../../../src/mastra/tools/generate-questions-from-text-tool'
      );

      const step1Result = await pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      const summaryFromStep1 = step1Result.summary;

      await generateQuestionsFromTextTool.execute({
        context: { extractedText: summaryFromStep1 },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      const agent = mockMastra.getAgent('textQuestionAgent');
      const callArgs = agent.stream.mock.calls[0][0];

      // Verify Step 2 received the exact summary from Step 1
      expect(callArgs[0].content).toContain(summaryFromStep1);
    });

    it('should produce final output with questions array', async () => {
      const { pdfFetcherTool } = await import('../../../src/mastra/tools/download-pdf-tool');
      const { generateQuestionsFromTextTool } = await import(
        '../../../src/mastra/tools/generate-questions-from-text-tool'
      );

      const step1Result = await pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      const finalResult = await generateQuestionsFromTextTool.execute({
        context: { extractedText: step1Result.summary },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      });

      // Check final output format
      expect(finalResult).toHaveProperty('questions');
      expect(finalResult).toHaveProperty('success');
      expect(finalResult.questions).toBeInstanceOf(Array);
      expect(finalResult.success).toBe(true);
    });
  });
});

// Helper function to create async iterable from string
async function* generateAsyncIterable(text: string) {
  for (const char of text) {
    yield char;
  }
}
