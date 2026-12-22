# VÉLORA RIDES

*Engineered to move. Designed to inspire.*

A demonstration motorcycle showroom with a cinematic 3D entrance, motorcycles that turn on a podium, a component explorer, a virtual showroom, comparison, buying and selling, and an admin panel.

Built with Next.js, React, TypeScript, Three.js (React Three Fiber), GSAP, Framer Motion, Tailwind CSS and PGlite (PostgreSQL running inside the app, so there is no database to install).

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

Copy `.env.example` to `.env.local` and set your own admin email and password. Then:

```bash
npm run build
npm start
```

Open http://localhost:3200. The admin panel is at `/admin`.

## Put it online with Vercel

1. Import the repository in Vercel.
2. In the project, open **Storage** and connect a Postgres database such as Neon. This adds `DATABASE_URL`.
3. In **Settings > Environment Variables**, add `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
4. Redeploy. Tables, motorcycles and the admin account are created on the first visit.

Without a database the pages open, but forms and the admin login are switched off. Vercel has no lasting disk, so uploading photographs, songs and 3D models works only when you run the site on your own computer or server.

## Motorcycle photographs

The photographs belong to the manufacturers, so they are not part of this repository. Without them the site still works and shows illustrative 3D style models. To download them from the official sites to your own computer for private demonstration:

```bash
npm run photos
npm run photos360
npm run cutouts
```

Manufacturers change their sites, so some downloads may stop working. You can also add photographs in the admin panel. Get permission from the owners before publishing a site that uses them.

## Where things are

| Path | Contents |
| --- | --- |
| `src/app` | Pages and the API |
| `src/components/three` | 3D scenes, podium and style models |
| `src/lib/seed.ts` | Motorcycles and specifications |
| `src/lib/song.ts` | The built-in instrumental, played live by the browser |
| `scripts` | Photograph download and background removal |
| `data` | Database, photographs and uploads. Created on your computer, never committed |

## Notes

- This is a demonstration and is not affiliated with any manufacturer. Brand names belong to their owners.
- The 3D style models show how a type of motorcycle is built. They are not exact copies of production models.
- Password reset codes are printed in the server window, because no email service is connected.