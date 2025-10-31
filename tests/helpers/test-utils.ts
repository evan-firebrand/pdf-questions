import { vi } from 'vitest';

/**
 * Test utility functions
 */

/**
 * Creates a spy on console methods to suppress output during tests
 */
export const suppressConsole = () => {
  const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  return {
    restore: () => {
      consoleLog.mockRestore();
      consoleError.mockRestore();
      consoleWarn.mockRestore();
    },
  };
};

/**
 * Wait for async operations to complete
 */
export const waitFor = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Create a mock PDF buffer with sample content
 */
export const createMockPDFBuffer = (content: string): Buffer => {
  // Simple mock PDF structure (not a real PDF, just for testing)
  return Buffer.from(content);
};

/**
 * Mock PDF parser data structure
 */
export const createMockPDFParserData = (text: string, pageCount: number = 1) => ({
  Pages: Array.from({ length: pageCount }, () => ({
    Texts: text.split(' ').map(word => ({
      R: [
        {
          T: encodeURIComponent(word),
        },
      ],
    })),
  })),
});
