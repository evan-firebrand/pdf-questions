# Testing Guidelines & Standards

Welcome to the PDF Questions Generator testing team! This document outlines our testing philosophy, standards, patterns, and best practices.

## Table of Contents

1. [Testing Philosophy](#testing-philosophy)
2. [Code Standards](#code-standards)
3. [Test Structure & Organization](#test-structure--organization)
4. [Naming Conventions](#naming-conventions)
5. [Testing Patterns](#testing-patterns)
6. [What to Test](#what-to-test)
7. [Mock Strategy](#mock-strategy)
8. [Assertion Guidelines](#assertion-guidelines)
9. [Common Anti-Patterns to Avoid](#common-anti-patterns-to-avoid)
10. [Code Review Checklist](#code-review-checklist)
11. [Getting Started](#getting-started)

---

## Testing Philosophy

### Our Core Principles

1. **Tests are Documentation**: Tests should clearly communicate what the code does and why
2. **Fast Feedback**: Tests should run quickly to enable rapid iteration
3. **Confidence Over Coverage**: We aim for meaningful tests, not 100% coverage for its own sake
4. **Test Behavior, Not Implementation**: Focus on what the code does, not how it does it
5. **Isolation**: Each test should be independent and not rely on other tests

### Testing Pyramid

We follow the testing pyramid approach:

```
        /\
       /  \      E2E Tests (Future)
      /----\
     /      \    Integration Tests (Tools, Workflows, Agents)
    /--------\
   /          \  Unit Tests (Utils, Pure Functions)
  /____________\
```

**Distribution Target:**
- 60% Unit Tests - Fast, isolated, test pure functions
- 35% Integration Tests - Test component interactions
- 5% E2E Tests - Test complete user flows (future)

---

## Code Standards

### TypeScript Style

```typescript
// ✅ GOOD: Clear imports, descriptive names
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { extractTextFromPDF } from '../../../src/mastra/lib/util';
import { SAMPLE_PDF_TEXT } from '../../fixtures/sample-data';
import { suppressConsole } from '../../helpers/test-utils';

// ✅ GOOD: Descriptive test suite name
describe('extractTextFromPDF', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;

  beforeEach(() => {
    consoleSpy = suppressConsole();
  });

  afterEach(() => {
    consoleSpy.restore();
    vi.clearAllMocks();
  });

  // ✅ GOOD: Descriptive test name in active voice
  it('should extract text from a valid PDF buffer', async () => {
    const pdfBuffer = Buffer.from('mock pdf content');

    const result = await extractTextFromPDF(pdfBuffer);

    expect(result).toHaveProperty('extractedText');
    expect(result.extractedText).toBeTruthy();
  });
});
```

```typescript
// ❌ BAD: Unclear names, missing cleanup
describe('test', () => {
  it('works', async () => { // Too vague
    const x = Buffer.from('test'); // Unclear variable name
    const y = await extractTextFromPDF(x);
    expect(y).toBeTruthy(); // Not specific enough
  });
  // Missing beforeEach/afterEach cleanup
});
```

### File Organization

Every test file should follow this structure:

```typescript
// 1. Imports
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { functionUnderTest } from '../../../src/path/to/module';
import { FIXTURES } from '../../fixtures/sample-data';
import { helpers } from '../../helpers/test-utils';

// 2. Mocks (if needed) - at top level
vi.mock('external-module', () => ({ ... }));

// 3. Test suite
describe('functionUnderTest', () => {
  // 4. Setup variables
  let variable: Type;

  // 5. beforeEach/afterEach hooks
  beforeEach(() => {
    // Setup
  });

  afterEach(() => {
    // Cleanup
  });

  // 6. Tests - organized by feature/scenario
  describe('happy path', () => {
    it('should handle valid input', () => { ... });
  });

  describe('error handling', () => {
    it('should throw error for invalid input', () => { ... });
  });
});
```

---

## Test Structure & Organization

### Directory Structure

```
tests/
├── unit/                       # Pure function tests, no external dependencies
│   └── lib/
│       └── util.test.ts
├── integration/                # Tests with mocked dependencies
│   ├── tools/                  # Tool integration tests
│   ├── agents/                 # Agent integration tests
│   └── workflows/              # Workflow integration tests
├── e2e/                        # End-to-end tests (future)
├── fixtures/                   # Test data, constants
│   └── sample-data.ts
├── mocks/                      # Reusable mock implementations
│   ├── openai.mock.ts
│   └── mastra.mock.ts
└── helpers/                    # Test utilities
    └── test-utils.ts
```

### When to Create a New Test File

**Unit Tests**: One test file per source file
- `src/mastra/lib/util.ts` → `tests/unit/lib/util.test.ts`

**Integration Tests**: One test file per component
- `src/mastra/tools/download-pdf-tool.ts` → `tests/integration/tools/download-pdf-tool.test.ts`

**Workflows**: One test file per workflow
- `src/mastra/workflows/xyz.ts` → `tests/integration/workflows/xyz.test.ts`

---

## Naming Conventions

### Test File Names

```
✅ GOOD:
- util.test.ts
- download-pdf-tool.test.ts
- generate-questions-from-text-tool.test.ts

❌ BAD:
- util.spec.ts (use .test.ts)
- test-util.ts (test prefix at end)
- downloadPdfTool.test.ts (use kebab-case)
```

### Test Suite Names

```typescript
// ✅ GOOD: Use the function/component name
describe('extractTextFromPDF', () => { ... });
describe('pdfFetcherTool', () => { ... });
describe('pdfToQuestionsWorkflow', () => { ... });

// ❌ BAD: Too vague or redundant
describe('PDF tests', () => { ... });
describe('test extractTextFromPDF', () => { ... });
```

### Test Names

**Format**: `should [expected behavior] [given context]`

```typescript
// ✅ GOOD: Clear, descriptive, behavior-focused
it('should extract text from a valid PDF buffer', () => { ... });
it('should throw error when PDF download fails', () => { ... });
it('should truncate text to 4000 characters when input is too large', () => { ... });
it('should call pdfSummarizationAgent with extracted text', () => { ... });

// ❌ BAD: Too vague or implementation-focused
it('works', () => { ... });
it('test extraction', () => { ... });
it('calls the function', () => { ... });
it('uses the parser library', () => { ... }); // Too implementation-focused
```

### Nested Describe Blocks

Use nested `describe` blocks to organize related tests:

```typescript
describe('generateQuestionsFromTextTool', () => {
  describe('happy path', () => {
    it('should successfully generate questions from text', () => { ... });
    it('should respect maxQuestions parameter', () => { ... });
  });

  describe('input validation', () => {
    it('should handle empty text input', () => { ... });
    it('should handle whitespace-only text', () => { ... });
  });

  describe('error handling', () => {
    it('should handle agent errors gracefully', () => { ... });
    it('should handle network timeouts', () => { ... });
  });

  describe('schema validation', () => {
    it('should validate input schema', () => { ... });
    it('should validate output schema', () => { ... });
  });
});
```

---

## Testing Patterns

### Pattern 1: AAA (Arrange-Act-Assert)

**Always** structure tests with clear Arrange, Act, Assert sections:

```typescript
it('should generate questions from summary', async () => {
  // ARRANGE: Set up test data and mocks
  const mockSummary = 'Sample PDF summary about machine learning';
  const mockMastra = createMockMastra();

  // ACT: Execute the code under test
  const result = await generateQuestionsFromTextTool.execute({
    context: { extractedText: mockSummary },
    mastra: mockMastra as any,
    runtimeContext: createMockRuntimeContext() as any,
  });

  // ASSERT: Verify expected outcomes
  expect(result.success).toBe(true);
  expect(result.questions).toBeInstanceOf(Array);
  expect(result.questions.length).toBeGreaterThan(0);
});
```

Use blank lines to separate the three sections for clarity.

### Pattern 2: beforeEach/afterEach for Setup/Cleanup

```typescript
describe('pdfFetcherTool', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;
  let mockMastra: ReturnType<typeof createMockMastra>;
  const originalFetch = global.fetch;

  beforeEach(() => {
    // Setup runs before EACH test
    consoleSpy = suppressConsole();
    mockMastra = createMockMastra();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, ... });
  });

  afterEach(() => {
    // Cleanup runs after EACH test
    consoleSpy.restore();
    global.fetch = originalFetch;
    vi.clearAllMocks();
  });

  it('test 1', () => { /* Clean slate */ });
  it('test 2', () => { /* Clean slate */ });
});
```

**NEVER** use `beforeAll` or `afterAll` - tests should not share state.

### Pattern 3: Factory Functions for Test Data

```typescript
// ✅ GOOD: Reusable factory in helpers or fixtures
export const createMockPDFParserData = (text: string, pageCount: number = 1) => ({
  Pages: Array.from({ length: pageCount }, () => ({
    Texts: text.split(' ').map(word => ({
      R: [{ T: encodeURIComponent(word) }],
    })),
  })),
});

// Usage in tests
const mockData = createMockPDFParserData('Test content', 3);

// ❌ BAD: Duplicating complex objects in every test
const mockData = { Pages: [{ Texts: [{ R: [{ T: 'Test' }] }] }] };
```

### Pattern 4: Mock Setup Pattern

```typescript
// ✅ GOOD: Centralized mock setup
beforeEach(() => {
  mockMastra = createMockMastra();

  const mockAgent = mockMastra.getAgent('textQuestionAgent');
  if (mockAgent) {
    mockAgent.stream = vi.fn().mockResolvedValue({
      textStream: generateAsyncIterable('Questions...'),
    });
  }
});

// Override for specific tests
it('should handle agent errors', async () => {
  const mockAgent = mockMastra.getAgent('textQuestionAgent');
  mockAgent.stream = vi.fn().mockRejectedValue(new Error('API Error'));

  // Test error handling
});
```

### Pattern 5: Testing Async Code

```typescript
// ✅ GOOD: Always use async/await
it('should download PDF', async () => {
  const result = await pdfFetcherTool.execute({ ... });
  expect(result).toBeDefined();
});

// ✅ GOOD: Testing rejections
it('should throw error for invalid PDF', async () => {
  await expect(
    pdfFetcherTool.execute({ context: { pdfUrl: 'invalid' } })
  ).rejects.toThrow('Failed to download PDF');
});

// ❌ BAD: Missing await (test will pass incorrectly)
it('should download PDF', () => {
  const result = pdfFetcherTool.execute({ ... }); // Returns Promise!
  expect(result).toBeDefined(); // Wrong!
});
```

### Pattern 6: Testing Tool Schemas

**Every tool test should validate its schemas:**

```typescript
describe('pdfFetcherTool', () => {
  it('should have correct tool metadata', () => {
    expect(pdfFetcherTool.id).toBe('download-pdf-tool');
    expect(pdfFetcherTool.description).toBeTruthy();
    expect(pdfFetcherTool.inputSchema).toBeDefined();
    expect(pdfFetcherTool.outputSchema).toBeDefined();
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
      summary: 'Test',
      fileSize: 1024,
      pagesCount: 5,
      characterCount: 500,
    });

    expect(parseResult.success).toBe(true);
  });
});
```

---

## What to Test

### ✅ DO Test

1. **Happy Paths**: Valid inputs produce expected outputs
2. **Edge Cases**: Empty strings, null, undefined, boundary values
3. **Error Handling**: Invalid inputs throw correct errors
4. **Schema Validation**: Input/output schemas are correct
5. **Integration Points**: Functions call dependencies correctly
6. **Business Logic**: Core functionality behaves as expected
7. **Data Transformations**: Input is transformed correctly to output

### ❌ DON'T Test

1. **Third-Party Libraries**: Don't test pdf2json, Vitest itself
2. **Implementation Details**: Private methods, internal structure
3. **Framework Code**: Don't test Mastra's core functionality
4. **Simple Getters/Setters**: No logic to test
5. **Trivial Code**: Direct pass-throughs, simple assignments

### Test Coverage Priorities

**Priority 1 (Must Have):**
- PDF text extraction (util.ts)
- Tool execution logic
- Workflow orchestration
- Error handling

**Priority 2 (Should Have):**
- Input validation
- Schema validation
- Agent interactions
- Data transformations

**Priority 3 (Nice to Have):**
- Edge cases
- Performance tests
- Integration with real APIs (optional)

---

## Mock Strategy

### When to Mock

1. **External APIs**: OpenAI, network requests
2. **File System**: File reads/writes
3. **Databases**: LibSQLStore
4. **Slow Operations**: Heavy computations
5. **Non-Deterministic**: Random, dates, timers

### When NOT to Mock

1. **Pure Functions**: No side effects, fast execution
2. **Simple Utilities**: String manipulation, math
3. **Test Fixtures**: Use real test data
4. **Business Logic**: Test actual implementation

### Mock Patterns

#### External APIs (OpenAI)

```typescript
// Use centralized mocks
import { createMockAgent } from '../../mocks/openai.mock';

const mockAgent = createMockAgent('agentName', 'Expected response');
```

#### Global Functions (fetch)

```typescript
const originalFetch = global.fetch;

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    arrayBuffer: async () => buffer,
  });
});

afterEach(() => {
  global.fetch = originalFetch;
});
```

#### Modules (pdf2json)

```typescript
// At top of file
vi.mock('pdf2json', () => ({
  default: vi.fn().mockImplementation(function (this: any) {
    // Mock implementation
  }),
}));
```

### Mock Best Practices

1. **Centralize Common Mocks**: Put reusable mocks in `tests/mocks/`
2. **Reset Between Tests**: Always `vi.clearAllMocks()` in `afterEach`
3. **Override When Needed**: Set up default behavior in `beforeEach`, override for specific tests
4. **Verify Calls**: Use `expect(mock).toHaveBeenCalledWith(...)` to verify interactions
5. **Keep Mocks Simple**: Mock only what you need

---

## Assertion Guidelines

### Be Specific

```typescript
// ✅ GOOD: Specific assertions
expect(result.success).toBe(true);
expect(result.questions).toHaveLength(8);
expect(result.questions[0]).toBe('What is machine learning?');

// ❌ BAD: Too vague
expect(result).toBeTruthy();
expect(result.questions).toBeDefined();
```

### Use the Right Matcher

```typescript
// Equality
expect(value).toBe(expected);           // Object.is equality
expect(value).toEqual(expected);        // Deep equality
expect(value).toStrictEqual(expected);  // Strict deep equality

// Truthiness
expect(value).toBeTruthy();
expect(value).toBeFalsy();
expect(value).toBeDefined();
expect(value).toBeUndefined();
expect(value).toBeNull();

// Numbers
expect(number).toBeGreaterThan(5);
expect(number).toBeLessThan(10);
expect(number).toBeCloseTo(3.14, 2);

// Strings
expect(string).toContain('substring');
expect(string).toMatch(/regex/);

// Arrays
expect(array).toHaveLength(3);
expect(array).toContain(item);
expect(array).toEqual(expect.arrayContaining([1, 2]));

// Objects
expect(object).toHaveProperty('key');
expect(object).toHaveProperty('key', 'value');
expect(object).toMatchObject({ key: 'value' });

// Functions
expect(fn).toHaveBeenCalled();
expect(fn).toHaveBeenCalledTimes(2);
expect(fn).toHaveBeenCalledWith(arg1, arg2);

// Errors
expect(() => fn()).toThrow();
expect(() => fn()).toThrow(Error);
expect(() => fn()).toThrow('error message');
await expect(asyncFn()).rejects.toThrow('error');
```

### Multiple Assertions

```typescript
// ✅ GOOD: Related assertions in one test
it('should return complete metadata', () => {
  const result = getTool().execute({ ... });

  expect(result.fileSize).toBeGreaterThan(0);
  expect(result.pagesCount).toBeGreaterThan(0);
  expect(result.characterCount).toBeGreaterThan(0);
});

// ❌ BAD: Unrelated assertions
it('should work', () => {
  expect(result.fileSize).toBeGreaterThan(0);
  expect(otherFunction()).toBe(true); // Unrelated!
});
```

---

## Common Anti-Patterns to Avoid

### ❌ Anti-Pattern 1: Test Interdependence

```typescript
// ❌ BAD: Tests depend on execution order
let sharedState;

it('test 1', () => {
  sharedState = { value: 42 };
});

it('test 2', () => {
  expect(sharedState.value).toBe(42); // Depends on test 1!
});

// ✅ GOOD: Independent tests
beforeEach(() => {
  sharedState = { value: 42 };
});

it('test 1', () => { /* Uses sharedState */ });
it('test 2', () => { /* Uses sharedState */ });
```

### ❌ Anti-Pattern 2: Testing Implementation Details

```typescript
// ❌ BAD: Testing internal implementation
it('should use pdf2json library', () => {
  expect(internalParser).toBe(PDFParser); // Internal detail
});

// ✅ GOOD: Testing behavior
it('should extract text from PDF', () => {
  const result = extractTextFromPDF(buffer);
  expect(result.extractedText).toBeTruthy();
});
```

### ❌ Anti-Pattern 3: Overly Complex Tests

```typescript
// ❌ BAD: Too much logic in test
it('complex test', async () => {
  let result;
  if (condition) {
    result = await fn1();
  } else {
    result = await fn2();
  }
  for (let i = 0; i < result.length; i++) {
    // Complex assertions
  }
});

// ✅ GOOD: Simple, focused tests
it('should handle case 1', async () => {
  const result = await fn1();
  expect(result).toEqual(expected);
});

it('should handle case 2', async () => {
  const result = await fn2();
  expect(result).toEqual(expected);
});
```

### ❌ Anti-Pattern 4: Missing Cleanup

```typescript
// ❌ BAD: No cleanup, state leaks
beforeEach(() => {
  consoleSpy = vi.spyOn(console, 'log');
});
// Tests run, console.log is still mocked in other tests!

// ✅ GOOD: Proper cleanup
beforeEach(() => {
  consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  consoleSpy.mockRestore();
  vi.clearAllMocks();
});
```

### ❌ Anti-Pattern 5: Brittle Tests

```typescript
// ❌ BAD: Test breaks on any change
it('should return exact output', () => {
  const result = generateQuestions(text);
  expect(result.questions).toEqual([
    'What is machine learning?',
    'How does it work?',
    // ... 20 more exact strings
  ]);
});

// ✅ GOOD: Test behavior, not exact output
it('should return array of questions', () => {
  const result = generateQuestions(text);
  expect(result.questions).toBeInstanceOf(Array);
  expect(result.questions.length).toBeGreaterThan(0);
  result.questions.forEach(q => {
    expect(typeof q).toBe('string');
    expect(q.length).toBeGreaterThan(5);
  });
});
```

---

## Code Review Checklist

### For Test Authors

Before submitting a PR, ensure:

- [ ] All tests pass locally (`npm test`)
- [ ] Tests follow AAA pattern (Arrange-Act-Assert)
- [ ] Test names are descriptive (`should [behavior] [context]`)
- [ ] No test interdependencies
- [ ] Proper `beforeEach`/`afterEach` cleanup
- [ ] Mocks are reset between tests
- [ ] No console output during tests (use `suppressConsole()`)
- [ ] Async tests use `async/await`
- [ ] Error tests use `rejects.toThrow()`
- [ ] Specific assertions (avoid vague `toBeTruthy()`)
- [ ] Schema validation tests for tools
- [ ] No commented-out code
- [ ] No `it.only` or `describe.only` (catches accidental skip)

### For Reviewers

Check for:

- [ ] Tests are testing behavior, not implementation
- [ ] Test names clearly describe what's being tested
- [ ] Proper use of mocks (not over-mocking)
- [ ] Edge cases are covered
- [ ] Error handling is tested
- [ ] Tests are independent and isolated
- [ ] No hard-coded timeouts (use config)
- [ ] No magic numbers (use named constants)
- [ ] Consistent with existing test patterns
- [ ] Documentation is updated if needed

---

## Getting Started

### Your First Day

1. **Clone and Setup**
   ```bash
   git clone <repo-url>
   cd pdf-questions
   pnpm install
   ```

2. **Run Tests**
   ```bash
   npm test              # Run all tests
   npm run test:watch    # Watch mode
   npm run test:ui       # Interactive UI
   ```

3. **Read Existing Tests**
   - Start with `tests/unit/lib/util.test.ts` (simple unit test)
   - Then `tests/integration/tools/download-pdf-tool.test.ts` (integration)
   - Finally `tests/integration/workflows/` (full workflow)

4. **Study the Patterns**
   - Look at how mocks are set up
   - Notice the AAA structure
   - See how beforeEach/afterEach are used

### Your First Test

**Task**: Add a test for a new feature

1. **Find the right place**
   - Unit test? → `tests/unit/`
   - Integration test? → `tests/integration/`

2. **Copy a similar test file as template**

3. **Follow the patterns**
   - Use AAA structure
   - Add proper cleanup
   - Write descriptive names

4. **Get feedback**
   - Run tests locally
   - Create PR
   - Address review comments

### Getting Help

- **Tests README**: `tests/README.md` - How to run tests
- **This Document**: `TESTING_GUIDELINES.md` - Standards and patterns
- **Example Tests**: Look at existing test files
- **Team Chat**: Ask questions in #testing channel
- **Pair Programming**: Schedule time with team members

---

## Quick Reference

### Test Template

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { functionUnderTest } from '../../../src/path/to/module';
import { SAMPLE_DATA } from '../../fixtures/sample-data';
import { suppressConsole, createMock } from '../../helpers/test-utils';

describe('functionUnderTest', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;
  let mockDependency: MockType;

  beforeEach(() => {
    consoleSpy = suppressConsole();
    mockDependency = createMock();
  });

  afterEach(() => {
    consoleSpy.restore();
    vi.clearAllMocks();
  });

  it('should [expected behavior]', async () => {
    // Arrange
    const input = SAMPLE_DATA;

    // Act
    const result = await functionUnderTest(input);

    // Assert
    expect(result).toBeDefined();
    expect(result.property).toBe(expectedValue);
  });
});
```

### Common Commands

```bash
# Run tests
npm test                      # All tests
npm run test:watch            # Watch mode
npm run test:ui               # Interactive UI
npm run test:coverage         # Coverage report
npm run test:unit             # Unit tests only
npm run test:integration      # Integration tests only

# Run specific file
npx vitest run tests/unit/lib/util.test.ts

# Debug
npx vitest run --reporter=verbose
```

### Key Reminders

1. ✅ Test behavior, not implementation
2. ✅ Keep tests simple and focused
3. ✅ Use descriptive names
4. ✅ Clean up after each test
5. ✅ Be specific with assertions
6. ✅ Mock external dependencies
7. ✅ Test error cases
8. ✅ Validate schemas for tools
9. ✅ Use AAA pattern
10. ✅ Write tests that document the code

---

**Welcome to the team! Happy testing! 🧪✨**
