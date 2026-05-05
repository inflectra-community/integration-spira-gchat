"use strict";
// SpiraGchat — Cucumber World
// Shared state container passed between step definitions within a scenario
Object.defineProperty(exports, "__esModule", { value: true });
const cucumber_1 = require("@cucumber/cucumber");
const mocks_1 = require("./mocks");
class SpiraGchatWorldImpl extends cucumber_1.World {
    constructor(options) {
        super(options);
        this.lastResult = null;
        this.lastError = null;
        this.lastEvent = null;
        (0, mocks_1.resetMocks)();
    }
}
(0, cucumber_1.setWorldConstructor)(SpiraGchatWorldImpl);
