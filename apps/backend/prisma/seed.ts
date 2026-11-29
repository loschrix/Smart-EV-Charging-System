import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const STATIONS = [
  {
    code: 'LDN-01',
    name: 'Kings Cross Hub',
    location: 'Pancras Road, London N1C 4TB',
    description: 'Covered bay next to the station entrance.',
    powerKw: 50,
    connectorType: 'CCS',
  },
  {
    code: 'MAN-01',
    name: 'Northern Quarter',
    location: 'Tib Street, Manchester M4 1SH',
    description: 'Multi-storey car park, level 2.',
    powerKw: 22,
    connectorType: 'Type 2',
  },
  {
    code: 'EDI-01',
    name: 'Waverley Park',
    location: 'Market Street, Edinburgh EH1 1DE',
    description: 'Street-level bay, open around the clock.',
    powerKw: 150,
    connectorType: 'CCS',
  },
  {
    code: 'CDF-01',
    name: 'Cardiff Bay',
    location: 'Lloyd George Avenue, Cardiff CF10 4PE',
    description: 'Waterfront car park with step-free access.',
    powerKw: 22,
    connectorType: 'Type 2',
  },
];

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    for (const station of STATIONS) {
      await prisma.chargingStation.upsert({
        where: { code: station.code },
        create: station,
        update: station,
      });
    }
    console.log(`Seeded ${STATIONS.length} charging stations`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
