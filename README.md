This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Sign in

Users can sign in / sign up with their **email and password**, **Google** or **Telegram** from the login and register pages.

- Enable **Google**: create OAuth credentials at <https://console.cloud.google.com/apis/credentials> and add the callback URI `<NEXT_PUBLIC_APP_URL>/api/auth/google/callback`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- Enable **Telegram**: create a bot with [@BotFather](https://t.me/BotFather), then set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME`.
- Without credentials the buttons fall back to a simulated "demo" sign-in during development (never in production).

Use **My Bookings** (from the header) for all your existing and new tickets.

## Payments

Checkout payments go through **ABA PayWay** (hosted eCommerce Checkout).

- The checkout page creates a `PENDING` booking, then POSTs the signed purchase request to PayWay's hosted checkout (cards, ABA Pay / KHQR, WeChat Pay, Alipay).
- PayWay POSTs the result to `/api/payments/aba/callback`, verified with the `X-PayWay-Hmac-Sha512` signature (HMAC-SHA512 of the key-sorted values).
- If the callback hasn't arrived yet, `/api/payments/status` falls back to PayWay's `check-transaction-2` while the booking page polls, so the ticket confirms as soon as the payment is verified.
- Pending bookings that are not paid within the 15-minute lifetime are cancelled automatically and their seats are released.

Copy `.env.example` to `.env` and fill in the credentials:

- `ABA_PAYWAY_MERCHANT_ID`, `ABA_PAYWAY_API_KEY`. Register a sandbox account at <https://sandbox.payway.com.kh/register-sandbox/>; the keys arrive by email. Production credentials come from `paywaysales@ababank.com`.
- `ABA_PAYWAY_BASE_URL` defaults to `https://checkout-sandbox.payway.com.kh` in development and `https://checkout.payway.com.kh` in production.
- `NEXT_PUBLIC_APP_URL` must be the **public** origin used in the PayWay return/cancel/continue URLs. PayWay only accepts whitelisted domains, so `localhost` usually needs a tunnel (ngrok/cloudflared) that you ask PayWay to whitelist.

When credentials are missing, checkout falls back to **demo mode**: the booking page shows a "Simulate payment" button so the flow can still be tested end to end (never enabled once real credentials are set).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
