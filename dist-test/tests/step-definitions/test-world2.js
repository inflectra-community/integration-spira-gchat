"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cucumber_1 = require("@cucumber/cucumber");
require("../support/world");
(0, cucumber_1.Given)('test world2', function () {
    console.log('world loaded');
});
