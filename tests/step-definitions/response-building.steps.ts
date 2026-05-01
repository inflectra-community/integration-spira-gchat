// SpiraGchat — Step Definitions: Response Building
import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import {
  buildSuccessCard,
  buildErrorResponse,
  SpiraIncident,
  SpiraCredentials,
  ChatMessage,
} from '../../src/ResponseBuilder';
import { SpiraGchatWorld } from '../support/world';

Given(
  'a Spira incident with ID {int} and name {string}',
  function (this: SpiraGchatWorld, id: number, name: string) {
    this.lastEvent = {
      ...this.lastEvent,
      incident: {
        IncidentId: id,
        Name: name,
        Description: 'Test description',
        IncidentTypeId: 3,
        ProjectId: 1,
      } as SpiraIncident,
    };
  }
);

Given(
  'Spira credentials with URL {string} and project ID {int}',
  function (this: SpiraGchatWorld, url: string, projectId: number) {
    this.lastEvent = {
      ...this.lastEvent,
      credentials: {
        url,
        username: 'testuser',
        apiKey: '{test-key}',
        projectId,
        incidentTypeId: 3,
      } as SpiraCredentials,
    };
  }
);

Given('an error with message {string}', function (this: SpiraGchatWorld, message: string) {
  this.lastEvent = { ...this.lastEvent, errorMessage: message };
});

When('a success card is built', function (this: SpiraGchatWorld) {
  try {
    this.lastResult = buildSuccessCard(
      this.lastEvent.incident as SpiraIncident,
      this.lastEvent.credentials as SpiraCredentials
    );
    this.lastError = null;
  } catch (err) {
    this.lastError = err as Error;
    this.lastResult = null;
  }
});

When('an error response is built', function (this: SpiraGchatWorld) {
  try {
    this.lastResult = buildErrorResponse(new Error(this.lastEvent.errorMessage as string));
    this.lastError = null;
  } catch (err) {
    this.lastError = err as Error;
    this.lastResult = null;
  }
});

Then('the response should contain a cardsV2 card', function (this: SpiraGchatWorld) {
  expect(this.lastError).to.be.null;
  const response = this.lastResult as ChatMessage;
  expect(response.cardsV2).to.be.an('array').with.length.greaterThan(0);
});

Then('the card subtitle should contain {string}', function (this: SpiraGchatWorld, expected: string) {
  const response = this.lastResult as ChatMessage;
  const serialised = JSON.stringify(response);
  expect(serialised).to.include(expected);
});

Then('the card body should contain {string}', function (this: SpiraGchatWorld, expected: string) {
  const response = this.lastResult as ChatMessage;
  const serialised = JSON.stringify(response);
  expect(serialised).to.include(expected);
});

Then('the card should contain the URL {string}', function (this: SpiraGchatWorld, expectedUrl: string) {
  const response = this.lastResult as ChatMessage;
  const serialised = JSON.stringify(response);
  expect(serialised).to.include(expectedUrl);
});

Then('the response should be a text message', function (this: SpiraGchatWorld) {
  expect(this.lastError).to.be.null;
  const response = this.lastResult as ChatMessage;
  expect(response.text).to.be.a('string');
});

Then('the response text should contain {string}', function (this: SpiraGchatWorld, expected: string) {
  const response = this.lastResult as ChatMessage;
  expect(response.text).to.include(expected);
});
