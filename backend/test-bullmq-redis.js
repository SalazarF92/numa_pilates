#!/usr/bin/env node
/**
 * Teste da integração BullMQ + Redis
 * Para verificar se a fila está funcionando
 */
const Queue = require('bull');
const nodemailer = require('nodemailer');
require('dotenv').config();

async function testQueue() {
  console.log('🔧 TESTE BULLMQ + REDIS + EMAIL');
  console.log('================================\n');

  // 1. Testar conexão Redis
  console.log('🔌 Passo 1: Testando conexão Redis...');

  const emailQueue = new Queue('email-test', {
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
    },
  });

  try {
    await emailQueue.isReady();
    console.log('✅ Redis conectado com sucesso!\n');
  } catch (error) {
    console.error('❌ ERRO ao conectar no Redis:');
    console.error(error.message);
    process.exit(1);
  }

  // 2. Criar transporter
  console.log('📧 Passo 2: Configurando Nodemailer...');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'sandbox.smtp.mailtrap.io',
    port: parseInt(process.env.SMTP_PORT || '2525'),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  console.log('✅ Transporter configurado\n');

  // 3. Definir processor
  console.log('⚙️  Passo 3: Configurando processador de jobs...');
  emailQueue.process(async (job) => {
    console.log(`   📥 Processando job: ${job.id}`);
    console.log(`   📋 Tipo: ${job.data.type}`);
    console.log(`   📬 Para: ${job.data.to}`);

    try {
      const info = await transporter.sendMail({
        from: `"Pilates Centro" <${process.env.SMTP_FROM}>`,
        to: job.data.to,
        subject: job.data.subject,
        html: job.data.html,
      });

      console.log(`   ✅ Email enviado! Message ID: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error(`   ❌ Erro ao enviar email:`, error.message);
      throw error;
    }
  });
  console.log('✅ Processador configurado\n');

  // 4. Adicionar job na fila
  console.log('📤 Passo 4: Adicionando job na fila...');
  const job = await emailQueue.add(
    'test-email',
    {
      type: 'test',
      to: 'teste@teste.com',
      subject: '🧪 Teste BullMQ + Redis + Nodemailer',
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial; padding: 20px;">
          <h2>🎯 Teste Completo da Queue</h2>
          <p>Se você está vendo este email, significa que:</p>
          <ul>
            <li>✅ Redis está funcionando</li>
            <li>✅ BullMQ está funcionando</li>
            <li>✅ Nodemailer está funcionando</li>
            <li>✅ Mailtrap está recebendo emails</li>
          </ul>
          <p><strong>O Email Queue está 100% funcional!</strong></p>
          <p style="color: #666; font-size: 12px;">
            Enviado em: ${new Date().toLocaleString('pt-BR')}
          </p>
        </body>
        </html>
      `,
    },
    {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    }
  );

  console.log(`✅ Job adicionado! ID: ${job.id}\n`);

  // 5. Aguardar processamento
  console.log('⏳ Passo 5: Aguardando processamento...');
  console.log('   (Isso pode levar até 10 segundos)\n');

  await new Promise(resolve => setTimeout(resolve, 10000));

  // 6. Verificar resultado
  console.log('📊 Passo 6: Verificando resultado...');
  const jobResult = await job.finished();

  console.log('✅ Job processado com sucesso!');
  console.log(`   Resultado:`, jobResult);

  console.log('\n🎯 TESTE COMPLETO!');
  console.log('================================');
  console.log('✅ Redis: OK');
  console.log('✅ BullMQ: OK');
  console.log('✅ Nodemailer: OK');
  console.log('✅ Mailtrap: OK');
  console.log('================================');
  console.log('\n📧 Verifique o Mailtrap: https://mailtrap.io\n');

  await emailQueue.close();
  process.exit(0);
}

testQueue().catch((error) => {
  console.error('\n❌ ERRO NO TESTE:');
  console.error(error);
  process.exit(1);
});
