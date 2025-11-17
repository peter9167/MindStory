/**
 * Migration Script: Convert School Timetable from Coordinate-based to Cell-based
 *
 * This script converts the existing JSON-based schedule structure to individual TimetableCell records.
 *
 * Before:
 * {
 *   schedule: {
 *     monday: ['국어', '수학', ...],
 *     tuesday: ['영어', '과학', ...]
 *   }
 * }
 *
 * After:
 * TimetableCell[] = [
 *   { id: uuid, timetableId, dayOfWeek: 'MONDAY', period: 0, subject: '국어' },
 *   { id: uuid, timetableId, dayOfWeek: 'MONDAY', period: 1, subject: '수학' },
 *   ...
 * ]
 */

import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

// Map lowercase day names to DayOfWeek enum values
const DAY_NAME_TO_ENUM: Record<string, string> = {
  monday: 'MONDAY',
  tuesday: 'TUESDAY',
  wednesday: 'WEDNESDAY',
  thursday: 'THURSDAY',
  friday: 'FRIDAY',
  saturday: 'SATURDAY',
  sunday: 'SUNDAY'
};

async function migrateTimetables() {
  console.log('Starting school timetable migration...\n');

  try {
    // Get all existing timetables with JSON schedule
    const timetables = await prisma.$queryRaw<any[]>`
      SELECT id, user_id, session_id, schedule
      FROM school_timetables
      WHERE schedule IS NOT NULL
    `;

    console.log(`Found ${timetables.length} timetables to migrate\n`);

    let totalCellsCreated = 0;

    for (const timetable of timetables) {
      console.log(`Migrating timetable: ${timetable.id}`);

      const schedule = timetable.schedule as Record<string, string[]>;
      const cells: any[] = [];

      // Convert JSON schedule to cell records
      for (const [dayName, subjects] of Object.entries(schedule)) {
        const dayOfWeek = DAY_NAME_TO_ENUM[dayName];

        if (!dayOfWeek) {
          console.warn(`  ⚠️  Unknown day: ${dayName}, skipping...`);
          continue;
        }

        subjects.forEach((subject, period) => {
          if (subject && subject.trim()) {
            cells.push({
              id: uuidv4(),
              timetableId: timetable.id,
              userId: timetable.user_id,
              sessionId: timetable.session_id,
              dayOfWeek,
              period,
              subject: subject.trim()
            });
          }
        });
      }

      // Insert cells using createMany
      if (cells.length > 0) {
        await prisma.timetableCell.createMany({
          data: cells.map(c => ({
            id: c.id,
            timetableId: c.timetableId,
            userId: c.userId,
            sessionId: c.sessionId,
            dayOfWeek: c.dayOfWeek,
            period: c.period,
            subject: c.subject
          }))
        });

        console.log(`  ✓ Created ${cells.length} cells`);
        totalCellsCreated += cells.length;
      } else {
        console.log(`  - No cells to create (empty timetable)`);
      }
    }

    console.log(`\n✅ Migration completed!`);
    console.log(`   Total cells created: ${totalCellsCreated}`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration
migrateTimetables()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
