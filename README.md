# Akri Bakes

Pickup-only cake ordering website for **Akri Bakes** (Dimapur, Nagaland), featuring a
**Build Your Cake** designer with a live price calculator, a simple cart and checkout
(no account/login), and a staff **admin dashboard** for managing orders.

No delivery, no shipping, no online payment gateway — **pickup only**. Payment is at the
store or by advance arrangement over the phone.

## Customer flow

```
Browse Menu -> Add to Cart -> Build Your Cake (optional)
-> Choose Pickup Date & Time -> Pay at Store / Advance Payment
-> Order Confirmation -> Pickup at Akri Bakes
```

## Tech stack

- **Backend:** Node.js + Express (no build step)
- **Storage:** a JSON file (`data/orders.json`) — created automatically on first run
- **Uploads:** reference images saved to `public/uploads/` (via `multer`)
- **Frontend:** plain HTML, CSS and vanilla JavaScript (ES modules) in `public/`

There is no database to install and nothing to compile — it runs anywhere Node runs.

## Running locally

```bash
npm install
npm start
```

Then open <http://localhost:3000>.

- Customer site: <http://localhost:3000>
- Build Your Cake: <http://localhost:3000/builder.html>
- Staff dashboard: <http://localhost:3000/admin.html>

### Staff passcode

The admin dashboard is protected by a passcode. The default is `akri2026`.
Change it by setting an environment variable before starting:

```bash
ADMIN_PASSCODE="your-secret" npm start
```

## Configuration

All menu items, flavors, sizes, frostings, decorations, prices, pickup times and store
details live in [`data/config.js`](data/config.js). Edit that one file to update the
site — no other code changes needed.

## Project structure

```
server.js            Express server + API
data/config.js       Menu, prices, store info (edit me)
data/orders.json     Saved orders (auto-created, git-ignored)
public/
  index.html         Home: hero, menu, cakes, celebrations, about, contact
  builder.html       Build Your Cake wizard
  cart.html          Cart + checkout
  confirmation.html  Order confirmation
  admin.html         Staff dashboard
  css/styles.css
  js/                api.js, main.js, builder.js, cart.js, confirmation.js, admin.js
```

## API overview

| Method | Endpoint                  | Purpose                              |
|--------|---------------------------|--------------------------------------|
| GET    | `/api/config`             | Menu + builder options + store info  |
| POST   | `/api/price`              | Price a cart (server-authoritative)  |
| POST   | `/api/upload`             | Upload a reference image             |
| POST   | `/api/orders`             | Place a pickup order                 |
| GET    | `/api/orders/:id`         | Fetch one order (confirmation page)  |
| POST   | `/api/admin/login`        | Validate staff passcode              |
| GET    | `/api/admin/orders`       | List all orders (passcode required)  |
| PATCH  | `/api/admin/orders/:id`   | Update order status (passcode req.)  |
