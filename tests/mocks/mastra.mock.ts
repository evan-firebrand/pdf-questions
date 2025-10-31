import { vi } from 'vitest';
import { mockPdfSummarizationAgent, mockTextQuestionAgent } from './openai.mock';

/**
 * Mock Mastra instance for testing
 */

export const createMockMastra = () => {
  const agents = new Map();
  agents.set('pdfSummarizationAgent', mockPdfSummarizationAgent);
  agents.set('textQuestionAgent', mockTextQuestionAgent);

  return {
    getAgent: vi.fn((name: string) => agents.get(name)),
    getWorkflow: vi.fn(),
    agents,
    workflows: {},
    storage: {
      get: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
    },
    logger: {
      info: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
    },
  };
};

/**
 * Create a mock RuntimeContext
 */
export const createMockRuntimeContext = () => ({
  runId: 'test-run-id',
  threadId: 'test-thread-id',
  agentId: 'test-agent-id',
  toolId: 'test-tool-id',
  workflowId: 'test-workflow-id',
  stepId: 'test-step-id',
});

/**
 * Mock fetch for PDF downloads
 */
export const mockFetch = (responseData: Buffer | string, ok = true) => {
  return vi.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 404,
    statusText: ok ? 'OK' : 'Not Found',
    arrayBuffer: async () => {
      if (Buffer.isBuffer(responseData)) {
        return responseData.buffer;
      }
      return Buffer.from(responseData).buffer;
    },
  });
};
