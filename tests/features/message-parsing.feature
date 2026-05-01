Feature: Message Parsing
  As a developer
  I want the bot to extract clean message text and sender information from raw Chat events
  So that Spira Incidents contain accurate, readable content

  Scenario: Parse a normal message with sender name
    Given a Chat message with text "Please log this as a bug" from "Alice Smith"
    When the message is parsed
    Then the title should be "Please log this as a bug"
    And the fullText should be "Please log this as a bug"
    And the senderName should be "Alice Smith"

  Scenario: Strip bot mention from message text
    Given a Chat message with text "<users/12345> log this bug" from "Bob Jones"
    When the message is parsed
    Then the title should be "log this bug"
    And the fullText should be "log this bug"

  Scenario: Strip multiple bot mentions from message text
    Given a Chat message with text "<users/12345> <users/67890> log this" from "Carol White"
    When the message is parsed
    Then the fullText should be "log this"

  Scenario: Message with only a bot mention produces fallback text
    Given a Chat message with text "<users/12345>" from "Dave Brown"
    When the message is parsed
    Then the title should be "(No message text provided)"
    And the fullText should be "(No message text provided)"

  Scenario: Empty message text produces fallback text
    Given a Chat message with text "" from "Eve Davis"
    When the message is parsed
    Then the title should be "(No message text provided)"
    And the fullText should be "(No message text provided)"

  Scenario: Whitespace-only message text produces fallback text
    Given a Chat message with text "   " from "Frank Miller"
    When the message is parsed
    Then the title should be "(No message text provided)"
    And the fullText should be "(No message text provided)"

  Scenario: Long message text is truncated to 50 characters for title
    Given a Chat message with text "This is a very long message that exceeds fifty characters in total length" from "Grace Lee"
    When the message is parsed
    Then the title should be "This is a very long message that exceeds fifty cha"
    And the fullText should be "This is a very long message that exceeds fifty characters in total length"

  Scenario: Message text of exactly 50 characters is not truncated
    Given a Chat message with text "Exactly fifty characters long message text here!!" from "Henry Wilson"
    When the message is parsed
    Then the title should be "Exactly fifty characters long message text here!!"

  Scenario: Missing sender display name uses fallback
    Given a Chat message with text "Log this" and no sender name
    When the message is parsed
    Then the senderName should be "Unknown Sender"

  Scenario: Empty sender display name uses fallback
    Given a Chat message with text "Log this" from ""
    When the message is parsed
    Then the senderName should be "Unknown Sender"
