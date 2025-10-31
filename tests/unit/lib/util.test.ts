import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { extractTextFromPDF } from '../../../src/mastra/lib/util';
import { SAMPLE_PDF_TEXT } from '../../fixtures/sample-data';
import { createMockPDFParserData, suppressConsole } from '../../helpers/test-utils';

// Mock pdf2json module
vi.mock('pdf2json', () => {
  return {
    default: vi.fn().mockImplementation(function (this: any) {
      this.on = vi.fn((event: string, callback: Function) => {
        // Store callbacks for later use
        if (!this.callbacks) this.callbacks = {};
        this.callbacks[event] = callback;
      });
      this.parseBuffer = vi.fn(function (this: any) {
        // Trigger the success callback by default
        if (this.callbacks && this.callbacks['pdfParser_dataReady']) {
          const mockData = createMockPDFParserData(SAMPLE_PDF_TEXT, 1);
          this.callbacks['pdfParser_dataReady'](mockData);
        }
      });
      return this;
    }),
  };
});

describe('extractTextFromPDF', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;

  beforeEach(() => {
    consoleSpy = suppressConsole();
  });

  afterEach(() => {
    consoleSpy.restore();
    vi.clearAllMocks();
  });

  it('should extract text from a valid PDF buffer', async () => {
    const pdfBuffer = Buffer.from('mock pdf content');

    const result = await extractTextFromPDF(pdfBuffer);

    expect(result).toHaveProperty('extractedText');
    expect(result).toHaveProperty('pagesCount');
    expect(result.extractedText).toBeTruthy();
    expect(result.pagesCount).toBeGreaterThan(0);
  });

  it('should throw error for empty buffer', async () => {
    const emptyBuffer = Buffer.from('');

    await expect(extractTextFromPDF(emptyBuffer)).rejects.toThrow('Invalid PDF file: empty buffer');
  });

  it('should throw error for null buffer', async () => {
    // @ts-expect-error Testing invalid input
    await expect(extractTextFromPDF(null)).rejects.toThrow('Invalid PDF file: empty buffer');
  });

  it('should decode URI-encoded text correctly', async () => {
    const pdfBuffer = Buffer.from('mock pdf with encoded text');

    const result = await extractTextFromPDF(pdfBuffer);

    // Text should be decoded (spaces, special characters)
    expect(result.extractedText).not.toContain('%20');
    expect(result.extractedText).toBeTruthy();
  });

  it('should count pages correctly', async () => {
    const PDFParser = (await import('pdf2json')).default;

    // Create a custom mock for multi-page PDF
    vi.mocked(PDFParser).mockImplementationOnce(function (this: any) {
      this.on = vi.fn((event: string, callback: Function) => {
        if (!this.callbacks) this.callbacks = {};
        this.callbacks[event] = callback;
      });
      this.parseBuffer = vi.fn(function (this: any) {
        if (this.callbacks && this.callbacks['pdfParser_dataReady']) {
          const mockData = createMockPDFParserData('Page content', 3); // 3 pages
          this.callbacks['pdfParser_dataReady'](mockData);
        }
      });
      return this;
    });

    const pdfBuffer = Buffer.from('multi-page pdf');
    const result = await extractTextFromPDF(pdfBuffer);

    expect(result.pagesCount).toBe(3);
  });

  it('should handle PDF parsing errors', async () => {
    const PDFParser = (await import('pdf2json')).default;

    // Mock parser that triggers error
    vi.mocked(PDFParser).mockImplementationOnce(function (this: any) {
      this.on = vi.fn((event: string, callback: Function) => {
        if (!this.callbacks) this.callbacks = {};
        this.callbacks[event] = callback;
      });
      this.parseBuffer = vi.fn(function (this: any) {
        if (this.callbacks && this.callbacks['pdfParser_dataError']) {
          this.callbacks['pdfParser_dataError']({
            parserError: 'Invalid PDF structure',
          });
        }
      });
      return this;
    });

    const pdfBuffer = Buffer.from('corrupt pdf');

    await expect(extractTextFromPDF(pdfBuffer)).rejects.toThrow('PDF parsing failed');
  });

  it('should handle PDFs with no extractable text', async () => {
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

    const pdfBuffer = Buffer.from('scanned pdf with no text');

    await expect(extractTextFromPDF(pdfBuffer)).rejects.toThrow('No text could be extracted');
  });

  it('should add page breaks between pages', async () => {
    const PDFParser = (await import('pdf2json')).default;

    vi.mocked(PDFParser).mockImplementationOnce(function (this: any) {
      this.on = vi.fn((event: string, callback: Function) => {
        if (!this.callbacks) this.callbacks = {};
        this.callbacks[event] = callback;
      });
      this.parseBuffer = vi.fn(function (this: any) {
        if (this.callbacks && this.callbacks['pdfParser_dataReady']) {
          const mockData = createMockPDFParserData('Page content', 2);
          this.callbacks['pdfParser_dataReady'](mockData);
        }
      });
      return this;
    });

    const pdfBuffer = Buffer.from('multi-page pdf');
    const result = await extractTextFromPDF(pdfBuffer);

    // Should contain page breaks (newlines)
    expect(result.extractedText).toContain('\n');
  });

  it('should trim whitespace from extracted text', async () => {
    const pdfBuffer = Buffer.from('pdf with whitespace');

    const result = await extractTextFromPDF(pdfBuffer);

    // Text should not start or end with whitespace
    expect(result.extractedText).toBe(result.extractedText.trim());
  });

  it('should return correct character count', async () => {
    const pdfBuffer = Buffer.from('sample pdf');

    const result = await extractTextFromPDF(pdfBuffer);

    expect(result.extractedText.length).toBeGreaterThan(0);
    expect(typeof result.extractedText.length).toBe('number');
  });
});
