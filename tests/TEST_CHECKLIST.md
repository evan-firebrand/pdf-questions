# Test Writing Checklist

Quick reference for writing tests. Keep this open while coding!

## Before You Start

- [ ] Read [TESTING_GUIDELINES.md](../TESTING_GUIDELINES.md)
- [ ] Understand what you're testing (read the source code)
- [ ] Check if similar tests exist (use them as templates)
- [ ] Know whether this is unit or integration test

---

## File Setup

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { functionUnderTest } from '../../../src/path/to/module';
import { SAMPLE_DATA } from '../../fixtures/sample-data';
import { suppressConsole } from '../../helpers/test-utils';

// Mocks at top level (if needed)
vi.mock('external-module', () => ({ ... }));

describe('functionUnderTest', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;

  beforeEach(() => {
    consoleSpy = suppressConsole();
    // Setup mocks
  });

  afterEach(() => {
    consoleSpy.restore();
    vi.clearAllMocks();
  });

  it('should [expected behavior]', async () => {
    // Test code
  });
});
```

---

## Each Test Must Have

- [ ] **Descriptive name**: `it('should [behavior] [context]', () => { ... })`
- [ ] **AAA structure**: Arrange → Act → Assert with blank lines
- [ ] **Specific assertions**: Not just `toBeTruthy()`
- [ ] **Proper async handling**: Use `async/await`
- [ ] **Independent**: Doesn't rely on other tests

---

## Test Structure (AAA Pattern)

```typescript
it('should do something', async () => {
  // ARRANGE: Set up test data
  const input = 'test data';
  const mockDep = createMock();

  // ACT: Execute the function
  const result = await functionUnderTest(input, mockDep);

  // ASSERT: Verify the results
  expect(result).toBe(expected);
});
```

---

## Naming Tests

### ✅ Good Names
```typescript
it('should extract text from a valid PDF buffer', () => { ... });
it('should throw error when PDF download fails', () => { ... });
it('should truncate text when exceeding 4000 characters', () => { ... });
it('should call agent with correct parameters', () => { ... });
```

### ❌ Bad Names
```typescript
it('works', () => { ... });
it('test extraction', () => { ... });
it('should test the function', () => { ... });
```

---

## Setup & Cleanup

```typescript
describe('myTest', () => {
  let consoleSpy: ReturnType<typeof suppressConsole>;
  let mockMastra: ReturnType<typeof createMockMastra>;
  const originalFetch = global.fetch;

  beforeEach(() => {
    // Runs BEFORE each test
    consoleSpy = suppressConsole();
    mockMastra = createMockMastra();
    global.fetch = vi.fn().mockResolvedValue({ ... });
  });

  afterEach(() => {
    // Runs AFTER each test
    consoleSpy.restore();
    global.fetch = originalFetch;
    vi.clearAllMocks();
  });
});
```

**Never use `beforeAll` or `afterAll` - tests must be independent!**

---

## Testing Async Code

```typescript
// ✅ GOOD
it('should fetch data', async () => {
  const result = await fetchData();
  expect(result).toBeDefined();
});

// ✅ GOOD - Testing rejections
it('should handle errors', async () => {
  await expect(
    fetchData('invalid')
  ).rejects.toThrow('Error message');
});

// ❌ BAD - Missing await
it('should fetch data', () => {
  const result = fetchData(); // Returns Promise!
  expect(result).toBeDefined(); // Wrong!
});
```

---

## Assertions Cheatsheet

```typescript
// Equality
expect(value).toBe(5);                  // Exact match (Object.is)
expect(obj).toEqual({ a: 1 });          // Deep equality
expect(obj).toStrictEqual({ a: 1 });    // Strict deep

// Truthiness
expect(value).toBeTruthy();
expect(value).toBeFalsy();
expect(value).toBeDefined();
expect(value).toBeNull();
expect(value).toBeUndefined();

// Numbers
expect(num).toBeGreaterThan(5);
expect(num).toBeLessThan(10);
expect(num).toBeCloseTo(3.14, 2);

// Strings
expect(str).toContain('substring');
expect(str).toMatch(/regex/);
expect(str).toHaveLength(10);

// Arrays
expect(arr).toHaveLength(3);
expect(arr).toContain('item');
expect(arr).toBeInstanceOf(Array);

// Objects
expect(obj).toHaveProperty('key');
expect(obj).toHaveProperty('key', 'value');
expect(obj).toMatchObject({ key: 'val' });

// Functions/Mocks
expect(fn).toHaveBeenCalled();
expect(fn).toHaveBeenCalledTimes(2);
expect(fn).toHaveBeenCalledWith(arg1, arg2);

// Errors
expect(() => fn()).toThrow();
expect(() => fn()).toThrow('message');
await expect(asyncFn()).rejects.toThrow();
```

---

## Mocking Patterns

### External API (OpenAI)
```typescript
const mockAgent = mockMastra.getAgent('agentName');
mockAgent.stream = vi.fn().mockResolvedValue({
  textStream: asyncIterable,
});
```

### Global Functions
```typescript
const originalFetch = global.fetch;

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({ ok: true });
});

afterEach(() => {
  global.fetch = originalFetch;
});
```

### Modules
```typescript
vi.mock('module-name', () => ({
  default: vi.fn(),
  namedExport: vi.fn(),
}));
```

---

## Tool Tests Must Include

```typescript
describe('myTool', () => {
  // ✅ Required
  it('should have correct tool metadata', () => {
    expect(myTool.id).toBe('my-tool');
    expect(myTool.description).toBeTruthy();
    expect(myTool.inputSchema).toBeDefined();
    expect(myTool.outputSchema).toBeDefined();
  });

  // ✅ Required
  it('should validate input schema', () => {
    const result = myTool.inputSchema.safeParse({ validInput: 'test' });
    expect(result.success).toBe(true);
  });

  // ✅ Required
  it('should reject invalid input', () => {
    const result = myTool.inputSchema.safeParse({ invalid: 'test' });
    expect(result.success).toBe(false);
  });

  // ✅ Required
  it('should validate output schema', () => {
    const result = myTool.outputSchema.safeParse({ expectedOutput: 'test' });
    expect(result.success).toBe(true);
  });

  // ✅ Required
  it('should successfully handle valid input', async () => { ... });

  // ✅ Required
  it('should handle error cases', async () => { ... });
});
```

---

## Common Mistakes to Avoid

### ❌ Test Interdependence
```typescript
// ❌ BAD
let sharedState;
it('test 1', () => { sharedState = 42; });
it('test 2', () => { expect(sharedState).toBe(42); }); // Depends on test 1!
```

### ❌ No Cleanup
```typescript
// ❌ BAD
beforeEach(() => {
  consoleSpy = vi.spyOn(console, 'log');
}); // Missing afterEach restore!
```

### ❌ Testing Implementation
```typescript
// ❌ BAD
it('should use PDFParser', () => {
  expect(internalParser).toBe(PDFParser); // Don't test internal details
});

// ✅ GOOD
it('should extract text from PDF', () => {
  const result = extractTextFromPDF(buffer);
  expect(result.extractedText).toBeTruthy(); // Test behavior
});
```

### ❌ Vague Assertions
```typescript
// ❌ BAD
expect(result).toBeTruthy();

// ✅ GOOD
expect(result.success).toBe(true);
expect(result.questions).toHaveLength(8);
```

### ❌ Overly Complex Tests
```typescript
// ❌ BAD: Too much logic in test
it('complex test', () => {
  if (condition) {
    // ...
  }
  for (let i = 0; i < 10; i++) {
    // ...
  }
});

// ✅ GOOD: Simple, focused
it('should handle case 1', () => { ... });
it('should handle case 2', () => { ... });
```

---

## Before Submitting PR

- [ ] All tests pass locally (`npm test`)
- [ ] Tests follow AAA pattern
- [ ] Descriptive test names
- [ ] No test interdependencies
- [ ] Proper cleanup in afterEach
- [ ] Mocks reset between tests (`vi.clearAllMocks()`)
- [ ] No console output (use `suppressConsole()`)
- [ ] Async tests use `async/await`
- [ ] Specific assertions
- [ ] Schema tests for tools
- [ ] No commented-out code
- [ ] No `it.only` or `describe.only`

---

## Quick Commands

```bash
npm test                      # Run all tests
npm run test:watch            # Watch mode (use during development)
npm run test:ui               # Interactive UI
npm run test:coverage         # Coverage report
npm run test:unit             # Unit tests only
npm run test:integration      # Integration tests only

# Run specific file
npx vitest run tests/unit/lib/util.test.ts
```

---

## Need Help?

1. **Check examples** in existing test files
2. **Read** [TESTING_GUIDELINES.md](../TESTING_GUIDELINES.md)
3. **Ask** in team chat or PR comments
4. **Pair program** with team member

---

## Remember

✅ Test behavior, not implementation
✅ Keep tests simple and focused
✅ Use descriptive names
✅ Clean up after each test
✅ Be specific with assertions

**Tests are documentation - make them readable!**
