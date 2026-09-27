import { createPrismaClient } from "../src/lib/prisma";

const prisma = createPrismaClient();

async function main() {
  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: "alice@prisma.io" },
      update: { fullName: "Alice Jones" },
      create: {
        email: "alice@prisma.io",
        clerkId: "user_alice_clerk_id",
        fullName: "Alice Jones",
      },
    }),
    prisma.user.upsert({
      where: { email: "bob@prisma.io" },
      update: { fullName: "Bob Smith" },
      create: {
        email: "bob@prisma.io",
        clerkId: "user_bob_clerk_id",
        fullName: "Bob Smith",
      },
    }),
  ]);

  console.log(`Seeded ${users.length} users.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
