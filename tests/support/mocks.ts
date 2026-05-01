// SpiraGchat — Test Support: GAS Global Mocks
// Stubs for Google Apps Script built-ins that don't exist in Node.js

export interface MockHttpResponse {
  getResponseCode(): number;
  getContentText(): string;
}

// Mutable state — step definitions can reassign these to control mock behaviour
export let mockFetchResponse: MockHttpResponse = {
  getResponseCode: () => 200,
  getContentText: () => JSON.stringify({ IncidentId: 1, Name: 'Test Incident', Description: 'Test', IncidentTypeId: 3, ProjectId: 1 }),
};

export let mockProperties: Record<string, string> = {
  SPIRA_URL: 'https://test.spiraservice.net',
  SPIRA_USERNAME: 'testuser',
  SPIRA_API_KEY: '{test-api-key-1234}',
  SPIRA_PROJECT_ID: '1',
  SPIRA_INCIDENT_TYPE_ID: '3',
};

export function setMockFetchResponse(response: MockHttpResponse): void {
  mockFetchResponse = response;
}

export function setMockProperties(properties: Record<string, string>): void {
  mockProperties = properties;
}

export function resetMocks(): void {
  mockFetchResponse = {
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({ IncidentId: 1, Name: 'Test Incident', Description: 'Test', IncidentTypeId: 3, ProjectId: 1 }),
  };
  mockProperties = {
    SPIRA_URL: 'https://test.spiraservice.net',
    SPIRA_USERNAME: 'testuser',
    SPIRA_API_KEY: '{test-api-key-1234}',
    SPIRA_PROJECT_ID: '1',
    SPIRA_INCIDENT_TYPE_ID: '3',
  };
}

// Attach stubs to global scope — mirrors the GAS runtime environment
(global as any).UrlFetchApp = {
  fetch: (url: string, options: object) => mockFetchResponse,
};

(global as any).PropertiesService = {
  getScriptProperties: () => ({
    getProperties: () => mockProperties,
  }),
};

(global as any).console = {
  log: (...args: any[]) => {},   // suppress in tests; swap for real console if debugging
  error: (...args: any[]) => {},
  warn: (...args: any[]) => {},
};
