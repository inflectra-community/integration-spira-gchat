"use strict";
// SpiraGchat — Test Support: GAS Global Mocks
// Stubs for Google Apps Script built-ins that don't exist in Node.js
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockProperties = exports.mockFetchResponse = void 0;
exports.setMockFetchResponse = setMockFetchResponse;
exports.setMockProperties = setMockProperties;
exports.resetMocks = resetMocks;
// Mutable state — step definitions can reassign these to control mock behaviour
exports.mockFetchResponse = {
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({ IncidentId: 1, Name: 'Test Incident', Description: 'Test', IncidentTypeId: 3, ProjectId: 1 }),
};
exports.mockProperties = {
    SPIRA_URL: 'https://test.spiraservice.net',
    SPIRA_USERNAME: 'testuser',
    SPIRA_API_KEY: '{test-api-key-1234}',
    SPIRA_PROJECT_ID: '1',
    SPIRA_INCIDENT_TYPE_ID: '3',
};
function setMockFetchResponse(response) {
    exports.mockFetchResponse = response;
}
function setMockProperties(properties) {
    exports.mockProperties = properties;
}
function resetMocks() {
    exports.mockFetchResponse = {
        getResponseCode: () => 200,
        getContentText: () => JSON.stringify({ IncidentId: 1, Name: 'Test Incident', Description: 'Test', IncidentTypeId: 3, ProjectId: 1 }),
    };
    exports.mockProperties = {
        SPIRA_URL: 'https://test.spiraservice.net',
        SPIRA_USERNAME: 'testuser',
        SPIRA_API_KEY: '{test-api-key-1234}',
        SPIRA_PROJECT_ID: '1',
        SPIRA_INCIDENT_TYPE_ID: '3',
    };
}
// Attach stubs to global scope — mirrors the GAS runtime environment
global.UrlFetchApp = {
    fetch: (url, options) => exports.mockFetchResponse,
};
global.PropertiesService = {
    getScriptProperties: () => ({
        getProperties: () => exports.mockProperties,
    }),
};
global.console = {
    log: (...args) => { }, // suppress in tests; swap for real console if debugging
    error: (...args) => { },
    warn: (...args) => { },
};
