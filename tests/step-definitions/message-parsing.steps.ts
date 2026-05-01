// SpiraGchat — Step Definitions: Message Parsing
import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import { parseMessage, GoogleChatEvent, ParsedMessage } from '../../src/MessageParser';

Given('a Chat message with text {string} from {string}', function (text: string, sender: string) {
  this.lastEvent = {
    message: {
      text,
      sender: { displayName: sender },
    },
    space: { name: 'spaces/TEST123' },
  } as GoogleChatEvent;
});

Given('a Chat message with text {string} and no sender name', function (text: string) {
  this.lastEvent = {
    message: {
      text,
      sender: {},
    },
    space: { name: 'spaces/TEST123' },
  } as GoogleChatEvent;
});

When('the message is parsed', function () {
  try {
    this.lastResult = parseMessage(this.lastEvent as GoogleChatEvent);
    this.lastError = null;
  } catch (err) {
    this.lastError = err as Error;
    this.lastResult = null;
  }
});

Then('the title should be {string}', function (expected: string) {
  expect(this.lastError).to.be.null;
  const result = this.lastResult as ParsedMessage;
  expect(result.title).to.equal(expected);
});

Then('the fullText should be {string}', function (expected: string) {
  expect(this.lastError).to.be.null;
  const result = this.lastResult as ParsedMessage;
  expect(result.fullText).to.equal(expected);
});

Then('the senderName should be {string}', function (expected: string) {
  expect(this.lastError).to.be.null;
  const result = this.lastResult as ParsedMessage;
  expect(result.senderName).to.equal(expected);
});
