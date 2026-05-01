Feature: Routing — Credential Retrieval
  As a system architect
  I want the routing logic to be decoupled from the message handler
  So that future multi-space support can be added without touching the Chat handler

  Scenario: All required keys present returns valid credentials
    Given PropertiesService has all required keys set
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then the credentials should have URL "https://test.spiraservice.net"
    And the credentials should have username "testuser"
    And the credentials should have project ID 1
    And the credentials should have incident type ID 3

  Scenario: Missing SPIRA_URL throws a descriptive error
    Given PropertiesService is missing the key "SPIRA_URL"
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then an error should be thrown containing "SPIRA_URL"

  Scenario: Missing SPIRA_USERNAME throws a descriptive error
    Given PropertiesService is missing the key "SPIRA_USERNAME"
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then an error should be thrown containing "SPIRA_USERNAME"

  Scenario: Missing SPIRA_API_KEY throws a descriptive error
    Given PropertiesService is missing the key "SPIRA_API_KEY"
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then an error should be thrown containing "SPIRA_API_KEY"

  Scenario: Missing SPIRA_PROJECT_ID throws a descriptive error
    Given PropertiesService is missing the key "SPIRA_PROJECT_ID"
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then an error should be thrown containing "SPIRA_PROJECT_ID"

  Scenario: Missing SPIRA_INCIDENT_TYPE_ID throws a descriptive error
    Given PropertiesService is missing the key "SPIRA_INCIDENT_TYPE_ID"
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then an error should be thrown containing "SPIRA_INCIDENT_TYPE_ID"

  Scenario: SPIRA_PROJECT_ID is parsed as an integer
    Given PropertiesService has all required keys set
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then the credentials project ID should be a number

  Scenario: SPIRA_INCIDENT_TYPE_ID is parsed as an integer
    Given PropertiesService has all required keys set
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then the credentials incident type ID should be a number

  Scenario: Empty SPIRA_URL value throws a descriptive error
    Given PropertiesService has key "SPIRA_URL" set to ""
    When credentials are retrieved for space "spaces/AAABBBCCC"
    Then an error should be thrown containing "SPIRA_URL"
