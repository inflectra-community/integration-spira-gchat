// SpiraGchat — ChatHandler
// GAS entry points. All other modules are globally available at runtime.

function onMessage(event: any): any {
  try {
    const parsed = parseMessage(event);
    const spaceId = event?.space?.name ?? '';
    const credentials = getCredentials(spaceId);

    const payload = {
      Name: parsed.title,
      Description: `${parsed.fullText}\nSuggested by: ${parsed.senderName}`,
      IncidentTypeId: credentials.incidentTypeId,
    };

    const incident = createIncident(payload, credentials);
    return buildSuccessCard(incident, credentials);
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    return buildErrorResponse(error);
  }
}

function onAddToSpace(event: any): any {
  return {
    text: 'SpiraGchat is ready! Send a message to create a Spira Incident.',
  };
}

function onRemoveFromSpace(event: any): void {
  const spaceId = event?.space?.name ?? 'unknown space';
  console.log(`[ChatHandler] SpiraGchat removed from space: ${spaceId}`);
}
