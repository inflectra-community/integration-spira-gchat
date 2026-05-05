# Design Document: SpiraGchat Node.js Rewrite (spira-gchat-node)

## Overview

SpiraGchat is a Google Chat App (Bot) that bridges Google Chat spaces and Inflectra Spira ALM. When a user sends a message in a configured Chat space, the bot creates a corresponding Incident in Spira and replies with a card containing a direct link to the new ticket.

This document describes the Node.js rewrite of the original Google Apps Script implementation. The GAS runtime is replaced with a Node.js 20 HTTP Cloud Function (GCP Cloud Functions 2nd gen). The HTTP trigger URL is registered in the Google Chat API configuration, replacing the Apps Script connection.

### Key Design Decisions

- **No GAS globals**: All modules use standard ES `import`/`export`. No `UrlFetchApp`, no `PropertiesService`, no global scope tricks.
- **`axios` for HTTP**: Replaces `UrlFetchApp`. Supports async/await and is easily mockable in tests.
- **`process.env` for config**: Replaces `PropertiesService`. In production, env vars are set in the Cloud Function configuration. Locally, `dotenv` loads them from `.env`.
- **`google-auth-library` for request verification**: Google Chat sends a signed Bearer JWT with every request. The GAS runtime handled this automatically; in the HTTP model we must verify it ourselves.
- **`@google-cloud/functions-framework`**: Provides the Cloud Functions-compatible HTTP handler interface. The same handler function also works with Express for local development.
- **Async throughout**: Unlike GAS (synchronous only), Node.js uses `async`/`await` for all I/O.

### Modules Reused from GAS Implementation

The following modules are pure TypeScript with no GAS dependencies and are carried over with minimal changes:

| Module | Changes Required |
|--------|-----------------|
| `MessageParser.ts` | None — pure functions, no I/O |
| `ResponseBuilder.ts` | None — pure functions, no I/O |
| `Router.ts` | Replace `PropertiesService.getScriptProperties().getProperties()` with `process.env` |
| `SpiraClient.ts` | Replace `UrlFetchApp.fetch` with `axios.post`; add `async`/`await` |
| `ChatHandler.ts` | Complete rewrite as Express/Cloud Function HTTP handler |

---

## Architecture

### Component Diagram

```mermaid
graph TD
    GChat["Google Chat\n(HTTP POST)"]
    CF["Cloud Function / Express\n(HTTP trigger)"]
    AV["Auth Verifier\n(google-auth-library)"]
    CH["ChatHandler.ts\n(chatHandler)"]
    MP["MessageParser.ts\n(parseMessage)"]
    RT["Router.ts\n(getCredentials)"]
    SC["SpiraClient.ts\n(createIncident)"]
    RB["ResponseBuilder.ts\n(buildSuccessCard / buildErrorResponse)"]
    ENV["process.env\n(env vars / .env file)"]
    AX["axios\n(HTTP client)"]
    Spira["Inflectra Spira\nREST API v5.0"]

    GChat -->|"POST /\nAuthorization: Bearer <jwt>"| CF
    CF -->|"req, res"| CH
    CH -->|"Bearer token"| AV
    AV -->|"valid / 401"| CH
    CH -->|"event.message"| MP
    CH -->|"event.space.name"| RT
    RT -->|"process.env"| ENV
    CH -->|"parsed + credentials"| SC
    SC -->|"axios.post()"| AX
    AX -->|"HTTP POST"| Spira
    Spira -->|"Incident JSON"| AX
    AX -->|"AxiosResponse"| SC
    SC -->|"SpiraIncident"| CH
    CH -->|"incident + credentials"| RB
    RB -->|"ChatMessage"| CH
    CH -->|"res.json(chatMessage)"| GChat
```

### Data Flow

```
HTTP POST from Google Chat
  └─► chatHandler(req, res)
        ├─► verifyGoogleChatToken(req)          → void (throws on invalid)
        ├─► const event = req.body               → GoogleChatEvent
        ├─► [type === "MESSAGE"]
        │     ├─► MessageParser.parseMessage(event)          → ParsedMessage
        │     ├─► Router.getCredentials(event.space.name)    → SpiraCredentials
        │     ├─► SpiraClient.createIncident(payload, creds) → SpiraIncident
        │     └─► ResponseBuilder.buildSuccessCard(incident, creds) → ChatMessage
        │           └─► res.json(chatMessage)
        ├─► [type === "ADDED_TO_SPACE"]
        │     └─► res.json({ text: "SpiraGchat is ready! ..." })
        └─► [type === "REMOVED_FROM_SPACE"]
              └─► console.log(...); res.status(200).send()
```

On any error, `chatHandler` catches the exception and delegates to `ResponseBuilder.buildErrorResponse(error)`, then writes the result as a `200` JSON response (Google Chat requires `200` even for bot-level errors).

---

## Components and Interfaces

### ChatHandler.ts

The HTTP entry point. Replaces the GAS `onMessage`/`onAddToSpace`/`onRemoveFromSpace` global functions with a single Express-compatible request handler.

```typescript
import type { Request, Response } from 'express';

/**
 * Main HTTP handler — compatible with @google-cloud/functions-framework and Express.
 * Exported as a named export for Cloud Functions registration.
 */
export async function chatHandler(req: Request, res: Response): Promise<void>
```

Responsibilities:
- Verify the Bearer token via `verifyGoogleChatToken(req)` (throws `AuthError` on failure)
- Parse `req.body` as `GoogleChatEvent`
- Route on `event.type`: `MESSAGE` → full pipeline; `ADDED_TO_SPACE` → greeting; `REMOVED_FROM_SPACE` → log + 200
- Catch all errors; on `AuthError` return `401`; on all other errors return `200` with `buildErrorResponse`
- Write all successful responses as `res.status(200).json(chatMessage)`

### Auth Verifier (inline in ChatHandler.ts)

```typescript
/**
 * Verifies the Google Chat Bearer token in the Authorization header.
 * Skips verification if GOOGLE_CHAT_AUDIENCE is not set (local dev mode).
 * @throws AuthError if the token is present but invalid
 */
async function verifyGoogleChatToken(req: Request): Promise<void>
```

Uses `google-auth-library`'s `OAuth2Client.verifyIdToken()` to validate the JWT. The expected audience is `process.env.GOOGLE_CHAT_AUDIENCE` (the service account email configured in the Google Chat API).

```typescript
class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}
```

### MessageParser.ts

Unchanged from the GAS implementation. Pure functions, no I/O.

```typescript
export interface GoogleChatEvent {
  type?: string;
  space?: { name: string };
  message?: {
    text?: string;
    sender?: { displayName?: string };
  };
}

export interface ParsedMessage {
  title: string;      // stripped text, truncated to 50 chars
  fullText: string;   // stripped text, full length
  senderName: string; // display name or "Unknown Sender"
}

export function parseMessage(event: GoogleChatEvent): ParsedMessage
```

### Router.ts

Replaces `PropertiesService` with `process.env`. Interface is otherwise identical.

```typescript
export interface SpiraCredentials {
  url: string;
  username: string;
  apiKey: string;
  projectId: number;
  incidentTypeId: number;
}

/**
 * Retrieves Spira credentials from process.env for the given Chat space.
 * spaceId is accepted but unused in MVP — reserved for future multi-space routing.
 * @throws Error if any required env var is missing or empty
 */
export function getCredentials(spaceId: string): SpiraCredentials
```

Required environment variables: `SPIRA_URL`, `SPIRA_USERNAME`, `SPIRA_API_KEY`, `SPIRA_PROJECT_ID`, `SPIRA_INCIDENT_TYPE_ID`.

### SpiraClient.ts

Replaces `UrlFetchApp` with `axios`. Adds `async`/`await`. Interface is otherwise identical.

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
}

/**
 * Creates a new Incident in Spira via the REST API.
 * @throws Error on non-2xx HTTP response or network failure
 */
export async function createIncident(
  payload: SpiraIncidentPayload,
  credentials: SpiraCredentials
): Promise<SpiraIncident>
```

Implementation notes:
- Uses `axios.post(url, payload, { headers, validateStatus: () => true })` to prevent axios from throwing on non-2xx (mirrors the old `muteHttpExceptions: true` behavior)
- On non-2xx: `console.error` + throw `Error("Spira API error ${status}: ${body}")`
- On axios network error (no response): `console.error` + throw `Error("Network error contacting Spira: ${message}")`

### ResponseBuilder.ts

Unchanged from the GAS implementation. Pure functions, no I/O.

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

### Local Development Server (src/server.ts)

```typescript
import express from 'express';
import { chatHandler } from './ChatHandler';
import 'dotenv/config';

const app = express();
app.use(express.json());
app.post('/', chatHandler);
app.listen(process.env.PORT ?? 8080, () => {
  console.log(`SpiraGchat local server listening on port ${process.env.PORT ?? 8080}`);
});
```

### Cloud Function Entry Point (src/index.ts)

```typescript
import * as ff from '@google-cloud/functions-framework';
import { chatHandler } from './ChatHandler';

ff.http('chatHandler', chatHandler);
```

---

## Data Models

### Environment Variable Schema

| Variable | Type | Example | Description |
|----------|------|---------|-------------|
| `SPIRA_URL` | string | `https://myco.spiraservice.net` | Base URL of the Spira instance, no trailing slash |
| `SPIRA_USERNAME` | string | `jsmith` | Spira username for API authentication |
| `SPIRA_API_KEY` | string | `{xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}` | Spira API key, including curly braces |
| `SPIRA_PROJECT_ID` | string (int) | `1` | Numeric Spira project ID |
| `SPIRA_INCIDENT_TYPE_ID` | string (int) | `3` | Numeric Spira incident type ID |
| `GOOGLE_CHAT_AUDIENCE` | string | `spira-gchat@my-project.iam.gserviceaccount.com` | Expected JWT audience for token verification. If unset, verification is skipped (local dev). |
| `PORT` | string (int) | `8080` | Port for the local Express server (optional, defaults to 8080) |

All values are strings in `process.env`. `SPIRA_PROJECT_ID` and `SPIRA_INCIDENT_TYPE_ID` are parsed to integers by the Router.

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

*For any* message text containing zero or more `<users/{userId}>` tokens, the result of `parseMessage` shall contain no remaining `<users/...>` substrings in either `title` or `fullText`.

**Validates: Requirements 3.2**

---

### Property 2: Whitespace-only text after stripping produces the fallback

*For any* string that is empty or composed entirely of whitespace characters after all mention tokens are stripped, `parseMessage` shall return `"(No message text provided)"` as both `title` and `fullText`.

**Validates: Requirements 3.3**

---

### Property 3: Non-empty text is preserved after stripping

*For any* message text that is non-empty and non-whitespace after mention stripping, `parseMessage` shall return that stripped text as `fullText` (unchanged beyond mention removal and trimming).

**Validates: Requirements 3.1, 3.2**

---

### Property 4: Missing environment variable keys cause a named error

*For any* non-empty subset of the five required configuration keys (`SPIRA_URL`, `SPIRA_USERNAME`, `SPIRA_API_KEY`, `SPIRA_PROJECT_ID`, `SPIRA_INCIDENT_TYPE_ID`) that is absent from `process.env`, `getCredentials` shall throw an `Error` whose message contains the name of at least one missing key.

**Validates: Requirements 4.4**

---

### Property 5: Incident payload fields are correctly constructed

*For any* `(strippedText, senderName, incidentTypeId)` triple, the constructed `SpiraIncidentPayload` shall satisfy all of:
- `Name === strippedText.slice(0, 50)`
- `Description === \`${strippedText}\nSuggested by: ${senderName}\``
- `IncidentTypeId === incidentTypeId` (as an integer)

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5**

---

### Property 6: SpiraClient constructs the correct request URL and headers

*For any* `(spiraUrl, projectId, username, apiKey)` combination, `createIncident` shall call `axios.post` with:
- URL equal to `` `${spiraUrl}/services/v5_0/RestService.svc/projects/${projectId}/incidents` ``
- Headers containing `username`, `api-key`, and `Content-Type: application/json`

**Validates: Requirements 6.1, 6.2, 6.3**

---

### Property 7: SpiraClient returns parsed Incident on 2xx response

*For any* valid `SpiraIncident` JSON body and HTTP status code in the range 200–299, `createIncident` shall return an object deep-equal to the parsed JSON of the response body.

**Validates: Requirements 6.4**

---

### Property 8: SpiraClient throws on non-2xx response

*For any* HTTP status code outside the range 200–299, `createIncident` shall throw an `Error` whose message contains the status code.

**Validates: Requirements 6.5**

---

### Property 9: SpiraClient re-throws descriptive error on network failure

*For any* network error message thrown by `axios`, `createIncident` shall catch it and re-throw an `Error` whose message contains the original error message text.

**Validates: Requirements 6.6**

---

### Property 10: Success card contains incident name and correctly formatted URL

*For any* `SpiraIncident` with an `IncidentId` and `Name`, and any `SpiraCredentials` with `url` and `projectId`, `buildSuccessCard` shall return a `cardsV2` object whose serialized form contains the incident `Name` and the URL `` `${url}/${projectId}/Incident/${incidentId}.aspx` ``.

**Validates: Requirements 7.1, 7.2**

---

### Property 11: Error response always contains the error message text

*For any* `Error` object, `buildErrorResponse` shall return an object with a `text` field that contains the error's `message` string.

**Validates: Requirements 7.3, 7.5**

---

## Error Handling

### Error Taxonomy

| Layer | Error Condition | Handling |
|-------|----------------|----------|
| Auth Verifier | Missing `Authorization` header | Throw `AuthError("Missing Authorization header")` |
| Auth Verifier | Invalid / expired JWT | Throw `AuthError("Invalid token: ${detail}")` |
| Router | Missing/empty env var | Throw `Error("Missing required configuration key: ${KEY_NAME}")` |
| SpiraClient | Non-2xx HTTP response | `console.error` + throw `Error("Spira API error ${code}: ${body}")` |
| SpiraClient | `axios` network error | `console.error` + throw `Error("Network error contacting Spira: ${message}")` |
| SpiraClient | Invalid JSON in response | Let `JSON.parse` throw naturally; caught by ChatHandler |
| ChatHandler | `AuthError` | Return `res.status(401).json({ error: error.message })` |
| ChatHandler | Any other thrown error | Catch all, pass to `buildErrorResponse(error)`, return `res.status(200).json(...)` |
| ResponseBuilder | N/A | Pure functions; no I/O errors possible |

### Error Propagation

```
AuthError thrown
  └─► ChatHandler catch (AuthError)
        └─► res.status(401).json({ error: "..." })

Router / SpiraClient throws
  └─► ChatHandler catch (generic)
        └─► buildErrorResponse(error) → { text: "sarcastic message + error.message" }
              └─► res.status(200).json(chatMessage)
```

The `ChatHandler` is the single error boundary. `AuthError` is the only error that produces a non-200 HTTP response. All other errors are converted to user-visible Chat messages with a `200` status (required by the Google Chat API contract).

### Logging

- `console.error` is used in `SpiraClient` before re-throwing, capturing raw HTTP error details in Cloud Logging.
- `ChatHandler` logs `AuthError` at `console.warn` level (not an application error, just an unauthorized caller).
- `ChatHandler` does not log generic errors — the downstream module that first encounters the error is responsible for logging.

---

## Testing Architecture

### Overview

Tests run in Node.js using Cucumber.js + ts-node + Chai for BDD scenarios, and fast-check for property-based tests. The test suite is identical in structure to the GAS implementation, with the GAS global stubs replaced by standard module mocks.

### Key Difference from GAS Tests

In the GAS implementation, `UrlFetchApp` and `PropertiesService` were attached to `global` as stubs. In the Node.js implementation:

- **`axios`** is mocked using `jest.mock` or by injecting a mock via dependency injection. The recommended approach is to use `axios-mock-adapter` or to pass an `axios` instance as a parameter to `createIncident` for testability.
- **`process.env`** is set directly in test setup/teardown — no stub needed.
- **`google-auth-library`** is mocked in ChatHandler tests to control token verification behavior.

### Directory Structure

```
src/
  ChatHandler.ts       — HTTP handler + auth verifier
  MessageParser.ts     — pure parsing functions (unchanged)
  Router.ts            — env var credential lookup
  SpiraClient.ts       — axios-based Spira API client
  ResponseBuilder.ts   — pure response builders (unchanged)
  index.ts             — Cloud Function entry point
  server.ts            — local Express dev server

tests/
  features/
    chat-handler.feature         — Req 1, 2: HTTP routing + auth
    message-parsing.feature      — Req 3: ParseMessage behavior
    routing.feature              — Req 4: Router / env vars
    incident-creation.feature    — Req 5+6: Payload + HTTP
    response-building.feature    — Req 7: Card and error responses
  step-definitions/
    chat-handler.steps.ts
    message-parsing.steps.ts
    routing.steps.ts
    incident-creation.steps.ts
    response-building.steps.ts
  properties/
    message-parser.properties.ts
    router.properties.ts
    spira-client.properties.ts
    response-builder.properties.ts
  support/
    mocks.ts    — axios mock adapter, env var helpers
    world.ts    — Cucumber World: shared state between steps
```

### Mocking Strategy

```typescript
// tests/support/mocks.ts

import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

export const axiosMock = new MockAdapter(axios);

export function setEnv(vars: Record<string, string>): void {
  Object.assign(process.env, vars);
}

export function clearEnv(...keys: string[]): void {
  for (const key of keys) delete process.env[key];
}

export const VALID_ENV = {
  SPIRA_URL: 'https://test.spiraservice.net',
  SPIRA_USERNAME: 'testuser',
  SPIRA_API_KEY: '{test-api-key-1234}',
  SPIRA_PROJECT_ID: '1',
  SPIRA_INCIDENT_TYPE_ID: '3',
};

// Reset before each scenario (called from World constructor)
export function resetMocks(): void {
  axiosMock.reset();
  setEnv(VALID_ENV);
}
```

### Property-Based Testing

Property tests use [fast-check](https://github.com/dubzzz/fast-check) with a minimum of 100 iterations per property. Each test is tagged with a comment referencing the design property.

```typescript
// Feature: spira-gchat-node, Property 1: Mention stripping removes all bot mention tokens
fc.assert(
  fc.property(fc.string(), (text) => {
    const event = { message: { text, sender: { displayName: 'Test' } } };
    const result = parseMessage(event);
    return !/<users\/[^>]+>/.test(result.fullText);
  }),
  { numRuns: 100 }
);
```

### Test Configuration

**`package.json` scripts**:
```json
{
  "scripts": {
    "build": "tsc",
    "dev": "ts-node src/server.ts",
    "test": "tsc --project tsconfig.test.json && cucumber-js \"tests/features/**/*.feature\" --require \"dist-test/tests/step-definitions/**/*.js\" --require \"dist-test/tests/support/**/*.js\"",
    "test:properties": "ts-node tests/properties/run-all.ts"
  }
}
```

### Testing Strategy

**Unit / BDD tests (Cucumber.js + Chai)**:
- Verify specific examples and lifecycle behavior
- Cover `ADDED_TO_SPACE`, `REMOVED_FROM_SPACE`, error propagation through `ChatHandler`
- Cover auth verification: valid token, missing header, invalid token, dev mode (no audience set)
- Cover Router credential reading and validation examples
- Cover SpiraClient HTTP error handling examples

**Property tests (fast-check)**:
- Properties 1–11 above, each with ≥ 100 iterations
- Focus on pure functions: `parseMessage`, `getCredentials`, payload construction, `buildSuccessCard`, `buildErrorResponse`
- `axios` is mocked via `axios-mock-adapter` for SpiraClient property tests

**Integration tests**: Not in scope for MVP. Manual testing against a real Spira sandbox instance is the integration verification path. The local Express server (`npm run dev`) enables manual end-to-end testing with `curl` or the Google Chat simulator.

**What is NOT tested**:
- GCP Cloud Function wiring (the function being invoked by Google Chat) — verified by deploying and sending a test message
- Google Chat JWT signature validity — the `google-auth-library` is mocked; real token verification is a smoke test done post-deployment
- Visual appearance of Chat cards — verified manually in the Chat UI

---

## Local Development Setup

1. Copy `.env.example` to `.env` and fill in the five Spira variables. Leave `GOOGLE_CHAT_AUDIENCE` unset to skip token verification.
2. Run `npm install`.
3. Run `npm run dev` — starts the Express server on port 8080.
4. Use `curl` or the Google Chat simulator to send test events:

```bash
curl -X POST http://localhost:8080 \
  -H "Content-Type: application/json" \
  -d '{"type":"MESSAGE","space":{"name":"spaces/TEST"},"message":{"text":"Fix the login bug","sender":{"displayName":"Alice"}}}'
```

---

## Cloud Function Deployment

```bash
gcloud functions deploy spira-gchat \
  --gen2 \
  --runtime=nodejs20 \
  --region=us-central1 \
  --source=. \
  --entry-point=chatHandler \
  --trigger-http \
  --allow-unauthenticated \
  --set-env-vars SPIRA_URL=https://myco.spiraservice.net,SPIRA_USERNAME=jsmith,...,GOOGLE_CHAT_AUDIENCE=spira-gchat@my-project.iam.gserviceaccount.com
```

After deployment, copy the trigger URL into **GCP → Google Chat API → Configuration → HTTP endpoint URL**.

For production secrets, use GCP Secret Manager and mount secrets as environment variables in the Cloud Function configuration rather than passing them directly in `--set-env-vars`.
