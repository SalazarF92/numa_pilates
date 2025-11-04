# 🐛 PENDÊNCIAS E BUGS

Arquivo para rastrear bugs, funcionalidades incompletas e melhorias necessárias no projeto.

---

## 📋 ÍNDICE
- [Bugs Críticos](#-bugs-críticos)
- [Funcionalidades Incompletas](#-funcionalidades-incompletas)
- [Melhorias Futuras](#-melhorias-futuras)

---

## 🔴 BUGS CRÍTICOS

### 1. Email Queue não está disparando emails
**Data:** 04/11/2025
**Severidade:** Alta
**Módulo:** EmailModule / EmailService / EmailProcessor

**Descrição:**
O sistema de fila de emails (BullMQ + Redis + Nodemailer + Mailtrap) foi implementado mas não está sendo chamado quando um booking é cancelado.

**Comportamento Esperado:**
1. Usuário cancela booking via API `/bookings/:id/cancel`
2. BookingsService chama `EmailService.sendBookingCancelledEmail()`
3. EmailService enfileira job no BullMQ/Redis
4. EmailProcessor processa job e envia email via SMTP
5. Email chega no Mailtrap (sandbox)

**Comportamento Atual:**
1. ✅ Cancelamento via API funciona (status muda para CANCELLED)
2. ❌ Nenhum log do EmailService aparece
3. ❌ Nenhum log do EmailProcessor aparece
4. ❌ Email não chega no Mailtrap

**Testes Realizados:**
- ✅ SMTP direto (sem queue) → Funcionou (test-smtp-direct.js)
- ✅ Redis conectando → Funcionou (porta 6379)
- ✅ Credenciais Mailtrap válidas → Funcionou
- ❌ EmailModule carregando → Não aparece em logs de startup
- ❌ Integração completa → Não funciona

**Possíveis Causas:**
1. EmailModule não está sendo carregado pelo NestJS
2. BookingsService não está injetando/chamando EmailService
3. Erro silencioso na configuração do BullModule
4. EmailProcessor não está registrado corretamente

**Arquivos Envolvidos:**
- `/src/modules/email/email.module.ts`
- `/src/modules/email/email.service.ts`
- `/src/modules/email/email.processor.ts`
- `/src/modules/bookings/bookings.service.ts`
- `/src/app.module.ts`

**Próximos Passos:**
1. Verificar se EmailService está sendo injetado no BookingsService
2. Adicionar logs de debug no BookingsService no método de cancelamento
3. Verificar se BullModule.registerQueue() está executando sem erros
4. Adicionar logs de debug no constructor do EmailProcessor
5. Verificar no Redis se jobs estão sendo criados: `redis-cli KEYS bull:email:*`

**Scripts de Teste Criados:**
- `test-smtp-direct.js` - Testa SMTP isoladamente ✅
- `test-bullmq-redis.js` - Testa BullMQ + Redis ⚠️
- `test-email-manual.sh` - Teste manual interativo
- `test-email-complete.sh` - Teste automatizado end-to-end

---

## 🟡 FUNCIONALIDADES INCOMPLETAS

### 2. Whitelabel - Preview no Mobile App
**Data:** 04/11/2025
**Severidade:** Média
**Módulo:** Themes

**Descrição:**
Sistema de whitelabel (personalização de cores, fontes, logo) implementado no backend, mas ainda falta implementar o preview visual no aplicativo mobile.

**Status:**
- ✅ Backend: 100% completo
- ⏸️ Mobile: Preview pendente

---

## 🟢 MELHORIAS FUTURAS

### 3. Migrar de Mailtrap para Produção
**Data:** 04/11/2025
**Prioridade:** Alta (quando email queue funcionar)
**Módulo:** EmailModule

**Descrição:**
Atualmente usando Mailtrap (sandbox) para testes. Quando o sistema estiver em produção, migrar para:
- **Opção 1:** SendGrid
- **Opção 2:** AWS SES
- **Opção 3:** Mailgun

**Ação Necessária:**
Atualizar variáveis de ambiente no `.env`:
```bash
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<sua_api_key>
```

---

## 📊 ESTATÍSTICAS

- **Total de Pendências:** 3
- **Bugs Críticos:** 1
- **Funcionalidades Incompletas:** 1
- **Melhorias Futuras:** 1

---

## 📝 COMO USAR ESTE ARQUIVO

1. **Adicionar Nova Pendência:**
   - Escolha a categoria apropriada (Bug/Funcionalidade/Melhoria)
   - Use o próximo número sequencial
   - Preencha: Data, Severidade/Prioridade, Módulo, Descrição

2. **Atualizar Pendência:**
   - Adicione novas descobertas na seção existente
   - Atualize "Status" ou "Próximos Passos"

3. **Resolver Pendência:**
   - Mova para seção "✅ RESOLVIDAS" no final do arquivo
   - Adicione data de resolução e solução aplicada

4. **Atualizar Estatísticas:**
   - Recalcule o total após adicionar/resolver pendências

---

## ✅ RESOLVIDAS

_(Nenhuma pendência resolvida ainda)_

---

**Última atualização:** 04/11/2025
