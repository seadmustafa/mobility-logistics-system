package com.bekotravel.busreservation.report.service;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;

import java.util.ArrayList;
import java.util.List;

/**
 * Collects constant SQL predicates with bound parameters. Predicates are always developer-written literals;
 * user input only ever travels through bind parameters.
 */
final class SqlConditions {

    private final List<String> clauses = new ArrayList<>();
    private final MapSqlParameterSource params = new MapSqlParameterSource();

    SqlConditions add(String clause, String name, Object value) {
        if (value != null) {
            clauses.add(clause);
            params.addValue(name, value);
        }
        return this;
    }

    SqlConditions always(String clause) {
        clauses.add(clause);
        return this;
    }

    String where() {
        return clauses.isEmpty() ? "" : " WHERE " + String.join(" AND ", clauses);
    }

    String and() {
        return clauses.isEmpty() ? "" : " AND " + String.join(" AND ", clauses);
    }

    MapSqlParameterSource params() {
        return params;
    }
}
