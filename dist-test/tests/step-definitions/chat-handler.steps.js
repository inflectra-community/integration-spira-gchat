"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// SpiraGchat — Step Definitions: ChatHandler (end-to-end)
const cucumber_1 = require("@cucumber/cucumber");
const chai_1 = require("chai");
const ChatHandler_1 = require("../../src/ChatHandler");
(0, cucumber_1.When)('a Chat message event is received with text {string} from {string}', function (text, sender) {
    const event = {
        type: 'MESSAGE',
        space: { name: 'spaces/TEST123' },
        message: {
            text,
            sender: { displayName: sender },
        },
    };
    try {
        this.lastResult = (0, ChatHandler_1.onMessage)(event);
        this.lastError = null;
    }
    catch (err) {
        this.lastError = err;
        this.lastResult = null;
    }
});
(0, cucumber_1.When)('the bot is added to a space', function () {
    const event = {
        type: 'ADDED_TO_SPACE',
        space: { name: 'spaces/TEST123' },
    };
    try {
        this.lastResult = (0, ChatHandler_1.onAddToSpace)(event);
        this.lastError = null;
    }
    catch (err) {
        this.lastError = err;
        this.lastResult = null;
    }
});
(0, cucumber_1.Then)('the response card should contain {string}', function (expected) {
    const response = this.lastResult;
    const serialised = JSON.stringify(response);
    (0, chai_1.expect)(serialised).to.include(expected);
});
