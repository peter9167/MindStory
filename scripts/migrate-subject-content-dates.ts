import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting SubjectContent date migration...');

  const plans = await prisma.monthlyPlan.findMany({
    include: { subjectContents: true }
  });

  let updatedCount = 0;

  for (const plan of plans) {
    const result = await prisma.subjectContent.updateMany({
      where: {
        monthlyPlanId: plan.id,
        date: null
      },
      data: { date: plan.date }
    });

    updatedCount += result.count;
  }

  console.log(`Migration complete. Updated ${updatedCount} SubjectContent records.`);
}

main()
  .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
