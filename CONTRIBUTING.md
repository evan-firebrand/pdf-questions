# Contributing to PDF Questions Generator

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## Table of Contents

1. [Getting Started](#getting-started)
2. [Development Workflow](#development-workflow)
3. [Testing Requirements](#testing-requirements)
4. [Code Style](#code-style)
5. [Pull Request Process](#pull-request-process)
6. [Testing Standards](#testing-standards)
7. [Documentation](#documentation)

---

## Getting Started

### Prerequisites

- Node.js 20.9.0 or higher
- pnpm (recommended) or npm
- Git
- OpenAI API key (for development)

### Initial Setup

1. **Fork and Clone**
   ```bash
   git clone https://github.com/your-username/pdf-questions.git
   cd pdf-questions
   ```

2. **Install Dependencies**
   ```bash
   pnpm install
   ```

3. **Set Up Environment**
   ```bash
   cp .env.example .env
   # Add your OPENAI_API_KEY to .env
   ```

4. **Run Tests**
   ```bash
   npm test
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

---

## Development Workflow

### Branch Strategy

- `main` - Production-ready code
- `feature/[name]` - New features
- `fix/[name]` - Bug fixes
- `test/[name]` - Test additions/improvements
- `docs/[name]` - Documentation updates

### Typical Workflow

1. **Create a branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make changes**
   - Write code
   - Add tests
   - Update documentation

3. **Test your changes**
   ```bash
   npm test                    # All tests
   npm run test:watch          # Watch mode during development
   npm run test:coverage       # Check coverage
   ```

4. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   ```

5. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

### Commit Message Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
type(scope): description

[optional body]

[optional footer]
```

**Types:**
- `feat:` - New feature
- `fix:` - Bug fix
- `test:` - Adding or updating tests
- `docs:` - Documentation changes
- `refactor:` - Code refactoring
- `style:` - Code style changes (formatting)
- `chore:` - Maintenance tasks
- `perf:` - Performance improvements

**Examples:**
```bash
feat(tools): add PDF compression support
fix(workflow): handle empty PDF files correctly
test(util): add edge case tests for text extraction
docs: update README with new usage examples
```

---

## Testing Requirements

### ⚠️ All PRs Must Include Tests

**Every code change requires corresponding tests:**

- ✅ **New Features**: Add new tests
- ✅ **Bug Fixes**: Add regression tests
- ✅ **Refactoring**: Ensure existing tests pass
- ✅ **Documentation**: No tests needed

### Testing Standards

Read the **[TESTING_GUIDELINES.md](./TESTING_GUIDELINES.md)** for detailed standards including:

- Testing philosophy and principles
- Code standards and patterns
- Naming conventions
- What to test and what not to test
- Mock strategies
- Common anti-patterns to avoid
- Code review checklist

### Minimum Test Requirements

#### For New Tools

```typescript
describe('yourNewTool', () => {
  it('should have correct tool metadata', () => { ... });
  it('should successfully handle valid input', () => { ... });
  it('should handle error cases', () => { ... });
  it('should validate input schema', () => { ... });
  it('should validate output schema', () => { ... });
});
```

#### For New Workflows

```typescript
describe('yourNewWorkflow', () => {
  it('should have correct workflow metadata', () => { ... });
  it('should complete end-to-end successfully', () => { ... });
  it('should pass data correctly between steps', () => { ... });
  it('should handle errors in each step', () => { ... });
});
```

#### For Utility Functions

```typescript
describe('yourUtilFunction', () => {
  it('should handle valid input', () => { ... });
  it('should handle edge cases', () => { ... });
  it('should throw errors for invalid input', () => { ... });
});
```

### Test Coverage Goals

- **Overall**: > 80%
- **Critical paths**: > 90%
- **Error handling**: 100%

Check coverage:
```bash
npm run test:coverage
```

---

## Code Style

### TypeScript Guidelines

1. **Use TypeScript strictly**
   - Enable strict mode
   - Add types for all function parameters and returns
   - Avoid `any` - use `unknown` or proper types

2. **Naming Conventions**
   - `camelCase` for variables and functions
   - `PascalCase` for classes and types
   - `kebab-case` for file names
   - `UPPER_SNAKE_CASE` for constants

3. **Code Organization**
   ```typescript
   // 1. Imports
   import { external } from 'external-package';
   import { internal } from '../internal-module';

   // 2. Types/Interfaces
   interface MyType { ... }

   // 3. Constants
   const MAX_SIZE = 4000;

   // 4. Implementation
   export const myFunction = () => { ... };
   ```

4. **Error Handling**
   ```typescript
   // ✅ GOOD: Descriptive error messages
   throw new Error('Failed to process PDF: No text could be extracted');

   // ❌ BAD: Generic errors
   throw new Error('Error');
   ```

5. **Async/Await**
   ```typescript
   // ✅ GOOD: Use async/await
   async function processData() {
     const data = await fetchData();
     return processResult(data);
   }

   // ❌ BAD: Promise chains
   function processData() {
     return fetchData().then(data => processResult(data));
   }
   ```

### Mastra-Specific Patterns

#### Tools

```typescript
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

export const myTool = createTool({
  id: 'my-tool',
  description: 'Clear description of what the tool does',
  inputSchema: z.object({
    field: z.string().describe('What this field is for'),
  }),
  outputSchema: z.object({
    result: z.string().describe('What the result represents'),
  }),
  execute: async ({ context, mastra, runtimeContext }) => {
    // Implementation
  },
});
```

#### Agents

```typescript
import { Agent } from '@mastra/core/agent';
import { openai } from '@ai-sdk/openai';

export const myAgent = new Agent({
  name: 'My Agent Name',
  description: 'Clear description',
  instructions: `
    Clear instructions for the agent.
    Use structured format with sections.
  `,
  model: openai('gpt-4o'),
  tools: {
    // Optional tools
  },
});
```

#### Workflows

```typescript
import { createStep, createWorkflow } from '@mastra/core/workflows';

const step1 = createStep({
  id: 'step-1',
  description: 'What this step does',
  inputSchema: z.object({ ... }),
  outputSchema: z.object({ ... }),
  execute: async ({ inputData, mastra, runtimeContext }) => {
    // Implementation
  },
});

export const myWorkflow = createWorkflow({
  id: 'my-workflow',
  description: 'What the workflow accomplishes',
  inputSchema: z.object({ ... }),
  outputSchema: z.object({ ... }),
})
  .then(step1)
  .then(step2)
  .commit();
```

### Logging

Use console.log with emoji indicators:

```typescript
console.log('📥 Downloading PDF from URL:', url);
console.log('✅ Successfully processed:', result);
console.error('❌ Failed to process:', error);
console.warn('⚠️ Warning:', message);
```

---

## Pull Request Process

### Before Submitting

- [ ] All tests pass (`npm test`)
- [ ] Code follows style guidelines
- [ ] New tests added for new features
- [ ] Documentation updated
- [ ] No commented-out code
- [ ] No console.log statements (except intentional logging)
- [ ] Commit messages follow convention

### PR Title Format

Follow the same convention as commits:

```
feat(tools): add PDF compression support
fix(workflow): handle empty PDF files correctly
test(util): add edge case tests for text extraction
```

### PR Description Template

```markdown
## Description
Brief description of the changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added
- [ ] Integration tests added
- [ ] All tests pass

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings generated

## Related Issues
Closes #[issue number]
```

### Review Process

1. **Automated Checks**
   - Tests must pass
   - No TypeScript errors

2. **Code Review**
   - At least one approval required
   - Address all comments
   - Follow testing guidelines

3. **Merge**
   - Squash and merge preferred
   - Delete branch after merge

---

## Testing Standards

### For New Test Contributors

**📖 REQUIRED READING**: [TESTING_GUIDELINES.md](./TESTING_GUIDELINES.md)

This comprehensive guide covers:

1. **Testing Philosophy** - Our principles and approach
2. **Code Standards** - TypeScript style for tests
3. **Test Structure** - How to organize tests
4. **Naming Conventions** - How to name test files and test cases
5. **Testing Patterns** - AAA, beforeEach/afterEach, factories, mocking
6. **What to Test** - Priorities and coverage goals
7. **Mock Strategy** - When and how to mock
8. **Assertion Guidelines** - Using the right matchers
9. **Anti-Patterns** - What to avoid
10. **Code Review Checklist** - What reviewers look for

### Quick Testing Checklist

When writing tests:

- [ ] Tests follow AAA pattern (Arrange-Act-Assert)
- [ ] Test names are descriptive (`should [behavior] [context]`)
- [ ] Proper `beforeEach`/`afterEach` cleanup
- [ ] Mocks are reset between tests (`vi.clearAllMocks()`)
- [ ] Console output suppressed (`suppressConsole()`)
- [ ] Async tests use `async/await`
- [ ] Error tests use `rejects.toThrow()`
- [ ] Specific assertions (avoid vague `toBeTruthy()`)
- [ ] Schema validation for tools
- [ ] No `it.only` or `describe.only`

### Test Structure

```
tests/
├── unit/           # Fast, isolated, pure functions
├── integration/    # Component interactions with mocked dependencies
├── e2e/           # Full system tests (future)
├── fixtures/       # Sample data
├── mocks/         # Reusable mocks
└── helpers/       # Test utilities
```

---

## Documentation

### Code Documentation

1. **Complex Logic**
   ```typescript
   // Explain why, not what
   // We truncate to 4000 chars to avoid token limit errors with the AI model
   const truncatedText = text.substring(0, MAX_TEXT_LENGTH);
   ```

2. **Tool/Agent Descriptions**
   - Clear, concise descriptions
   - Explain what it does, not how
   - Include use cases

3. **README Updates**
   - Update README.md when adding features
   - Include usage examples
   - Update troubleshooting section

### Test Documentation

Tests should be self-documenting:

```typescript
// ✅ GOOD: Test name explains everything
it('should truncate text to 4000 characters when input exceeds limit', () => {
  const largeText = 'a'.repeat(10000);
  const result = processText(largeText);
  expect(result.length).toBeLessThanOrEqual(4000);
});

// ❌ BAD: Needs comments to explain
it('handles large text', () => {
  // Creates a 10k character string
  const largeText = 'a'.repeat(10000);
  const result = processText(largeText);
  // Should be truncated
  expect(result.length).toBeLessThanOrEqual(4000);
});
```

---

## Project Structure

```
pdf-questions/
├── src/mastra/
│   ├── index.ts              # Main Mastra instance
│   ├── agents/               # AI agents
│   ├── tools/                # Reusable tools
│   ├── workflows/            # Multi-step workflows
│   └── lib/                  # Utilities
├── tests/
│   ├── unit/                 # Unit tests
│   ├── integration/          # Integration tests
│   ├── fixtures/             # Test data
│   ├── mocks/                # Mock implementations
│   └── helpers/              # Test utilities
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── README.md                 # User-facing documentation
├── TESTING_GUIDELINES.md     # Testing standards (read this!)
└── CONTRIBUTING.md           # This file
```

---

## Getting Help

### Resources

- **README.md** - How to use the application
- **tests/README.md** - How to run tests
- **TESTING_GUIDELINES.md** - Testing standards and patterns
- **Mastra Docs** - https://mastra.ai/docs

### Communication

- **GitHub Issues** - Bug reports, feature requests
- **GitHub Discussions** - Questions, ideas
- **Pull Requests** - Code reviews, feedback

### Questions?

Don't hesitate to:
1. Open a GitHub Discussion
2. Ask in pull request comments
3. Request a code review
4. Schedule pair programming

---

## Code of Conduct

### Our Standards

- Be respectful and inclusive
- Provide constructive feedback
- Focus on the code, not the person
- Help others learn and grow
- Celebrate contributions

### Review Etiquette

**As an Author:**
- Be open to feedback
- Ask questions if unclear
- Thank reviewers for their time
- Don't take criticism personally

**As a Reviewer:**
- Be kind and constructive
- Explain the "why" behind suggestions
- Suggest alternatives
- Approve when ready

---

## Recognition

Contributors will be:
- Listed in release notes
- Mentioned in commit history
- Appreciated by the community

Thank you for contributing! 🎉

---

## Quick Start Summary

```bash
# 1. Clone and setup
git clone <repo-url>
cd pdf-questions
pnpm install
cp .env.example .env  # Add your API key

# 2. Create branch
git checkout -b feature/your-feature

# 3. Make changes and test
npm run test:watch

# 4. Commit and push
git add .
git commit -m "feat: your feature"
git push origin feature/your-feature

# 5. Create PR on GitHub
```

**Must Read Before Contributing:**
1. This file (CONTRIBUTING.md)
2. [TESTING_GUIDELINES.md](./TESTING_GUIDELINES.md) - Required for test contributors

Happy contributing! 🚀
