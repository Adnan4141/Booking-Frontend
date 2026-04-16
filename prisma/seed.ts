import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { CATALOG_RESOURCES } from "./seed/catalog";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin-dev-change-me";
  const staffPassword = process.env.SEED_STAFF_PASSWORD ?? "staff-dev-change-me";

  const adminHash = await hash(adminPassword, 10);
  const staffHash = await hash(staffPassword, 10);

  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    create: {
      email: "admin@example.com",
      name: "Admin",
      role: "ADMIN",
      passwordHash: adminHash,
    },
    update: {
      name: "Admin",
      role: "ADMIN",
      passwordHash: adminHash,
    },
  });

  await prisma.user.upsert({
    where: { email: "staff@example.com" },
    create: {
      email: "staff@example.com",
      name: "Staff",
      role: "STAFF",
      passwordHash: staffHash,
    },
    update: {
      name: "Staff",
      role: "STAFF",
      passwordHash: staffHash,
    },
  });

  for (const r of CATALOG_RESOURCES) {
    await prisma.resource.upsert({
      where: { id: r.id as string },
      create: r,
      update: {
        kind: r.kind,
        slug: r.slug,
        name: r.name,
        description: r.description,
        imageUrl: r.imageUrl,
        imageAlt: r.imageAlt,
        basePrice: r.basePrice,
        priceUnit: r.priceUnit,
        status: r.status,
        isActive: r.isActive,
        metadata: r.metadata as object,
        tier: r.tier,
        guestCount: r.guestCount,
        guestLabel: r.guestLabel,
        featureIcon: r.featureIcon,
        featureLabel: r.featureLabel,
        capacityLabel: r.capacityLabel,
        blurb: r.blurb,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
