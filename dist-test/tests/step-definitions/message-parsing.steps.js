"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// SpiraGchat — Step Definitions: Message Parsing
const cucumber_1 = require("@cucumber/cucumber");
const chai_1 = require("chai");
const MessageParser_1 = require("../../src/MessageParser");
(0, cucumber_1.Given)('a Chat message with text {string} from {string}', function (text, sender) {
    this.lastEvent = {
        message: {
            text,
            sender: { displayName: sender },
        },
        space: { name: 'spaces/TEST123' },
    };
});
(0, cucumber_1.Given)('a Chat message with text {string} and no sender name', function (text) {
    this.lastEvent = {
        message: {
            text,
            sender: {},
        },
        space: { name: 'spaces/TEST123' },
    };
});
(0, cucumber_1.When)('the message is parsed', function () {
    try {
        this.lastResult = (0, MessageParser_1.parseMessage)(this.lastEvent);
        this.lastError = null;
    }
    catch (err) {
        this.lastError = err;
        this.lastResult = null;
    }
});
(0, cucumber_1.Then)('the title should be {string}', function (expected) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const result = this.lastResult;
    (0, chai_1.expect)(result.title).to.equal(expected);
});
(0, cucumber_1.Then)('the fullText should be {string}', function (expected) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const result = this.lastResult;
    (0, chai_1.expect)(result.fullText).to.equal(expected);
});
(0, cucumber_1.Then)('the senderName should be {string}', function (expected) {
    (0, chai_1.expect)(this.lastError).to.be.null;
    const result = this.lastResult;
    (0, chai_1.expect)(result.senderName).to.equal(expected);
});
