# Design Document: SpiraGchat (spira-bridge)

## Overview

SpiraGchat is a Google Apps Script (GAS) Chat App that bridges Google Chat spaces and Inflectra Spira ALM. When a user sends a message in a configured Chat space, the bot creates a corresponding Incident in Spira and replies with a card containing a direct link to the new ticket.

The system is built entirely on GAS, deployed via `@google/clasp`, and uses only GAS built-in services (`UrlFetchApp`, `PropertiesService`) for I/O. There is no server, no database, and no async runtime — every execution is a synchronous, stateless request/response cycle triggered by a Google Chat event.

### Key Design Constraints

- **GAS global scope**: TypeScript is transpiled to `.gs` files that share a single global namespace. There are no ES module imports at runtime. All inter-module communication happens through globally-scoped functions and objects.
- **Synchronous only**: `UrlFetchApp.fetch` is synchronous. No `async`/`await`, no Promises.
- **Tests run in Node, never in GAS**: The test suite (Cucumber.js + Chai + ts-node) runs locally. GAS globals must be stubbed.
- **Secrets in PropertiesService**: No credentials in source code.

---

## Architecture

### Component Diagram

```mermaid
graph TD
    GChat["Google Chat Runtime"]
    CH["ChatHandler.ts\n(onMessage / onAddToSpace / onRemoveFromSpace)"]
    MP["MessageParser.ts\n(parseMessage)"]
    RT["Router.ts\n(getCredentials)"]
    SC["SpiraClient.ts\n(createIncident)"]
    RB["ResponseBuilder.ts\n(buildSuccessCard / buildErrorResponse)"]
    PS["PropertiesService\n(GAS built-in)"]
    UF["UrlFetchApp\n(GAS built-in)"]
    Spira["Inflectra Spira\nREST API v5.0"]

    GChat -->|"event object"| CH
    CH -->|"event.message"| MP
    CH -->|"event.space.name"| RT
    RT -->|"getScriptProperties()"| PS
    CH -->|"parsed + credentials"| SC
    SC -->|"UrlFetchApp.fetch()"| UF
    UF -->|"HTTP POST"| Spira
    Spira -->|"Incident JSON"| UF
    UF -->|"HTTPResponse"| SC
    SC -->|"Incident object"| CH
    CH -->|"incident + credentials"| RB
    RB -->|"Card / text response"| CH
    CH -->|"return value"| GChat
```

### Data Flow

```
Google Chat event
  └─► ChatHandler.onMessage(event)
        ├─► MessageParser.parseMessage(event)        → { title, description, senderName }
        ├─► Router.getCredentials(event.space.name)  → { url, username, apiKey, projectId, incidentTypeId }
        ├─► SpiraClient.createIncident(payload, creds) → SpiraIncident
        └─► ResponseBuilder.buildSuccessCard(incident, creds) → ChatMessage
              └─► return to Google Chat runtime
```

On error at any step, `ChatHandler` catches the exception and delegates to `ResponseBuilder.buildErrorResponse(error)`.

---

## Components and Interfaces

### GAS Global Scope Strategy

GAS compiles all `.ts` files in `src/` into `.gs` files that share one global namespace. There are no `import`/`export` statements at runtime. The strategy is:

- Each module file declares its public functions as **plain top-level functions** (no `export` keyword in the compiled output).
- TypeScript `export` keywords are used in source for IDE tooling and type-checking only; `clasp` strips them during push.
- `ChatHandler.ts` calls `parseMessage(...)`, `getCredentials(...)`, `createIncident(...)`, and `buildSuccessCard(...)` directly by name — they are available globally at runtime.
- In tests (Node), each module file is `require()`d via ts-node, and the exported functions are used normally as TypeScript exports.

This means the source files use `export function foo()` syntax, which works in both environments:
- **Node/tests**: standard TypeScript module exports
- **GAS runtime**: clasp compiles to global functions (the `export` keyword is dropped)

### ChatHandler.ts

Entry point for all Google Chat lifecycle events. Contains no business logic.

```typescript
// Public interface (GAS top-level functions)
function onMessage(event: GoogleChatEvent): ChatMessage
function onAddToSpace(event: GoogleChatEvent): ChatMessage
function onRemoveFromSpace(event: GoogleChatEvent): void
```

Responsibilities:
- Receive raw GAS event objects
- Orchestrate calls to MessageParser → Router → SpiraClient → ResponseBuilder
- Catch all errors and delegate to `buildErrorResponse`
- Return the `ChatMessage` object to the GAS runtime

### MessageParser.ts

Pure function module. No I/O, no side effects.

```typescript
export interface ParsedMessage {
  title: string;        // stripped text, truncated to 50 chars for Spira Name
  fullText: string;     // stripped text, full length for Spira Description
  senderName: string;   // display name or "Unknown Sender"
}

export function parseMessage(event: GoogleChatEvent): ParsedMessage
```

Responsibilities:
- Extract `event.message.text`
- Strip `<users/{userId}>` mention tokens via regex
- Apply whitespace fallback: `"(No message text provided)"`
- Extract `event.message.sender.displayName` with `"Unknown Sender"` fallback

### Router.ts

Reads configuration from PropertiesService. Accepts `spaceId` for future multi-space routing.

```typescript
export interface SpiraCredentials {
  url: string;            // SPIRA_URL
  username: string;       // SPIRA_USERNAME
  apiKey: string;         // SPIRA_API_KEY
  projectId: number;      // SPIRA_PROJECT_ID (parsed to int)
  incidentTypeId: number; // SPIRA_INCIDENT_TYPE_ID (parsed to int)
}

export function getCredentials(spaceId: string): SpiraCredentials
```

Responsibilities:
- Call `PropertiesService.getScriptProperties().getProperties()`
- Validate all five required keys are present and non-empty
- Throw `Error("Missing required configuration key: SPIRA_URL")` (etc.) on any missing key
- Parse `projectId` and `incidentTypeId` to integers

### SpiraClient.ts

Handles all HTTP communication with the Spira REST API.

```typescript
export interface SpiraIncidentPayload {
  Name: string;
  Description: string;
  IncidentTypeId: number;
}

export interface SpiraIncident {
  IncidentId: number;
  Name: string;
  Description: string;
  IncidentTypeId: number;
  ProjectId: number;
  // ...other fields returned by Spira
}

export function createIncident(
  payload: SpiraIncidentPayload,
  credentials: SpiraCredentials
): SpiraIncident
```

Responsibilities:
- Construct the POST URL: `{url}/services/v5_0/RestService.svc/projects/{projectId}/incidents`
- Set headers: `username`, `api-key`, `Content-Type: application/json`, `Accept: application/json`
- Set `muteHttpExceptions: true`
- On 2xx: parse and return the response JSON as `SpiraIncident`
- On non-2xx: log via `console.error` and throw `Error("Spira API error {statusCode}: {body}")`
- On `UrlFetchApp.fetch` throw: log via `console.error` and re-throw `Error("Network error: {original message}")`

### ResponseBuilder.ts

Pure function module. Constructs Google Chat API response objects.

```typescript
export interface ChatMessage {
  text?: string;
  cardsV2?: CardWithId[];
}

export function buildSuccessCard(
  incident: SpiraIncident,
  credentials: SpiraCredentials
): ChatMessage

export function buildErrorResponse(error: Error): ChatMessage
```

Responsibilities:
- `buildSuccessCard`: construct a `cardsV2` card with the incident name and a hyperlink to `{url}/{projectId}/Incident/{incidentId}.aspx`
- `buildErrorResponse`: construct a `{ text: "..." }` response with sarcastic tone and the error message embedded

---

## Data Models

### PropertiesService Key Schema

| Key | Type | Example | Description |
|-----|------|---------|-------------|
| `SPIRA_URL` | string | `https://myco.spiraservice.net` | Base URL of the Spira instance, no trailing slash |
| `SPIRA_USERNAME` | string | `jsmith` | Spira username for API authentication |
| `SPIRA_API_KEY` | string | `{xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}` | Spira API key, including curly braces |
| `SPIRA_PROJECT_ID` | string (int) | `1` | Numeric Spira project ID |
| `SPIRA_INCIDENT_TYPE_ID` | string (int) | `3` | Numeric Spira incident type ID |

All values are stored as strings in PropertiesService. `SPIRA_PROJECT_ID` and `SPIRA_INCIDENT_TYPE_ID` are parsed to integers by the Router before use.

### Google Chat Event Shape (relevant fields)

```typescript
interface GoogleChatEvent {
  type: "MESSAGE" | "ADDED_TO_SPACE" | "REMOVED_FROM_SPACE";
  space: {
    name: string;  // e.g. "spaces/AAABBBCCC"
  };
  message: {
    text: string;
    sender: {
      displayName: string;
    };
  };
}
```

### Spira API Request — Create Incident

**Endpoint**: `POST {SPIRA_URL}/services/v5_0/RestService.svc/projects/{projectId}/incidents`

**Headers**:
```
username: {SPIRA_USERNAME}
api-key: {SPIRA_API_KEY}
Content-Type: application/json
Accept: application/json
```

**Request body**:
```json
{
  "Name": "First 50 chars of stripped message text",
  "Description": "Full stripped message text\nSuggested by: Display Name",
  "IncidentTypeId": 3
}
```

### Spira API Response — Created Incident (relevant fields)

```json
{
  "IncidentId": 42,
  "Name": "First 50 chars of stripped message text",
  "Description": "Full stripped message text\nSuggested by: Display Name",
  "IncidentTypeId": 3,
  "ProjectId": 1
}
```

The full response contains many additional fields (status, priority, dates, etc.) which are ignored by SpiraGchat.

### Google Chat Card Response (success)

```json
{
  "cardsV2": [
    {
      "cardId": "spira-incident-card",
      "card": {
        "header": {
          "title": "Incident Created",
          "subtitle": "Spira #42"
        },
        "sections": [
          {
            "widgets": [
              {
                "decoratedText": {
                  "text": "First 50 chars of stripped message text",
                  "button": {
                    "text": "View in Spira",
                    "onClick": {
                      "openLink": {
                        "url": "https://myco.spiraservice.net/1/Incident/42.aspx"
                      }
                    }
                  }
                }
              }
            ]
          }
        ]
      }
    }
  ]
}
```

### Google Chat Text Response (error)

```json
{
  "text": "Well, that went spectacularly wrong. 🎉 Spira API error 401: Access Denied. Check your API key and try again."
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Mention stripping removes all bot mention tokens

*For any* message text containing zero or more `<users/{userId}>` tokens, the result of `parseMessage` shall contain no remaining `<users/...>` substrings.

**Validates: Requirements 2.2**

---

### Property 2: Whitespace-only text after stripping produces the fallback title

*For any* string that is empty or composed entirely of whitespace characters after all mention tokens are stripped, `parseMessage` shall return `"(No message text provided)"` as both `title` and `fullText`.

**Validates: Requirements 2.3**

---

### Property 3: Non-empty text is preserved after stripping

*For any* message text that is non-empty and non-whitespace after mention stripping, `parseMessage` shall return that stripped text as `fullText` (unchanged beyond mention removal).

**Validates: Requirements 2.1, 2.2**

---

### Property 4: Missing PropertiesService keys cause a named error

*For any* non-empty subset of the five required configuration keys (`SPIRA_URL`, `SPIRA_USERNAME`, `SPIRA_API_KEY`, `SPIRA_PROJECT_ID`, `SPIRA_INCIDENT_TYPE_ID`) that is absent from PropertiesService, `getCredentials` shall throw an `Error` whose message contains the name of at least one missing key.

**Validates: Requirements 3.4**

---

### Property 5: Incident Name is always the first 50 characters of stripped text

*For any* stripped message text of any length, the `Name` field in the constructed `SpiraIncidentPayload` shall equal `strippedText.slice(0, 50)` — which is the full text when length ≤ 50 and the first 50 characters when length > 50.

**Validates: Requirements 4.1, 4.2**

---

### Property 6: Incident Description always follows the prescribed format

*For any* `(strippedText, senderName)` pair, the `Description` field in the constructed `SpiraIncidentPayload` shall equal the string `` `${strippedText}\nSuggested by: ${senderName}` ``.

**Validates: Requirements 4.3**

---

### Property 7: Incident payload always contains the three required fields with correct values

*For any* `(strippedText, senderName, incidentTypeId)` triple, the constructed `SpiraIncidentPayload` shall contain `Name`, `Description`, and `IncidentTypeId` fields, where `IncidentTypeId` equals the integer value from credentials.

**Validates: Requirements 4.4, 4.5**

> *Note: Properties 5, 6, and 7 together cover all payload construction requirements. Property 7 consolidates the structural check; Properties 5 and 6 verify the field values.*

---

### Property 8: SpiraClient constructs the correct request URL and headers

*For any* `(spiraUrl, projectId, username, apiKey)` combination, `createIncident` shall call `UrlFetchApp.fetch` with a URL equal to `` `${spiraUrl}/services/v5_0/RestService.svc/projects/${projectId}/incidents` `` and options containing headers `username`, `api-key`, and `Content-Type: application/json`, plus `muteHttpExceptions: true`.

**Validates: Requirements 5.1, 5.2, 5.3, 5.7**

---

### Property 9: SpiraClient returns parsed Incident on 2xx response

*For any* valid JSON response body and HTTP status code in the range 200–299, `createIncident` shall return an object equal to the parsed JSON of the response body.

**Validates: Requirements 5.4**

---

### Property 10: SpiraClient throws on non-2xx response

*For any* HTTP status code outside the range 200–299, `createIncident` shall throw an `Error` whose message contains the status code.

**Validates: Requirements 5.5**

---

### Property 11: Success card contains incident name and correctly formatted URL

*For any* `SpiraIncident` with an `IncidentId` and `Name`, and any `SpiraCredentials` with `url` and `projectId`, `buildSuccessCard` shall return a `cardsV2` object whose serialized form contains the incident `Name` and the URL `` `${url}/${projectId}/Incident/${incidentId}.aspx` ``.

**Validates: Requirements 6.1, 6.2**

---

### Property 12: Error response always contains the error message text

*For any* `Error` object, `buildErrorResponse` shall return an object with a `text` field that contains the error's `message` string.

**Validates: Requirements 6.3, 6.5**

---

## Error Handling Strategy

### Error Taxonomy

| Layer | Error Condition | Handling |
|-------|----------------|----------|
| Router | Missing/empty PropertiesService key | Throw `Error("Missing required configuration key: {KEY_NAME}")` |
| SpiraClient | Non-2xx HTTP response | `console.error` + throw `Error("Spira API error {code}: {body}")` |
| SpiraClient | `UrlFetchApp.fetch` throws | `console.error` + throw `Error("Network error contacting Spira: {original}")` |
| SpiraClient | Invalid JSON in response body | Let `JSON.parse` throw naturally; caught by ChatHandler |
| ChatHandler | Any thrown error | Catch all, pass to `ResponseBuilder.buildErrorResponse(error)` |
| ResponseBuilder | N/A | Pure functions; no I/O errors possible |

### Error Propagation

```
Router throws
  └─► ChatHandler catch
        └─► buildErrorResponse(error) → { text: "sarcastic message + error.message" }

SpiraClient throws
  └─► ChatHandler catch
        └─► buildErrorResponse(error) → { text: "sarcastic message + error.message" }
```

The `ChatHandler` is the single error boundary. All errors from downstream modules bubble up to it and are converted to user-visible Chat messages. No error is silently swallowed.

### Logging

- `console.error` is used in `SpiraClient` before re-throwing, so the GAS execution log captures the raw HTTP error details.
- `ChatHandler` does not log errors itself — the downstream module that first encounters the error is responsible for logging.

---

## Testing Architecture

### Overview

Tests run in Node.js using Cucumber.js + ts-node + Chai. They are never pushed to GAS. The `.claspignore` file excludes the `tests/` directory.

### Directory Structure

```
tests/
  features/
    message-parsing.feature       # Req 2: ParseMessage behavior
    incident-creation.feature     # Req 4+5: Payload construction + HTTP
    routing.feature               # Req 3: Router / PropertiesService
    response-building.feature     # Req 6: Card and error responses
  step-definitions/
    message-parsing.steps.ts
    incident-creation.steps.ts
    routing.steps.ts
    response-building.steps.ts
  support/
    mocks.ts    # Stub UrlFetchApp, PropertiesService, console
    world.ts    # Cucumber World: shared state between steps

src/
  ChatHandler.ts
  MessageParser.ts
  Router.ts
  SpiraClient.ts
  ResponseBuilder.ts
```

### GAS Global Stub Strategy

GAS built-ins (`UrlFetchApp`, `PropertiesService`) do not exist in Node. They are stubbed in `tests/support/mocks.ts` and attached to the Node `global` object before any module under test is loaded.

```typescript
// tests/support/mocks.ts

export interface MockHttpResponse {
  getResponseCode(): number;
  getContentText(): string;
}

// Mutable state for test control
export let mockFetchResponse: MockHttpResponse = {
  getResponseCode: () => 200,
  getContentText: () => '{"IncidentId":1,"Name":"test"}',
};

export let mockProperties: Record<string, string> = {};

// Attach stubs to global scope (mirrors GAS runtime)
(global as any).UrlFetchApp = {
  fetch: (_url: string, _options: object) => mockFetchResponse,
};

(global as any).PropertiesService = {
  getScriptProperties: () => ({
    getProperties: () => mockProperties,
  }),
};
```

Step definitions import from `mocks.ts` to configure mock behavior per scenario:

```typescript
// In a step definition
import { mockProperties, mockFetchResponse } from '../support/mocks';

Given('PropertiesService has all required keys', () => {
  mockProperties = {
    SPIRA_URL: 'https://test.spiraservice.net',
    SPIRA_USERNAME: 'testuser',
    SPIRA_API_KEY: '{test-key}',
    SPIRA_PROJECT_ID: '1',
    SPIRA_INCIDENT_TYPE_ID: '3',
  };
});
```

### Property-Based Testing

Property tests are written using [fast-check](https://github.com/dubzzz/fast-check), a TypeScript-native property-based testing library. Each property test runs a minimum of 100 iterations.

Property tests are co-located with Cucumber step definitions and invoked from within Cucumber steps, or run as a separate `npm test:properties` script using ts-node directly.

Each property test is tagged with a comment referencing the design property:

```typescript
// Feature: spira-bridge, Property 1: Mention stripping removes all bot mention tokens
fc.assert(
  fc.property(
    fc.string(), // arbitrary message text
    (text) => {
      const event = buildMockEvent(text);
      const result = parseMessage(event);
      return !/<users\/[^>]+>/.test(result.fullText);
    }
  ),
  { numRuns: 100 }
);
```

### Test Configuration

**`package.json` scripts**:
```json
{
  "scripts": {
    "test": "cucumber-js --require ts-node/register tests/features/**/*.feature",
    "test:properties": "ts-node tests/properties/run-all.ts"
  }
}
```

**`tsconfig.json`** (for tests): includes `tests/` in compilation, excludes from clasp push via `.claspignore`.

**`.claspignore`**:
```
tests/
node_modules/
*.test.ts
tsconfig.json
package.json
```

### Testing Strategy

**Unit / BDD tests (Cucumber.js + Chai)**:
- Verify specific examples and lifecycle behavior
- Cover `onAddToSpace`, `onRemoveFromSpace`, error propagation through `ChatHandler`
- Cover Router credential reading and validation examples
- Cover SpiraClient HTTP error handling examples

**Property tests (fast-check)**:
- Properties 1–12 above, each with ≥ 100 iterations
- Focus on pure functions: `parseMessage`, `getCredentials`, payload construction in `SpiraClient`, `buildSuccessCard`, `buildErrorResponse`
- `UrlFetchApp` is mocked for SpiraClient property tests

**Integration tests**: Not in scope for MVP. Manual testing against a real Spira sandbox instance is the integration verification path.

**What is NOT tested**:
- GAS runtime wiring (the `onMessage` function being called by Google Chat) — this is a SMOKE concern verified by deploying and sending a test message
- PropertiesService persistence — tested by the GAS runtime itself
- Visual appearance of Chat cards — verified manually in the Chat UI
