import { describe, expect, it } from 'vitest';
import { normalizeSpeechText, splitSpeechText } from '../../src/tools/text/text-to-speech/logic';

describe('text-to-speech chunking', () => {
  it('normalizes Windows and old Mac line endings and trims edges', () => {
    expect(normalizeSpeechText('  hello\r\nworld\r  ')).toBe('hello\nworld');
  });

  it('returns no chunks for empty input or invalid chunk size', () => {
    expect(splitSpeechText('   ')).toEqual([]);
    expect(splitSpeechText('hello', 0)).toEqual([]);
    expect(splitSpeechText('hello', 1.5)).toEqual([]);
  });

  it('keeps short text as a single chunk', () => {
    expect(splitSpeechText('Hello, world!')).toEqual(['Hello, world!']);
  });

  it('prefers sentence boundaries and retains all content', () => {
    const input = 'First sentence. Second sentence. Third sentence.';
    const chunks = splitSpeechText(input, 24);
    expect(chunks.join(' ')).toBe(input);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]).toBe('First sentence.');
  });

  it('does not split a word when a whitespace boundary is available', () => {
    const chunks = splitSpeechText('alpha beta gamma delta', 10);
    expect(chunks).toEqual(['alpha beta', 'gamma', 'delta']);
  });

  it('supports Persian and Unicode text', () => {
    const input = 'سلام دنیا. این یک آزمایش است.';
    const chunks = splitSpeechText(input, 15);
    expect(chunks.join(' ')).toBe(input);
    expect(chunks.every(chunk => chunk.length <= 15)).toBe(true);
  });

  it('hard-splits very long unbroken strings without losing characters', () => {
    const input = '😀'.repeat(30);
    const chunks = splitSpeechText(input, 8);
    expect(chunks.join('')).toBe(input);
    expect(chunks.every(chunk => chunk.length <= 8)).toBe(true);
  });
});
