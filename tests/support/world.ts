// SpiraGchat — Cucumber World
// Shared state container passed between step definitions within a scenario

import { setWorldConstructor, World, IWorldOptions } from '@cucumber/cucumber';
import { resetMocks } from './mocks';

export interface SpiraGchatWorld extends World {
  lastResult: any;
  lastError: Error | null;
  lastEvent: any;
}

class SpiraGchatWorldImpl extends World implements SpiraGchatWorld {
  lastResult: any = null;
  lastError: Error | null = null;
  lastEvent: any = null;

  constructor(options: IWorldOptions) {
    super(options);
    resetMocks();
  }
}

setWorldConstructor(SpiraGchatWorldImpl);
