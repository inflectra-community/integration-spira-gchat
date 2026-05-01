// SpiraGchat — ChatHandler
// Google Chat App event entry points.
// Orchestrates MessageParser → Router → SpiraClient → ResponseBuilder.
// Contains NO business logic — all logic lives in the downstream modules.

import { parseMessage, GoogleChatEvent } from './MessageParser';
import { getCredentials } from './Router';
import { createIncident } from './SpiraClient';
import { buildSuccessCard, buildErrorResponse, ChatMessage } from './ResponseBuilder';

/**
 * Handles incoming Google Chat messages.
 * Parses the message, retrieves credentials, creates a Spira Incident,
 * and returns a Card response with a link to the new ticket.
 *
 * This function is the single error boundary — all errors from downstream
 * modules are caught here and converted to user-visible Chat messages.
 *
 * @param event - The Google Chat event object
 * @returns A Google Chat API message response object
 */
export function onMessage(event: GoogleChatEvent): ChatMessage {
  try {
    const parsed = parseMessage(event);
    const spaceId = event?.space?.name ?? '';
    const credentials = getCredentials(spaceId);

    const payload = {
      Name: parsed.title,
      Description: `${parsed.fullText}\nSuggested by: ${parsed.senderName}`,
      IncidentTypeId: credentials.incidentTypeId,
    };

    const incident = createIncident(payload, credentials);
    return buildSuccessCard(incident, credentials);
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    return buildErrorResponse(error);
  }
}

/**
 * Handles the bot being added to a Google Chat space.
 * Returns a welcome message confirming the bot is ready.
 *
 * @param event - The Google Chat ADDED_TO_SPACE event object
 * @returns A Google Chat API text message response
 */
export function onAddToSpace(event: GoogleChatEvent): ChatMessage {
  return {
    text: 'SpiraGchat is ready! Send a message to create a Spira Incident.',
  };
}

/**
 * Handles the bot being removed from a Google Chat space.
 * Logs the removal for audit purposes.
 *
 * @param event - The Google Chat REMOVED_FROM_SPACE event object
 */
export function onRemoveFromSpace(event: GoogleChatEvent): void {
  const spaceId = event?.space?.name ?? 'unknown space';
  console.log(`[ChatHandler] SpiraGchat removed from space: ${spaceId}`);
}
