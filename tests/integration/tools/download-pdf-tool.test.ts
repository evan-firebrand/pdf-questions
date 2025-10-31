import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { pdfFetcherTool } from '../../../src/mastra/tools/download-pdf-tool';
import { createMockMastra, createMockRuntimeContext } from '../../mocks/mastra.mock';
import {
  SAMPLE_PDF_TEXT,
  SAMPLE_PDF_SUMMARY,
  SAMPLE_PDF_BUFFER,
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

describe('pdfFetcherTool', () => {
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
  });

  afterEach(() => {
    consoleSpy.restore();
    global.fetch = originalFetch;
    vi.clearAllMocks();
  });

  it('should have correct tool metadata', () => {
    expect(pdfFetcherTool.id).toBe('download-pdf-tool');
    expect(pdfFetcherTool.description).toBeTruthy();
    expect(pdfFetcherTool.inputSchema).toBeDefined();
    expect(pdfFetcherTool.outputSchema).toBeDefined();
  });

  it('should successfully download and process a PDF', async () => {
    const result = await pdfFetcherTool.execute({
      context: { pdfUrl: 'https://example.com/test.pdf' },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result).toHaveProperty('summary');
    expect(result).toHaveProperty('fileSize');
    expect(result).toHaveProperty('pagesCount');
    expect(result).toHaveProperty('characterCount');

    expect(result.summary).toBe(SAMPLE_PDF_SUMMARY);
    expect(result.fileSize).toBeGreaterThan(0);
    expect(result.pagesCount).toBeGreaterThan(0);
    expect(result.characterCount).toBeGreaterThan(0);
  });

  it('should call fetch with correct URL', async () => {
    const testUrl = 'https://example.com/document.pdf';

    await pdfFetcherTool.execute({
      context: { pdfUrl: testUrl },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(global.fetch).toHaveBeenCalledWith(testUrl);
  });

  it('should call pdfSummarizationAgent with extracted text', async () => {
    await pdfFetcherTool.execute({
      context: { pdfUrl: 'https://example.com/test.pdf' },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(mockMastra.getAgent).toHaveBeenCalledWith('pdfSummarizationAgent');

    const agent = mockMastra.getAgent('pdfSummarizationAgent');
    expect(agent.generate).toHaveBeenCalled();

    // Check that the agent was called with content containing the extracted text
    const callArgs = agent.generate.mock.calls[0][0];
    expect(callArgs[0].role).toBe('user');
    expect(callArgs[0].content).toContain('comprehensive summary');
  });

  it('should throw error when PDF download fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    });

    await expect(
      pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/nonexistent.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      })
    ).rejects.toThrow('Failed to download PDF');
  });

  it('should throw error when no text can be extracted', async () => {
    const PDFParser = (await import('pdf2json')).default;

    // Mock parser that returns empty text
    vi.mocked(PDFParser).mockImplementationOnce(function (this: any) {
      this.on = vi.fn((event: string, callback: Function) => {
        if (!this.callbacks) this.callbacks = {};
        this.callbacks[event] = callback;
      });
      this.parseBuffer = vi.fn(function (this: any) {
        if (this.callbacks && this.callbacks['pdfParser_dataReady']) {
          this.callbacks['pdfParser_dataReady']({ Pages: [{ Texts: [] }] });
        }
      });
      return this;
    });

    await expect(
      pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/empty.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      })
    ).rejects.toThrow('No text could be extracted');
  });

  it('should throw error when summarization agent is not found', async () => {
    const mastraWithoutAgent = {
      ...mockMastra,
      getAgent: vi.fn().mockReturnValue(null),
    };

    await expect(
      pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mastraWithoutAgent as any,
        runtimeContext: mockRuntimeContext as any,
      })
    ).rejects.toThrow('PDF summarization agent not found');
  });

  it('should return correct metadata about the PDF', async () => {
    const result = await pdfFetcherTool.execute({
      context: { pdfUrl: 'https://example.com/test.pdf' },
      mastra: mockMastra as any,
      runtimeContext: mockRuntimeContext as any,
    });

    expect(result.fileSize).toBeGreaterThan(0);
    expect(result.characterCount).toBeGreaterThan(0);
    expect(result.pagesCount).toBeGreaterThan(0);
  });

  it('should handle network errors gracefully', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    await expect(
      pdfFetcherTool.execute({
        context: { pdfUrl: 'https://example.com/test.pdf' },
        mastra: mockMastra as any,
        runtimeContext: mockRuntimeContext as any,
      })
    ).rejects.toThrow('Failed to process PDF from URL');
  });

  it('should validate input schema', () => {
    const parseResult = pdfFetcherTool.inputSchema.safeParse({
      pdfUrl: 'https://example.com/test.pdf',
    });

    expect(parseResult.success).toBe(true);
  });

  it('should reject invalid input', () => {
    const parseResult = pdfFetcherTool.inputSchema.safeParse({
      invalidField: 'test',
    });

    expect(parseResult.success).toBe(false);
  });

  it('should validate output schema', () => {
    const parseResult = pdfFetcherTool.outputSchema.safeParse({
      summary: 'Test summary',
      fileSize: 1024,
      pagesCount: 5,
      characterCount: 500,
    });

    expect(parseResult.success).toBe(true);
  });
});
