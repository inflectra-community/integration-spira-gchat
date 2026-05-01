// SpiraGchat — SpiraClient
// Handles all HTTP communication with the Inflectra Spira REST API v5.0.
// Uses GAS UrlFetchApp (synchronous) — no async/await.

// GAS globals — available at runtime; stubbed in tests via tests/support/mocks.ts
declare const UrlFetchApp: {
  fetch(url: string, options: any): any;
};

// Minimal type shim for the GAS HTTPResponse used in this module
interface GASHTTPResponse {
  getResponseCode(): number;
  getContentText(): string;
}

/** The payload sent to the Spira REST API to create a new Incident. */
export interface SpiraIncidentPayload {
  Name: string;
  Description: string;
  IncidentTypeId: number;
}

/** A Spira Incident as returned by the Spira REST API (relevant fields). */
export interface SpiraIncident {
  IncidentId: number;
  Name: string;
  Description: string;
  IncidentTypeId: number;
  ProjectId: number;
}

/** Credentials required to authenticate and route the API request. */
export interface SpiraCredentials {
  url: string;
  username: string;
  apiKey: string;
  projectId: number;
  incidentTypeId: number;
}

/**
 * Creates a new Incident in Spira via the REST API.
 *
 * @param payload - The incident data to create
 * @param credentials - Spira connection credentials from the Router
 * @returns The created SpiraIncident object from the API response
 * @throws Error on non-2xx HTTP response or network failure
 */
export function createIncident(
  payload: SpiraIncidentPayload,
  credentials: SpiraCredentials
): SpiraIncident {
  const url = `${credentials.url}/services/v5_0/RestService.svc/projects/${credentials.projectId}/incidents`;

  const options = {
    method: 'post' as const,
    contentType: 'application/json',
    headers: {
      'username': credentials.username,
      'api-key': credentials.apiKey,
      'Accept': 'application/json',
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  let response: GASHTTPResponse;
  try {
    response = (UrlFetchApp as any).fetch(url, options) as GASHTTPResponse;
  } catch (err) {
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

  return JSON.parse(body) as SpiraIncident;
}
