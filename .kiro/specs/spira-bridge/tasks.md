# Implementation Plan: SpiraGchat (spira-bridge)

## Overview

Implement SpiraGchat as five TypeScript modules pushed to Google Apps Script via `@google/clasp`. Each module is built and tested incrementally: pure functions first (MessageParser, ResponseBuilder), then I/O-dependent modules (Router, SpiraClient), and finally the orchestrating ChatHandler. The Cucumber.js + fast-check test suite runs in Node and is never pushed to GAS.

## Tasks

- [x] 1. Set up project scaffold and test infrastructure
  - Initialise `package.json` with dependencies: `@google/clasp`, `cucumber-js`, `ts-node`, `chai`, `fast-check`, and their `@types` packages
  - Create `tsconfig.json` with `include: ["src/**/*", "tests/**/*"]` and `strict: true`
  - Create `.claspignore` excluding `tests/`, `node_modules/`, `*.test.ts`, `tsconfig.json`, `package.json`
  - Create `appsscript.json` with `runtimeVersion: "V8"` and `oauthScopes` for Chat and external requests
  - Create empty source files: `src/ChatHandler.ts`, `src/MessageParser.ts`, `src/Router.ts`, `src/SpiraClient.ts`, `src/ResponseBuilder.ts`
  - Create `tests/support/mocks.ts` with `UrlFetchApp` and `PropertiesService` stubs attached to `global`, plus mutable `mockFetchResponse` and `mockProperties` exports
  - Create `tests/support/world.ts` as the Cucumber World with shared state fields
  - Add `test` script to `package.json`: `cucumber-js --require ts-node/register "tests/features/**/*.feature" --require "tests/step-definitions/**/*.ts"`
  - _Requirements: 7.1, 8.1_

- [x] 2. Implement MessageParser
  - [x] 2.1 Implement `parseMessage` in `src/MessageParser.ts`
    - Define `ParsedMessage` interface (`title`, `fullText`, `senderName`)
    - Define `GoogleChatEvent` interface (relevant fields only)
    - Strip `<users/{userId}>` mention tokens via regex
    - Apply whitespace fallback `"(No message text provided)"` for empty/whitespace-only text after stripping
    - Truncate `title` to 50 characters from stripped text
    - Extract `sender.displayName` with `"Unknown Sender"` fallback
    - Export `parseMessage` as a named export
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ]* 2.2 Write property test — Property 1: Mention stripping removes all bot mention tokens
    - **Property 1: Mention stripping removes all bot mention tokens**
    - Use `fc.string()` to generate arbitrary message text; assert `result.fullText` contains no `<users/...>` substrings
    - **Validates: Requirements 2.2**

  - [ ]* 2.3 Write property test — Property 2: Whitespace-only text produces fallback
    - **Property 2: Whitespace-only text after stripping produces the fallback title**
    - Generate strings that are empty or whitespace-only after mention removal; assert both `title` and `fullText` equal `"(No message text provided)"`
    - **Validates: Requirements 2.3**

  - [ ]* 2.4 Write property test — Property 3: Non-empty text is preserved after stripping
    - **Property 3: Non-empty text is preserved after stripping**
    - Generate non-empty, non-whitespace strings (after mention removal); assert `fullText` equals the stripped text unchanged
    - **Validates: Requirements 2.1, 2.2**

  - [ ]* 2.5 Write Cucumber feature and step definitions for MessageParser
    - Create `tests/features/message-parsing.feature` covering: normal message, mention-only message, empty message, missing displayName
    - Create `tests/step-definitions/message-parsing.steps.ts` importing `parseMessage` and using Chai assertions
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3. Checkpoint — Ensure all MessageParser tests pass
  - Run `npm test` and confirm all message-parsing scenarios and properties pass. Ask the user if questions arise.

- [x] 4. Implement ResponseBuilder
  - [x] 4.1 Implement `buildSuccessCard` and `buildErrorResponse` in `src/ResponseBuilder.ts`
    - Define `ChatMessage`, `CardWithId`, and supporting card interfaces
    - `buildSuccessCard`: construct `cardsV2` card with `cardId: "spira-incident-card"`, header (`"Incident Created"`, `"Spira #${incidentId}"`), and a `decoratedText` widget with incident `Name` and a `"View in Spira"` button linking to `${url}/${projectId}/Incident/${incidentId}.aspx`
    - `buildErrorResponse`: construct `{ text: "..." }` with sarcastic prefix and `error.message` embedded
    - Export both functions as named exports
    - _Requirements: 6.1, 6.2, 6.3, 6.5_

  - [ ]* 4.2 Write property test — Property 11: Success card contains incident name and correctly formatted URL
    - **Property 11: Success card contains incident name and correctly formatted URL**
    - Use `fc.record` to generate arbitrary `SpiraIncident` and `SpiraCredentials`; assert serialised card contains `incident.Name` and the URL `${url}/${projectId}/Incident/${incidentId}.aspx`
    - **Validates: Requirements 6.1, 6.2**

  - [ ]* 4.3 Write property test — Property 12: Error response always contains the error message text
    - **Property 12: Error response always contains the error message text**
    - Use `fc.string()` to generate arbitrary error messages; assert `buildErrorResponse(new Error(msg)).text` contains `msg`
    - **Validates: Requirements 6.3, 6.5**

  - [ ]* 4.4 Write Cucumber feature and step definitions for ResponseBuilder
    - Create `tests/features/response-building.feature` covering: success card structure, URL format, error text presence
    - Create `tests/step-definitions/response-building.steps.ts` using Chai assertions
    - _Requirements: 6.1, 6.2, 6.3, 6.5_

- [x] 5. Checkpoint — Ensure all ResponseBuilder tests pass
  - Run `npm test` and confirm all response-building scenarios and properties pass. Ask the user if questions arise.

- [x] 6. Implement Router
  - [x] 6.1 Implement `getCredentials` in `src/Router.ts`
    - Define `SpiraCredentials` interface (`url`, `username`, `apiKey`, `projectId`, `incidentTypeId`)
    - Call `PropertiesService.getScriptProperties().getProperties()`
    - Validate all five keys (`SPIRA_URL`, `SPIRA_USERNAME`, `SPIRA_API_KEY`, `SPIRA_PROJECT_ID`, `SPIRA_INCIDENT_TYPE_ID`) are present and non-empty; throw `Error("Missing required configuration key: ${key}")` for the first missing key
    - Parse `SPIRA_PROJECT_ID` and `SPIRA_INCIDENT_TYPE_ID` to integers with `parseInt`
    - Accept `spaceId: string` as parameter (unused in MVP, reserved for future routing)
    - Export `getCredentials` as a named export
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 7.2_

  - [ ]* 6.2 Write property test — Property 4: Missing PropertiesService keys cause a named error
    - **Property 4: Missing PropertiesService keys cause a named error**
    - Use `fc.subarray` over the five key names to generate non-empty subsets of missing keys; set `mockProperties` to omit those keys; assert `getCredentials` throws an `Error` whose message contains at least one missing key name
    - **Validates: Requirements 3.4**

  - [ ]* 6.3 Write Cucumber feature and step definitions for Router
    - Create `tests/features/routing.feature` covering: all keys present, each key missing individually, integer parsing of project/type IDs
    - Create `tests/step-definitions/routing.steps.ts` using `mockProperties` from `mocks.ts` and Chai assertions
    - _Requirements: 3.2, 3.3, 3.4, 3.5_

- [x] 7. Checkpoint — Ensure all Router tests pass
  - Run `npm test` and confirm all routing scenarios and properties pass. Ask the user if questions arise.

- [x] 8. Implement SpiraClient
  - [x] 8.1 Implement `createIncident` in `src/SpiraClient.ts`
    - Define `SpiraIncidentPayload` interface (`Name`, `Description`, `IncidentTypeId`)
    - Define `SpiraIncident` interface (`IncidentId`, `Name`, `Description`, `IncidentTypeId`, `ProjectId`)
    - Construct POST URL: `${credentials.url}/services/v5_0/RestService.svc/projects/${credentials.projectId}/incidents`
    - Set headers: `username`, `api-key`, `Content-Type: application/json`, `Accept: application/json`
    - Set `muteHttpExceptions: true` and `method: "post"` in `UrlFetchApp` options
    - Serialize payload with `JSON.stringify`
    - On 2xx: parse response body with `JSON.parse` and return as `SpiraIncident`
    - On non-2xx: `console.error` status + body, throw `Error("Spira API error ${code}: ${body}")`
    - On `UrlFetchApp.fetch` throw: `console.error`, re-throw `Error("Network error contacting Spira: ${original.message}")`
    - Export `createIncident` as a named export
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [ ]* 8.2 Write property test — Property 5: Incident Name is always the first 50 characters of stripped text
    - **Property 5: Incident Name is always the first 50 characters of stripped text**
    - Use `fc.string()` to generate arbitrary stripped text; assert `payload.Name === strippedText.slice(0, 50)`
    - **Validates: Requirements 4.1, 4.2**

  - [ ]* 8.3 Write property test — Property 6: Incident Description always follows the prescribed format
    - **Property 6: Incident Description always follows the prescribed format**
    - Use `fc.tuple(fc.string(), fc.string())` for `(strippedText, senderName)`; assert `payload.Description === \`${strippedText}\nSuggested by: ${senderName}\``
    - **Validates: Requirements 4.3**

  - [ ]* 8.4 Write property test — Property 7: Incident payload always contains the three required fields
    - **Property 7: Incident payload always contains the three required fields with correct values**
    - Use `fc.record` to generate arbitrary `(strippedText, senderName, incidentTypeId)`; assert payload has `Name`, `Description`, and `IncidentTypeId` equal to the integer from credentials
    - **Validates: Requirements 4.4, 4.5**

  - [ ]* 8.5 Write property test — Property 8: SpiraClient constructs the correct request URL and headers
    - **Property 8: SpiraClient constructs the correct request URL and headers**
    - Use `fc.record` to generate arbitrary `(spiraUrl, projectId, username, apiKey)`; capture the URL and options passed to the `UrlFetchApp` stub; assert URL equals `${spiraUrl}/services/v5_0/RestService.svc/projects/${projectId}/incidents` and headers contain `username`, `api-key`, `Content-Type: application/json`, and `muteHttpExceptions: true`
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.7**

  - [ ]* 8.6 Write property test — Property 9: SpiraClient returns parsed Incident on 2xx response
    - **Property 9: SpiraClient returns parsed Incident on 2xx response**
    - Use `fc.integer({min: 200, max: 299})` for status and `fc.record` for a valid incident JSON body; configure `mockFetchResponse` accordingly; assert return value deep-equals the parsed JSON
    - **Validates: Requirements 5.4**

  - [ ]* 8.7 Write property test — Property 10: SpiraClient throws on non-2xx response
    - **Property 10: SpiraClient throws on non-2xx response**
    - Use `fc.integer` excluding 200–299 for status codes; configure `mockFetchResponse`; assert `createIncident` throws an `Error` whose message contains the status code
    - **Validates: Requirements 5.5**

  - [ ]* 8.8 Write Cucumber feature and step definitions for SpiraClient / incident creation
    - Create `tests/features/incident-creation.feature` covering: successful creation, 401 error, 500 error, network failure, payload field values
    - Create `tests/step-definitions/incident-creation.steps.ts` using `mockFetchResponse` from `mocks.ts` and Chai assertions
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [x] 9. Checkpoint — Ensure all SpiraClient tests pass
  - Run `npm test` and confirm all incident-creation scenarios and properties pass. Ask the user if questions arise.

- [x] 10. Implement ChatHandler and wire all modules together
  - [x] 10.1 Implement `onMessage` in `src/ChatHandler.ts`
    - Import (for Node/type-checking) `parseMessage`, `getCredentials`, `createIncident`, `buildSuccessCard`, `buildErrorResponse`
    - Call `parseMessage(event)` → `ParsedMessage`
    - Call `getCredentials(event.space.name)` → `SpiraCredentials`
    - Construct `SpiraIncidentPayload`: `Name = parsed.title`, `Description = \`${parsed.fullText}\nSuggested by: ${parsed.senderName}\``, `IncidentTypeId = credentials.incidentTypeId`
    - Call `createIncident(payload, credentials)` → `SpiraIncident`
    - Call `buildSuccessCard(incident, credentials)` and return the result
    - Wrap the entire body in `try/catch`; on any error call `buildErrorResponse(error)` and return the result
    - _Requirements: 1.1, 3.1, 4.3, 6.4, 8.2_

  - [x] 10.2 Implement `onAddToSpace` in `src/ChatHandler.ts`
    - Return `{ text: "SpiraGchat is ready! Send a message to create a Spira Incident." }`
    - _Requirements: 1.2_

  - [x] 10.3 Implement `onRemoveFromSpace` in `src/ChatHandler.ts`
    - Log removal via `console.log` and return `void`
    - _Requirements: 1.3_

  - [x] 10.4 Declare `onMessage`, `onAddToSpace`, `onRemoveFromSpace` as top-level (non-exported) functions for GAS runtime compatibility
    - Ensure the functions are accessible as GAS top-level globals (no `export` on the function declarations themselves, or use a GAS-compatible export pattern per the design's global scope strategy)
    - _Requirements: 1.4, 8.1_

  - [ ]* 10.5 Write Cucumber feature and step definitions for ChatHandler routing
    - Create `tests/features/routing.feature` (or extend existing) covering: full happy-path through ChatHandler, error propagation from Router, error propagation from SpiraClient
    - Create or extend `tests/step-definitions/routing.steps.ts` to exercise `onMessage` end-to-end using all stubs
    - _Requirements: 1.1, 6.4, 8.2, 8.3_

- [x] 11. Final checkpoint — Ensure all tests pass
  - Run `npm test` and confirm every feature file and all property tests pass with zero failures. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests (Properties 1–12) validate universal correctness guarantees using fast-check with ≥ 100 iterations each
- Unit/BDD tests (Cucumber + Chai) validate specific examples and lifecycle behaviour
- No task in this list requires deploying to GAS or running the app manually — integration smoke-testing is out of scope for the coding agent
