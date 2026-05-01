// SpiraGchat — MessageParser
// Pure functions for extracting and sanitising message text and sender info from Google Chat events.
// No I/O, no side effects — safe to unit test without any GAS stubs.

/** Subset of the Google Chat event object relevant to message parsing. */
export interface GoogleChatEvent {
  type?: string;
  space?: {
    name: string;
  };
  message?: {
    text?: string;
    sender?: {
      displayName?: string;
    };
  };
}

/** The result of parsing a Google Chat message event. */
export interface ParsedMessage {
  /** Stripped message text, truncated to 50 characters — used as the Spira Incident Name. */
  title: string;
  /** Stripped message text, full length — used as the Spira Incident Description body. */
  fullText: string;
  /** Sender display name, or "Unknown Sender" if absent. */
  senderName: string;
}

const MENTION_REGEX = /<users\/[^>]+>/g;
const DEFAULT_TEXT = '(No message text provided)';
const DEFAULT_SENDER = 'Unknown Sender';
const TITLE_MAX_LENGTH = 50;

/**
 * Parses a Google Chat message event into a structured ParsedMessage.
 *
 * - Strips all @mention tokens (formatted as <users/{userId}>)
 * - Falls back to DEFAULT_TEXT if the result is empty or whitespace-only
 * - Truncates title to TITLE_MAX_LENGTH characters
 * - Falls back to DEFAULT_SENDER if displayName is absent or empty
 */
export function parseMessage(event: GoogleChatEvent): ParsedMessage {
  const rawText = event?.message?.text ?? '';
  const stripped = rawText.replace(MENTION_REGEX, '').trim();
  const fullText = stripped.length > 0 ? stripped : DEFAULT_TEXT;
  const title = fullText.slice(0, TITLE_MAX_LENGTH);

  const rawSender = event?.message?.sender?.displayName ?? '';
  const senderName = rawSender.trim().length > 0 ? rawSender.trim() : DEFAULT_SENDER;

  return { title, fullText, senderName };
}
