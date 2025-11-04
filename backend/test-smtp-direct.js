#!/usr/bin/env node
/**
 * Teste DIRETO do SMTP (sem queue)
 * Para verificar se as credenciais Mailtrap estão funcionando
 */
const nodemailer = require('nodemailer');
require('dotenv').config();

async function testSMTP() {
  console.log('🔧 TESTE DIRETO SMTP - MAILTRAP');
  console.log('================================\n');

  // Mostrar configuração
  console.log('📋 Configuração do .env:');
  console.log(`   SMTP_HOST: ${process.env.SMTP_HOST}`);
  console.log(`   SMTP_PORT: ${process.env.SMTP_PORT}`);
  console.log(`   SMTP_USER: ${process.env.SMTP_USER}`);
  console.log(`   SMTP_PASS: ${process.env.SMTP_PASS ? '***' + process.env.SMTP_PASS.slice(-4) : 'VAZIO!'}`);
  console.log(`   SMTP_FROM: ${process.env.SMTP_FROM}\n`);

  // Criar transporter (EXATAMENTE como no exemplo Mailtrap)
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'sandbox.smtp.mailtrap.io',
    port: parseInt(process.env.SMTP_PORT || '2525'),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  console.log('🔌 Testando conexão SMTP...');

  try {
    await transporter.verify();
    console.log('✅ Conexão SMTP OK!\n');
  } catch (error) {
    console.error('❌ ERRO na conexão SMTP:');
    console.error(error.message);
    process.exit(1);
  }

  console.log('📧 Enviando email de teste...');

  try {
    const info = await transporter.sendMail({
      from: `"Pilates Centro" <${process.env.SMTP_FROM || 'noreply@salazares.com'}>`,
      to: 'teste@teste.com', // Email fake, Mailtrap vai interceptar
      subject: '🧪 Teste SMTP - Email Queue',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #4a90e2; color: white; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🧪 Teste SMTP</h1>
            </div>
            <div class="content">
              <h2>Email Queue - Pilates App</h2>
              <p>Se você está vendo este email no <strong>Mailtrap</strong>, significa que:</p>
              <ul>
                <li>✅ As credenciais SMTP estão corretas</li>
                <li>✅ O Nodemailer está funcionando</li>
                <li>✅ A conexão com o Mailtrap está OK</li>
              </ul>
              <p><strong>Próximo passo:</strong> Testar a integração com BullMQ + Redis</p>
              <p style="color: #666; font-size: 12px; margin-top: 30px;">
                Enviado em: ${new Date().toLocaleString('pt-BR')}
              </p>
            </div>
            <div class="footer">
              Pilates App - Email Queue System
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log('✅ Email enviado com sucesso!');
    console.log(`   Message ID: ${info.messageId}`);
    console.log(`   Response: ${info.response}\n`);

    console.log('🎯 TESTE COMPLETO!');
    console.log('================================');
    console.log('Agora verifique:');
    console.log('1. Acesse: https://mailtrap.io');
    console.log('2. Faça login com suas credenciais');
    console.log('3. Procure o email no inbox');
    console.log('4. Deve aparecer em 1-2 segundos');
    console.log('================================\n');

  } catch (error) {
    console.error('❌ ERRO ao enviar email:');
    console.error(error);
    process.exit(1);
  }
}

testSMTP();
