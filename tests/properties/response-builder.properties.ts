// SpiraGchat — Property Tests: ResponseBuilder
// Property 11: Success card contains incident name and correctly formatted URL
// Property 12: Error response always contains the error message text

import * as fc from 'fast-check';
import { buildSuccessCard, buildErrorResponse, SpiraIncident, SpiraCredentials } from '../../src/ResponseBuilder';

// Property 11: Success card contains incident name and correctly formatted URL
// Validates: Requirements 6.1, 6.2
console.log('Running Property 11: Success card contains incident name and correctly formatted URL');
fc.assert(
  fc.property(
    fc.record({
      IncidentId: fc.integer({ min: 1, max: 99999 }),
      Name: fc.string({ minLength: 1, maxLength: 100 }),
      Description: fc.string(),
      IncidentTypeId: fc.integer({ min: 1 }),
      ProjectId: fc.integer({ min: 1 }),
    }),
    fc.record({
      url: fc.constantFrom('https://test.spiraservice.net', 'https://myco.spiraservice.net'),
      username: fc.string({ minLength: 1 }),
      apiKey: fc.string({ minLength: 1 }),
      projectId: fc.integer({ min: 1, max: 999 }),
      incidentTypeId: fc.integer({ min: 1 }),
    }),
    (incident: SpiraIncident, credentials: SpiraCredentials) => {
      const response = buildSuccessCard(incident, credentials);
      const expectedUrl = `${credentials.url}/${credentials.projectId}/Incident/${incident.IncidentId}.aspx`;
      // Check the object structure directly to avoid JSON-encoding false negatives
      // (e.g. backslashes in names are escaped in JSON.stringify output)
      const card = response.cardsV2?.[0]?.card;
      const widget = card?.sections?.[0]?.widgets?.[0]?.decoratedText;
      const linkUrl = widget?.button?.onClick?.openLink?.url;
      return widget?.text === incident.Name && linkUrl === expectedUrl;
    }
  ),
  { numRuns: 100 }
);
console.log('Property 11: PASSED');

// Property 12: Error response always contains the error message text
// Validates: Requirements 6.3, 6.5
console.log('Running Property 12: Error response always contains the error message text');
fc.assert(
  fc.property(
    fc.string({ minLength: 1 }),
    (msg: string) => {
      const response = buildErrorResponse(new Error(msg));
      return response.text !== undefined && response.text.includes(msg);
    }
  ),
  { numRuns: 100 }
);
console.log('Property 12: PASSED');

console.log('All ResponseBuilder properties passed!');
