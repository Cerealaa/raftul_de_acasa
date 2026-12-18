BEGIN;

ALTER TABLE carti
ADD COLUMN id_opera INTEGER;

-- Identificatorul inițial al fiecărei opere
UPDATE carti
SET id_opera = id;

-- Asocierea edițiilor Franklin
UPDATE carti
SET id_opera = id - 29
WHERE id BETWEEN 30 AND 58;

-- Asocierea celorlalte ediții
UPDATE carti
SET id_opera = CASE id
    WHEN 76 THEN 75
    WHEN 87 THEN 83
    WHEN 88 THEN 84
    WHEN 89 THEN 85
    WHEN 90 THEN 86
    WHEN 100 THEN 99
    WHEN 109 THEN 108
END
WHERE id IN (76, 87, 88, 89, 90, 100, 109);

-- Asigurarea integrității datelor
ALTER TABLE carti
ALTER COLUMN id_opera SET NOT NULL;

ALTER TABLE carti
ADD CONSTRAINT unic_opera_limba
UNIQUE (id_opera, limba);

COMMIT;