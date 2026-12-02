export const MAX_SPEECH_CHARACTERS = 10000;
export const MAX_SPEECH_CHUNK_LENGTH = 220;

export function normalizeSpeechText(value: string): string {
  return value.replace(/\r\n?/g, '\n').trim();
}

/** Split long text into speakable chunks without cutting Unicode code points or words. */
export function splitSpeechText(value: string, maxLength = MAX_SPEECH_CHUNK_LENGTH): string[] {
  const text = normalizeSpeechText(value);
  if (!text || !Number.isInteger(maxLength) || maxLength < 1) return [];

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > maxLength) {
    let splitAt: number;
    const window = remaining.slice(0, maxLength + 1);

    // Prefer a sentence boundary, then whitespace, and only then a hard boundary.
    const sentenceBoundary = Math.max(
      window.lastIndexOf('. '),
      window.lastIndexOf('! '),
      window.lastIndexOf('? '),
      window.lastIndexOf('。'),
      window.lastIndexOf('！'),
      window.lastIndexOf('？')
    );
    if (sentenceBoundary > Math.floor(maxLength * 0.45)) {
      splitAt = sentenceBoundary + 1;
    } else {
      const whitespace = window.lastIndexOf(' ');
      splitAt = whitespace > 0 ? whitespace : maxLength;
    }

    // Avoid leaving a lone high surrogate at the end of a chunk.
    const lastCodeUnit = remaining.charCodeAt(splitAt - 1);
    if (lastCodeUnit >= 0xd800 && lastCodeUnit <= 0xdbff) {
      splitAt -= 1;
      // A single UTF-16 code unit cannot contain an astral code point.
      if (splitAt === 0) splitAt = 2;
    }

    const chunk = remaining.slice(0, splitAt).trim();
    if (chunk) chunks.push(chunk);
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}
