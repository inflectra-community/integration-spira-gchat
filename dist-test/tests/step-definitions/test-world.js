"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cucumber_1 = require("@cucumber/cucumber");
(0, cucumber_1.Given)('test world', function () {
    const w = this;
    console.log(w.lastResult);
});
