// SpiraGchat — Step Definitions: ChatHandler (end-to-end)
import { When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import { onMessage, onAddToSpace } from '../../src/ChatHandler';
import { GoogleChatEvent } from '../../src/MessageParser';
import { ChatMessage } from '../../src/ResponseBuilder';
import { SpiraGchatWorld } from '../support/world';

When(
  'a Chat message event is received with text {string} from {string}',
  function (this: SpiraGchatWorld, text: string, sender: string) {
    const event: GoogleChatEvent = {
      type: 'MESSAGE',
      space: { name: 'spaces/TEST123' },
      message: {
        text,
        sender: { displayName: sender },
      },
    };
    try {
      this.lastResult = onMessage(event);
      this.lastError = null;
    } catch (err) {
      this.lastError = err as Error;
      this.lastResult = null;
    }
  }
);

When('the bot is added to a space', function (this: SpiraGchatWorld) {
  const event: GoogleChatEvent = {
    type: 'ADDED_TO_SPACE',
    space: { name: 'spaces/TEST123' },
  };
  try {
    this.lastResult = onAddToSpace(event);
    this.lastError = null;
  } catch (err) {
    this.lastError = err as Error;
    this.lastResult = null;
  }
});

Then('the response card should contain {string}', function (this: SpiraGchatWorld, expected: string) {
  const response = this.lastResult as ChatMessage;
  const serialised = JSON.stringify(response);
  expect(serialised).to.include(expected);
});
