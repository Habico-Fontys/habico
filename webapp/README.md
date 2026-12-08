This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# Habico

Habico student-housing dashboard prototype. Some dashboard sections still use dummy/browser-stored data, and login is a client-side demo check only.

## Local PostgreSQL connection

The development API can read the existing property, resident, task, bin measurement, and energy tables from a PostgreSQL server running on this PC. It does not write to the database. The current dashboard screens have not yet been switched to consume this API. Activities and groceries still use prototype data because the current database schema has no matching tables.

1. Make sure the PostgreSQL server is running. Either start the Docker database with `docker compose up -d` (from `webapp/`), or use your own local server. pgAdmin is the management client; the app connects to the PostgreSQL server itself.
2. Copy `.env.example` to `.env.local`. Its `DATABASE_URL` matches the Docker database; change it when you use your own server. Keep `.env.local` private and do not commit it.
3. Set `HABICO_PROPERTY_ID` to the property to show. In pgAdmin's Query Tool, you can find IDs with:

   ```sql
   SELECT propertie_id, city FROM propertie ORDER BY propertie_id;
   ```

4. Start the app with `npm run dev`, then open `http://localhost:3000/api/db/health` to check the connection and `http://localhost:3000/api/db/overview` to inspect the mapped data.

### Docker database and seed

On its first start, the Docker database loads `db/seed.sql` (schema and data). After that the seed never runs again and there are no migrations: the data lives in the `postgres-data` volume. To start over from the seed, delete the volume:

```bash
docker compose down -v  # also deletes the data volume
docker compose up -d
```

These database endpoints are intentionally limited to localhost in development. They are read-only because the current demo login does not authenticate users on the server. The local database will not be available to a separately deployed website.

## Starten

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Demo-login: gebruikersnaam `admin`, wachtwoord `habico123`.

## Inloggen

`POST /api/auth/login` controleert eerst de `student`-tabel en daarna de demo-login (`username` + `password`). Bij succes zet de server een ondertekende, httpOnly cookie `habico_session` (8 uur geldig). `proxy.ts` stuurt bezoekers zonder geldige sessie van `/dashboard` naar `/login`. Een student ziet zijn `first_name` + `last_name` in het dashboard.

- `SESSION_SECRET` (minimaal 32 tekens) is verplicht, ook voor de demo-login.
- De demo-login werkt ook als de database onbereikbaar is.
- `admin` / `habico123` staat ook in de `student`-tabel (met `is_admin`); met database log je daarmee in als die student, zonder database als demo.
- De wachtwoorden in `student` staan als platte tekst in de database; de server vergelijkt ze in constante tijd, maar wie de database kan lezen, kan ze lezen.

## Controlepaneel

`/controlepaneel` staat niet in de navigatie en is alleen voor studenten met `is_admin = true` (seed: `admin` / `habico123`). Niet ingelogd gaat naar `/login`, andere accounts krijgen een 404. Het paneel zet een mock-vulgraad voor de prullenbak uit `HABICO_BIN_ID`: elke wijziging wordt een gewone rij in `measurement`, dus het dashboard toont de nieuwste meting, van het apparaat of van het paneel.

Een bestaande database (bijvoorbeeld op Educloud) krijgt de kolom en de beheerdersrol voor `admin` met `db/beheerder.sql` (het account wordt alleen aangemaakt als het ontbreekt); die kun je vaker draaien. Lokaal kan ook `docker compose down -v` en opnieuw starten.

## Deployen op Educloud (via VPN)

Database-server (`deploy/`): zet in `deploy/.env` `POSTGRES_PASSWORD` en `DB_BIND_IP` (het IP van de databaseserver, of `0.0.0.0`) en start `docker compose -f compose.db.yaml up -d`. Sta in de Windows Firewall de databasepoort (op Educloud `4638`) alleen toe vanaf het IP van de webserver.

Webserver (`deploy/`): zet in `deploy/.env`:

```env
DATABASE_URL=postgresql://habico_app:<wachtwoord>@<db-server-ip>:4638/postgres
DATABASE_ALLOWED_HOSTS=<db-server-ip>
SESSION_SECRET=<minimaal 32 willekeurige tekens>
HABICO_PROPERTY_ID=1
```

en start vanuit `deploy/` `docker compose -f compose.web.yaml up -d --build`. Controleer daarna op de webserver of de database bereikbaar is met `Test-NetConnection <db-server-ip> -Port 4638`.

## Structuur

- `app/`: App Router-pagina's en layouts.
- `components/`: herbruikbare interfacecomponenten.
- `data/`: tijdelijke login-constanten en dashboard-dummydata.

De kleur- en fonttokens staan in `app/globals.css` als Tailwind-theme. Vervang later `data/auth.ts` door echte authenticatie en de resterende dummydata door de bijbehorende tabellen zodra die bestaan.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
