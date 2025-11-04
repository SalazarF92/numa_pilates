# 🧪 Guia de Testes - Sistema de Notificações WebSocket

## ✅ Sim, é possível testar o socket SEM frontend!

Criei 3 scripts de teste para você:

---

## 🔧 Pré-requisitos

```bash
cd backend
npm install socket.io-client  # Se ainda não tiver instalado
```

---

## 🧪 Teste 1: Conexão WebSocket Básica

### Como usar:
```bash
cd backend
node test-socket.js
```

### O que ele faz:
- ✅ Conecta ao WebSocket em `http://localhost:3000/notifications`
- ✅ Envia evento `join` com userId, studioId e role
- ✅ Escuta notificações em tempo real:
  - `booking:cancelled` - Aula cancelada
  - `booking:created` - Nova reposição
  - `slot:available` - Vaga liberada
  - `announcement` - Comunicado
- ✅ Permite comandos interativos:
  - `mark <id>` - Marca notificação como lida
  - `markall` - Marca todas como lidas
  - `quit` - Sair

### Saída esperada:
```
🔌 Conectando ao WebSocket...
URL: http://localhost:3000/notifications
Usuário de teste: { userId: '...', studioId: '...', role: 'CLIENT' }
---
✅ Conectado ao socket!
Socket ID: abc123...
---
📨 Enviando evento "join"...
✅ Entrou nas rooms com sucesso!
Dados recebidos: {
  "message": "Conectado às notificações",
  "unreadCount": 2
}
---
🔔 Aguardando notificações...
---
```

---

## 🧪 Teste 2: Endpoints REST de Notificações

### Como usar:
```bash
cd backend
./test-notifications-rest.sh
```

### O que ele faz:
- ✅ Testa 5 endpoints REST:
  1. `GET /notifications` - Lista notificações
  2. `GET /notifications/unread/count` - Contador de não lidas
  3. `GET /notifications/unread` - Apenas não lidas
  4. `PATCH /notifications/:id/read` - Marcar como lida
  5. `PATCH /notifications/read-all` - Marcar todas

### ⚠️ Importante:
- Ajuste o `TOKEN` no script se o token expirou
- Para testar endpoints 4 e 5, descomente as linhas e ajuste os IDs

---

## 🧪 Teste 3: Simulação de Cancelamento (Teste Completo!)

Este é o teste mais completo - simula o fluxo real de cancelamento.

### Passo a passo:

**1. Terminal 1: Inicie o cliente WebSocket**
```bash
cd backend
node test-socket.js
```

Aguarde aparecer:
```
✅ Entrou nas rooms com sucesso!
🔔 Aguardando notificações...
```

**2. Terminal 2: Simule o cancelamento**
```bash
cd backend
./test-simulate-cancel.sh
```

O script vai:
1. Listar seus bookings
2. Selecionar o primeiro
3. Pedir confirmação
4. Cancelar o booking

**3. Volte ao Terminal 1**

Você deve ver algo como:
```
🚫 NOTIFICAÇÃO: Aula cancelada
{
  "studentName": "João Silva",
  "date": "2025-11-10",
  "time": "09:00",
  "scheduleId": "..."
}
---
✨ NOTIFICAÇÃO: Vaga disponível
{
  "date": "2025-11-10",
  "time": "09:00",
  "scheduleId": "...",
  "availableSpots": 1
}
---
```

---

## 📊 Testes com Postman/Insomnia

Se preferir interface gráfica:

### 1. Importar coleção

Crie uma collection com:

**Auth:**
```
POST http://localhost:3000/api/auth/login
Body (JSON):
{
  "email": "joao@gmail.com",
  "password": "senha123"
}
```

**Listar Notificações:**
```
GET http://localhost:3000/api/notifications?limit=10
Headers:
  Authorization: Bearer {{token}}
```

**Contador de Não Lidas:**
```
GET http://localhost:3000/api/notifications/unread/count
Headers:
  Authorization: Bearer {{token}}
```

---

## 🐛 Troubleshooting

### Erro: "connect_error: Invalid namespace"
- ✅ Verifique se o backend está rodando
- ✅ Confirme que o namespace é `/notifications`

### Erro: "Invalid token"
- ✅ Faça login novamente e pegue um token novo
- ✅ Atualize a variável `TOKEN` nos scripts

### Não recebo notificações
- ✅ Verifique se o `userId` e `studioId` estão corretos
- ✅ Confirme que o evento `join` foi enviado com sucesso
- ✅ Tente cancelar um booking enquanto o socket está conectado

### Socket desconecta sozinho
- ✅ Verifique os logs do backend para erros
- ✅ Confirme que CORS está configurado corretamente no gateway

---

## 🔍 Debug Avançado

### Ver logs do Socket.io no backend

No arquivo `notifications.gateway.ts`, adicione logs:

```typescript
handleConnection(client: Socket) {
  console.log('🔌 Cliente conectado:', client.id);
}

handleDisconnect(client: Socket) {
  console.log('❌ Cliente desconectado:', client.id);
}
```

### Testar rooms

No `test-socket.js`, adicione após o join:

```javascript
socket.emit('test_rooms', { studioId: TEST_USER.studioId });
```

E no backend, crie um handler temporário:

```typescript
@SubscribeMessage('test_rooms')
handleTestRooms(@ConnectedSocket() client: Socket) {
  console.log('Rooms do cliente:', client.rooms);
  return { rooms: Array.from(client.rooms) };
}
```

---

## ✅ Checklist de Validação

Após rodar os testes, confirme:

- [ ] WebSocket conecta com sucesso
- [ ] Evento `join` é recebido pelo servidor
- [ ] Cliente entra nas rooms corretas
- [ ] Notificações não lidas são retornadas no `joined`
- [ ] Cancelamento de booking emite notificação
- [ ] Notificação chega no cliente em tempo real
- [ ] Endpoints REST funcionam (count, list, mark read)
- [ ] `mark_read` atualiza o banco
- [ ] `mark_all_read` funciona corretamente
- [ ] Reconexão automática funciona

---

## 📝 Próximos Passos

Depois de validar o sistema de notificações:

1. **Dashboard Admin** (Seção 3.10 do documentation.md)
2. **Sistema de Convites** (Seção 3.11)
3. **Email Queue com BullMQ**
4. **Push Notifications (Expo)**
5. **Testes E2E automatizados**

---

## 💡 Dicas

- **Múltiplos clientes:** Rode `node test-socket.js` em vários terminais com diferentes userId/role
- **Admin vs Client:** Mude o `role` para testar notificações específicas por role
- **Stress test:** Use um loop para conectar 100 clientes e medir performance
- **Monitoring:** Adicione logs para contar quantos clientes estão conectados em cada room

---

**Última atualização:** 03/11/2025
**Desenvolvedor:** Claude Code
