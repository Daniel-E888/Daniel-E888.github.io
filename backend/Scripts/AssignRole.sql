-- Lokale roltoekenning: kent een rol (Editor of Admin) toe aan een bestaande gebruiker.
-- Gebruik: registreer eerst de gebruiker via POST /api/auth/register (krijgt automatisch de rol Gast),
-- vul hieronder het e-mailadres en de gewenste rol in, en voer dit script uit tegen de PortfolioDb-database.
-- De gebruiker moet opnieuw inloggen na het uitvoeren van dit script, zodat het authenticatiecookie
-- de nieuwe rol bevat.

DECLARE @Email NVARCHAR(256) = 'editor@example.com'; -- pas aan
DECLARE @RoleName NVARCHAR(256) = 'Editor';           -- Editor of Admin

DECLARE @UserId NVARCHAR(450) = (SELECT Id FROM AspNetUsers WHERE Email = @Email);
DECLARE @RoleId NVARCHAR(450) = (SELECT Id FROM AspNetRoles WHERE Name = @RoleName);

IF @UserId IS NULL
BEGIN
    RAISERROR('Gebruiker met dit e-mailadres niet gevonden. Registreer de gebruiker eerst via /api/auth/register.', 16, 1);
    RETURN;
END

IF @RoleId IS NULL
BEGIN
    RAISERROR('Rol niet gevonden. Start de applicatie minstens één keer zodat RoleSeeder de rollen aanmaakt.', 16, 1);
    RETURN;
END

IF NOT EXISTS (SELECT 1 FROM AspNetUserRoles WHERE UserId = @UserId AND RoleId = @RoleId)
BEGIN
    INSERT INTO AspNetUserRoles (UserId, RoleId) VALUES (@UserId, @RoleId);
    PRINT 'Rol toegekend.';
END
ELSE
BEGIN
    PRINT 'Gebruiker had deze rol al.';
END
