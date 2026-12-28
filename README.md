# ruposhi-shop — TIA'M online store (B2C)

Customer-facing Next.js storefront. It uses the **same Go API and PostgreSQL database** as the
B2B Web Admin and SR app: one product catalog, one stock pool (FEFO batches), and online orders
are managed from the **E-commerce** page of `ruposhi-b2b-admin`.

## Run locally

```bash
# 1. API (from ruposhi-b2b-api) — memory store is enough to try the shop
cd ../ruposhi-b2b-api && DB_DRIVER=memory go run ./cmd/api

# 2. Shop
cd ../ruposhi-shop
cp .env.example .env.local     # API_BASE_URL=http://localhost:8080/api/v1
npm install
npm run dev                    # http://localhost:3001
```

In development the API runs with `SHOP_OTP_DEBUG=true`: no SMS is sent and the login page shows
the 6-digit code.

## What customers can do

| Page | Path |
| --- | --- |
| Browse, search, filter by category | `/` |
| Product details, Bangla text when set, quantity, buy now | `/products/[id]` |
| Cart (re-priced live by the API) | `/cart` |
| Checkout as guest or signed in; saved addresses; delivery charge by area | `/checkout` |
| Order confirmation and live status timeline; cancel while still "placed" | `/order/[number]` |
| Track an order with order number + phone | `/track` |
| Log in / sign up with email + password (email confirmed), Google, or phone + SMS code | `/login` |
| My orders (track, reorder), profile (name, email, skin type), saved addresses | `/account` |

Guest orders are linked to the account automatically when the customer later signs up with the same phone.

## How it talks to the API

The browser only calls this site's own `/api/v1/*` route, which forwards to `API_BASE_URL`
(read at runtime, no rebuild needed). Only `/api/v1/shop/*` and product photos pass through;
staff endpoints are refused by the proxy, and customer tokens are signed with a separate secret
(`SHOP_JWT_SECRET`) so they never work on staff routes either.

Prices, delivery charge and stock are always computed by the API; the cart in the browser only
holds product IDs and quantities.

## Not done yet

- **SMS gateway**: production refuses to send login codes until one is connected
  (`ShopSendOTP` in `ruposhi-b2b-api/internal/handler/shop_handler.go`). Until then customers can
  still order as guests and track orders by number + phone.
- **Online payments**: bKash and SSLCommerz are listed as "coming soon"; only cash on delivery is accepted.
- **Courier booking** and SMS status updates.
