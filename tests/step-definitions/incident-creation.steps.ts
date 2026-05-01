// SpiraGchat — Step Definitions: Incident Creation
import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import { createIncident, SpiraIncident, SpiraCredentials, SpiraIncidentPayload } from '../../src/SpiraClient';
import { SpiraGchatWorld } from '../support/world';
import { setMockFetchResponse } from '../support/mocks';

const DEFAULT_CREDS: SpiraCredentials = {
  url: 'https://test.spiraservice.net',
  username: 'testuser',
  apiKey: '{test-api-key-1234}',
  projectId: 1,
  incidentTypeId: 3,
};

// Track the last payload sent for assertion
let lastPayload: SpiraIncidentPayload | null = null;

// Pending mock config set by Given steps that need the name from the When step
let pendingMockStatus: number | null = null;
let pendingMockIncidentId: number | null = null;

Given(
  'the Spira API will respond with status {int} and incident ID {int}',
  function (this: SpiraGchatWorld, status: number, incidentId: number) {
    // Store for use in the When step, where we know the name
    pendingMockStatus = status;
    pendingMockIncidentId = incidentId;
  }
);

Given(
  'the Spira API will respond with status {int} and body {string}',
  function (this: SpiraGchatWorld, status: number, body: string) {
    pendingMockStatus = null;
    pendingMockIncidentId = null;
    setMockFetchResponse({
      getResponseCode: () => status,
      getContentText: () => body,
    });
  }
);

When(
  'an incident is created with name {string} and description {string}',
  function (this: SpiraGchatWorld, name: string, description: string) {
    // If a pending incident-ID mock was set up, configure it now with the real name
    if (pendingMockStatus !== null && pendingMockIncidentId !== null) {
      const status = pendingMockStatus;
      const incidentId = pendingMockIncidentId;
      setMockFetchResponse({
        getResponseCode: () => status,
        getContentText: () =>
          JSON.stringify({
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
      this.lastResult = createIncident(lastPayload, DEFAULT_CREDS);
      this.lastError = null;
    } catch (err) {
      this.lastError = err as Error;
      this.lastResult = null;
    }
  }
);

Then('the result should have incident ID {int}', function (this: SpiraGchatWorld, expectedId: number) {
  expect(this.lastError).to.be.null;
  const incident = this.lastResult as SpiraIncident;
  expect(incident.IncidentId).to.equal(expectedId);
});

Then('the result should have name {string}', function (this: SpiraGchatWorld, expectedName: string) {
  expect(this.lastError).to.be.null;
  const incident = this.lastResult as SpiraIncident;
  expect(incident.Name).to.equal(expectedName);
});

Then('the request payload should contain incident type ID {int}', function (this: SpiraGchatWorld, expectedTypeId: number) {
  expect(lastPayload).to.not.be.null;
  expect(lastPayload!.IncidentTypeId).to.equal(expectedTypeId);
});
