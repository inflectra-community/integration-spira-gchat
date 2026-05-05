"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cucumber_1 = require("@cucumber/cucumber");
const chai_1 = require("chai");
(0, cucumber_1.Given)('test chai', function () {
    (0, chai_1.expect)(true).to.be.true;
});
