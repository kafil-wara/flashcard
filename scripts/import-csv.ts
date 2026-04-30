import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

type CsvRow = {
  prompt?: string;
  answer?: string;
  category?: string;
  type?: string;
  alt_answers?: string;
};

const typeColorMap: Record<string, string> = {
  translation: "#2563eb",
  antonym: "#f97316",
  phrase: "#16a34a",
  sentence: "#0ea5e9",
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildUmlautFallbacks(value: string) {
  // Allow ae, oe, ue, and SS for answers that contain umlauts and ß.
  const replaced = value
    .replace(/Ä/g, "Ae")
    .replace(/Ö/g, "Oe")
    .replace(/Ü/g, "Ue")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "SS");

  if (replaced === value) return [];
  return [replaced];
}

function readArg(name: string) {
  const idx = process.argv.indexOf(name);
  if (idx === -1) return undefined;
  return process.argv[idx + 1];
}

async function main() {
  const fileArg = readArg("--file") ?? "data/learn-german.csv";
  const deckSlug = readArg("--deck-slug") ?? "learn-german";
  const deckName = readArg("--deck-name") ?? "Learn German";
  const sourceLanguage = readArg("--source") ?? "English";
  const targetLanguage = readArg("--target") ?? "German";
  const defaultType = readArg("--default-type") ?? "translation";

  const filePath = path.resolve(process.cwd(), fileArg);
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV not found: ${filePath}`);
  }

  // Parse CSV into row objects.
  const rows = parse(fs.readFileSync(filePath, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as CsvRow[];

  if (rows.length === 0) {
    throw new Error("CSV has no rows");
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  const adapter = new PrismaPg(pool);
  const db = new PrismaClient({ adapter });

  const deck = await db.deck.upsert({
    where: { slug: deckSlug },
    update: { name: deckName, sourceLanguage, targetLanguage },
    create: { slug: deckSlug, name: deckName, sourceLanguage, targetLanguage },
  });

  const typeCache = new Map<string, { id: string }>();
  const categoryCache = new Map<string, { id: string }>();

  let created = 0;
  let skipped = 0;

  for (const row of rows) {
    const prompt = row.prompt?.trim();
    const answer = row.answer?.trim();

    if (!prompt || !answer) {
      skipped += 1;
      continue;
    }

    const typeName = (row.type ?? defaultType).trim();
    const typeSlug = slugify(typeName);
    const typeColor = typeColorMap[typeSlug] ?? "#0f172a";

    const categoryName = (row.category ?? "general").trim();
    const categorySlug = slugify(categoryName);

    let type = typeCache.get(typeSlug);
    if (!type) {
      type = await db.cardType.upsert({
        where: { slug: typeSlug },
        update: { name: typeName, color: typeColor },
        create: { slug: typeSlug, name: typeName, color: typeColor },
        select: { id: true },
      });
      typeCache.set(typeSlug, type);
    }

    let category = categoryCache.get(categorySlug);
    if (!category) {
      category = await db.category.upsert({
        where: { slug: categorySlug },
        update: { name: categoryName },
        create: { slug: categorySlug, name: categoryName },
        select: { id: true },
      });
      categoryCache.set(categorySlug, category);
    }

    const existing = await db.card.findFirst({
      where: {
        deckId: deck.id,
        typeId: type.id,
        categoryId: category.id,
        prompt,
        answer,
      },
      select: { id: true },
    });

    const card =
      existing ??
      (await db.card.create({
        data: {
          deckId: deck.id,
          typeId: type.id,
          categoryId: category.id,
          prompt,
          answer,
        },
        select: { id: true },
      }));

    const altAnswers = new Set(
      (row.alt_answers ?? "")
        .split("|")
        .map((value) => value.trim())
        .filter(Boolean),
    );

    for (const variant of buildUmlautFallbacks(answer)) {
      altAnswers.add(variant);
    }

    altAnswers.delete(answer);

    const answerRows = [
      { cardId: card.id, answer, isPrimary: true },
      ...Array.from(altAnswers).map((value) => ({
        cardId: card.id,
        answer: value,
        isPrimary: false,
      })),
    ];

    await db.cardAnswer.createMany({
      data: answerRows,
      skipDuplicates: true,
    });

    if (!existing) created += 1;
  }

  console.log(`Imported ${created} cards. Skipped ${skipped} rows.`);

  await db.$disconnect();
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
