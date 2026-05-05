Cl# Requirements Document

## Introduction

SpiraGchat is a Google Chat App (Bot) built on Google Apps Script that listens for messages in a designated Google Chat space and creates corresponding Incidents (tickets) in an Inflectra Spira ALM instance via its REST API. The MVP maps a single Chat space to a single Spira project using a single set of credentials stored securely in Apps Script PropertiesService. The architecture is designed to support future multi-space/multi-project routing without requiring a rewrite.

## Glossary

- **SpiraGchat**: The Google Chat App (Bot) being built; the system under specification.
- **Chat_Handler**: The Google Apps Script module that receives and responds to Google Chat lifecycle events (`onMessage`, `onAddToSpace`, `onRemoveFromSpace`).
- **Message_Parser**: The component responsible for extracting and sanitizing the text and sender metadata from a raw Google Chat event.
- **Router**: The component that accepts a Chat space identifier and returns the correct Spira credentials and project configuration for that space.
- **Spira_Client**: The component that constructs and executes HTTP requests to the Inflectra Spira REST API.
- **Response_Builder**: The component that constructs the JSON payload returned to Google Chat after an operation succeeds or fails.
- **PropertiesService**: Google Apps Script's built-in key-value secret store (`PropertiesService.getScriptProperties()`), used to hold all sensitive configuration values.
- **Incident**: A Spira ALM work item of a configurable type, created by SpiraGchat when a Chat message is received.
- **Space_ID**: The unique identifier for a Google Chat space, available as `event.space.name`.
- **API_Key**: The Spira user API key used for authentication, stored in PropertiesService.
- **IncidentTypeId**: A numeric Spira identifier for the type of Incident to create, stored in PropertiesService.

---

## Requirements

### Requirement 1: Receive Google Chat Events

**User Story:** As a Google Chat space member, I want the bot to respond to messages I send in the space, so that my messages are automatically captured as Spira Incidents without manual data entry.

#### Acceptance Criteria

1. WHEN a user sends a message in a space where SpiraGchat is installed, THE Chat_Handler SHALL invoke the `onMessage` handler with the full Google Chat event object.
2. WHEN SpiraGchat is added to a Google Chat space, THE Chat_Handler SHALL invoke the `onAddToSpace` handler and return a confirmation text message to the space.
3. WHEN SpiraGchat is removed from a Google Chat space, THE Chat_Handler SHALL invoke the `onRemoveFromSpace` handler and perform any necessary cleanup logging.
4. THE Chat_Handler SHALL export `onMessage`, `onAddToSpace`, and `onRemoveFromSpace` as top-level functions accessible to the Google Apps Script runtime.

---

### Requirement 2: Parse Incoming Messages

**User Story:** As a developer, I want the bot to extract clean message text and sender information from the raw Chat event, so that the Spira Incident contains accurate, readable content.

#### Acceptance Criteria

1. WHEN an `onMessage` event is received, THE Message_Parser SHALL extract the message text from `event.message.text`.
2. WHEN the message text contains an `@mention` of the bot (formatted as `<users/{userId}>`), THE Message_Parser SHALL strip all such mention tokens from the text before further processing.
3. WHEN the message text is empty or contains only whitespace after mention-stripping, THE Message_Parser SHALL substitute a default title string of `"(No message text provided)"`.
4. WHEN an `onMessage` event is received, THE Message_Parser SHALL extract the sender's display name from `event.message.sender.displayName`.
5. IF `event.message.sender.displayName` is absent or empty, THEN THE Message_Parser SHALL substitute the string `"Unknown Sender"` for the display name.

---

### Requirement 3: Route Space to Spira Credentials

**User Story:** As a system architect, I want the routing logic to be decoupled from the message handler, so that future multi-space support can be added by modifying only the Router without touching the Chat_Handler.

#### Acceptance Criteria

1. WHEN `onMessage` is invoked, THE Chat_Handler SHALL pass `event.space.name` to the Router before constructing any Spira payload.
2. THE Router SHALL retrieve the Spira instance URL, username, API Key, Project ID, and IncidentTypeId from PropertiesService using the keys `SPIRA_URL`, `SPIRA_USERNAME`, `SPIRA_API_KEY`, `SPIRA_PROJECT_ID`, and `SPIRA_INCIDENT_TYPE_ID` respectively.
3. THE Router SHALL return a credentials object containing all five values to the caller.
4. IF any of the five required PropertiesService keys is missing or empty, THEN THE Router SHALL throw a descriptive error identifying the missing key by name.
5. THE Router SHALL accept the Space_ID as a parameter so that future implementations can use it to perform a lookup without changing the function signature.

---

### Requirement 4: Construct the Spira Incident Payload

**User Story:** As a Spira project manager, I want each Incident created by the bot to have a meaningful name, a full description, and the correct incident type, so that the ticket is immediately useful without manual editing.

#### Acceptance Criteria

1. WHEN constructing an Incident payload, THE Spira_Client SHALL set the `Name` field to the first 50 characters of the stripped message text.
2. WHEN the stripped message text is 50 characters or fewer, THE Spira_Client SHALL use the full stripped message text as the `Name` field without truncation or padding.
3. WHEN constructing an Incident payload, THE Spira_Client SHALL set the `Description` field to the full stripped message text followed by a newline and the string `"Suggested by: [displayName]"`, where `[displayName]` is the sender's display name.
4. WHEN constructing an Incident payload, THE Spira_Client SHALL set the `IncidentTypeId` field to the integer value retrieved from PropertiesService under the key `SPIRA_INCIDENT_TYPE_ID`.
5. THE Spira_Client SHALL construct the payload as a JSON object containing at minimum the fields `Name`, `Description`, and `IncidentTypeId`.

---

### Requirement 5: Create the Incident via Spira REST API

**User Story:** As a Spira project member, I want the bot to reliably post new Incidents to Spira, so that messages are captured even if I am not logged into Spira.

#### Acceptance Criteria

1. WHEN a valid Incident payload is ready, THE Spira_Client SHALL send an HTTP POST request to `{SPIRA_URL}/services/v5_0/RestService.svc/projects/{SPIRA_PROJECT_ID}/incidents` using `UrlFetchApp.fetch`.
2. THE Spira_Client SHALL include the HTTP headers `username` and `api-key` on every request, populated from the credentials object returned by the Router.
3. THE Spira_Client SHALL set the `Content-Type` header to `application/json` on every POST request.
4. WHEN the Spira REST API returns an HTTP status code in the range 200–299, THE Spira_Client SHALL parse the response body as JSON and return the resulting Incident object to the caller.
5. IF the Spira REST API returns an HTTP status code outside the range 200–299, THEN THE Spira_Client SHALL log the status code and response body using `console.error` and throw an error containing the status code and a summary of the response.
6. IF `UrlFetchApp.fetch` throws an exception (e.g., network failure), THEN THE Spira_Client SHALL catch the exception, log it using `console.error`, and re-throw a descriptive error.
7. THE Spira_Client SHALL set `muteHttpExceptions: true` on the `UrlFetchApp` options object so that non-2xx responses are handled in code rather than thrown as exceptions.

---

### Requirement 6: Respond to Google Chat

**User Story:** As a Google Chat space member, I want to receive immediate feedback from the bot after sending a message, so that I know whether my message was successfully logged as a Spira Incident.

#### Acceptance Criteria

1. WHEN the Spira_Client successfully creates an Incident, THE Response_Builder SHALL return a Google Chat Card message containing the Incident name and a hyperlink to the newly created Incident in the Spira web UI.
2. WHEN constructing the success Card, THE Response_Builder SHALL format the Spira Incident URL as `{SPIRA_URL}/[project_id]/Incident/{incident_id}.aspx` using the Project ID and the `IncidentId` field from the Spira API response.
3. IF the Spira_Client throws an error during Incident creation, THEN THE Response_Builder SHALL return a plain text message that is sarcastic in tone but includes the error detail so the user can take action.
4. THE Chat_Handler SHALL return the object produced by the Response_Builder directly as the return value of the `onMessage` function, as required by the Google Chat App event handler contract.
5. THE Response_Builder SHALL produce response objects that conform to the Google Chat API message format (i.e., objects with a `text` field or a `cardsV2` field).

---

### Requirement 7: Secure Configuration Management

**User Story:** As a developer, I want all secrets and environment-specific values stored in PropertiesService rather than source code, so that credentials are never committed to the git repository.

#### Acceptance Criteria

1. THE SpiraGchat SHALL NOT contain any hardcoded values for `SPIRA_URL`, `SPIRA_USERNAME`, `SPIRA_API_KEY`, `SPIRA_PROJECT_ID`, or `SPIRA_INCIDENT_TYPE_ID` in any source file tracked by git.
2. THE SpiraGchat SHALL read all five configuration values exclusively from `PropertiesService.getScriptProperties()` at runtime.
3. THE SpiraGchat SHALL document the required PropertiesService keys and their expected formats in the project README so that a new developer can configure a deployment without reading source code.

---

### Requirement 8: Modular Code Architecture

**User Story:** As a developer, I want the codebase to be organized into separate modules by responsibility, so that each component can be tested, modified, and extended independently.

#### Acceptance Criteria

1. THE SpiraGchat SHALL implement Chat_Handler logic, Message_Parser logic, Router logic, Spira_Client logic, and Response_Builder logic in separate source files or clearly separated modules.
2. THE SpiraGchat SHALL expose no business logic (Spira API calls, payload construction) directly inside the `onMessage`, `onAddToSpace`, or `onRemoveFromSpace` top-level functions.
3. WHEN a module dependency is unavailable or misconfigured, THE SpiraGchat SHALL surface a descriptive error at the point of failure rather than propagating a generic runtime exception to the Chat_Handler.
