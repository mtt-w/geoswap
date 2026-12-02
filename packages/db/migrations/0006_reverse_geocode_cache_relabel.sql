-- BigDataCloud places were cached with a city BigDataCloud reports for
-- suburbs that are not in it ("Pitman, Philadelphia, New Jersey"), and with
-- labels that named every region. Dropping them makes the next lookup of
-- each point map it again under the corrected rules.
DELETE FROM "reverse_geocode_cache" WHERE "provider" = 'bigdatacloud';
