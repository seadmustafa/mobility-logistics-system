-- France line: the trip takes 4 hours more than first estimated (it is longer than the Italy line), so every
-- stop after the long crossing moves 4 hours later. Departures stay at 18:00.
--   Tiranë → Roanne: Annemasse … Roanne +240 min (Roanne at 04:40 on day 3 instead of 00:40)
--   Roanne → Tiranë: Shkodër … Tiranë +240 min (Tiranë at 04:40 on day 3 instead of 00:40)
-- Applied only while the stops still have the first estimates, so times entered by staff are never moved.

UPDATE route_stops s
SET arrival_offset_minutes   = s.arrival_offset_minutes + 240,
    departure_offset_minutes = CASE WHEN s.departure_offset_minutes IS NULL THEN NULL
                                    ELSE s.departure_offset_minutes + 240 END,
    updated_at = now()
FROM routes r
WHERE s.route_id = r.id
  AND r.code = 'TIR-ROA'
  AND s.country <> 'AL'
  AND (SELECT MAX(x.arrival_offset_minutes) FROM route_stops x WHERE x.route_id = r.id) = 1840;

UPDATE route_stops s
SET arrival_offset_minutes   = s.arrival_offset_minutes + 240,
    departure_offset_minutes = CASE WHEN s.departure_offset_minutes IS NULL THEN NULL
                                    ELSE s.departure_offset_minutes + 240 END,
    updated_at = now()
FROM routes r
WHERE s.route_id = r.id
  AND r.code = 'ROA-TIR'
  AND s.country = 'AL'
  AND (SELECT MAX(x.arrival_offset_minutes) FROM route_stops x WHERE x.route_id = r.id) = 1840;

-- Departures not yet on the road arrive at the new time.
UPDATE journeys j
SET arrival_time = j.departure_time
                   + make_interval(mins => (SELECT MAX(s.arrival_offset_minutes) FROM route_stops s
                                            WHERE s.route_id = j.route_id)),
    updated_at = now()
FROM routes r
WHERE j.route_id = r.id
  AND r.code IN ('TIR-ROA', 'ROA-TIR')
  AND j.status IN ('SCHEDULED', 'BOARDING')
  AND j.departure_time > now();
