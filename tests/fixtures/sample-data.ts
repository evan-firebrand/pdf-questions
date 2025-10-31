/**
 * Sample data fixtures for testing
 */

export const SAMPLE_PDF_TEXT = `
Introduction to Machine Learning

Machine learning is a subset of artificial intelligence that focuses on the development of algorithms
that can learn from and make predictions or decisions based on data. The field has grown tremendously
in recent years due to advances in computing power and the availability of large datasets.

Key Concepts:
1. Supervised Learning - algorithms learn from labeled training data
2. Unsupervised Learning - algorithms find patterns in unlabeled data
3. Reinforcement Learning - algorithms learn through trial and error

Applications:
Machine learning is used in various fields including:
- Natural Language Processing
- Computer Vision
- Healthcare diagnostics
- Financial forecasting
- Autonomous vehicles

Conclusion:
As machine learning continues to evolve, its impact on technology and society will only grow stronger.
`.trim();

export const SAMPLE_PDF_SUMMARY = `
**Document Overview:**
This document provides an introduction to machine learning, a subset of artificial intelligence
focused on developing algorithms that learn from data.

**Key Points:**
- Machine learning has grown due to advances in computing power and large datasets
- Three main types: Supervised Learning, Unsupervised Learning, and Reinforcement Learning
- Applications span NLP, computer vision, healthcare, finance, and autonomous vehicles

**Implications:**
Machine learning's impact on technology and society continues to expand as the field evolves.
`.trim();

export const SAMPLE_QUESTIONS = [
  'What is machine learning?',
  'What are the three main types of machine learning?',
  'How has machine learning grown in recent years?',
  'What are some applications of machine learning?',
  'What is supervised learning?',
  'What is the difference between supervised and unsupervised learning?',
  'How does reinforcement learning work?',
  'What role do large datasets play in machine learning?',
];

export const SAMPLE_PDF_METADATA = {
  fileSize: 1024,
  pagesCount: 1,
  characterCount: SAMPLE_PDF_TEXT.length,
};

export const SAMPLE_PDF_BUFFER = Buffer.from('Sample PDF content');

export const SAMPLE_WORKFLOW_INPUT = {
  pdfUrl: 'https://example.com/sample.pdf',
};

export const SAMPLE_WORKFLOW_OUTPUT = {
  questions: SAMPLE_QUESTIONS,
  success: true,
};
