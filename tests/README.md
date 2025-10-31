# Test Suite Documentation

## Overview

This test suite provides comprehensive testing coverage for the PDF to Questions Generator application. It uses **Vitest** as the testing framework, chosen for its speed, modern TypeScript support, and excellent ESM compatibility.

## Test Structure

```
tests/
├── unit/                    # Unit tests for isolated components
│   └── lib/
│       └── util.test.ts    # Tests for PDF text extraction
├── integration/            # Integration tests for component interactions
│   ├── tools/
│   │   ├── download-pdf-tool.test.ts
│   │   └── generate-questions-from-text-tool.test.ts
│   ├── agents/             # (Future: Agent integration tests)
│   └── workflows/
│       └── generate-questions-from-pdf-workflow.test.ts
├── fixtures/               # Sample data and test constants
│   └── sample-data.ts
├── mocks/                  # Mock implementations
│   ├── openai.mock.ts     # Mock OpenAI API responses
│   └── mastra.mock.ts     # Mock Mastra instance
└── helpers/                # Test utilities
    └── test-utils.ts
```

## Running Tests

### All Tests
```bash
npm test                    # Run all tests once
```

### Watch Mode
```bash
npm run test:watch          # Run tests in watch mode (auto-rerun on changes)
```

### Interactive UI
```bash
npm run test:ui             # Open Vitest UI in browser
```

### Coverage Report
```bash
npm run test:coverage       # Generate coverage report
```

### Specific Test Suites
```bash
npm run test:unit           # Run only unit tests
npm run test:integration    # Run only integration tests
```

### Single Test File
```bash
npx vitest run tests/unit/lib/util.test.ts
```

## Test Coverage

### Unit Tests

#### `util.test.ts` - PDF Text Extraction
- ✅ Extracts text from valid PDF buffers
- ✅ Throws error for empty/null buffers
- ✅ Decodes URI-encoded text correctly
- ✅ Counts pages accurately
- ✅ Handles PDF parsing errors gracefully
- ✅ Handles PDFs with no extractable text
- ✅ Adds page breaks between pages
- ✅ Trims whitespace from extracted text

### Integration Tests

#### `download-pdf-tool.test.ts` - PDF Fetcher Tool
- ✅ Has correct tool metadata (id, description, schemas)
- ✅ Successfully downloads and processes PDFs
- ✅ Calls fetch with correct URL
- ✅ Calls pdfSummarizationAgent with extracted text
- ✅ Handles download failures (404, network errors)
- ✅ Handles PDFs with no extractable text
- ✅ Handles missing summarization agent
- ✅ Returns correct metadata (file size, pages, character count)
- ✅ Validates input/output schemas

#### `generate-questions-from-text-tool.test.ts` - Question Generator Tool
- ✅ Has correct tool metadata
- ✅ Successfully generates questions from text
- ✅ Calls textQuestionAgent with correct parameters
- ✅ Respects maxQuestions parameter (default: 10)
- ✅ Handles empty/whitespace-only text
- ✅ Truncates large text to 4000 characters
- ✅ Handles missing agent gracefully
- ✅ Parses numbered questions correctly
- ✅ Filters out very short strings
- ✅ Handles agent errors gracefully
- ✅ Validates input/output schemas

#### `generate-questions-from-pdf-workflow.test.ts` - Complete Workflow
- ✅ Has correct workflow metadata
- ✅ Validates input/output schemas
- ✅ **Step 1**: Downloads PDF from URL
- ✅ **Step 1**: Extracts text from PDF
- ✅ **Step 1**: Generates AI summary
- ✅ **Step 1**: Returns metadata about PDF
- ✅ **Step 2**: Generates questions from summary
- ✅ **Step 2**: Uses summary from Step 1
- ✅ **Step 2**: Returns array of questions
- ✅ **Full Integration**: Completes end-to-end workflow
- ✅ **Full Integration**: Passes data correctly between steps
- ✅ **Full Integration**: Produces final output with questions array

## Test Fixtures

### Sample Data (`fixtures/sample-data.ts`)
- `SAMPLE_PDF_TEXT` - Mock PDF content about machine learning
- `SAMPLE_PDF_SUMMARY` - AI-generated summary
- `SAMPLE_QUESTIONS` - Array of sample questions
- `SAMPLE_PDF_METADATA` - File size, page count, character count
- `SAMPLE_PDF_BUFFER` - Mock PDF buffer
- `SAMPLE_WORKFLOW_INPUT` - Example workflow input
- `SAMPLE_WORKFLOW_OUTPUT` - Example workflow output

### Mocks

#### OpenAI Mock (`mocks/openai.mock.ts`)
- `mockOpenAIGenerate` - Mock generate response
- `mockOpenAIStream` - Mock streaming response
- `createMockAgent` - Factory for creating mock agents
- `mockPdfSummarizationAgent` - Mock PDF summarization agent
- `mockTextQuestionAgent` - Mock question generation agent

#### Mastra Mock (`mocks/mastra.mock.ts`)
- `createMockMastra` - Factory for mock Mastra instance
- `createMockRuntimeContext` - Factory for mock runtime context
- `mockFetch` - Mock fetch for PDF downloads

### Test Utilities (`helpers/test-utils.ts`)
- `suppressConsole()` - Suppress console output during tests
- `waitFor(ms)` - Wait for async operations
- `createMockPDFBuffer(content)` - Create mock PDF buffer
- `createMockPDFParserData(text, pageCount)` - Create mock PDF parser data

## Writing New Tests

### Example Unit Test
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { yourFunction } from '../src/your-module';

describe('yourFunction', () => {
  beforeEach(() => {
    // Setup before each test
  });

  afterEach(() => {
    // Cleanup after each test
  });

  it('should do something', () => {
    const result = yourFunction('input');
    expect(result).toBe('expected');
  });
});
```

### Example Integration Test with Mocks
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockMastra } from '../mocks/mastra.mock';
import { yourTool } from '../src/tools/your-tool';

describe('yourTool', () => {
  let mockMastra: ReturnType<typeof createMockMastra>;

  beforeEach(() => {
    mockMastra = createMockMastra();
  });

  it('should call the agent', async () => {
    await yourTool.execute({
      context: { input: 'test' },
      mastra: mockMastra as any,
      runtimeContext: {} as any,
    });

    expect(mockMastra.getAgent).toHaveBeenCalledWith('agentName');
  });
});
```

## Best Practices

### 1. Test Organization
- **Unit tests** test individual functions in isolation
- **Integration tests** test component interactions
- Group related tests with `describe` blocks
- Use descriptive test names with `it('should...')`

### 2. Mocking Strategy
- Mock external dependencies (OpenAI API, fetch)
- Use the provided mock factories for consistency
- Mock only what's necessary - don't over-mock

### 3. Assertions
- Use specific assertions (`toBe`, `toEqual`, `toContain`)
- Test both happy paths and error cases
- Verify function calls with `toHaveBeenCalled`
- Validate schemas with Zod `.safeParse()`

### 4. Async Testing
- Always use `async/await` for async tests
- Use `expect(...).rejects.toThrow()` for error testing
- Handle promises properly to avoid silent failures

### 5. Test Independence
- Each test should be independent
- Use `beforeEach`/`afterEach` for setup/cleanup
- Clear mocks with `vi.clearAllMocks()` after each test
- Don't rely on test execution order

### 6. Console Management
- Use `suppressConsole()` to avoid cluttering test output
- Always restore console in `afterEach`

## Continuous Integration

Tests should be run in CI/CD pipelines:

```yaml
# Example GitHub Actions workflow
- name: Run tests
  run: npm test

- name: Generate coverage
  run: npm run test:coverage
```

## Coverage Goals

Target coverage metrics:
- **Overall**: >80%
- **Critical paths** (PDF extraction, question generation): >90%
- **Error handling**: 100%

View coverage report:
```bash
npm run test:coverage
open coverage/index.html  # Opens coverage report in browser
```

## Debugging Tests

### Run single test with logs
```bash
npx vitest run tests/unit/lib/util.test.ts --reporter=verbose
```

### Use VS Code debugger
1. Set breakpoint in test file
2. Run "Debug: JavaScript Debug Terminal" in VS Code
3. Run `npx vitest run [test-file]`

### Vitest UI for interactive debugging
```bash
npm run test:ui
```

## Common Issues

### Mock not working
- Ensure mock is defined before import
- Use `vi.mock()` at the top of the file
- Clear mocks between tests with `vi.clearAllMocks()`

### Async test timeout
- Increase timeout in `vitest.config.ts` (default: 30s)
- Check for unhandled promises
- Ensure async operations complete

### TypeScript errors
- Install `@types/node` for Node.js types
- Check `tsconfig.json` includes test files
- Use `as any` sparingly for type assertions

## Future Enhancements

- [ ] Add E2E tests with real PDF files (optional)
- [ ] Add performance benchmarks
- [ ] Add visual regression tests for generated questions
- [ ] Add tests for agent memory persistence
- [ ] Add tests for error recovery scenarios
- [ ] Add mutation testing with Stryker

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Vitest API Reference](https://vitest.dev/api/)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [Mastra Testing Guide](https://mastra.ai/docs/testing)
