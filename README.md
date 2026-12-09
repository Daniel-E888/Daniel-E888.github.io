# Portfolio

React-frontend + ASP.NET Core-API + PostgreSQL-database, als drie containers via Docker Compose. Zie `backend/README.md` en `frontend/README.md` voor details per laag (codestructuur, authenticatie, testen - inclusief waarom dit project PostgreSQL gebruikt in plaats van de oorspronkelijke SQL Server). Dit bestand beschrijft alleen hoe je het geheel lokaal draait.

## Vereisten

- Docker Desktop (met de WSL2-backend op Windows)
- (Optioneel, alleen nodig om zelf migraties te maken/toe te passen buiten een container om) .NET 10 SDK en de `dotnet-ef`-tool

## Starten

1. Kopieer `.env.example` naar `.env` en vul een eigen wachtwoord in voor `DB_PASSWORD`. Dit bestand staat in `.gitignore` en wordt dus nooit meegecommit.
2. Bouw en start alle drie de services:

   ```
   docker compose up -d --build
   ```

   - `db`: PostgreSQL, met een **named volume** (`db-data`) voor `/var/lib/postgresql/data`, zodat data blijft bestaan als de container wordt vervangen.
   - `backend`: de API, luistert binnen het Docker-netwerk op poort 8080, naar buiten gemapt op `localhost:5231`.
   - `frontend`: de React-productiebuild, geserveerd door nginx, dat `/api/...`-requests doorstuurt naar `backend` (zelfde origin voor de browser, dus geen CORS nodig). Naar buiten gemapt op `localhost:5173`.

3. **Eenmalig**, bij een verse database, het schema aanmaken via de EF Core-migraties (dit gebeurt bewust niet automatisch bij het opstarten van de container):

   ```
   cd backend
   ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=PortfolioDb;Username=postgres;Password=<zelfde wachtwoord als in .env>" dotnet ef database update
   ```

   (PowerShell: zet de omgevingsvariabele met `$env:ConnectionStrings__DefaultConnection = "..."` vóór het `dotnet ef database update`-commando.)

4. Editor/Admin-rol toekennen aan een geregistreerde gebruiker: zie `backend/README.md` -> "Lokale roltoekenning", met `backend/Scripts/AssignRole.sql` (nu in PostgreSQL-syntax), uit te voeren via:

   ```
   docker compose exec -T db psql -U postgres -d PortfolioDb < backend/Scripts/AssignRole.sql
   ```

5. Open `http://localhost:5173` in de browser.

## Data overleeft het vervangen van containers

Getest door een project aan te maken, daarna `docker compose down` gevolgd door `docker compose up -d` (alle drie de containers volledig verwijderd en opnieuw aangemaakt) - het project bestond nog steeds, omdat alleen de container is vervangen, niet het volume. Dit gaat pas verloren bij een expliciete `docker compose down -v`.

## Stoppen

```
docker compose down
```

(zonder `-v`, anders verdwijnt ook de data in het volume.)

## Deployment naar Azure

De app draait live op Azure, opgebouwd uit dezelfde drie "lagen" als lokaal, maar nu als losse Azure-resources:

| Lokaal (Docker Compose) | Azure-equivalent |
|---|---|
| `backend`-container | Azure Container App `backend` |
| `frontend`-container | Azure Container App `frontend` |
| `db`-container + volume | Azure Database for PostgreSQL Flexible Server (`psql-portfolio-daniele888`) |
| lokaal gebouwde images | Azure Container Registry `acrportfoliodaniele888.azurecr.io`, resource group `rg-portfolio-daniel`, regio **Poland Central** |

Beide Container Apps draaien in dezelfde Container Apps-omgeving en spreken elkaar aan via hun interne/externe ingress-FQDN (zie `frontend/nginx.conf.template`: `BACKEND_ORIGIN`/`BACKEND_SCHEME` worden op Azure overschreven naar de echte backend-FQDN over HTTPS, waar dat lokaal gewoon `backend:8080` over HTTP is).

### CI/CD-pipeline (`.github/workflows/deploy.yml`)

Eén GitHub Actions-workflow, met twee jobs:

1. **`test`** - draait bij elke push naar `main` (en handmatig via `workflow_dispatch`): `dotnet test` op de backend-testsuite, en `npm run build` voor de frontend. Faalt een van beide, dan stopt de workflow hier.
2. **`build-and-deploy`** - alleen gestart als `test` is geslaagd (`needs: test`): logt in op Azure (OIDC, geen wachtwoord, zie onder) en op de Container Registry, bouwt beide Dockerfiles, pusht ze naar de registry met **twee tags**: `latest` én de volledige commit-SHA (`github.sha`). Daarna wordt elke Container App bijgewerkt (`az containerapp update --image ...:<sha>`) naar precies die SHA-tag. Omdat elke deploy een exacte commit-SHA als image-tag heeft, is elke live versie altijd terug te herleiden naar de commit die hem heeft gebouwd.

De test-job deployt niets en draait sowieso niet met Azure-rechten; alleen de deploy-job heeft die.

### Authenticatie van de pipeline naar Azure (geen Service Principal)

Normaal gesproken logt een GitHub Actions-workflow in op Azure via een **Service Principal** (`az ad sp create-for-rbac`). Dat is hier niet mogelijk: het Entra-tenant van de HHS blokkeert het aanmaken van app-registraties, zelfs voor de Owner van het abonnement (`Insufficient privileges to complete the operation`).

In plaats daarvan gebruikt dit project een **User-Assigned Managed Identity** (`id-portfolio-deploy`, een gewoon Azure-resource, geen Entra-app-registratie) met een **OIDC federated credential** die specifiek `repo:Daniel-E888/Daniel-E888.github.io:ref:refs/heads/main` vertrouwt. De workflow logt daarmee wachtwoordloos in via `azure/login@v2` (`client-id`/`tenant-id`/`subscription-id` als GitHub-secrets, geen client secret). Deze identity heeft de `Contributor`-rol op de resource group `rg-portfolio-daniel`.

Voor de Container Registry zelf (image pushen/pullen) wordt wél een gewoon gebruikersnaam/wachtwoord-paar gebruikt (ACR admin-user, als `ACR_USERNAME`/`ACR_PASSWORD`-secrets): de Container Apps-omgeving van dit (gratis) abonnement is een beperkte "express"-tier die managed-identity-registry-authenticatie niet ondersteunt (`ExpressRegistrySystemIdentityNotSupported`).

Benodigde GitHub-secrets (Settings -> Secrets and variables -> Actions):

| Secret | Betekenis |
|---|---|
| `AZURE_CLIENT_ID` | Client ID van `id-portfolio-deploy` |
| `AZURE_TENANT_ID` | Tenant ID van het Entra-tenant |
| `AZURE_SUBSCRIPTION_ID` | Abonnement-ID |
| `ACR_USERNAME` | ACR admin-gebruikersnaam |
| `ACR_PASSWORD` | ACR admin-wachtwoord |

### Andere beperkingen van dit (Azure for Students) abonnement, en de omzeilingen

- **Regio-restrictie**: een gloednieuw abonnement mag van Azure maar in een beperkte set regio's resources aanmaken (`RequestDisallowedByAzure` in bijna elke regio). Niet oplosbaar via een self-service quota-aanvraag (Azure for Students komt daar niet voor in aanmerking) - opgelost door regio's te testen tot er één werkte: **Poland Central**.
- **SQL Server -> PostgreSQL**: Azure SQL Database was in Poland Central niet beschikbaar (`RegionDoesNotAllowProvisioning`), PostgreSQL Flexible Server wel. Vandaar de overstap op databasemotor - zie `backend/README.md` voor wat daarvoor in de code is aangepast.
- **Express-tier Container Apps-omgeving**: geen Log Analytics-logbestemming by default (`--logs-destination none`), geen `--allow-insecure` op ingress (`ExpressAllowInsecureNotSupported` - opgelost via `BACKEND_SCHEME=https` in nginx in plaats van http-ingress toestaan), en interne short-name DNS-resolutie tussen apps werkte niet betrouwbaar (opgelost door de volledige interne FQDN van de backend-app te gebruiken in plaats van alleen `backend`).
- **Host-header routing**: Azure Container Apps routeert verkeer op de edge (deels) op basis van de `Host`-header, ook nadat het juiste backend-IP/SNI al is bepaald. Stuurde nginx de originele `Host` van de browser door (de hostnaam van de frontend-app), dan bleef het request hangen in plaats van netjes te falen. Opgelost door in `nginx.conf.template` `proxy_set_header Host $proxy_host;` te gebruiken (de hostnaam van de backend zelf) in plaats van `$host`. De API gebruikt de `Host`-header zelf nergens voor, dus dit is functioneel geen verlies.

### Secrets en schema op Azure

De connectiestring naar de PostgreSQL Flexible Server staat als omgevingsvariabele (`ConnectionStrings__DefaultConnection`) op de backend Container App, niet in de broncode. Het schema is **eenmalig handmatig** aangemaakt met dezelfde EF Core-migraties als lokaal, gericht op de Azure-connectiestring in plaats van `localhost` (zie stap 3 hierboven, maar dan met het Azure-wachtwoord/-hostnaam) - dit gebeurt bewust niet automatisch bij elke deploy.

### Kosten laag houden

PostgreSQL Flexible Server heeft **geen auto-pause**; in tegenstelling tot de Container Apps (die naar 0 instances schalen als ze niet gebruikt worden, en dus geen compute-kosten maken in rust) blijft de database-server gewoon draaien en kosten maken tot hij handmatig wordt stopgezet:

```
az postgres flexible-server stop --resource-group rg-portfolio-daniel --name psql-portfolio-daniele888
```

en voor een volgende testsessie / de beoordeling weer aanzetten met `az postgres flexible-server start ...`.
