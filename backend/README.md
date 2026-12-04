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

## Frontend, API en database samen

Naast de statische site (`index.html` e.v. in de root van de repo) is er een losse React-frontend in `../frontend`. Beide praten met **dezelfde** API en database; er is maar één backend.

- **Lokaal**: de React-app (Vite, `http://localhost:5173`) proxyt `/api/...`-requests naar de API (`http://localhost:5231`), zie `frontend/vite.config.js`. Voor de browser lijkt dit daardoor één origin, dus is er geen CORS-configuratie nodig voor de React-app. De statische site gebruikt wel een eigen origin (VS Code Live Server), vandaar de `AddCors`/`UseCors("Frontend")`-configuratie in `Program.cs` die specifiek daarvoor is toegevoegd.
- **Authenticatie blijft op de API**: zowel de React-app als de statische site loggen in via `POST /api/auth/login`. De API zet een authenticatiecookie; de browser stuurt dat cookie vanaf dan automatisch mee (de frontend-code gebruikt overal `credentials: "include"` bij fetch-aanroepen). Er wordt nergens een token handmatig opgeslagen of meegestuurd.

### Van React-component tot database: twee voorbeelden

**Een GET-request (publiek, bv. de projectenlijst):**

```
ProjectsList.jsx            GET /api/projects              ProjectsController    ProjectService        SQL Server
  (useEffect)      ----->   (credentials: include)  ----->  GetProjects()   -----> ToDto(_context.Projects)  -----> SELECT ...
      <-----  JSON (ProjectDto[])  <-----------------------------------------------------------------------------------┘
```

Er is geen `[Authorize]` op deze route, dus de Identity-cookie-middleware leest de cookie wel uit (als het aanwezig is) maar de autorisatie-check wordt overgeslagen — iedereen, ingelogd of niet, krijgt de data terug.

**Een schrijf-request (bv. een nieuw project aanmaken, alleen Editor/Admin):**

```
ProjectForm.jsx              POST /api/projects              ASP.NET Core        ProjectsController     ProjectService      SQL Server
  (handleSubmit)   ----->    (credentials: include,   ----->  cookie-auth   ----->  [Authorize(Roles=    -----> ToEntity +   -----> INSERT ...
                               body: JSON.stringify)            middleware           "Editor,Admin")]            _context.Add
                                                                     |                     |
                                                        1. leest het cookie en zet   2. controleert of de
                                                           User.Identity op basis        gebruiker één van de
                                                           van de ingelogde gebruiker    vereiste rollen heeft
                                                                     |                     |
                                                              geen cookie -> 401     wel cookie, rol ontbreekt -> 403
```

Twee plekken zijn dus verantwoordelijk voor beveiliging, en dat zijn bewust twee verschillende lagen:

1. **Authenticatie** gebeurt in de cookie-authenticatie-middleware (`UseAuthentication()` in `Program.cs`), vóór de controller wordt bereikt. Die zet `HttpContext.User` op basis van het meegestuurde cookie, of laat het leeg als er geen (geldig) cookie is.
2. **Autorisatie** gebeurt in `UseAuthorization()`, die het `[Authorize(Roles = "Editor,Admin")]`-attribuut op de controller-actie afdwingt vóórdat de actiecode draait. Geen geldig cookie geeft 401; een geldig cookie zonder de juiste rol geeft 403. De frontend verbergt de knoppen alleen voor het gebruiksgemak (zie `frontend/README.md`) — de echte controle staat hier, niet in de React-code.

### Cookies en CSRF bij een latere deployment

Lokaal werkt dit zonder extra maatregelen omdat frontend en API via de Vite-proxy op hetzelfde origin lijken te draaien. Bij een deployment waarbij frontend en API op verschillende origins staan (bv. een los gehost React-build en een los gehoste API), verandert dat:

- Het cookie moet dan `SameSite=None; Secure` zijn (alleen mogelijk over HTTPS) zodat de browser het nog meestuurt bij cross-origin requests.
- De API moet CORS toestaan voor het exacte origin van de gehoste frontend, met `AllowCredentials()` (zoals nu al voor de statische site via de `"Frontend"`-policy, maar dan met het productie-origin).
- Cookie-authenticatie zonder extra maatregelen is gevoelig voor CSRF (een andere site kan een formulier posten en het cookie wordt automatisch meegestuurd). Voor een productie-deployment zou hier een anti-forgery-token (`[ValidateAntiForgeryToken]`/`IAntiforgery`) of een `SameSite=Strict`-cookie met een aparte CSRF-header nodig zijn; voor deze lokale opdracht is dat bewust buiten scope gehouden.

## Testen

Een apart xUnit-project, `backend.Tests`, zit in dezelfde solution (`backend.sln`) en test via echte HTTP-requests tegen de API (`WebApplicationFactory`).

```
dotnet test
```

- **Dekking**: alle tien CRUD-routecombinaties (5 routes x projecten en blogposts: `GET` alle, `GET` op id, `POST`, `PUT`, `DELETE`) worden minstens één keer getest, plus registratie en login met de echte Identity-configuratie.
- **Geteste scenario's per route-groep**: een publieke `GET` zonder authenticatie, een onbekend id (404), een schrijfverzoek zonder aanmelding (401), een schrijfverzoek als Gast (403), ongeldige invoer zoals een ontbrekend verplicht veld (400), en een toegestane schrijfactie als Editor/Admin — waarbij niet alleen de statuscode wordt gecontroleerd, maar ook dat `POST` het item daadwerkelijk aanmaakt (zichtbaar via een volgende `GET`), `PUT` de wijziging doorvoert (zichtbaar via een volgende `GET`) en `DELETE` het item daadwerkelijk verwijdert (volgende `GET` op hetzelfde id geeft 404).
- **Opbouw**: elke test volgt Arrange/Act/Assert (als losse, becommentarieerde stappen).
- **Isolatie**: `CustomWebApplicationFactory` vervangt `PortfolioDbContext` door een unieke in-memory database per testrun. De tests raken dus nooit de echte `PortfolioDb` op SQL Server. Rollen toekennen in tests gebeurt rechtstreeks via `UserManager`/`RoleManager` (het testequivalent van `Scripts/AssignRole.sql`, dat specifiek tegen de echte SQL Server-database is geschreven).
