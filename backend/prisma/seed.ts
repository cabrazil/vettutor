import { PrismaClient } from '../generated/prisma';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seeding...');

  // 1. Limpa banco de dados (em ordem reversa de chaves estrangeiras)
  await prisma.healthCheck.deleteMany();
  await prisma.importJob.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.procedure.deleteMany();
  await prisma.procedureType.deleteMany();
  await prisma.pet.deleteMany();
  await prisma.tutor.deleteMany();
  await prisma.user.deleteMany();
  await prisma.clinic.deleteMany();

  console.log('🧹 Banco de dados limpo!');

  // 2. Cria Clínicas (Tenants)
  const clinic1 = await prisma.clinic.create({
    data: {
      name: 'Clínica Veterinária Vettutor SP',
      slug: 'vettutor-sp',
      email: 'sp@vettutor.com.br',
      phone: '(11) 99999-9999',
      address: 'Av. Paulista, 1000 - São Paulo, SP',
      plan: 'GOLD',
    },
  });

  const clinic2 = await prisma.clinic.create({
    data: {
      name: 'Clínica Pet Amigo RJ',
      slug: 'pet-amigo-rj',
      email: 'rj@petamigo.com.br',
      phone: '(21) 98888-8888',
      address: 'Copacabana, 500 - Rio de Janeiro, RJ',
      plan: 'FREE',
    },
  });

  console.log('🏥 Clínicas criadas:', [clinic1.slug, clinic2.slug]);

  // 3. Cria Usuários Owner
  const passwordHash = await bcrypt.hash('123456', 10);

  const owner1 = await prisma.user.create({
    data: {
      clinicId: clinic1.id,
      name: 'Dr. Roberto Santos',
      email: 'roberto@vettutor.com.br',
      passwordHash,
      role: 'OWNER',
    },
  });

  const owner2 = await prisma.user.create({
    data: {
      clinicId: clinic2.id,
      name: 'Dra. Amanda Silva',
      email: 'amanda@petamigo.com.br',
      passwordHash,
      role: 'OWNER',
    },
  });

  console.log('👤 Usuários Owners criados:', [owner1.email, owner2.email]);

  // 4. Cria Tipos de Procedimentos Padrão
  const procedureTypes1 = [
    { name: 'Vacina Antirrábica', category: 'VACCINE', defaultIntervalDays: 365 },
    { name: 'Vacina V10', category: 'VACCINE', defaultIntervalDays: 365 },
    { name: 'Vermifugação Semestral', category: 'DEWORMING', defaultIntervalDays: 180 },
    { name: 'Antipulgas & Carrapatos', category: 'FLEA_TICK', defaultIntervalDays: 90 },
    { name: 'Banho & Tosa Higiênica', category: 'BATH', defaultIntervalDays: 15 },
    { name: 'Check-up Preventivo Anual', category: 'CHECKUP', defaultIntervalDays: 365 },
  ];

  for (const type of procedureTypes1) {
    await prisma.procedureType.create({
      data: {
        clinicId: clinic1.id,
        ...type,
      },
    });
  }

  // Apenas alguns para a segunda clínica para testar isolamento
  await prisma.procedureType.create({
    data: {
      clinicId: clinic2.id,
      name: 'Vacina Antirrábica RJ',
      category: 'VACCINE',
      defaultIntervalDays: 365,
    },
  });

  console.log('💉 Tipos de Procedimentos criados!');

  // 5. Cria Tutores
  const tutor1 = await prisma.tutor.create({
    data: {
      clinicId: clinic1.id,
      name: 'Carlos Brazil',
      email: 'cabrazil@example.com',
      phone: '(11) 98765-4321',
      cpf: '123.456.789-00',
      address: 'Rua das Flores, 123',
    },
  });

  const tutor2 = await prisma.tutor.create({
    data: {
      clinicId: clinic1.id,
      name: 'Beatriz Costa',
      email: 'beatriz@example.com',
      phone: '(11) 97654-3210',
      cpf: '987.654.321-11',
      address: 'Av. das Nações, 456',
    },
  });

  console.log('👨‍👩‍👧‍👦 Tutores criados:', [tutor1.name, tutor2.name]);

  // 6. Cria Pets
  const pet1 = await prisma.pet.create({
    data: {
      clinicId: clinic1.id,
      tutorId: tutor1.id,
      name: 'Rex',
      species: 'DOG',
      breed: 'Golden Retriever',
      birthDate: new Date('2021-03-15'),
      weight: 32.5,
      sex: 'MALE',
    },
  });

  const pet2 = await prisma.pet.create({
    data: {
      clinicId: clinic1.id,
      tutorId: tutor1.id,
      name: 'Luna',
      species: 'CAT',
      breed: 'SDR',
      birthDate: new Date('2022-06-20'),
      weight: 4.2,
      sex: 'FEMALE',
    },
  });

  console.log('🐶 Pets criados:', [pet1.name, pet2.name]);

  // 7. Cria um Procedimento Realizado
  const v10Type = await prisma.procedureType.findFirst({
    where: { clinicId: clinic1.id, name: 'Vacina V10' },
  });

  if (v10Type) {
    const performedAt = new Date();
    performedAt.setMonth(performedAt.getMonth() - 11); // Feito há 11 meses, quase vencendo

    const nextDueDate = new Date(performedAt);
    nextDueDate.setFullYear(nextDueDate.getFullYear() + 1); // Anual

    const procedure = await prisma.procedure.create({
      data: {
        clinicId: clinic1.id,
        petId: pet1.id,
        procedureTypeId: v10Type.id,
        performedAt,
        nextDueDate,
        notes: 'Vacinação anual em dia. Próxima dose recomendada para prevenção.',
      },
    });

    console.log('📋 Procedimento de teste criado para Rex!');

    // 8. Cria um Lembrete Pendente baseado no vencimento
    await prisma.reminder.create({
      data: {
        clinicId: clinic1.id,
        procedureId: procedure.id,
        petId: pet1.id,
        tutorId: tutor1.id,
        scheduledFor: nextDueDate, // Lembrar na data exata do vencimento
        channel: 'WHATSAPP',
        status: 'PENDING',
      },
    });

    console.log('🔔 Lembrete de teste agendado!');
  }

  console.log('🌱 Seeding finalizado com sucesso!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no Seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
