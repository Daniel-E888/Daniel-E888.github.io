# Portfolio

React-frontend + ASP.NET Core-API + PostgreSQL-database, als drie containers via Docker Compose. Zie `backend/README.md` en `frontend/README.md` voor details per laag (codestructuur, authenticatie, testen — inclusief waarom dit project PostgreSQL gebruikt in plaats van de oorspronkelijke SQL Server). Dit bestand beschrijft alleen hoe je het geheel lokaal draait.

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

4. Editor/Admin-rol toekennen aan een geregistreerde gebruiker: zie `backend/README.md` → "Lokale roltoekenning", met `backend/Scripts/AssignRole.sql` (nu in PostgreSQL-syntax), uit te voeren via:

   ```
   docker compose exec -T db psql -U postgres -d PortfolioDb < backend/Scripts/AssignRole.sql
   ```

5. Open `http://localhost:5173` in de browser.

## Data overleeft het vervangen van containers

Getest door een project aan te maken, daarna `docker compose down` gevolgd door `docker compose up -d` (alle drie de containers volledig verwijderd en opnieuw aangemaakt) — het project bestond nog steeds, omdat alleen de container is vervangen, niet het volume. Dit gaat pas verloren bij een expliciete `docker compose down -v`.

## Stoppen

```
docker compose down
```

(zonder `-v`, anders verdwijnt ook de data in het volume.)
