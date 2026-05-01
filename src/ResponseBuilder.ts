// SpiraGchat — ResponseBuilder
// Pure functions for constructing Google Chat API response objects.
// No I/O, no side effects — safe to unit test without any GAS stubs.

/** A Spira Incident as returned by the Spira REST API (relevant fields). */
export interface SpiraIncident {
  IncidentId: number;
  Name: string;
  Description: string;
  IncidentTypeId: number;
  ProjectId: number;
}

/** Credentials and config needed to build response URLs. */
export interface SpiraCredentials {
  url: string;
  username: string;
  apiKey: string;
  projectId: number;
  incidentTypeId: number;
}

// --- Google Chat Card type definitions ---

interface OpenLink {
  url: string;
}

interface OnClick {
  openLink: OpenLink;
}

interface Button {
  text: string;
  onClick: OnClick;
}

interface DecoratedText {
  text: string;
  button: Button;
}

interface Widget {
  decoratedText: DecoratedText;
}

interface Section {
  widgets: Widget[];
}

interface CardHeader {
  title: string;
  subtitle: string;
}

interface Card {
  header: CardHeader;
  sections: Section[];
}

interface CardWithId {
  cardId: string;
  card: Card;
}

/** A Google Chat API message response object. */
export interface ChatMessage {
  text?: string;
  cardsV2?: CardWithId[];
}

/**
 * Builds a Google Chat Card response for a successfully created Spira Incident.
 * Returns a cardsV2 card with the incident name and a deep link to the ticket.
 */
export function buildSuccessCard(
  incident: SpiraIncident,
  credentials: SpiraCredentials
): ChatMessage {
  const incidentUrl = `${credentials.url}/${credentials.projectId}/Incident/${incident.IncidentId}.aspx`;

  return {
    cardsV2: [
      {
        cardId: 'spira-incident-card',
        card: {
          header: {
            title: 'Incident Created',
            subtitle: `Spira #${incident.IncidentId}`,
          },
          sections: [
            {
              widgets: [
                {
                  decoratedText: {
                    text: incident.Name,
                    button: {
                      text: 'View in Spira',
                      onClick: {
                        openLink: {
                          url: incidentUrl,
                        },
                      },
                    },
                  },
                },
              ],
            },
          ],
        },
      },
    ],
  };
}

/**
 * Builds a Google Chat plain-text error response.
 * Sarcastic in tone, but includes the error detail so the user can act on it.
 */
export function buildErrorResponse(error: Error): ChatMessage {
  return {
    text: `Well, that went spectacularly wrong. 🎉 ${error.message}`,
  };
}
