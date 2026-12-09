# Portfolio Frontend

React + Vite single-page app die de bestaande ASP.NET Core API (zie `../backend/README.md`) consumeert: publiek browsen van projecten en blogposts, en registratie/login/CRUD voor gebruikers met de rol Editor of Admin.

## Starten

Vereist dat de backend draait op `http://localhost:5231` (zie `../backend/README.md`).

```
npm install
npm run dev
```

De dev-server draait op `http://localhost:5173`. Elk verzoek naar `/api/...` wordt door Vite's dev-proxy (`vite.config.js`) doorgestuurd naar de backend op port 5231 - hierdoor draaien frontend en API voor de browser op hetzelfde origin en is er in development geen CORS-configuratie nodig.

## Structuur

```
src/
├── api/          client.js (fetch-wrapper + ApiError), auth.js, projects.js, blogposts.js
├── context/      AuthContext.jsx (ingelogde gebruiker + rollen, globaal via React Context)
├── components/   Layout.jsx (navigatie), ProjectForm.jsx, BlogpostForm.jsx
├── pages/        lijst/detail/nieuw/bewerk-pagina's per entiteit, Login.jsx, Register.jsx, NotFound.jsx
└── App.jsx       routes (React Router)
```

## Authenticatie

Login/logout verlopen via dezelfde cookie-gebaseerde ASP.NET Core Identity-routes als de rest van de API (`/api/auth/*`). De browser slaat het authenticatiecookie zelf op; de frontend bewaart geen token of wachtwoord in `localStorage` of elders. Bij het laden van de app (en na login/logout) haalt `AuthContext` `GET /api/auth/me` op om te weten wie is ingelogd en welke rollen die gebruiker heeft. Op basis daarvan tonen `ProjectsList`, `BlogpostsList` en de detail-pagina's wel of niet de knoppen om iets aan te maken, te bewerken of te verwijderen.

## Belangrijk: geen secrets in de frontend

Er staan geen wachtwoorden, API-keys of andere geheimen in de frontendcode. Alle gevoelige logica (wachtwoordvalidatie, rolcontrole) gebeurt server-side in de API; de frontend verbergt UI-elementen alleen voor het gebruiksgemak - de API wijst niet-geautoriseerde verzoeken sowieso af met 401/403.

Zie `../backend/README.md` voor hoe frontend, API en database samen werken, en voor cookie/CSRF-overwegingen bij een eventuele deployment.
