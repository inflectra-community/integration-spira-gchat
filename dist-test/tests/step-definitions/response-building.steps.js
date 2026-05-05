"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// SpiraGchat — Step Definitions: Response Building
const cucumber_1 = require("@cucumber/cucumber");
const chai_1 = require("chai");
const ResponseBuilder_1 = require("../../src/ResponseBuilder");
(0, cucumber_1.Given)('a Spira incident with ID {int} and name {string}', function (id, name) {
    this.lastEvent = {
        ...this.lastEvent,
        incident: {
            IncidentId: id,
            Name: name,
            Description: 'Test description',
            IncidentTypeId: 3,
            ProjectId: 1,
        },
    };
});
(0, cucumber_1.Given)('Spira credentials with URL {string} and project ID {int}', function (url, projectId) {
    this.lastEvent = {
        ...this.lastEvent,
        credentials: {
            url,
            username: 'testuser',
            apiKey: '{test-key}',
            projectId,
            incidentTypeId: 3,
        },
    };
});
(0, cucumber_1.Given)('an error with message {string}', function (message) {
    this.lastEvent = { ...this.lastEvent, errorMessage: message };
});
(0, cucumber_1.When)('a success card is built', function () {
    try {
        this.lastResult = (0, ResponseBuilder_1.buildSuccessCard)(this.lastEvent.incident, this.lastEvent.credentials);
        this.lastError = null;
    }
    catch (err) {
        this.lastError = err;
        this.lastResult = null;
    }
});
(0, cucumber_1.When)('an error response is built', function () {
    try {
        this.lastResult = (0, ResponseBuilder_1.buildErrorResponse)(new Error(this.lastEvent.errorMessage));
        this.lastError = null;
    }
    catch (err) {
        this.lastError = err;
        this.lastResult = null;
    }
});
(0, cucumber_1.Then)('the response should contain a cardsV2 card', function () {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const response = this.lastResult;
    (0, chai_1.expect)(response.cardsV2).to.be.an('array').with.length.greaterThan(0);
});
(0, cucumber_1.Then)('the card subtitle should contain {string}', function (expected) {
    const response = this.lastResult;
    const serialised = JSON.stringify(response);
    (0, chai_1.expect)(serialised).to.include(expected);
});
(0, cucumber_1.Then)('the card body should contain {string}', function (expected) {
    const response = this.lastResult;
    const serialised = JSON.stringify(response);
    (0, chai_1.expect)(serialised).to.include(expected);
});
(0, cucumber_1.Then)('the card should contain the URL {string}', function (expectedUrl) {
    const response = this.lastResult;
    const serialised = JSON.stringify(response);
    (0, chai_1.expect)(serialised).to.include(expectedUrl);
});
(0, cucumber_1.Then)('the response should be a text message', function () {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const response = this.lastResult;
    (0, chai_1.expect)(response.text).to.be.a('string');
});
(0, cucumber_1.Then)('the response text should contain {string}', function (expected) {
    const response = this.lastResult;
    (0, chai_1.expect)(response.text).to.include(expected);
});
