# Smart Stay | A guest and hotel demonstration

Use fictional data. Run start.bat on Windows. The default local URL is http://127.0.0.1:8000/. The included database is local. Keep it out of public repositories, archives and images.

## Three-minute tour

1. Open /hotels/2/ and choose the Sky room. Share /hotels/2/rooms/sky/ to demonstrate direct links. Use Virtual tour to rotate the model and change the lighting.
2. Return to the property, choose an anniversary evening and add it to a stay. Review the total, sign up with a test address, choose a simulated payment and open the receipt. The total is calculated again by Django.
3. From the hotel's concierge section, request dinner for two tomorrow. Times are UTC. Check the status on the same hotel page.
4. In a separate browser profile, sign in to Smart Stay as a manager. To prepare one, create a normal test account and use an existing administrator or admin.bat to assign it under Hotels → Smart Stay Lagos → Managers. No global staff privileges are needed. Visit /desk/2/ and confirm the request, issue a stay credit and update room preparation.
5. Refresh the guest page. Check the confirmed status and try the credit on another stay. Cancellation restores the credit. A completed stay marked checked out earns a 5% discount after departure at the same property.
6. Change a package price or pause it at the desk. Reload the guest catalogue to see the change. Offer dates govern when guests can purchase. Add one priced service per booking. Scheduling requires a separate request.

## Architecture and API

```mermaid
flowchart LR
  Marketplace[Next.js export and Three.js] --> API[Django session API]
  Hotel[Hotel and room pages] --> Desk[Django forms]
  API --> DB[(SQLite or PostgreSQL)]
  Desk --> DB
  API --> Mail[Console or SMTP]
```

- GET /api/ returns the catalogue, current inventory, account details, manager IDs, eligible credits and previous properties. POST JSON with the Django CSRF header. Use action hold with hotel, room, guests, arrival, departure and a new UUID ref. Send book with the same fields plus method, total in whole USD and optional service ID and voucher UUID. The server checks the room, hold, prices and ownership inside a transaction. Use cancel with ref to reverse a simulated stay.
- POST /api/tours/ starts a view with hotel and room. Repeat with id and seconds to record duration. An assisted booking means the same session opened that room's tour within 24 hours. Recorded seconds can be incomplete. These are directional demo metrics, not causal evidence.
- Hotel forms and manager actions use session authentication and CSRF. A manager can only act on assigned properties. Administrators retain cross-property access.
- Brand settings accept media URLs. Use approved HTTPS assets, a playable video and a 2:1 equirectangular panorama with CORS enabled. Test accessibility, colour contrast and mobile performance before publishing. The example environments do not represent measured rooms.
- Optional SMTP uses SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_PORT and FROM_EMAIL. Leave unset for console mail. VELORA_PRODUCTION=1 requires SECRET_KEY and enforces secure cookies and HTTPS. Configure HOSTS and a production web server separately. The Dockerfile is for local demonstration and seeds sample data. Run docker build -t velora-demo . then docker run --rm -p 127.0.0.1:8000:8000 velora-demo. Container SQLite data is ephemeral.
- Run python manage.py test and npm run build. CI repeats both on pushes and pull requests. Validate PostgreSQL separately before concurrent use.

## Before a hotel pilot

Replace sample imagery, reviews, benefits and room layouts with approved material. Connect live inventory, provider-hosted payments and refunds, verify email delivery and staff permissions, and agree on analytics retention. Separate service requests from guaranteed time slots. The desk records booked value rather than settled payments. No live hotel or payment provider is connected.
