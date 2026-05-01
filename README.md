# SpiraGchat

A Google Chat App (Bot) that creates Inflectra Spira Incidents from Google Chat messages.

## Configuration

SpiraGchat reads all configuration from Google Apps Script PropertiesService. Set the following Script Properties in your Apps Script project before deploying:

| Key | Description | Example |
|-----|-------------|---------|
| `SPIRA_URL` | Base URL of your Spira instance (no trailing slash) | `https://myco.spiraservice.net` |
| `SPIRA_USERNAME` | Spira username for API authentication | `jsmith` |
| `SPIRA_API_KEY` | Spira API key (include curly braces) | `{xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}` |
| `SPIRA_PROJECT_ID` | Numeric Spira project ID | `1` |
| `SPIRA_INCIDENT_TYPE_ID` | Numeric Spira incident type ID | `3` |

## Local Development

```bash
npm install
clasp login
clasp clone <scriptId>   # or clasp create
```

## Running Tests

```bash
npm test
```

Tests run locally in Node.js using Cucumber.js + Chai + fast-check. They are never pushed to Google Apps Script.

## Pushing to Google Apps Script

```bash
npm run clasp:push
```
