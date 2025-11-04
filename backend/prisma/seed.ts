import { PrismaClient, UserRole, InstructorLevel, StudioPlan } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed...');

  // Limpar banco (desenvolvimento apenas!)
  console.log('🗑️  Limpando banco de dados...');
  await prisma.makeupCredit.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.schedule.deleteMany();
  await prisma.studentPlan.deleteMany();
  await prisma.user.deleteMany();
  await prisma.theme.deleteMany();
  await prisma.studio.deleteMany();

  // Senha padrão para todos os usuários
  const passwordHash = await bcrypt.hash('senha123456', 10);

  // ==================== STUDIO 1: Pilates Centro ====================
  console.log('📍 Criando Studio 1: Pilates Centro...');

  const studio1 = await prisma.studio.create({
    data: {
      name: 'Pilates Centro',
      slug: 'pilates-centro',
      cnpj: '12345678000100',
      plan: StudioPlan.PREMIUM,
      maxStudents: 100,
      ownerName: 'Maria Silva',
      ownerCpf: '12345678900',
      ownerBirthDate: new Date('1985-03-15'),
      equipmentCount: 15,
      operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
      operatingHours: {
        start: '08:00',
        end: '20:00',
      },
      classDuration: 60,
      trialEndsAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 dias
    },
  });

  // Theme padrão para Studio 1
  await prisma.theme.create({
    data: {
      studioId: studio1.id,
      primaryColor: '#1976d2',
      secondaryColor: '#424242',
    },
  });

  // ADMIN do Studio 1
  const admin1 = await prisma.user.create({
    data: {
      studioId: studio1.id,
      name: 'Maria Silva',
      email: 'maria@pilatescentro.com',
      cpf: '12345678900',
      birthDate: new Date('1985-03-15'),
      phone: '11987654321',
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  // Instrutores do Studio 1
  const instructor1 = await prisma.user.create({
    data: {
      studioId: studio1.id,
      name: 'Carlos Instrutor',
      email: 'carlos@pilatescentro.com',
      cpf: '98765432100',
      birthDate: new Date('1988-05-20'),
      phone: '11912345678',
      passwordHash,
      role: UserRole.INSTRUCTOR,
      instructorLevel: InstructorLevel.ADVANCED,
      instructorCapacity: 8,
    },
  });

  const instructor2 = await prisma.user.create({
    data: {
      studioId: studio1.id,
      name: 'Ana Instrutora',
      email: 'ana@pilatescentro.com',
      cpf: '11122233344',
      birthDate: new Date('1990-08-10'),
      phone: '11923456789',
      passwordHash,
      role: UserRole.INSTRUCTOR,
      instructorLevel: InstructorLevel.INTERMEDIATE,
      instructorCapacity: 6,
    },
  });

  // Clientes do Studio 1
  const clients1 = await Promise.all([
    prisma.user.create({
      data: {
        studioId: studio1.id,
        name: 'João Cliente',
        email: 'joao@gmail.com',
        cpf: '55566677788',
        birthDate: new Date('1995-01-15'),
        phone: '11934567890',
        passwordHash,
        role: UserRole.CLIENT,
      },
    }),
    prisma.user.create({
      data: {
        studioId: studio1.id,
        name: 'Paula Cliente',
        email: 'paula@gmail.com',
        cpf: '99988877766',
        birthDate: new Date('1992-06-25'),
        phone: '11945678901',
        passwordHash,
        role: UserRole.CLIENT,
      },
    }),
    prisma.user.create({
      data: {
        studioId: studio1.id,
        name: 'Roberto Silva',
        email: 'roberto@gmail.com',
        cpf: '44455566677',
        birthDate: new Date('1988-11-30'),
        phone: '11956789012',
        passwordHash,
        role: UserRole.CLIENT,
      },
    }),
  ]);

  // ==================== STUDIO 2: Pilates Zona Sul ====================
  console.log('📍 Criando Studio 2: Pilates Zona Sul...');

  const studio2 = await prisma.studio.create({
    data: {
      name: 'Pilates Zona Sul',
      slug: 'pilates-zona-sul',
      cnpj: '98765432000111',
      plan: StudioPlan.STARTER,
      maxStudents: 50,
      ownerName: 'Pedro Santos',
      ownerCpf: '32132132100',
      ownerBirthDate: new Date('1980-07-20'),
      equipmentCount: 10,
      operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      operatingHours: {
        start: '07:00',
        end: '19:00',
      },
      classDuration: 50,
      trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 dias
    },
  });

  // Theme padrão para Studio 2
  await prisma.theme.create({
    data: {
      studioId: studio2.id,
      primaryColor: '#00796b',
      secondaryColor: '#004d40',
    },
  });

  // ADMIN do Studio 2
  const admin2 = await prisma.user.create({
    data: {
      studioId: studio2.id,
      name: 'Pedro Santos',
      email: 'pedro@pilateszonasul.com',
      cpf: '32132132100',
      birthDate: new Date('1980-07-20'),
      phone: '11999887766',
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  // Instrutor do Studio 2
  const instructor3 = await prisma.user.create({
    data: {
      studioId: studio2.id,
      name: 'Fernanda Instrutora',
      email: 'fernanda@pilateszonasul.com',
      cpf: '77788899900',
      birthDate: new Date('1993-03-12'),
      phone: '11988776655',
      passwordHash,
      role: UserRole.INSTRUCTOR,
      instructorLevel: InstructorLevel.BEGINNER,
      instructorCapacity: 4,
    },
  });

  // Clientes do Studio 2
  const clients2 = await Promise.all([
    prisma.user.create({
      data: {
        studioId: studio2.id,
        name: 'Mariana Costa',
        email: 'mariana@gmail.com',
        cpf: '66677788899',
        birthDate: new Date('1991-09-05'),
        phone: '11977665544',
        passwordHash,
        role: UserRole.CLIENT,
      },
    }),
    prisma.user.create({
      data: {
        studioId: studio2.id,
        name: 'Lucas Oliveira',
        email: 'lucas@gmail.com',
        cpf: '33344455566',
        birthDate: new Date('1994-12-18'),
        phone: '11966554433',
        passwordHash,
        role: UserRole.CLIENT,
      },
    }),
  ]);

  // ==================== SCHEDULES ====================
  console.log('📅 Criando schedules...');

  // Schedules do Studio 1 - Carlos Instrutor (Segunda a Sábado)
  await Promise.all([
    // Segunda-feira
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor1.id,
        dayOfWeek: 1, // MON
        startTime: '09:00',
        endTime: '10:00',
        maxCapacity: 8,
      },
    }),
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor1.id,
        dayOfWeek: 1,
        startTime: '14:00',
        endTime: '15:00',
        maxCapacity: 8,
      },
    }),
    // Quarta-feira
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor1.id,
        dayOfWeek: 3, // WED
        startTime: '10:00',
        endTime: '11:00',
        maxCapacity: 8,
      },
    }),
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor1.id,
        dayOfWeek: 3,
        startTime: '18:00',
        endTime: '19:00',
        maxCapacity: 8,
      },
    }),
    // Sexta-feira
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor1.id,
        dayOfWeek: 5, // FRI
        startTime: '08:00',
        endTime: '09:00',
        maxCapacity: 8,
      },
    }),
  ]);

  // Schedules do Studio 1 - Ana Instrutora
  await Promise.all([
    // Terça-feira
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor2.id,
        dayOfWeek: 2, // TUE
        startTime: '09:00',
        endTime: '10:00',
        maxCapacity: 6,
      },
    }),
    // Quinta-feira
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor2.id,
        dayOfWeek: 4, // THU
        startTime: '15:00',
        endTime: '16:00',
        maxCapacity: 6,
      },
    }),
    // Sábado
    prisma.schedule.create({
      data: {
        studioId: studio1.id,
        instructorId: instructor2.id,
        dayOfWeek: 6, // SAT
        startTime: '10:00',
        endTime: '11:00',
        maxCapacity: 6,
      },
    }),
  ]);

  // Schedules do Studio 2 - Fernanda Instrutora
  await Promise.all([
    // Segunda-feira
    prisma.schedule.create({
      data: {
        studioId: studio2.id,
        instructorId: instructor3.id,
        dayOfWeek: 1,
        startTime: '10:00',
        endTime: '11:00',
        maxCapacity: 4,
      },
    }),
    // Quarta-feira
    prisma.schedule.create({
      data: {
        studioId: studio2.id,
        instructorId: instructor3.id,
        dayOfWeek: 3,
        startTime: '14:00',
        endTime: '15:00',
        maxCapacity: 4,
      },
    }),
  ]);

  // ==================== STUDENT PLANS ====================
  console.log('📋 Criando student plans...');

  // Planos para clientes do Studio 1
  await Promise.all([
    // João - Plano mensal (3x por semana)
    prisma.studentPlan.create({
      data: {
        studentId: clients1[0].id, // João
        classesPerWeek: 3,
        makeupCreditsPerMonth: 3,
        startDate: new Date('2025-10-01'),
        endDate: new Date('2025-11-01'),
      },
    }),
    // Paula - Plano semanal (2x por semana)
    prisma.studentPlan.create({
      data: {
        studentId: clients1[1].id, // Paula
        classesPerWeek: 2,
        makeupCreditsPerMonth: 2,
        startDate: new Date('2025-10-15'),
        endDate: new Date('2025-11-15'),
      },
    }),
    // Roberto - Plano ilimitado (sem endDate)
    prisma.studentPlan.create({
      data: {
        studentId: clients1[2].id, // Roberto
        classesPerWeek: 5,
        makeupCreditsPerMonth: 5,
        startDate: new Date('2025-09-01'),
        // Sem endDate = ilimitado
      },
    }),
  ]);

  // Planos para clientes do Studio 2
  await Promise.all([
    // Mariana - Plano mensal
    prisma.studentPlan.create({
      data: {
        studentId: clients2[0].id, // Mariana
        classesPerWeek: 3,
        makeupCreditsPerMonth: 3,
        startDate: new Date('2025-10-10'),
        endDate: new Date('2025-11-10'),
      },
    }),
  ]);

  // ==================== BOOKINGS ====================
  console.log('📅 Criando bookings...');

  // Buscar os schedules criados para fazer as reservas
  const schedule1Mon9am = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor1.id,
      dayOfWeek: 1,
      startTime: '09:00',
    },
  });

  const schedule1Mon2pm = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor1.id,
      dayOfWeek: 1,
      startTime: '14:00',
    },
  });

  const schedule1Wed10am = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor1.id,
      dayOfWeek: 3,
      startTime: '10:00',
    },
  });

  const schedule1Wed6pm = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor1.id,
      dayOfWeek: 3,
      startTime: '18:00',
    },
  });

  const schedule1Fri8am = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor1.id,
      dayOfWeek: 5,
      startTime: '08:00',
    },
  });

  const schedule1Tue9am = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor2.id,
      dayOfWeek: 2,
      startTime: '09:00',
    },
  });

  const schedule1Thu3pm = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor2.id,
      dayOfWeek: 4,
      startTime: '15:00',
    },
  });

  const schedule1Sat10am = await prisma.schedule.findFirst({
    where: {
      studioId: studio1.id,
      instructorId: instructor2.id,
      dayOfWeek: 6,
      startTime: '10:00',
    },
  });

  const schedule2Mon10am = await prisma.schedule.findFirst({
    where: {
      studioId: studio2.id,
      instructorId: instructor3.id,
      dayOfWeek: 1,
      startTime: '10:00',
    },
  });

  const schedule2Wed2pm = await prisma.schedule.findFirst({
    where: {
      studioId: studio2.id,
      instructorId: instructor3.id,
      dayOfWeek: 3,
      startTime: '14:00',
    },
  });

  // Bookings do Studio 1 - João (3x por semana)
  // Segunda 2025-10-28, Quarta 2025-10-30, Sexta 2025-11-01
  if (schedule1Mon9am && schedule1Wed10am && schedule1Fri8am) {
    await Promise.all([
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Mon9am.id,
          studentId: clients1[0].id, // João
          date: new Date('2025-10-28'), // Segunda-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-28T07:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Wed10am.id,
          studentId: clients1[0].id, // João
          date: new Date('2025-10-30'), // Quarta-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-30T08:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Fri8am.id,
          studentId: clients1[0].id, // João
          date: new Date('2025-11-01'), // Sexta-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-11-01T06:00:00'),
        },
      }),
    ]);
  }

  // Bookings do Studio 1 - Paula (2x por semana)
  // Terça 2025-10-29, Quinta 2025-10-31
  if (schedule1Tue9am && schedule1Thu3pm) {
    await Promise.all([
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Tue9am.id,
          studentId: clients1[1].id, // Paula
          date: new Date('2025-10-29'), // Terça-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-29T07:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Thu3pm.id,
          studentId: clients1[1].id, // Paula
          date: new Date('2025-10-31'), // Quinta-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-31T13:00:00'),
        },
      }),
    ]);
  }

  // Bookings do Studio 1 - Roberto (5x por semana - plano ilimitado)
  // Segunda, Terça, Quarta, Quinta, Sábado
  if (schedule1Mon2pm && schedule1Tue9am && schedule1Wed6pm && schedule1Thu3pm && schedule1Sat10am) {
    await Promise.all([
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Mon2pm.id,
          studentId: clients1[2].id, // Roberto
          date: new Date('2025-10-28'), // Segunda-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-28T12:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Tue9am.id,
          studentId: clients1[2].id, // Roberto
          date: new Date('2025-10-29'), // Terça-feira
          bookingType: 'REGULAR',
          status: 'COMPLETED',
          attended: true,
          attendedAt: new Date('2025-10-29T09:05:00'),
          markedBy: instructor2.id,
          canCancelUntil: new Date('2025-10-29T07:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Wed6pm.id,
          studentId: clients1[2].id, // Roberto
          date: new Date('2025-10-30'), // Quarta-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-30T16:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Thu3pm.id,
          studentId: clients1[2].id, // Roberto
          date: new Date('2025-10-31'), // Quinta-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-31T13:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio1.id,
          scheduleId: schedule1Sat10am.id,
          studentId: clients1[2].id, // Roberto
          date: new Date('2025-11-02'), // Sábado
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-11-02T08:00:00'),
        },
      }),
    ]);
  }

  // Bookings do Studio 2 - Mariana (3x por semana)
  // Segunda 2025-10-28, Quarta 2025-10-30
  if (schedule2Mon10am && schedule2Wed2pm) {
    await Promise.all([
      prisma.booking.create({
        data: {
          studioId: studio2.id,
          scheduleId: schedule2Mon10am.id,
          studentId: clients2[0].id, // Mariana
          date: new Date('2025-10-28'), // Segunda-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-28T08:00:00'),
        },
      }),
      prisma.booking.create({
        data: {
          studioId: studio2.id,
          scheduleId: schedule2Wed2pm.id,
          studentId: clients2[0].id, // Mariana
          date: new Date('2025-10-30'), // Quarta-feira
          bookingType: 'REGULAR',
          status: 'CONFIRMED',
          canCancelUntil: new Date('2025-10-30T12:00:00'),
        },
      }),
    ]);
  }

  console.log('\n✅ Seed concluído com sucesso!\n');
  console.log('==================== DADOS CRIADOS ====================');
  console.log('\n🏢 Studio 1: Pilates Centro');
  console.log(`   Slug: pilates-centro`);
  console.log(`   ADMIN: maria@pilatescentro.com / senha123456`);
  console.log(`   Instrutores: 2`);
  console.log(`   Clientes: 3`);
  console.log(`   Horários: 8`);
  console.log(`   Planos: 3`);
  console.log(`   Reservas: 10 (João: 3, Paula: 2, Roberto: 5)`);

  console.log('\n🏢 Studio 2: Pilates Zona Sul');
  console.log(`   Slug: pilates-zona-sul`);
  console.log(`   ADMIN: pedro@pilateszonasul.com / senha123456`);
  console.log(`   Instrutores: 1`);
  console.log(`   Clientes: 2`);
  console.log(`   Horários: 2`);
  console.log(`   Planos: 1`);
  console.log(`   Reservas: 2 (Mariana: 2)`);

  console.log('\n📝 Senha padrão para todos: senha123456');
  console.log('=======================================================\n');
}

main()
  .catch((e) => {
    console.error('❌ Erro ao executar seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
