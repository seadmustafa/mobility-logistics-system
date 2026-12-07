-- Durrës (AL) ↔ Ventimiglia (I): the real Italy line, both directions, from the operator's driving and
-- rest timetable ("Koha e drejtimit … linja DR-MNE-BiH-HR-SLO-VENTIMIGLIA", modified July 2026).
--
-- Offsets are minutes after the departure from the first stop (18:00 Albanian/Italian time on both
-- directions); the coach reaches the last stop at 04:35 two days later (34 h 35 min). Only passenger stops
-- are listed: the border crossings (Muriqan/Sukobin, Vracenoviči/Deleuša, Bijača/Nova Sela, Pašjak/Starod,
-- Kozina/Pesek) and driver changes are not places where people board.
--
-- Reference data: inserted only if a route with the same code does not exist yet, so the script is safe on
-- databases where staff already created these routes by hand. Departure days and fares are per journey.

CREATE TEMPORARY TABLE tmp_line_stops (
    route_code     VARCHAR(20),
    stop_name      VARCHAR(150),
    city           VARCHAR(100),
    country        VARCHAR(2),
    seq            INT,
    arrival_min    INT,
    departure_min  INT
) ON COMMIT DROP;

INSERT INTO tmp_line_stops (stop_name, city, country, seq, arrival_min, departure_min) VALUES
    ('Durrës', 'Durrës', 'AL', 1, NULL, 0),
    ('Tiranë', 'Tiranë', 'AL', 2, 40, 45),
    ('Lezhë', 'Lezhë', 'AL', 3, 105, 110),
    ('Shkodër', 'Shkodër', 'AL', 4, 150, 155),
    ('Trieste', 'Trieste', 'IT', 5, 945, 950),
    ('Udine', 'Udine', 'IT', 6, 1010, 1015),
    ('Pordenone', 'Pordenone', 'IT', 7, 1080, 1085),
    ('Portogruaro', 'Portogruaro', 'IT', 8, 1115, 1120),
    ('Treviso', 'Treviso', 'IT', 9, 1170, 1175),
    ('Venezia', 'Venezia', 'IT', 10, 1205, 1210),
    ('Padova', 'Padova', 'IT', 11, 1250, 1255),
    ('Vicenza', 'Vicenza', 'IT', 12, 1290, 1295),
    ('Verona', 'Verona', 'IT', 13, 1345, 1350),
    ('Brescia', 'Brescia', 'IT', 14, 1405, 1410),
    ('Dalmine', 'Dalmine', 'IT', 15, 1465, 1470),
    ('Bergamo', 'Bergamo', 'IT', 16, 1480, 1485),
    ('Milano', 'Milano', 'IT', 17, 1535, 1540),
    ('Varese', 'Varese', 'IT', 18, 1580, 1585),
    ('Alessandria', 'Alessandria', 'IT', 19, 1695, 1700),
    ('Asti', 'Asti', 'IT', 20, 1730, 1735),
    ('Torino', 'Torino', 'IT', 21, 1775, 1780),
    ('Genova', 'Genova', 'IT', 22, 1900, 1905),
    ('Savona', 'Savona', 'IT', 23, 1950, 1955),
    ('Sanremo', 'Sanremo', 'IT', 24, 2040, 2045),
    ('Ventimiglia', 'Ventimiglia', 'IT', 25, 2075, NULL);
UPDATE tmp_line_stops SET route_code = 'DUR-VTM' WHERE route_code IS NULL;

INSERT INTO tmp_line_stops (stop_name, city, country, seq, arrival_min, departure_min) VALUES
    ('Ventimiglia', 'Ventimiglia', 'IT', 1, NULL, 0),
    ('Sanremo', 'Sanremo', 'IT', 2, 30, 35),
    ('Savona', 'Savona', 'IT', 3, 120, 125),
    ('Genova', 'Genova', 'IT', 4, 170, 175),
    ('Torino', 'Torino', 'IT', 5, 295, 300),
    ('Asti', 'Asti', 'IT', 6, 340, 345),
    ('Alessandria', 'Alessandria', 'IT', 7, 375, 380),
    ('Varese', 'Varese', 'IT', 8, 490, 495),
    ('Milano', 'Milano', 'IT', 9, 535, 540),
    ('Bergamo', 'Bergamo', 'IT', 10, 590, 595),
    ('Dalmine', 'Dalmine', 'IT', 11, 605, 610),
    ('Brescia', 'Brescia', 'IT', 12, 665, 670),
    ('Verona', 'Verona', 'IT', 13, 725, 730),
    ('Vicenza', 'Vicenza', 'IT', 14, 780, 785),
    ('Padova', 'Padova', 'IT', 15, 820, 825),
    ('Venezia', 'Venezia', 'IT', 16, 865, 870),
    ('Treviso', 'Treviso', 'IT', 17, 900, 905),
    ('Portogruaro', 'Portogruaro', 'IT', 18, 955, 960),
    ('Pordenone', 'Pordenone', 'IT', 19, 990, 995),
    ('Udine', 'Udine', 'IT', 20, 1060, 1065),
    ('Trieste', 'Trieste', 'IT', 21, 1125, 1130),
    ('Shkodër', 'Shkodër', 'AL', 22, 1920, 1925),
    ('Lezhë', 'Lezhë', 'AL', 23, 1965, 1970),
    ('Tiranë', 'Tiranë', 'AL', 24, 2030, 2035),
    ('Durrës', 'Durrës', 'AL', 25, 2075, NULL);
UPDATE tmp_line_stops SET route_code = 'VTM-DUR' WHERE route_code IS NULL;

INSERT INTO routes (id, code, name, origin, destination, status, version, created_at, updated_at)
SELECT gen_random_uuid(), v.code, v.name, v.origin, v.destination, 'ACTIVE', 0, now(), now()
FROM (VALUES ('DUR-VTM', 'Durrës → Ventimiglia', 'Durrës', 'Ventimiglia'),
             ('VTM-DUR', 'Ventimiglia → Durrës', 'Ventimiglia', 'Durrës')) AS v (code, name, origin, destination)
WHERE NOT EXISTS (SELECT 1 FROM routes r WHERE UPPER(r.code) = v.code);

-- Stops only for routes that have none yet (i.e. the ones just created).
INSERT INTO route_stops (id, route_id, stop_name, city, country, sequence_number, arrival_offset_minutes,
                         departure_offset_minutes, version, created_at, updated_at)
SELECT gen_random_uuid(), r.id, s.stop_name, s.city, s.country, s.seq, s.arrival_min, s.departure_min, 0, now(), now()
FROM tmp_line_stops s
JOIN routes r ON UPPER(r.code) = s.route_code
WHERE NOT EXISTS (SELECT 1 FROM route_stops x WHERE x.route_id = r.id);
