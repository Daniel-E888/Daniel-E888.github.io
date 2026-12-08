-- Lokale roltoekenning: kent een rol (Editor of Admin) toe aan een bestaande gebruiker.
-- Gebruik: registreer eerst de gebruiker via POST /api/auth/register (krijgt automatisch de rol Gast),
-- vul hieronder het e-mailadres en de gewenste rol in, en voer dit script uit tegen de PortfolioDb-database
-- (bijvoorbeeld via `docker compose exec -T db psql -U postgres -d PortfolioDb < Scripts/AssignRole.sql`).
-- De gebruiker moet opnieuw inloggen na het uitvoeren van dit script, zodat het authenticatiecookie
-- de nieuwe rol bevat.

DO $$
DECLARE
    v_email CONSTANT text := 'test@test.nl'; -- pas aan
    v_role_name CONSTANT text := 'Editor';   -- Editor of Admin
    v_user_id text;
    v_role_id text;
BEGIN
    SELECT "Id" INTO v_user_id FROM "AspNetUsers" WHERE "Email" = v_email;
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Gebruiker met dit e-mailadres niet gevonden. Registreer de gebruiker eerst via /api/auth/register.';
    END IF;

    SELECT "Id" INTO v_role_id FROM "AspNetRoles" WHERE "Name" = v_role_name;
    IF v_role_id IS NULL THEN
        RAISE EXCEPTION 'Rol niet gevonden. Start de applicatie minstens één keer zodat RoleSeeder de rollen aanmaakt.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM "AspNetUserRoles" WHERE "UserId" = v_user_id AND "RoleId" = v_role_id
    ) THEN
        INSERT INTO "AspNetUserRoles" ("UserId", "RoleId") VALUES (v_user_id, v_role_id);
        RAISE NOTICE 'Rol toegekend.';
    ELSE
        RAISE NOTICE 'Gebruiker had deze rol al.';
    END IF;
END $$;
