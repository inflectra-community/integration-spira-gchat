// SpiraGchat — Router
// Retrieves Spira credentials from PropertiesService.
// Accepts spaceId as a parameter for future multi-space routing support (unused in MVP).

// GAS global — available at runtime; stubbed in tests via tests/support/mocks.ts
declare const PropertiesService: {
  getScriptProperties(): {
    getProperties(): Record<string, string>;
  };
};

/** Spira credentials and project configuration retrieved from PropertiesService. */
export interface SpiraCredentials {
  url: string;
  username: string;
  apiKey: string;
  projectId: number;
  incidentTypeId: number;
}

const REQUIRED_KEYS = [
  'SPIRA_URL',
  'SPIRA_USERNAME',
  'SPIRA_API_KEY',
  'SPIRA_PROJECT_ID',
  'SPIRA_INCIDENT_TYPE_ID',
] as const;

type RequiredKey = typeof REQUIRED_KEYS[number];

/**
 * Retrieves Spira credentials from PropertiesService for the given Chat space.
 *
 * In the MVP, all spaces map to the same credentials. The spaceId parameter
 * is accepted but unused — it is reserved for future multi-space routing.
 *
 * @param spaceId - The Google Chat space identifier (e.g. "spaces/AAABBBCCC")
 * @throws Error if any required PropertiesService key is missing or empty
 */
export function getCredentials(spaceId: string): SpiraCredentials {
  const props = PropertiesService.getScriptProperties().getProperties();

  for (const key of REQUIRED_KEYS) {
    if (!props[key] || props[key].trim() === '') {
      throw new Error(`Missing required configuration key: ${key}`);
    }
  }

  return {
    url: props['SPIRA_URL'].trim(),
    username: props['SPIRA_USERNAME'].trim(),
    apiKey: props['SPIRA_API_KEY'].trim(),
    projectId: parseInt(props['SPIRA_PROJECT_ID'], 10),
    incidentTypeId: parseInt(props['SPIRA_INCIDENT_TYPE_ID'], 10),
  };
}
