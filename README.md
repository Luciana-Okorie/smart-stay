# Smart Stay

Start with the [guest and hotel walkthrough](WALKTHROUGH.md) for branded properties, hotel staff access, experiences, credits, deployment notes and API details.

Smart Stay is a hotel discovery and booking demo built with Next.js, TypeScript, Django and Three.js. Search twelve sample hotels, plan a trip, explore a room and simulate checkout.

## Vercel deployment

The root project uses vercel.json to serve the exported Next.js files and forward /api, /hotels, /desk, /admin and admin assets to api/backend.py. Use the repository root, no custom output or install overrides. The interactive sample is also built at /demo.html.

Connect a dedicated PostgreSQL database to this project. Set DATABASE_URL (or POSTGRES_URL) and a stable random Django SECRET_KEY as private server variables in Production. Use the provider's TLS connection string. Never use NEXT_PUBLIC_ for either variable. Add any extra custom domains to HOSTS, comma separated. Redeploy after changing variables. The production build applies migrations and seeds the sample catalogue. Use a separate database for preview deployments or leave their database variables unset.

Check /api/health/ for mode connected and ready true. Without both variables the hosted app uses an isolated read-only catalogue. Sign-in, staff pages and writes are disabled in this mode. /demo.html uses only simulated in-browser data. The Django application uses same-origin cookie sessions with CSRF protection. Existing local SQLite rows are not uploaded.

## Windows quick start

Install Python 3.12 or 3.13 and Node.js 24. From the project folder run these PowerShell commands.

    npm.cmd ci
    npm.cmd run build

    .\start.bat

The launcher installs Django from PyPI unless local wheels are available. The map and optional AI service require internet. Leave the terminal running and open http://127.0.0.1:8000. Stop with Ctrl+C. Run the same command next time. Demo data persists in db.sqlite3. Restarting signs you out because the local signing key is temporary.

## Portable preview

After installing the Node dependencies, run `npm run preview:build` and `npm run preview:test`. Open `application/Smart-Stay-Demo.html` directly in a browser. The preview uses synthetic records, simulated payments and a local planner.

## Walkthrough

1. Try the 3D button on the main photo. Drag to rotate, zoom with + and −, change lighting or move to another area. Select room 301 to see the lounge. On devices without WebGL 2 use the photo tabs.
2. Scroll below the viewer to compare rooms and dates. Rooms 201, 301 and 501 are independently bookable. Floor plans and 3D scenes are schematic templates, reused across the twelve sample properties.
3. Continue to checkout. Create an account with a test email and a unique password. Your selected room is held for ten minutes. A new checkout replaces the previous hold. Closing checkout requests release.
4. Enter a fictional guest name, choose extras and try a payment method. All payment methods are simulations. No cards or bank details are needed. A confirmation prints to the terminal.
5. Open My trips for cancellations and printable receipts. The QR encodes only the reservation ID. The avatar menu includes payment history, preferences and saved plans.
6. Explore the homepage sections, try a destination, use Map with an internet connection, or try the three-day local planner with food or art. The newsletter saves a test address locally.

## Staff and development

After starting the app run admin.bat in a second terminal once. Create your own superuser and use the same lowercase email for username and email. Sign in on the homepage in a private browser window. Click the avatar → Admin dashboard. This is a private unrestricted administrator, never share its credentials with a prospective client. Create a sample reservation as a guest to populate the dashboard. Manage hotels opens Django administration. Keep the seeded hotels intact as the homepage features specific IDs.

Equivalent commands to create an administrator and run tests follow. Visit http://127.0.0.1:8000/admin/ for hotel and reservation management. Use a separate browser profile for staff. Signing into admin changes the current session.

    .\.venv\Scripts\python.exe manage.py createsuperuser
    .\.venv\Scripts\python.exe manage.py test

To edit the frontend use Node 22 or 24. Edit app/page.tsx or app/style.css, then run the following and refresh Django's URL. Avoid opening out/index.html directly. The API needs the same origin.

    npm.cmd ci
    npm.cmd run build

Manual setup on macOS/Linux:

    npm ci
    npm run build
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py seed
    python manage.py runserver --noreload

Optional PostgreSQL instead of SQLite: after first setup stop the server, create an empty database, install the driver and set connection variables in the same PowerShell window before launching. Set PGHOST and PGPORT too if needed. SQLite rows are not copied.

    .\.venv\Scripts\python.exe -m pip install "psycopg[binary]>=3.2,<4"
    $env:PGDATABASE="velora"
    $env:PGUSER="postgres"
    $env:PGPASSWORD=Read-Host "Local database password"
    .\start.bat

Optional AI itinerary generation: set OPENAI_API_KEY in the server environment before starting. OPENAI_MODEL defaults to gpt-4.1-mini. Signed-in users can then choose Ask AI. This sends dates, destination, guest count and prompt to OpenAI and can incur fees. Keep keys private. The default planner uses fixed suggestions.

## Scope

Fictional listings and ratings. Photos are illustrative, sourced from images.unsplash.com. Each JPG filename is its Unsplash photo ID after photo- except hero.jpg (1571896349842-33c89424de2d). Currency equivalents use illustrative fixed rates. USD is authoritative. French covers primary browsing controls only. The map uses Leaflet. The viewer uses Three.js and original geometric models. The dashboard counts simulated payments and reservations from this database. The checkout has no live provider. PDF export uses the browser print dialog. No live inventory, payment processor, WhatsApp, outgoing email delivery or AWS deployment. This is a local demo with a development static server. Do not expose it publicly or use real customer data. Before hosting, configure secure production settings, static hosting, access controls, rate limits and provider integrations. Share a recording for initial review. Keep your source and database private.
