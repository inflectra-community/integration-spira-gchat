// SpiraGchat — Step Definitions: Routing
import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import { getCredentials, SpiraCredentials } from '../../src/Router';
import { SpiraGchatWorld } from '../support/world';
import { setMockProperties, mockProperties } from '../support/mocks';

const DEFAULT_PROPS: Record<string, string> = {
  SPIRA_URL: 'https://test.spiraservice.net',
  SPIRA_USERNAME: 'testuser',
  SPIRA_API_KEY: '{test-api-key-1234}',
  SPIRA_PROJECT_ID: '1',
  SPIRA_INCIDENT_TYPE_ID: '3',
};

Given('PropertiesService has all required keys set', function (this: SpiraGchatWorld) {
  setMockProperties({ ...DEFAULT_PROPS });
});

Given('PropertiesService is missing the key {string}', function (this: SpiraGchatWorld, key: string) {
  const props = { ...DEFAULT_PROPS };
  delete props[key];
  setMockProperties(props);
});

Given('PropertiesService has key {string} set to {string}', function (this: SpiraGchatWorld, key: string, value: string) {
  const props = { ...DEFAULT_PROPS, [key]: value };
  setMockProperties(props);
});

When('credentials are retrieved for space {string}', function (this: SpiraGchatWorld, spaceId: string) {
  try {
    this.lastResult = getCredentials(spaceId);
    this.lastError = null;
  } catch (err) {
    this.lastError = err as Error;
    this.lastResult = null;
  }
});

Then('the credentials should have URL {string}', function (this: SpiraGchatWorld, expectedUrl: string) {
  expect(this.lastError).to.be.null;
  const creds = this.lastResult as SpiraCredentials;
  expect(creds.url).to.equal(expectedUrl);
});

Then('the credentials should have username {string}', function (this: SpiraGchatWorld, expectedUsername: string) {
  expect(this.lastError).to.be.null;
  const creds = this.lastResult as SpiraCredentials;
  expect(creds.username).to.equal(expectedUsername);
});

Then('the credentials should have project ID {int}', function (this: SpiraGchatWorld, expectedId: number) {
  expect(this.lastError).to.be.null;
  const creds = this.lastResult as SpiraCredentials;
  expect(creds.projectId).to.equal(expectedId);
});

Then('the credentials should have incident type ID {int}', function (this: SpiraGchatWorld, expectedId: number) {
  expect(this.lastError).to.be.null;
  const creds = this.lastResult as SpiraCredentials;
  expect(creds.incidentTypeId).to.equal(expectedId);
});

Then('an error should be thrown containing {string}', function (this: SpiraGchatWorld, expectedText: string) {
  expect(this.lastError).to.not.be.null;
  expect(this.lastError!.message).to.include(expectedText);
});

Then('the credentials project ID should be a number', function (this: SpiraGchatWorld) {
  expect(this.lastError).to.be.null;
  const creds = this.lastResult as SpiraCredentials;
  expect(creds.projectId).to.be.a('number');
  expect(Number.isNaN(creds.projectId)).to.be.false;
});

Then('the credentials incident type ID should be a number', function (this: SpiraGchatWorld) {
  expect(this.lastError).to.be.null;
  const creds = this.lastResult as SpiraCredentials;
  expect(creds.incidentTypeId).to.be.a('number');
  expect(Number.isNaN(creds.incidentTypeId)).to.be.false;
});
