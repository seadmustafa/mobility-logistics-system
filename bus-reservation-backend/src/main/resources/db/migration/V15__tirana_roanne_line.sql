-- Tiranë (AL) ↔ Roanne (F): the France line, both directions, with the stops of the operator's flyer
-- ("Udhëtime të rregullta drejt Francës"): departures from Tiranë, Fush-Krujë, Laç, Lezhë and Shkodër;
-- stops at Annemasse, Genève, Bourg-en-Bresse, Lyon, Saint-Étienne and Roanne.
--
-- TIMES ARE ESTIMATES. The flyer has no timetable. Albanian offsets follow the Italy line's drive times on
-- the same road; the rest assumes the Italy line's Balkan crossing, then Trieste → Mont Blanc → Annemasse.
-- Replace them with the drivers' timetable in a later migration (UPDATE route_stops ...) when it exists.
-- Offsets are minutes after the departure from the first stop; departures are daily at 18:00.
--
-- Reference data: inserted only if a route with the same code does not exist yet.

CREATE TEMPORARY TABLE tmp_fr_stops (
    route_code    VARCHAR(20),
    city          VARCHAR(100),
    country       VARCHAR(2),
    seq           INT,
    arrival_min   INT,
    departure_min INT
) ON COMMIT DROP;

INSERT INTO tmp_fr_stops (route_code, city, country, seq, arrival_min, departure_min) VALUES
    ('TIR-ROA', 'Tiranë', 'AL', 1, NULL, 0),
    ('TIR-ROA', 'Fush-Krujë', 'AL', 2, 20, 25),
    ('TIR-ROA', 'Laç', 'AL', 3, 40, 45),
    ('TIR-ROA', 'Lezhë', 'AL', 4, 65, 70),
    ('TIR-ROA', 'Shkodër', 'AL', 5, 110, 115),
    ('TIR-ROA', 'Annemasse', 'FR', 6, 1445, 1455),
    ('TIR-ROA', 'Genève', 'CH', 7, 1480, 1490),
    ('TIR-ROA', 'Bourg-en-Bresse', 'FR', 8, 1590, 1600),
    ('TIR-ROA', 'Lyon', 'FR', 9, 1665, 1680),
    ('TIR-ROA', 'Saint-Étienne', 'FR', 10, 1745, 1755),
    ('TIR-ROA', 'Roanne', 'FR', 11, 1840, NULL),
    ('ROA-TIR', 'Roanne', 'FR', 1, NULL, 0),
    ('ROA-TIR', 'Saint-Étienne', 'FR', 2, 85, 95),
    ('ROA-TIR', 'Lyon', 'FR', 3, 160, 175),
    ('ROA-TIR', 'Bourg-en-Bresse', 'FR', 4, 240, 250),
    ('ROA-TIR', 'Genève', 'CH', 5, 350, 360),
    ('ROA-TIR', 'Annemasse', 'FR', 6, 385, 395),
    ('ROA-TIR', 'Shkodër', 'AL', 7, 1725, 1730),
    ('ROA-TIR', 'Lezhë', 'AL', 8, 1770, 1775),
    ('ROA-TIR', 'Laç', 'AL', 9, 1795, 1800),
    ('ROA-TIR', 'Fush-Krujë', 'AL', 10, 1815, 1820),
    ('ROA-TIR', 'Tiranë', 'AL', 11, 1840, NULL);

INSERT INTO routes (id, code, name, origin, destination, status, version, created_at, updated_at)
SELECT gen_random_uuid(), v.code, v.name, v.origin, v.destination, 'ACTIVE', 0, now(), now()
FROM (VALUES ('TIR-ROA', 'Tiranë → Roanne', 'Tiranë', 'Roanne'),
             ('ROA-TIR', 'Roanne → Tiranë', 'Roanne', 'Tiranë')) AS v (code, name, origin, destination)
WHERE NOT EXISTS (SELECT 1 FROM routes r WHERE UPPER(r.code) = v.code);

INSERT INTO route_stops (id, route_id, stop_name, city, country, sequence_number, arrival_offset_minutes,
                         departure_offset_minutes, version, created_at, updated_at)
SELECT gen_random_uuid(), r.id, s.city, s.city, s.country, s.seq, s.arrival_min, s.departure_min, 0, now(), now()
FROM tmp_fr_stops s
JOIN routes r ON UPPER(r.code) = s.route_code
WHERE NOT EXISTS (SELECT 1 FROM route_stops x WHERE x.route_id = r.id);
