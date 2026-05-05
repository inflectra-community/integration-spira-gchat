"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// SpiraGchat — Step Definitions: Routing
const cucumber_1 = require("@cucumber/cucumber");
const chai_1 = require("chai");
const Router_1 = require("../../src/Router");
const mocks_1 = require("../support/mocks");
const DEFAULT_PROPS = {
    SPIRA_URL: 'https://test.spiraservice.net',
    SPIRA_USERNAME: 'testuser',
    SPIRA_API_KEY: '{test-api-key-1234}',
    SPIRA_PROJECT_ID: '1',
    SPIRA_INCIDENT_TYPE_ID: '3',
};
(0, cucumber_1.Given)('PropertiesService has all required keys set', function () {
    (0, mocks_1.setMockProperties)({ ...DEFAULT_PROPS });
});
(0, cucumber_1.Given)('PropertiesService is missing the key {string}', function (key) {
    const props = { ...DEFAULT_PROPS };
    delete props[key];
    (0, mocks_1.setMockProperties)(props);
});
(0, cucumber_1.Given)('PropertiesService has key {string} set to {string}', function (key, value) {
    const props = { ...DEFAULT_PROPS, [key]: value };
    (0, mocks_1.setMockProperties)(props);
});
(0, cucumber_1.When)('credentials are retrieved for space {string}', function (spaceId) {
    try {
        this.lastResult = (0, Router_1.getCredentials)(spaceId);
        this.lastError = null;
    }
    catch (err) {
        this.lastError = err;
        this.lastResult = null;
    }
});
(0, cucumber_1.Then)('the credentials should have URL {string}', function (expectedUrl) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const creds = this.lastResult;
    (0, chai_1.expect)(creds.url).to.equal(expectedUrl);
});
(0, cucumber_1.Then)('the credentials should have username {string}', function (expectedUsername) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const creds = this.lastResult;
    (0, chai_1.expect)(creds.username).to.equal(expectedUsername);
});
(0, cucumber_1.Then)('the credentials should have project ID {int}', function (expectedId) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const creds = this.lastResult;
    (0, chai_1.expect)(creds.projectId).to.equal(expectedId);
});
(0, cucumber_1.Then)('the credentials should have incident type ID {int}', function (expectedId) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const creds = this.lastResult;
    (0, chai_1.expect)(creds.incidentTypeId).to.equal(expectedId);
});
(0, cucumber_1.Then)('an error should be thrown containing {string}', function (expectedText) {
    (0, chai_1.expect)(this.lastError).to.not.be.null;
    (0, chai_1.expect)(this.lastError.message).to.include(expectedText);
});
(0, cucumber_1.Then)('the credentials project ID should be a number', function () {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const creds = this.lastResult;
    (0, chai_1.expect)(creds.projectId).to.be.a('number');
    (0, chai_1.expect)(Number.isNaN(creds.projectId)).to.be.false;
});
(0, cucumber_1.Then)('the credentials incident type ID should be a number', function () {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const creds = this.lastResult;
    (0, chai_1.expect)(creds.incidentTypeId).to.be.a('number');
    (0, chai_1.expect)(Number.isNaN(creds.incidentTypeId)).to.be.false;
});
