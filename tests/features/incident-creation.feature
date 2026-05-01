Feature: Incident Creation via Spira REST API
  As a Spira project member
  I want the bot to reliably post new Incidents to Spira
  So that messages are captured even if I am not logged into Spira

  Scenario: Successfully creates an incident and returns the incident object
    Given the Spira API will respond with status 201 and incident ID 42
    When an incident is created with name "Login crashes on mobile" and description "Full description\nSuggested by: Alice"
    Then the result should have incident ID 42
    And the result should have name "Login crashes on mobile"

  Scenario: Spira API returns 401 Unauthorized — throws a descriptive error
    Given the Spira API will respond with status 401 and body "Unauthorized"
    When an incident is created with name "Test" and description "Test description\nSuggested by: Bob"
    Then an error should be thrown containing "401"

  Scenario: Spira API returns 500 Internal Server Error — throws a descriptive error
    Given the Spira API will respond with status 500 and body "Internal Server Error"
    When an incident is created with name "Test" and description "Test description\nSuggested by: Carol"
    Then an error should be thrown containing "500"

  Scenario: Spira API returns 403 Forbidden — throws a descriptive error
    Given the Spira API will respond with status 403 and body "Forbidden"
    When an incident is created with name "Test" and description "Test description\nSuggested by: Dave"
    Then an error should be thrown containing "403"

  Scenario: Successful 200 response is also accepted
    Given the Spira API will respond with status 200 and incident ID 7
    When an incident is created with name "Button misaligned" and description "Details\nSuggested by: Eve"
    Then the result should have incident ID 7

  Scenario: Payload contains the correct IncidentTypeId from credentials
    Given the Spira API will respond with status 201 and incident ID 1
    When an incident is created with name "Test" and description "Test\nSuggested by: Frank"
    Then the request payload should contain incident type ID 3
