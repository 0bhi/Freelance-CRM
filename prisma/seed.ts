import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  PipelineStage,
  LeadSource,
  InvoiceStatus,
} from "../src/generated/prisma/client";
import { addDays, subDays } from "date-fns";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

const db = createPrismaClient();

async function main() {
  await db.invoice.deleteMany();
  await db.client.deleteMany();

  const today = new Date();

  const clients = await Promise.all([
    db.client.create({
      data: {
        name: "Priya Sharma",
        email: "priya@startup.io",
        service: "Landing page",
        source: LeadSource.LINKEDIN,
        expectedValue: 45000,
        stage: PipelineStage.NEW_LEAD,
        nextFollowUp: subDays(today, 1),
      },
    }),
    db.client.create({
      data: {
        name: "Rahul Mehta",
        email: "rahul@brandco.com",
        service: "Brand website",
        source: LeadSource.REFERRAL,
        expectedValue: 120000,
        stage: PipelineStage.NEW_LEAD,
        nextFollowUp: subDays(today, 2),
      },
    }),
    db.client.create({
      data: {
        name: "Ananya Patel",
        email: "ananya@cafe.in",
        service: "Menu site",
        source: LeadSource.INSTAGRAM,
        expectedValue: 25000,
        stage: PipelineStage.CONTACTED,
        nextFollowUp: subDays(today, 1),
      },
    }),
    db.client.create({
      data: {
        name: "Vikram Singh",
        email: "vikram@techcorp.in",
        service: "SaaS dashboard",
        source: LeadSource.EMAIL,
        expectedValue: 200000,
        stage: PipelineStage.CONTACTED,
        nextFollowUp: today,
      },
    }),
    db.client.create({
      data: {
        name: "Sneha Reddy",
        email: "sneha@studio.com",
        service: "Portfolio redesign",
        source: LeadSource.LINKEDIN,
        expectedValue: 80000,
        stage: PipelineStage.PROPOSAL_SENT,
        updatedAt: subDays(today, 6),
        followUpCadenceDays: 5,
      },
    }),
    db.client.create({
      data: {
        name: "Arjun Nair",
        email: "arjun@agency.io",
        service: "E-commerce store",
        source: LeadSource.REFERRAL,
        expectedValue: 150000,
        stage: PipelineStage.PROPOSAL_SENT,
        updatedAt: subDays(today, 7),
        followUpCadenceDays: 5,
      },
    }),
    db.client.create({
      data: {
        name: "Kavya Iyer",
        email: "kavya@wellness.in",
        service: "Booking website",
        source: LeadSource.INSTAGRAM,
        expectedValue: 60000,
        stage: PipelineStage.ACTIVE,
        projectDeadline: addDays(today, 14),
      },
    }),
    db.client.create({
      data: {
        name: "Dev Malhotra",
        email: "dev@fintech.io",
        service: "Marketing site",
        source: LeadSource.LINKEDIN,
        expectedValue: 95000,
        stage: PipelineStage.WAITING_ON_CLIENT,
        projectDeadline: addDays(today, 7),
      },
    }),
    db.client.create({
      data: {
        name: "Meera Joshi",
        email: "meera@boutique.com",
        service: "Shop redesign",
        source: LeadSource.EMAIL,
        expectedValue: 70000,
        stage: PipelineStage.INVOICED,
      },
    }),
    db.client.create({
      data: {
        name: "Rohan Gupta",
        email: "rohan@consulting.in",
        service: "Corporate site",
        source: LeadSource.REFERRAL,
        expectedValue: 110000,
        stage: PipelineStage.INVOICED,
      },
    }),
    db.client.create({
      data: {
        name: "Isha Kapoor",
        email: "isha@events.co",
        service: "Event landing page",
        source: LeadSource.OTHER,
        expectedValue: 35000,
        stage: PipelineStage.PAID,
      },
    }),
    db.client.create({
      data: {
        name: "Aditya Verma",
        email: "aditya@oldclient.com",
        service: "Blog redesign",
        source: LeadSource.LINKEDIN,
        expectedValue: 40000,
        stage: PipelineStage.CLOSED,
      },
    }),
  ]);

  const meera = clients[8];
  const rohan = clients[9];
  const isha = clients[10];

  await db.invoice.createMany({
    data: [
      {
        clientId: meera.id,
        amount: 70000,
        dueDate: subDays(today, 10),
        status: InvoiceStatus.PENDING,
      },
      {
        clientId: rohan.id,
        amount: 110000,
        dueDate: subDays(today, 5),
        status: InvoiceStatus.PENDING,
      },
      {
        clientId: clients[6].id,
        amount: 60000,
        dueDate: addDays(today, 7),
        status: InvoiceStatus.PENDING,
      },
      {
        clientId: clients[7].id,
        amount: 95000,
        dueDate: addDays(today, 14),
        status: InvoiceStatus.PENDING,
      },
      {
        clientId: isha.id,
        amount: 35000,
        dueDate: subDays(today, 20),
        status: InvoiceStatus.PAID,
        paidAt: subDays(today, 15),
      },
      {
        clientId: clients[11].id,
        amount: 40000,
        dueDate: subDays(today, 60),
        status: InvoiceStatus.PAID,
        paidAt: subDays(today, 55),
      },
      {
        clientId: rohan.id,
        amount: 25000,
        dueDate: subDays(today, 30),
        status: InvoiceStatus.PAID,
        paidAt: subDays(today, 28),
      },
    ],
  });

  console.log(`Seeded ${clients.length} clients and 7 invoices`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
