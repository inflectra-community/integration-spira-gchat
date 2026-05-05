"use strict";
// SpiraGchat — ChatHandler
// Google Chat App event entry points.
// Orchestrates MessageParser → Router → SpiraClient → ResponseBuilder.
// Contains NO business logic — all logic lives in the downstream modules.
Object.defineProperty(exports, "__esModule", { value: true });
exports.onMessage = onMessage;
exports.onAddToSpace = onAddToSpace;
exports.onRemoveFromSpace = onRemoveFromSpace;
const MessageParser_1 = require("./MessageParser");
const Router_1 = require("./Router");
const SpiraClient_1 = require("./SpiraClient");
const ResponseBuilder_1 = require("./ResponseBuilder");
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
function onMessage(event) {
    var _a, _b;
    try {
        const parsed = (0, MessageParser_1.parseMessage)(event);
        const spaceId = (_b = (_a = event === null || event === void 0 ? void 0 : event.space) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : '';
        const credentials = (0, Router_1.getCredentials)(spaceId);
        const payload = {
            Name: parsed.title,
            Description: `${parsed.fullText}\nSuggested by: ${parsed.senderName}`,
            IncidentTypeId: credentials.incidentTypeId,
        };
        const incident = (0, SpiraClient_1.createIncident)(payload, credentials);
        return (0, ResponseBuilder_1.buildSuccessCard)(incident, credentials);
    }
    catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        return (0, ResponseBuilder_1.buildErrorResponse)(error);
    }
}
/**
 * Handles the bot being added to a Google Chat space.
 * Returns a welcome message confirming the bot is ready.
 *
 * @param event - The Google Chat ADDED_TO_SPACE event object
 * @returns A Google Chat API text message response
 */
function onAddToSpace(event) {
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
function onRemoveFromSpace(event) {
    var _a, _b;
    const spaceId = (_b = (_a = event === null || event === void 0 ? void 0 : event.space) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : 'unknown space';
    console.log(`[ChatHandler] SpiraGchat removed from space: ${spaceId}`);
}
