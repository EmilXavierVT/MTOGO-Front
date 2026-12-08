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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


## Local checks and Takt

Use Node 24 (nvm use), Python 3.11+ and npm ci once after checkout.
Run ./scripts/check.sh quick for lint, route types, TypeScript and tests,
and ./scripts/check.sh verify to include the production build.

[Takt workflow](docs/takt-workflow.md) covers optional pre-push checks, issue-driven
delivery, automatic image versions and elapsed time in In progress and Review.
Automatic delivery stays disabled until the team reviews and activates it.

[Courier deliveries](docs/courier-deliveries.md) documents the courier screen,
API dependency, error handling and focused UI checks.

[Runtime capabilities](docs/feature-flags.md) documents the feature flag provider,
backend contract, failure handling and future product flag enrollment.

[Guest ordering](docs/guest-ordering.md) covers ordering without logging in,
required contact details and the lifetime of a guest confirmation.
