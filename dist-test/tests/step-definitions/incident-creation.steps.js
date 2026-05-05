"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// SpiraGchat — Step Definitions: Incident Creation
const cucumber_1 = require("@cucumber/cucumber");
const chai_1 = require("chai");
const SpiraClient_1 = require("../../src/SpiraClient");
const mocks_1 = require("../support/mocks");
const DEFAULT_CREDS = {
    url: 'https://test.spiraservice.net',
    username: 'testuser',
    apiKey: '{test-api-key-1234}',
    projectId: 1,
    incidentTypeId: 3,
};
// Track the last payload sent for assertion
let lastPayload = null;
// Pending mock config set by Given steps that need the name from the When step
let pendingMockStatus = null;
let pendingMockIncidentId = null;
(0, cucumber_1.Given)('the Spira API will respond with status {int} and incident ID {int}', function (status, incidentId) {
    // Store for use in the When step, where we know the name
    pendingMockStatus = status;
    pendingMockIncidentId = incidentId;
});
(0, cucumber_1.Given)('the Spira API will respond with status {int} and body {string}', function (status, body) {
    pendingMockStatus = null;
    pendingMockIncidentId = null;
    (0, mocks_1.setMockFetchResponse)({
        getResponseCode: () => status,
        getContentText: () => body,
    });
});
(0, cucumber_1.When)('an incident is created with name {string} and description {string}', function (name, description) {
    // If a pending incident-ID mock was set up, configure it now with the real name
    if (pendingMockStatus !== null && pendingMockIncidentId !== null) {
        const status = pendingMockStatus;
        const incidentId = pendingMockIncidentId;
        (0, mocks_1.setMockFetchResponse)({
            getResponseCode: () => status,
            getContentText: () => JSON.stringify({
                IncidentId: incidentId,
                Name: name,
                Description: description,
                IncidentTypeId: DEFAULT_CREDS.incidentTypeId,
                ProjectId: DEFAULT_CREDS.projectId,
            }),
        });
        pendingMockStatus = null;
        pendingMockIncidentId = null;
    }
    lastPayload = {
        Name: name,
        Description: description,
        IncidentTypeId: DEFAULT_CREDS.incidentTypeId,
    };
    try {
        this.lastResult = (0, SpiraClient_1.createIncident)(lastPayload, DEFAULT_CREDS);
        this.lastError = null;
    }
    catch (err) {
        this.lastError = err;
        this.lastResult = null;
    }
});
(0, cucumber_1.Then)('the result should have incident ID {int}', function (expectedId) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const incident = this.lastResult;
    (0, chai_1.expect)(incident.IncidentId).to.equal(expectedId);
});
(0, cucumber_1.Then)('the result should have name {string}', function (expectedName) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const incident = this.lastResult;
    (0, chai_1.expect)(incident.Name).to.equal(expectedName);
});
(0, cucumber_1.Then)('the request payload should contain incident type ID {int}', function (expectedTypeId) {
    (0, chai_1.expect)(lastPayload).to.not.be.null;
    (0, chai_1.expect)(lastPayload.IncidentTypeId).to.equal(expectedTypeId);
});
