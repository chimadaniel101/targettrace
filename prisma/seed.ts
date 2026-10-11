import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const services = [
  "Plumber", "Electrician", "Mason", "Carpenter", "Welder", "Painter", "Tiler",
  "Roofer", "HVAC Technician", "Architect", "Engineer", "Quantity Surveyor",
  "Interior Worker", "General Contractor",
];
// California towns. Keep in step with the migration that first added them.
const cities = [
  "Los Angeles", "San Diego", "San Jose", "San Francisco", "Fresno",
  "Sacramento", "Long Beach", "Oakland", "Bakersfield", "Anaheim",
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

async function main() {
  for (const name of services) {
    await db.service.upsert({ where: { slug: slug(name) }, update: {}, create: { name, slug: slug(name) } });
  }
  for (const city of cities) {
    await db.location.upsert({
      where: { country_city: { country: "United States", city } },
      update: {},
      create: { city, country: "United States" },
    });
  }
  console.log(`Seeded ${services.length} services, ${cities.length} cities`);
}

main().finally(() => db.$disconnect());
