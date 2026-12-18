/**
 * Production seed: mirrors the demo seed data into PostgreSQL.
 * Usage: npm run db:up && npm run db:migrate && npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://carecircle:carecircle@localhost:5433/carecircle?schema=public";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const family = await prisma.family.create({
    data: {
      name: "Familie Weber",
      context: { seniorName: "Margarete", routine: { wakeUp: "07:30", noAppointmentsAfter: "20:00" } },
      members: {
        create: [
          { name: "Margarete Weber", role: "SENIOR", relation: "Mutter / Oma" },
          { name: "Anna Weber", role: "RELATIVE", relation: "Tochter" },
          { name: "Jonas Weber", role: "RELATIVE", relation: "Enkel" },
          { name: "Pflegedienst Sonnenschein", role: "PARTNER", relation: "Pflegepartner" },
        ],
      },
      notes: {
        create: [
          {
            title: "Medikamentenplan",
            body: "Margarete nimmt morgens eine Blutdrucktablette und abends eine Magentablette.",
            tags: ["medikamente", "tabletten", "blutdruck"],
            source: "Familiennotiz von Anna",
            context: { type: "medication", morning: "Blutdrucktablette", evening: "Magentablette" },
          },
          {
            title: "Notfallkontakte",
            body: "Im Notfall zuerst Anna anrufen, danach den Pflegedienst Sonnenschein.",
            tags: ["notfall", "kontakt"],
            source: "Familiennotiz von Anna",
            context: { type: "emergency", firstContact: "Anna Weber" },
          },
        ],
      },
    },
    include: { members: true },
  });
  const anna = family.members.find((m) => m.name.startsWith("Anna"))!;
  await prisma.task.create({
    data: {
      familyId: family.id,
      title: "Rezept bei der Apotheke abholen",
      priority: "HIGH",
      category: "Gesundheit",
      assigneeId: anna.id,
      dueAt: new Date(),
      createdBy: "Seed",
    },
  });
  console.log(`Seeded family ${family.id} with ${family.members.length} members.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
