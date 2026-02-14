package com.sqllm.db;

import java.util.regex.Pattern;

/**
 * Utility for validating and quoting Oracle SQL identifiers to prevent injection.
 */
public final class SafeIdentifier {

    private static final Pattern VALID_IDENTIFIER = Pattern.compile("^[A-Z0-9_#$]+$");

    private SafeIdentifier() {
        // utility class
    }

    /**
     * Validates that the given string is a safe Oracle identifier.
     * The identifier is uppercased before checking against the pattern [A-Z0-9_#$]+.
     *
     * @param identifier the identifier to validate
     * @return the uppercased identifier
     * @throws IllegalArgumentException if the identifier is null, empty, or contains invalid characters
     */
    public static String validate(String identifier) {
        if (identifier == null || identifier.isEmpty()) {
            throw new IllegalArgumentException("Identifier must not be null or empty");
        }
        String upper = identifier.toUpperCase();
        if (!VALID_IDENTIFIER.matcher(upper).matches()) {
            throw new IllegalArgumentException(
                    "Invalid identifier: '" + identifier + "'. Only A-Z, 0-9, _, #, $ are allowed.");
        }
        return upper;
    }

    /**
     * Returns a quoted Oracle identifier with proper escaping.
     * Double-quotes inside the identifier are escaped by doubling them.
     *
     * @param identifier the identifier to quote
     * @return the quoted identifier, e.g. "MY_TABLE"
     * @throws IllegalArgumentException if the identifier is invalid
     */
    public static String quote(String identifier) {
        String validated = validate(identifier);
        // Escape any internal double-quotes by doubling them
        String escaped = validated.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }
}
