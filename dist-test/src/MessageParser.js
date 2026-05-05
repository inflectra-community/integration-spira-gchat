"use strict";
// SpiraGchat — MessageParser
// Pure functions for extracting and sanitising message text and sender info from Google Chat events.
// No I/O, no side effects — safe to unit test without any GAS stubs.
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseMessage = parseMessage;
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
function parseMessage(event) {
    var _a, _b, _c, _d, _e;
    const rawText = (_b = (_a = event === null || event === void 0 ? void 0 : event.message) === null || _a === void 0 ? void 0 : _a.text) !== null && _b !== void 0 ? _b : '';
    const stripped = rawText.replace(MENTION_REGEX, '').trim();
    const fullText = stripped.length > 0 ? stripped : DEFAULT_TEXT;
    const title = fullText.slice(0, TITLE_MAX_LENGTH);
    const rawSender = (_e = (_d = (_c = event === null || event === void 0 ? void 0 : event.message) === null || _c === void 0 ? void 0 : _c.sender) === null || _d === void 0 ? void 0 : _d.displayName) !== null && _e !== void 0 ? _e : '';
    const senderName = rawSender.trim().length > 0 ? rawSender.trim() : DEFAULT_SENDER;
    return { title, fullText, senderName };
}
