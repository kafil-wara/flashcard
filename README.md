# Flashcards

Language learning flashcards web app.

## Setup

1. Copy .env.example to .env and replace the DATABASE_URL placeholder.
2. Install dependencies: npm install
3. Generate Prisma client: npm run postinstall
4. Run dev server: npm run dev

## Docker

1. Build and start services: docker compose up -d
2. Run migrations: docker compose exec app npx prisma migrate dev --name init
3. Import seed data: docker compose exec app npm run db:import -- --file data/learn-german.csv

Note: If you already have a local dev server on port 3000, stop it before starting the app container.

## Useful Commands

- npm run dev
- npm run build
- npm run start
- npm run lint

## Database

- Prisma schema: prisma/schema.prisma
- Create migrations: npx prisma migrate dev

## CSV Import Format

CSV header:

```csv
prompt,answer,category,type,alt_answers
```

Example rows:

```csv
Hello,Hallo,greetings,translation,
"How much does it cost, in total?","Wie viel kostet das, insgesamt?",shopping,translation,
```

Notes:

- Wrap any field that contains a comma in double quotes.
- Umlaut fallbacks are auto-generated on import (ä -> ae, ö -> oe, ü -> ue, ß -> SS).

Import command:

```bash
npm run db:import -- --file data/learn-german.csv
```
