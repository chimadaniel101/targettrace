import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const services = [
  "Plumber", "Electrician", "Mason", "Carpenter", "Welder", "Painter", "Tiler",
  "Roofer", "HVAC Technician", "Architect", "Engineer", "Quantity Surveyor",
  "Interior Worker", "General Contractor",
];
const cities = ["Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Enugu"];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

async function main() {
  for (const name of services) {
    await db.service.upsert({ where: { slug: slug(name) }, update: {}, create: { name, slug: slug(name) } });
  }
  for (const city of cities) {
    await db.location.upsert({
      where: { country_city: { country: "Nigeria", city } },
      update: {},
      create: { city, country: "Nigeria" },
    });
  }
  console.log(`Seeded ${services.length} services, ${cities.length} cities`);
}

main().finally(() => db.$disconnect());
