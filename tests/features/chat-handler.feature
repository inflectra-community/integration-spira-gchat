Feature: Chat Handler — End-to-End Message Flow
  As a Google Chat space member
  I want the bot to orchestrate the full message-to-incident flow
  So that my messages are captured as Spira Incidents with a confirmation card

  Scenario: Happy path — message creates a Spira Incident and returns a card
    Given PropertiesService has all required keys set
    And the Spira API will respond with status 201 and body "{\"IncidentId\":42,\"Name\":\"Login page crashes on mobile\",\"Description\":\"Login page crashes on mobile\\nSuggested by: Alice Smith\",\"IncidentTypeId\":3,\"ProjectId\":1}"
    When a Chat message event is received with text "Login page crashes on mobile" from "Alice Smith"
    Then the response should contain a cardsV2 card
    And the response card should contain "Spira #42"

  Scenario: Happy path — incident description includes sender attribution
    Given PropertiesService has all required keys set
    And the Spira API will respond with status 201 and body "{\"IncidentId\":10,\"Name\":\"Button is misaligned\",\"Description\":\"Button is misaligned\\nSuggested by: Bob Jones\",\"IncidentTypeId\":3,\"ProjectId\":1}"
    When a Chat message event is received with text "Button is misaligned" from "Bob Jones"
    Then the response should contain a cardsV2 card

  Scenario: Bot mention is stripped before creating the incident
    Given PropertiesService has all required keys set
    And the Spira API will respond with status 201 and body "{\"IncidentId\":5,\"Name\":\"log this bug\",\"Description\":\"log this bug\\nSuggested by: Carol White\",\"IncidentTypeId\":3,\"ProjectId\":1}"
    When a Chat message event is received with text "<users/12345> log this bug" from "Carol White"
    Then the response should contain a cardsV2 card

  Scenario: Router error — missing config key returns sarcastic error message
    Given PropertiesService is missing the key "SPIRA_URL"
    When a Chat message event is received with text "Some message" from "Dave Brown"
    Then the response should be a text message
    And the response text should contain "SPIRA_URL"
    And the response text should contain "went spectacularly wrong"

  Scenario: Spira API error returns sarcastic error message
    Given PropertiesService has all required keys set
    And the Spira API will respond with status 500 and body "Internal Server Error"
    When a Chat message event is received with text "Some message" from "Eve Davis"
    Then the response should be a text message
    And the response text should contain "500"
    And the response text should contain "went spectacularly wrong"

  Scenario: onAddToSpace returns a welcome message
    When the bot is added to a space
    Then the response should be a text message
    And the response text should contain "SpiraGchat is ready"
