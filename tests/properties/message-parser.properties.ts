// SpiraGchat — Property Tests: MessageParser
// Property 1: Mention stripping removes all bot mention tokens
// Property 2: Whitespace-only text after stripping produces the fallback title
// Property 3: Non-empty text is preserved after stripping

import * as fc from 'fast-check';
import { parseMessage, GoogleChatEvent } from '../../src/MessageParser';

const MENTION_PATTERN = /<users\/[^>]+>/;

function buildEvent(text: string, displayName?: string): GoogleChatEvent {
  return {
    message: {
      text,
      sender: { displayName: displayName ?? 'Test User' },
    },
    space: { name: 'spaces/TEST' },
  };
}

// Property 1: Mention stripping removes all bot mention tokens
// Validates: Requirements 2.2
console.log('Running Property 1: Mention stripping removes all bot mention tokens');
fc.assert(
  fc.property(fc.string(), (text) => {
    const event = buildEvent(text);
    const result = parseMessage(event);
    return !MENTION_PATTERN.test(result.fullText);
  }),
  { numRuns: 100 }
);
console.log('Property 1: PASSED');

// Property 2: Whitespace-only text after stripping produces the fallback title
// Validates: Requirements 2.3
console.log('Running Property 2: Whitespace-only text produces fallback');
fc.assert(
  fc.property(
    fc.stringMatching(/^(\s|<users\/[^>]+>)*$/),
    (text) => {
      const event = buildEvent(text);
      const result = parseMessage(event);
      return (
        result.fullText === '(No message text provided)' &&
        result.title === '(No message text provided)'
      );
    }
  ),
  { numRuns: 100 }
);
console.log('Property 2: PASSED');

// Property 3: Non-empty text is preserved after stripping
// Validates: Requirements 2.1, 2.2
console.log('Running Property 3: Non-empty text is preserved after stripping');
fc.assert(
  fc.property(
    fc.string().filter((s) => s.replace(/<users\/[^>]+>/g, '').trim().length > 0),
    (text) => {
      const event = buildEvent(text);
      const result = parseMessage(event);
      const expected = text.replace(/<users\/[^>]+>/g, '').trim();
      return result.fullText === expected;
    }
  ),
  { numRuns: 100 }
);
console.log('Property 3: PASSED');

console.log('All properties passed!');
