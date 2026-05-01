Feature: Response Building
  As a Google Chat space member
  I want to receive immediate feedback from the bot after sending a message
  So that I know whether my message was successfully logged as a Spira Incident

  Scenario: Success card contains the incident ID in the subtitle
    Given a Spira incident with ID 42 and name "Login page crashes on mobile"
    And Spira credentials with URL "https://myco.spiraservice.net" and project ID 1
    When a success card is built
    Then the response should contain a cardsV2 card
    And the card subtitle should contain "Spira #42"

  Scenario: Success card contains the incident name
    Given a Spira incident with ID 7 and name "Button alignment is off"
    And Spira credentials with URL "https://myco.spiraservice.net" and project ID 2
    When a success card is built
    Then the response should contain a cardsV2 card
    And the card body should contain "Button alignment is off"

  Scenario: Success card contains a correctly formatted deep link URL
    Given a Spira incident with ID 99 and name "API timeout on large datasets"
    And Spira credentials with URL "https://test.spiraservice.net" and project ID 5
    When a success card is built
    Then the response should contain a cardsV2 card
    And the card should contain the URL "https://test.spiraservice.net/5/Incident/99.aspx"

  Scenario: Error response contains the error message
    Given an error with message "Spira API error 401: Unauthorized"
    When an error response is built
    Then the response should be a text message
    And the response text should contain "Spira API error 401: Unauthorized"

  Scenario: Error response is sarcastic in tone
    Given an error with message "Network timeout"
    When an error response is built
    Then the response should be a text message
    And the response text should contain "went spectacularly wrong"

  Scenario: Error response contains the error detail for user action
    Given an error with message "Missing required configuration key: SPIRA_URL"
    When an error response is built
    Then the response text should contain "Missing required configuration key: SPIRA_URL"
