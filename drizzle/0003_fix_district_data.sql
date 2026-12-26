-- Corrects district data that was loaded from geoBoundaries. Does nothing on an empty database.

-- Seven names were in English or misspelled in the source
WITH fixes (province, wrong, correct) AS (
	VALUES
		('Antalya', 'İbradi', 'İbradı'),
		('Çanakkale', 'Ayvacik', 'Ayvacık'),
		('Çanakkale', 'Imbros', 'Gökçeada'),
		('Erzincan', 'Ilıç', 'İliç'),
		('İstanbul', 'Prince Islands', 'Adalar'),
		('Kırıkkale', 'Karakeçeli', 'Karakeçili'),
		('Niğde', 'Ulukisla', 'Ulukışla')
)
UPDATE "districts" SET "name" = fixes.correct
FROM fixes
WHERE "districts"."province" = fixes.province AND "districts"."name" = fixes.wrong;
--> statement-breakpoint
WITH fixes (province, wrong, correct) AS (
	VALUES
		('Antalya', 'İbradi', 'İbradı'),
		('Çanakkale', 'Ayvacik', 'Ayvacık'),
		('Çanakkale', 'Imbros', 'Gökçeada'),
		('Erzincan', 'Ilıç', 'İliç'),
		('İstanbul', 'Prince Islands', 'Adalar'),
		('Kırıkkale', 'Karakeçeli', 'Karakeçili'),
		('Niğde', 'Ulukisla', 'Ulukışla')
)
UPDATE "municipalities" SET "name" = fixes.correct || ' Belediyesi'
FROM fixes
WHERE "municipalities"."province" = fixes.province AND "municipalities"."name" = fixes.wrong || ' Belediyesi';
--> statement-breakpoint
-- Rounding the coordinates made two boundaries cross themselves
UPDATE "districts" SET "boundary" = ST_Multi(ST_CollectionExtract(ST_MakeValid("boundary"), 3))
WHERE NOT ST_IsValid("boundary");
