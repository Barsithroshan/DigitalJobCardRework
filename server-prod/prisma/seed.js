import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash('password123', 10);

async function upsertUser({ name, email, role }) {
  return prisma.user.upsert({
    where: { email },
    update: { name, role, status: 'ACTIVE' },
    create: { name, email, role, passwordHash, status: 'ACTIVE' }
  });
}

async function upsertCustomer(customer) {
  return prisma.customer.upsert({
    where: { id: customer.id },
    update: customer,
    create: customer
  });
}

async function upsertMachine(machine) {
  return prisma.machine.upsert({
    where: { number: machine.number },
    update: machine,
    create: machine
  });
}

async function upsertItem(item) {
  return prisma.itemMaster.upsert({
    where: { itemCode: item.itemCode },
    update: item,
    create: item
  });
}

async function main() {
  const users = {
    superAdmin: await upsertUser({ name: 'Super Admin', email: 'superadmin@digitaljobcard.local', role: 'SUPER_ADMIN' }),
    admin: await upsertUser({ name: 'Production Admin', email: 'admin@digitaljobcard.local', role: 'ADMIN' }),
    qa: await upsertUser({ name: 'QA Supervisor', email: 'qa@digitaljobcard.local', role: 'ADMIN' }),
    arun: await upsertUser({ name: 'Arun Kumar', email: 'operator@digitaljobcard.local', role: 'OPERATOR' }),
    meena: await upsertUser({ name: 'Meena R', email: 'meena@digitaljobcard.local', role: 'OPERATOR' }),
    karthik: await upsertUser({ name: 'Karthik S', email: 'karthik@digitaljobcard.local', role: 'OPERATOR' }),
    nisha: await upsertUser({ name: 'Nisha P', email: 'nisha@digitaljobcard.local', role: 'OPERATOR' }),
    praveen: await upsertUser({ name: 'Praveen M', email: 'praveen@digitaljobcard.local', role: 'OPERATOR' })
  };

  const customers = {
    apex: await upsertCustomer({ id: 'demo-customer-apex', name: 'Apex Hydraulics', contactPerson: 'Ramesh Iyer', phone: '9840012301', address: 'Ambattur Industrial Estate, Chennai', gstNumber: '33AAPCA1048L1Z5' }),
    nova: await upsertCustomer({ id: 'demo-customer-nova', name: 'Nova Pumps', contactPerson: 'Divya Menon', phone: '9840012302', address: 'Peenya Industrial Area, Bengaluru', gstNumber: '29AABCN2047Q1Z9' }),
    vector: await upsertCustomer({ id: 'demo-customer-vector', name: 'Vector Aero Components', contactPerson: 'Sanjay Rao', phone: '9840012303', address: 'Sriperumbudur, Chennai', gstNumber: '33AABCV8831P1Z2' }),
    sundar: await upsertCustomer({ id: 'demo-customer-sundar', name: 'Sundar Tooling Works', contactPerson: 'Kavi Sundar', phone: '9840012304', address: 'Coimbatore SIDCO', gstNumber: '33AAUFS4498E1ZG' }),
    orion: await upsertCustomer({ id: 'demo-customer-orion', name: 'Orion Motors', contactPerson: 'Joseph Mathew', phone: '9840012305', address: 'Hosur Industrial Complex', gstNumber: '33AAACO7781K1Z8' }),
    hariOm: await upsertCustomer({ id: 'sample-customer', name: 'Hari OM Industries', contactPerson: 'Production Team', phone: '9000000000', address: 'Chennai', gstNumber: '33AAACH5700M1Z1' })
  };

  const machines = {
    cnc01: await upsertMachine({ name: 'CNC Turning Center', number: 'M1', type: 'Turning', serialNumber: 'CNC-01', isActive: true }),
    cnc02: await upsertMachine({ name: 'Mazak Quick Turn', number: 'M2', type: 'Turning', serialNumber: 'CNC-02', isActive: true }),
    vmc01: await upsertMachine({ name: 'Haas VF-2', number: 'M3', type: 'Vertical Machining', serialNumber: 'VMC-01', isActive: true }),
    vmc04: await upsertMachine({ name: 'Makino Slim 3n', number: 'M4', type: 'Vertical Machining', serialNumber: 'VMC-04', isActive: true }),
    edm01: await upsertMachine({ name: 'Sodick EDM', number: 'M5', type: 'EDM', serialNumber: 'EDM-01', isActive: true }),
    turn03: await upsertMachine({ name: 'Doosan Lynx', number: 'M6', type: 'Turning', serialNumber: 'TURN-03', isActive: true })
  };

  const items = {
    manifold: await upsertItem({ itemCode: 'ITM-0001', itemName: 'Hydraulic Manifold Block', vendorCustomerId: customers.apex.id }),
    housing: await upsertItem({ itemCode: 'ITM-0002', itemName: 'SS Pump Housing', vendorCustomerId: customers.nova.id }),
    fixture: await upsertItem({ itemCode: 'ITM-0003', itemName: 'Aluminium Fixture Plate', vendorCustomerId: customers.vector.id }),
    dieInsert: await upsertItem({ itemCode: 'ITM-0004', itemName: 'Die Insert Core', vendorCustomerId: customers.sundar.id }),
    adapter: await upsertItem({ itemCode: 'ITM-0005', itemName: 'Bearing Adapter Ring', vendorCustomerId: customers.orion.id }),
    sleeve: await upsertItem({ itemCode: 'ITM-0006', itemName: 'Spacer Sleeve', vendorCustomerId: customers.apex.id }),
    bracket: await upsertItem({ itemCode: 'ITM-0007', itemName: 'Sensor Mounting Bracket', vendorCustomerId: customers.vector.id }),
    shaft: await upsertItem({ itemCode: 'ITM-0008', itemName: 'Impeller Shaft', vendorCustomerId: customers.nova.id }),
    taperBush: await upsertItem({ itemCode: 'ITM-0009', itemName: 'Taper Bush', vendorCustomerId: customers.hariOm.id })
  };

  const jobs = [
    { jobCardNumber: 'JC-2026-1048', customerId: customers.apex.id, itemId: items.manifold.id, drawingNumber: 'AH-MB-7842', materialGrade: 'EN8 Steel', rawMaterialSize: '160 x 110 x 72 mm', requiredDimension: 'As per Rev-C drawing', thickness: '72 mm', quantity: 12, programNumber: 'VMC4-MB-7842-RC', assignedOperatorId: users.arun.id, machineId: machines.vmc04.id, status: 'IN_PROGRESS', settingTimeOnHours: 8.1, instructions: 'Hold bore concentricity within 0.02 mm. Deburr all oil-way intersections.', remarks: 'Client requested dispatch readiness today.' },
    { jobCardNumber: 'JC-2026-1047', customerId: customers.nova.id, itemId: items.housing.id, drawingNumber: 'NP-HSG-2219', materialGrade: 'SS 316', rawMaterialSize: 'Forged blank', requiredDimension: 'OD 148 mm / ID 92 mm', thickness: '28 mm wall', quantity: 8, programNumber: 'CNC2-HSG-FIN', assignedOperatorId: users.meena.id, machineId: machines.cnc02.id, status: 'COMPLETED', settingTimeOnHours: 7.5, settingTimeOffHours: 8, settingTimeMeanHours: 0.5, settingTimeHours: 0.5, loadingTimeOnHours: 8.1, loadingTimeOffHours: 8.4, loadingTimeMeanHours: 0.3, loadingTimeHours: 0.3, sparkingTimeOnDays: 7158, sparkingTimeOffDays: 7158, sparkingTimeOnHours: 8.5, sparkingTimeOffHours: 11.25, sparkingTimeMeanHours: 2.75, sparkingTimeHours: 2.75, instructions: 'Final pass only after in-process gauge confirmation.', remarks: 'Completed and ready for packing.' },
    { jobCardNumber: 'JC-2026-1046', customerId: customers.vector.id, itemId: items.fixture.id, drawingNumber: 'VAC-FIX-4502', materialGrade: 'Aluminium 6061', rawMaterialSize: '420 x 280 x 32 mm', requiredDimension: 'Flatness 0.04 mm', thickness: '32 mm', quantity: 4, programNumber: 'VMC1-FIX-4502', assignedOperatorId: users.karthik.id, machineId: machines.vmc01.id, status: 'IN_PROGRESS', settingTimeOnHours: 9.25, settingTimeOffHours: 10, settingTimeMeanHours: 0.75, settingTimeHours: 0.75, instructions: 'Use vacuum fixture and protect finished reference face.', remarks: 'Waiting for revised clamp clearance confirmation.' },
    { jobCardNumber: 'JC-2026-1045', customerId: customers.sundar.id, itemId: items.dieInsert.id, drawingNumber: 'STW-DI-1187', materialGrade: 'H13 Tool Steel', rawMaterialSize: '95 x 95 x 80 mm', requiredDimension: 'Cavity profile as per CAD', thickness: '80 mm', quantity: 2, programNumber: 'EDM-DI-1187', assignedOperatorId: users.praveen.id, machineId: machines.edm01.id, status: 'ASSIGNED', instructions: 'Confirm electrode set before start. Maintain spark gap notes.', remarks: 'Scheduled for night shift.' },
    { jobCardNumber: 'JC-2026-1044', customerId: customers.orion.id, itemId: items.adapter.id, drawingNumber: 'OM-BAR-3320', materialGrade: 'EN24', rawMaterialSize: 'Dia 120 x 42 mm', requiredDimension: 'ID 72 H7', thickness: '42 mm', quantity: 24, programNumber: 'TURN3-BAR-3320', assignedOperatorId: users.nisha.id, machineId: machines.turn03.id, status: 'IN_PROGRESS', loadingTimeOnHours: 12, instructions: 'Check bore with plug gauge every fifth component.', remarks: 'Batch production in progress.' },
    { jobCardNumber: 'JC-2026-1043', customerId: customers.apex.id, itemId: items.sleeve.id, drawingNumber: 'AH-SP-7731', materialGrade: 'Mild Steel', rawMaterialSize: 'Dia 80 x 55 mm', requiredDimension: 'Length 48 +/- 0.03', thickness: '48 mm', quantity: 30, programNumber: 'CNC1-SP-7731', assignedOperatorId: users.arun.id, machineId: machines.cnc01.id, status: 'COMPLETED', settingTimeOnHours: 6.25, settingTimeOffHours: 6.75, settingTimeMeanHours: 0.5, settingTimeHours: 0.5, loadingTimeOnHours: 6.8, loadingTimeOffHours: 7.05, loadingTimeMeanHours: 0.25, loadingTimeHours: 0.25, sparkingTimeOnDays: 7157, sparkingTimeOffDays: 7157, sparkingTimeOnHours: 7.1, sparkingTimeOffHours: 9.4, sparkingTimeMeanHours: 2.3, sparkingTimeHours: 2.3, instructions: 'Chamfer both sides 1 x 45 degrees.', remarks: 'Awaiting movement to inspection bay.' },
    { jobCardNumber: 'JC-2026-1042', customerId: customers.vector.id, itemId: items.bracket.id, drawingNumber: 'VAC-BRK-2291', materialGrade: 'Aluminium 7075', rawMaterialSize: '120 x 80 x 25 mm', requiredDimension: 'Hole position +/- 0.015', thickness: '25 mm', quantity: 16, programNumber: 'VMC1-BRK-2291', assignedOperatorId: users.karthik.id, machineId: machines.vmc01.id, status: 'COMPLETED', settingTimeOnHours: 10, settingTimeOffHours: 10.6, settingTimeMeanHours: 0.6, settingTimeHours: 0.6, loadingTimeOnHours: 10.7, loadingTimeOffHours: 11, loadingTimeMeanHours: 0.3, loadingTimeHours: 0.3, sparkingTimeOnDays: 7157, sparkingTimeOffDays: 7158, sparkingTimeOnHours: 22.5, sparkingTimeOffHours: 1.25, sparkingTimeMeanHours: 2.75, sparkingTimeHours: 2.75, instructions: 'Final anodizing surface to remain scratch free.', remarks: 'Ready for dispatch.' },
    { jobCardNumber: 'JC-2026-1041', customerId: customers.nova.id, itemId: items.shaft.id, drawingNumber: 'NP-SFT-6680', materialGrade: 'SS 410', rawMaterialSize: 'Dia 55 x 310 mm', requiredDimension: 'Runout below 0.03 mm', thickness: 'N/A', quantity: 10, programNumber: 'CNC2-SFT-6680', assignedOperatorId: users.meena.id, machineId: machines.cnc02.id, status: 'IN_PROGRESS', settingTimeOnHours: 13.2, instructions: 'Rework journal finish. Check with QA before release.', remarks: 'Surface finish below requirement on two pieces.' },
    { jobCardNumber: 'DJC-570', customerId: customers.hariOm.id, itemId: items.taperBush.id, drawingNumber: 'ARV20MB0106', materialGrade: 'Steel', rawMaterialSize: 'Rod', requiredDimension: 'As per drawing', thickness: '95', quantity: 1, programNumber: 'ST I-Pass', assignedOperatorId: users.arun.id, machineId: machines.cnc01.id, status: 'ASSIGNED', instructions: 'Machine as per customer drawing. Verify achieved dimensions before submitting.', remarks: 'Original sample job retained for reference.' }
  ];

  for (const job of jobs) {
    const existing = await prisma.jobCard.findFirst({
      where: { jobCardNumber: job.jobCardNumber, status: { not: 'CANCELLED' } }
    });
    if (existing) {
      await prisma.jobCard.update({
        where: { id: existing.id },
        data: { ...job, createdById: users.superAdmin.id }
      });
    } else {
      await prisma.jobCard.create({
        data: { ...job, createdById: users.superAdmin.id }
      });
    }
  }

  console.log(`Seeded ${Object.keys(users).length} users, ${Object.keys(customers).length} customers, ${Object.keys(machines).length} machines, ${Object.keys(items).length} items, and ${jobs.length} job cards.`);
  console.log('Demo login: superadmin@digitaljobcard.local / password123');
  console.log('Operator login: operator@digitaljobcard.local / password123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
