"use strict";
// SpiraGchat — Router
// Retrieves Spira credentials from PropertiesService.
// Accepts spaceId as a parameter for future multi-space routing support (unused in MVP).
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCredentials = getCredentials;
const REQUIRED_KEYS = [
    'SPIRA_URL',
    'SPIRA_USERNAME',
    'SPIRA_API_KEY',
    'SPIRA_PROJECT_ID',
    'SPIRA_INCIDENT_TYPE_ID',
];
/**
 * Retrieves Spira credentials from PropertiesService for the given Chat space.
 *
 * In the MVP, all spaces map to the same credentials. The spaceId parameter
 * is accepted but unused — it is reserved for future multi-space routing.
 *
 * @param spaceId - The Google Chat space identifier (e.g. "spaces/AAABBBCCC")
 * @throws Error if any required PropertiesService key is missing or empty
 */
function getCredentials(spaceId) {
    const props = PropertiesService.getScriptProperties().getProperties();
    for (const key of REQUIRED_KEYS) {
        if (!props[key] || props[key].trim() === '') {
            throw new Error(`Missing required configuration key: ${key}`);
        }
    }
    return {
        url: props['SPIRA_URL'].trim(),
        username: props['SPIRA_USERNAME'].trim(),
        apiKey: props['SPIRA_API_KEY'].trim(),
        projectId: parseInt(props['SPIRA_PROJECT_ID'], 10),
        incidentTypeId: parseInt(props['SPIRA_INCIDENT_TYPE_ID'], 10),
    };
}
