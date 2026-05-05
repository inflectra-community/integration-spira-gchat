"use strict";
// SpiraGchat — ResponseBuilder
// Pure functions for constructing Google Chat API response objects.
// No I/O, no side effects — safe to unit test without any GAS stubs.
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildSuccessCard = buildSuccessCard;
exports.buildErrorResponse = buildErrorResponse;
/**
 * Builds a Google Chat Card response for a successfully created Spira Incident.
 * Returns a cardsV2 card with the incident name and a deep link to the ticket.
 */
function buildSuccessCard(incident, credentials) {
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
function buildErrorResponse(error) {
    return {
        text: `Well, that went spectacularly wrong. 🎉 ${error.message}`,
    };
}
