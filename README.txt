MUMU V141: anonymous pairing on Vercel + Neon.
1. Run sql/01_anonymous_pairing.sql in Neon SQL Editor (main/neondb).
2. Deploy the contents of this ZIP as a GitHub repository to the existing Vercel project.
3. Verify DATABASE_URL is configured for Production and Preview.
4. Redeploy; test two separate browsers/devices on the same deployment URL.
5. Offline trial remains available.
Important: Vercel static-only drag/drop deployment will not activate /api/pair; use GitHub deployment with Node functions.
