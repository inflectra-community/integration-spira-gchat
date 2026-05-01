// SpiraGchat — Property Tests: Router
// Property 4: Missing PropertiesService keys cause a named error
// Validates: Requirements 3.4

import * as fc from 'fast-check';
import { getCredentials } from '../../src/Router';
import { setMockProperties, resetMocks } from '../support/mocks';

const ALL_KEYS = [
  'SPIRA_URL',
  'SPIRA_USERNAME',
  'SPIRA_API_KEY',
  'SPIRA_PROJECT_ID',
  'SPIRA_INCIDENT_TYPE_ID',
];

const FULL_PROPS: Record<string, string> = {
  SPIRA_URL: 'https://test.spiraservice.net',
  SPIRA_USERNAME: 'testuser',
  SPIRA_API_KEY: '{test-key}',
  SPIRA_PROJECT_ID: '1',
  SPIRA_INCIDENT_TYPE_ID: '3',
};

// Property 4: Missing PropertiesService keys cause a named error
console.log('Running Property 4: Missing PropertiesService keys cause a named error');
fc.assert(
  fc.property(
    fc.subarray(ALL_KEYS, { minLength: 1 }),
    (missingKeys: string[]) => {
      // Build props with the missing keys removed
      const props = { ...FULL_PROPS };
      for (const key of missingKeys) {
        delete props[key];
      }
      setMockProperties(props);

      try {
        getCredentials('spaces/TEST');
        resetMocks();
        return false; // Should have thrown
      } catch (err) {
        resetMocks();
        const error = err as Error;
        // The error message must contain at least one of the missing key names
        return missingKeys.some((key) => error.message.includes(key));
      }
    }
  ),
  { numRuns: 100 }
);
console.log('Property 4: PASSED');

console.log('All Router properties passed!');
