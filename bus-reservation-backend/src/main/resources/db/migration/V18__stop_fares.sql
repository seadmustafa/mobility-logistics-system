-- Fares by stop. A ticket between Albania and abroad costs the fare of the stop abroad, in both directions:
--   France line (TIR-ROA / ROA-TIR): every stop in France and Switzerland  €120
--   Italy line  (DUR-VTM / VTM-DUR): Trieste … Brescia (Brescia included) €60, Dalmine … Ventimiglia €70
-- Albanian stops have no fare of their own (NULL). Between two stops abroad the higher fare applies; a
-- reservation without stops pays the journey's price, which is the full-line fare (€70 Italy, €120 France).

ALTER TABLE route_stops ADD COLUMN fare NUMERIC(10, 2);
ALTER TABLE route_stops ADD CONSTRAINT ck_route_stops_fare CHECK (fare IS NULL OR fare >= 0);

-- France line: every stop outside Albania.
UPDATE route_stops s SET fare = 120.00, version = s.version + 1, updated_at = now()
FROM routes r
WHERE s.route_id = r.id AND UPPER(r.code) IN ('TIR-ROA', 'ROA-TIR') AND s.country <> 'AL';

-- Italy line: up to and including Brescia €60, beyond Brescia €70 (by city, so both directions match).
UPDATE route_stops s
SET fare = CASE WHEN s.city IN ('Trieste', 'Udine', 'Pordenone', 'Portogruaro', 'Treviso', 'Venezia', 'Padova',
                                'Vicenza', 'Verona', 'Brescia') THEN 60.00 ELSE 70.00 END,
    version = s.version + 1, updated_at = now()
FROM routes r
WHERE s.route_id = r.id AND UPPER(r.code) IN ('DUR-VTM', 'VTM-DUR') AND s.country <> 'AL';

-- Upcoming departures get the full-line fare (sold seats keep the amount they were sold for).
UPDATE journeys j SET price = CASE WHEN UPPER(r.code) IN ('TIR-ROA', 'ROA-TIR') THEN 120.00 ELSE 70.00 END,
                      currency = 'EUR', version = j.version + 1, updated_at = now()
FROM routes r
WHERE j.route_id = r.id AND UPPER(r.code) IN ('TIR-ROA', 'ROA-TIR', 'DUR-VTM', 'VTM-DUR')
  AND j.status = 'SCHEDULED' AND j.departure_time > now();
