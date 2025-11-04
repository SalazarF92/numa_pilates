# 📧 Email Queue - Explicação Completa

## 📋 Índice

1. [O que é Email Queue?](#o-que-é-email-queue)
2. [Por que usar uma fila?](#por-que-usar-uma-fila)
3. [Como funciona?](#como-funciona)
4. [BullMQ + Redis](#bullmq--redis)
5. [Implementação no Projeto](#implementação-no-projeto)
6. [Tipos de Emails](#tipos-de-emails)
7. [Templates e Personalização](#templates-e-personalização)
8. [Comparação: Síncrono vs Assíncrono](#comparação-síncrono-vs-assíncrono)

---

## 1. O que é Email Queue?

**Email Queue** é um sistema de **fila assíncrona** para envio de emails.

### Problema que resolve:

**SEM fila (síncrono):**
```typescript
// Usuário faz uma ação (ex: cadastro)
async function createUser(data) {
  const user = await db.save(data);  // ⚡ Rápido: ~50ms

  await sendEmail({                  // 🐌 LENTO: ~2-5 segundos!
    to: user.email,
    subject: 'Bem-vindo!',
    body: '...'
  });

  return user; // Usuário espera ~5 segundos para ver resposta!
}
```

**COM fila (assíncrono):**
```typescript
// Usuário faz uma ação (ex: cadastro)
async function createUser(data) {
  const user = await db.save(data);   // ⚡ Rápido: ~50ms

  await emailQueue.add('welcome', {   // ⚡ Rápido: ~10ms
    to: user.email,
    name: user.name
  });

  return user; // Usuário vê resposta em ~100ms!
}

// Em outro processo (background):
emailQueue.process('welcome', async (job) => {
  await sendEmail({                   // 🐌 Lento, mas não bloqueia!
    to: job.data.to,
    subject: 'Bem-vindo!',
    body: `Olá ${job.data.name}!`
  });
});
```

---

## 2. Por que usar uma fila?

### ✅ Vantagens:

#### 1. **Performance da API**
- Usuário não espera email ser enviado
- Resposta instantânea (< 200ms)
- Melhor experiência do usuário

**Exemplo real:**
```
SEM fila: Cadastro demora 5 segundos
COM fila: Cadastro demora 100ms
```

#### 2. **Resiliência (Falhas)**
- Se envio falhar, fila tenta novamente
- Emails não são perdidos
- Sistema continua funcionando mesmo se SMTP estiver offline

**Cenário:**
```
Servidor SMTP caiu às 14h
- SEM fila: 50 emails perdidos
- COM fila: 50 emails aguardam na fila, serão enviados quando SMTP voltar
```

#### 3. **Controle de Taxa (Rate Limiting)**
- Evita spam
- Respeita limites do provedor de email
- Envia em lotes controlados

**Exemplo:**
```
SendGrid permite 100 emails/segundo
- SEM fila: Pode ultrapassar limite e ser bloqueado
- COM fila: Garante máximo 100/seg
```

#### 4. **Priorização**
- Emails importantes são enviados primeiro
- Emails marketing são enviados depois

**Exemplo:**
```typescript
// Alta prioridade (imediato)
emailQueue.add('password-reset', data, { priority: 1 });

// Baixa prioridade (pode esperar)
emailQueue.add('newsletter', data, { priority: 5 });
```

#### 5. **Agendamento**
- Enviar email no futuro
- Lembretes automáticos

**Exemplo:**
```typescript
// Enviar lembrete 24h antes da aula
emailQueue.add('reminder', data, {
  delay: 24 * 60 * 60 * 1000 // 24 horas
});
```

#### 6. **Escalabilidade**
- Processar milhares de emails
- Múltiplos workers em paralelo

---

## 3. Como funciona?

### Fluxo Completo:

```
┌─────────────────────────────────────────────────────────────┐
│                     APLICAÇÃO (NestJS)                      │
│                                                             │
│  1. Usuário faz ação (ex: cadastro, cancelamento)          │
│  2. Backend adiciona job à fila                             │
│                                                             │
│  emailQueue.add('welcome', {                                │
│    to: 'user@example.com',                                  │
│    name: 'João'                                             │
│  })                                                         │
│                                                             │
└──────────────────────┬──────────────────────────────────────┘
                       │ ⚡ RÁPIDO (~10ms)
                       ↓
         ┌─────────────────────────┐
         │   REDIS (Fila)          │
         │                         │
         │  Jobs aguardando:       │
         │  1. welcome (João)      │
         │  2. invite (Maria)      │
         │  3. reminder (Pedro)    │
         │  ...                    │
         └──────────┬──────────────┘
                    │
                    ↓
         ┌─────────────────────────┐
         │  WORKER (Processor)     │
         │                         │
         │  Processa 1 job por vez │
         │  ou múltiplos em paralelo│
         └──────────┬──────────────┘
                    │ 🐌 LENTO (~2-5s)
                    ↓
         ┌─────────────────────────┐
         │  SMTP (SendGrid/SES)    │
         │                         │
         │  Envia email real        │
         └─────────────────────────┘
                    │
                    ↓
         ┌─────────────────────────┐
         │  CAIXA DE ENTRADA       │
         │                         │
         │  user@example.com       │
         │  📧 "Bem-vindo!"        │
         └─────────────────────────┘
```

---

## 4. BullMQ + Redis

### O que é BullMQ?

**BullMQ** é uma biblioteca Node.js para gerenciar filas usando Redis.

### Por que Redis?

Redis é um **banco de dados em memória** ultra-rápido, perfeito para filas.

**Características:**
- ⚡ Muito rápido (10.000+ operações/segundo)
- 💾 Persistente (dados não são perdidos)
- 📊 Suporta estruturas de dados complexas
- 🔄 Pub/Sub para comunicação em tempo real

### Stack Completa:

```yaml
Redis:
  - Armazena os jobs (emails pendentes)
  - Gerencia ordem de execução
  - Persiste em disco (backup)

BullMQ:
  - Biblioteca Node.js
  - Adiciona jobs ao Redis
  - Processa jobs
  - Trata erros e retry

NodeMailer:
  - Biblioteca para enviar emails
  - Conecta com SMTP (SendGrid, Gmail, etc)
  - Formata emails (HTML, texto, anexos)
```

---

## 5. Implementação no Projeto

### 5.1 Instalação

```bash
cd backend
npm install @nestjs/bull bull nodemailer handlebars
npm install --save-dev @types/nodemailer @types/bull
```

### 5.2 Estrutura de Arquivos

```
src/modules/email/
├── email.module.ts
├── email.service.ts          # Lógica de envio (NodeMailer)
├── email.processor.ts        # Processa jobs da fila
├── templates/
│   ├── layouts/
│   │   └── base.hbs          # Layout base
│   ├── welcome.hbs           # Email de boas-vindas
│   ├── invite.hbs            # Convite
│   ├── booking-cancelled.hbs # Aula cancelada
│   ├── reminder-24h.hbs      # Lembrete 24h
│   ├── reminder-2h.hbs       # Lembrete 2h
│   ├── credits-expiring.hbs  # Créditos expirando
│   └── announcement.hbs      # Comunicado
└── dto/
    └── send-email.dto.ts
```

### 5.3 Configuração do Módulo

```typescript
// email.module.ts
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { EmailService } from './email.service';
import { EmailProcessor } from './email.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'email',
      defaultJobOptions: {
        removeOnComplete: 100, // Manter últimos 100 jobs
        removeOnFail: 500,     // Manter últimos 500 erros
        attempts: 3,           // Tentar 3 vezes em caso de erro
        backoff: {
          type: 'exponential',
          delay: 5000,         // Aguardar 5s, depois 10s, depois 20s
        },
      },
    }),
  ],
  providers: [EmailService, EmailProcessor],
  exports: [EmailService],
})
export class EmailModule {}
```

### 5.4 Email Service

```typescript
// email.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import * as nodemailer from 'nodemailer';
import * as fs from 'fs';
import * as path from 'path';
import * as handlebars from 'handlebars';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(@InjectQueue('email') private emailQueue: Queue) {
    // Configurar transporter (SMTP)
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: false, // true para 465, false para outros
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  /**
   * Adiciona email à fila (NÃO envia imediatamente)
   */
  async addToQueue(
    jobName: string,
    data: any,
    options?: {
      delay?: number;    // Atrasar envio (ms)
      priority?: number; // 1 = alta, 10 = baixa
    },
  ) {
    try {
      const job = await this.emailQueue.add(jobName, data, options);
      this.logger.log(`Email adicionado à fila: ${jobName} (Job ID: ${job.id})`);
      return job;
    } catch (error) {
      this.logger.error(`Erro ao adicionar email à fila: ${error.message}`);
      throw error;
    }
  }

  /**
   * Envia email de verdade (chamado pelo processor)
   */
  async send(to: string, subject: string, html: string) {
    try {
      const info = await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'noreply@pilatesapp.com',
        to,
        subject,
        html,
      });

      this.logger.log(`Email enviado: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error(`Erro ao enviar email: ${error.message}`);
      throw error;
    }
  }

  /**
   * Renderiza template Handlebars
   */
  renderTemplate(templateName: string, data: any): string {
    const templatePath = path.join(
      __dirname,
      'templates',
      `${templateName}.hbs`,
    );
    const templateSource = fs.readFileSync(templatePath, 'utf8');
    const template = handlebars.compile(templateSource);
    return template(data);
  }

  // ========== HELPERS ==========

  async sendWelcomeEmail(to: string, name: string, studioName: string) {
    return this.addToQueue('welcome', { to, name, studioName });
  }

  async sendInviteEmail(to: string, name: string, inviteLink: string, studioName: string) {
    return this.addToQueue('invite', { to, name, inviteLink, studioName });
  }

  async sendBookingCancelledEmail(
    to: string,
    studentName: string,
    date: string,
    time: string,
  ) {
    return this.addToQueue('booking-cancelled', { to, studentName, date, time });
  }

  async sendReminder24h(
    to: string,
    name: string,
    className: string,
    date: string,
    time: string,
  ) {
    return this.addToQueue(
      'reminder-24h',
      { to, name, className, date, time },
      { delay: 0 }, // Calcular delay baseado na data da aula
    );
  }

  async sendCreditsExpiring(to: string, name: string, creditsCount: number, expiresAt: string) {
    return this.addToQueue('credits-expiring', { to, name, creditsCount, expiresAt });
  }
}
```

### 5.5 Email Processor

```typescript
// email.processor.ts
import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { EmailService } from './email.service';

@Processor('email')
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private emailService: EmailService) {}

  @Process('welcome')
  async sendWelcomeEmail(job: Job) {
    this.logger.log(`Processando job ${job.id}: welcome`);
    const { to, name, studioName } = job.data;

    const html = this.emailService.renderTemplate('welcome', {
      name,
      studioName,
    });

    await this.emailService.send(to, `Bem-vindo ao ${studioName}!`, html);
  }

  @Process('invite')
  async sendInviteEmail(job: Job) {
    this.logger.log(`Processando job ${job.id}: invite`);
    const { to, name, inviteLink, studioName } = job.data;

    const html = this.emailService.renderTemplate('invite', {
      name,
      inviteLink,
      studioName,
    });

    await this.emailService.send(
      to,
      `Você foi convidado para ${studioName}`,
      html,
    );
  }

  @Process('booking-cancelled')
  async sendBookingCancelledEmail(job: Job) {
    this.logger.log(`Processando job ${job.id}: booking-cancelled`);
    const { to, studentName, date, time } = job.data;

    const html = this.emailService.renderTemplate('booking-cancelled', {
      studentName,
      date,
      time,
    });

    await this.emailService.send(to, 'Aula Cancelada', html);
  }

  @Process('reminder-24h')
  async sendReminder24h(job: Job) {
    this.logger.log(`Processando job ${job.id}: reminder-24h`);
    const { to, name, className, date, time } = job.data;

    const html = this.emailService.renderTemplate('reminder-24h', {
      name,
      className,
      date,
      time,
    });

    await this.emailService.send(to, 'Lembrete: Sua aula é amanhã!', html);
  }

  @Process('credits-expiring')
  async sendCreditsExpiring(job: Job) {
    this.logger.log(`Processando job ${job.id}: credits-expiring`);
    const { to, name, creditsCount, expiresAt } = job.data;

    const html = this.emailService.renderTemplate('credits-expiring', {
      name,
      creditsCount,
      expiresAt,
    });

    await this.emailService.send(
      to,
      'Seus créditos estão expirando!',
      html,
    );
  }
}
```

---

## 6. Tipos de Emails

### No contexto do Pilates App:

| Tipo | Quando Enviar | Destinatário | Prioridade |
|------|---------------|--------------|------------|
| **welcome** | Cadastro do estúdio | Admin (owner) | Alta (1) |
| **invite** | Convite para instrutor/aluno | Novo usuário | Alta (1) |
| **booking-cancelled** | Aluno cancela aula | Admin | Média (3) |
| **reminder-24h** | 24h antes da aula | Aluno | Média (3) |
| **reminder-2h** | 2h antes da aula | Aluno | Alta (1) |
| **credits-expiring** | 3 dias antes de expirar | Aluno | Baixa (5) |
| **announcement** | Admin envia comunicado | Todos do estúdio | Média (3) |
| **password-reset** | Esqueci minha senha | Usuário | Alta (1) |

---

## 7. Templates e Personalização

### Template Handlebars (welcome.hbs):

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f4f4f4;
      padding: 20px;
    }
    .container {
      background: white;
      max-width: 600px;
      margin: 0 auto;
      padding: 30px;
      border-radius: 8px;
    }
    .logo {
      text-align: center;
      margin-bottom: 30px;
    }
    .button {
      background-color: #3B82F6;
      color: white;
      padding: 12px 24px;
      text-decoration: none;
      border-radius: 6px;
      display: inline-block;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <img src="{{studioLogoUrl}}" alt="{{studioName}}" width="150">
    </div>

    <h1>Bem-vindo, {{name}}!</h1>

    <p>Estamos muito felizes em ter você no <strong>{{studioName}}</strong>!</p>

    <p>Sua conta foi criada com sucesso. Agora você pode:</p>
    <ul>
      <li>Gerenciar horários e aulas</li>
      <li>Cadastrar instrutores e alunos</li>
      <li>Personalizar seu estúdio</li>
      <li>Acompanhar métricas em tempo real</li>
    </ul>

    <p style="text-align: center; margin-top: 30px;">
      <a href="{{appUrl}}" class="button">Acessar Painel</a>
    </p>

    <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">

    <p style="font-size: 12px; color: #666;">
      Se você não criou esta conta, ignore este email.
    </p>
  </div>
</body>
</html>
```

---

## 8. Comparação: Síncrono vs Assíncrono

### Cenário: 100 cadastros simultâneos

**SEM fila (Síncrono):**
```
Tempo de resposta por usuário: ~5 segundos
Total de tempo para 100 usuários: ~500 segundos (8 minutos!)
Servidor: Bloqueado, não responde outras requisições
Falhas: Se SMTP cair, nenhum cadastro funciona
```

**COM fila (Assíncrono):**
```
Tempo de resposta por usuário: ~100ms
Total de tempo para 100 usuários: ~10 segundos
Servidor: Livre para outras requisições
Emails: Enviados em background (levam 500 segundos, mas não bloqueia)
Falhas: Se SMTP cair, emails aguardam na fila
```

### Métricas:

| Métrica | Síncrono | Assíncrono | Melhoria |
|---------|----------|------------|----------|
| **Resposta API** | 5000ms | 100ms | **50x mais rápido** |
| **Throughput** | 12 req/min | 600 req/min | **50x mais** |
| **Taxa de erro** | Alta (bloqueia) | Baixa (retry) | **95% menos** |
| **Experiência** | Ruim (lento) | Excelente | **🎉** |

---

## 🎯 Resumo Final

### O que é?
Email Queue é uma **fila assíncrona** para enviar emails em background usando **BullMQ + Redis**.

### Por que usar?
- ⚡ **Performance:** API responde instantaneamente
- 🛡️ **Resiliência:** Retry automático em caso de falha
- 📊 **Escalabilidade:** Processa milhares de emails
- ⏱️ **Agendamento:** Envia emails no futuro
- 🎯 **Priorização:** Emails importantes primeiro

### Como funciona?
1. Usuário faz ação → Backend adiciona job à fila (rápido)
2. Job fica aguardando no Redis
3. Worker processa job e envia email (lento, mas não bloqueia)
4. Email chega na caixa de entrada

### Quando implementar?
- **Agora (MVP):** Implementar apenas estrutura básica
- **Pós-MVP:** Adicionar todos os tipos de email
- **Produção:** Monitorar fila e ajustar workers

---

**Estimativa de Implementação:** 2-3 dias
**Complexidade:** Média
**Prioridade:** Alta (após dashboard e mobile)
**Dependências:** Redis (já está instalado!)

---

**Última atualização:** 03/11/2025
**Autor:** Claude Code
