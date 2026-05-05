"use strict";
// SpiraGchat — SpiraClient
// Handles all HTTP communication with the Inflectra Spira REST API v5.0.
// Uses GAS UrlFetchApp (synchronous) — no async/await.
Object.defineProperty(exports, "__esModule", { value: true });
exports.createIncident = createIncident;
/**
 * Creates a new Incident in Spira via the REST API.
 *
 * @param payload - The incident data to create
 * @param credentials - Spira connection credentials from the Router
 * @returns The created SpiraIncident object from the API response
 * @throws Error on non-2xx HTTP response or network failure
 */
function createIncident(payload, credentials) {
    const url = `${credentials.url}/services/v5_0/RestService.svc/projects/${credentials.projectId}/incidents`;
    const options = {
        method: 'post',
        contentType: 'application/json',
        headers: {
            'username': credentials.username,
            'api-key': credentials.apiKey,
            'Accept': 'application/json',
        },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true,
    };
    let response;
    try {
        response = UrlFetchApp.fetch(url, options);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[SpiraClient] Network error contacting Spira: ${message}`);
        throw new Error(`Network error contacting Spira: ${message}`);
    }
    const statusCode = response.getResponseCode();
    const body = response.getContentText();
    if (statusCode < 200 || statusCode > 299) {
        console.error(`[SpiraClient] Spira API error ${statusCode}: ${body}`);
        throw new Error(`Spira API error ${statusCode}: ${body}`);
    }
    return JSON.parse(body);
}
