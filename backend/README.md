# Portfolio Backend

ASP.NET Core Web API voor het beheren van projecten en blogposts, gebouwd met controller-gebaseerde routing en EF Core als ORM naar SQL Server.

## .NET-versie

.NET 10 SDK. Controleer met:

```
dotnet --list-sdks
```

## API-stijl en codestructuur

De API gebruikt **controller-gebaseerde routing** (`[ApiController]` met attribute routes), geen Minimal API.
De code is per laag georganiseerd, met HTTP-afhandeling, applicatielogica en data-toegang herkenbaar gescheiden:

```
backend/
├── Controllers/   ProjectsController.cs, BlogpostsController.cs  (HTTP-laag)
├── Services/      ProjectService.cs, BlogpostService.cs              (applicatielogica + EF Core-toegang)
├── Data/          PortfolioDbContext.cs  (DbContext)
├── Models/        Project.cs, Blogpost.cs   (EF-entiteiten)
├── DTOs/          ProjectDto.cs, ProjectCreateDto.cs,
│                  BlogpostDto.cs, BlogpostCreateDto.cs  (invoer/uitvoer-DTO's)
├── Migrations/
├── Program.cs
└── appsettings.json
```

Projecten en blogposts volgen exact dezelfde opbouw: elk heeft een eigen controller, service en DTO-paar.

Beide entiteiten hebben vijf CRUD-routes: `GET` alle, `GET` op id, `POST`, `PUT` op id, `DELETE` op id. Controllers gebruiken alleen DTO's; de omzetting tussen entiteit en DTO gebeurt op één plek per service (`ToDto()` / `ToEntity()`).

## Lagendiagram

Hoe een request voor `GET /api/projects` door de applicatie loopt:

![Lagendiagram: GET api/projects van request tot response](diagram.png)

Blogposts volgen exact dezelfde laagindeling: `BlogpostsController` -> `BlogpostService` -> dezelfde `PortfolioDbContext` -> SQL Server, en terug als `BlogpostDto`.

## SQL Server configureren

Dit project vereist **SQL Server (Express volstaat)**, geen MySQL.

1. Installeer SQL Server Express met een **named instance**. Deze repo gaat uit van de instance-naam `SQLEXPRESS01`.
2. Pas zo nodig de connection string in `appsettings.json` aan je eigen instance-naam aan:

   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Server=localhost\\SQLEXPRESS01;Database=PortfolioDb;Trusted_Connection=True;TrustServerCertificate=True"
   }
   ```

   Heb je een andere instance-naam? Overschrijf de connection string lokaal zonder de repo aan te passen:

   ```
   dotnet user-secrets init
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost\<jouw-instance>;Database=PortfolioDb;Trusted_Connection=True;TrustServerCertificate=True"
   ```

3. Database aanmaken (migratie wordt uitgevoerd, `PortfolioDb` wordt aangemaakt):

   ```
   dotnet ef database update
   ```

   Blogposts worden automatisch geseed via `HasData` in `PortfolioDbContext.OnModelCreating`.

## Starten

```
dotnet run
```

Swagger UI is beschikbaar op `/swagger` zodra de app draait (alleen in Development-omgeving).

## Authenticatie en rollen

De API gebruikt **ASP.NET Core Identity** met EF Core (opgeslagen in dezelfde `PortfolioDb`-database als projecten en blogposts).

- `POST /api/auth/register` maakt een nieuwe gebruiker aan via `UserManager` en kent altijd automatisch de rol **Gast** toe. Publieke registratie kan nooit de rol Editor of Admin toekennen.
- `POST /api/auth/login` meldt een gebruiker aan via `SignInManager` en geeft bij succes een authenticatiecookie terug (401 bij onjuiste gegevens).
- `POST /api/auth/logout` meldt de gebruiker af.
- De rollen **Gast**, **Editor** en **Admin** worden automatisch aangemaakt bij het opstarten van de applicatie (`RoleSeeder`, zie `Data/RoleSeeder.cs`).

### Lokale roltoekenning (Editor/Admin)

Editor en Admin kunnen niet via de API worden toegekend — dit gebeurt handmatig, lokaal:

1. Registreer de gebruiker via `POST /api/auth/register` (krijgt de rol Gast).
2. Start de applicatie minstens één keer zodat de rollen in `AspNetRoles` bestaan.
3. Open `Scripts/AssignRole.sql`, vul het e-mailadres en de gewenste rol (`Editor` of `Admin`) in, en voer het script uit tegen de `PortfolioDb`-database (bijvoorbeeld via SSMS of `sqlcmd`).
4. De gebruiker moet **opnieuw inloggen** — het authenticatiecookie bevat de rollen van het moment van inloggen, dus een rolwijziging wordt pas actief na een nieuwe login.

Er staan geen wachtwoorden of sleutels in deze repository.

## Testen

Een apart xUnit-project, `backend.Tests`, zit in dezelfde solution (`backend.sln`) en test via echte HTTP-requests tegen de API (`WebApplicationFactory`).

```
dotnet test
```

- **Dekking**: alle tien CRUD-routecombinaties (5 routes x projecten en blogposts: `GET` alle, `GET` op id, `POST`, `PUT`, `DELETE`) worden minstens één keer getest, plus registratie en login met de echte Identity-configuratie.
- **Geteste scenario's per route-groep**: een publieke `GET` zonder authenticatie, een onbekend id (404), een schrijfverzoek zonder aanmelding (401), een schrijfverzoek als Gast (403), ongeldige invoer zoals een ontbrekend verplicht veld (400), en een toegestane schrijfactie als Editor/Admin — waarbij niet alleen de statuscode wordt gecontroleerd, maar ook dat `POST` het item daadwerkelijk aanmaakt (zichtbaar via een volgende `GET`), `PUT` de wijziging doorvoert (zichtbaar via een volgende `GET`) en `DELETE` het item daadwerkelijk verwijdert (volgende `GET` op hetzelfde id geeft 404).
- **Opbouw**: elke test volgt Arrange/Act/Assert (als losse, becommentarieerde stappen).
- **Isolatie**: `CustomWebApplicationFactory` vervangt `PortfolioDbContext` door een unieke in-memory database per testrun. De tests raken dus nooit de echte `PortfolioDb` op SQL Server. Rollen toekennen in tests gebeurt rechtstreeks via `UserManager`/`RoleManager` (het testequivalent van `Scripts/AssignRole.sql`, dat specifiek tegen de echte SQL Server-database is geschreven).
