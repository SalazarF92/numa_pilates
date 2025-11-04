# 🧪 Guia de Testes - Backend API

## 🚀 Como testar

### 1. Iniciar o servidor

```bash
npm run start:dev
```

O servidor estará rodando em: `http://localhost:3000/api`

### 2. Testar endpoints

**Opção A: VS Code REST Client**
- Instale a extensão "REST Client"
- Abra o arquivo `test.http`
- Clique em "Send Request" acima de cada requisição

**Opção B: Postman/Insomnia**
- Importe as requests do arquivo `test.http`

**Opção C: cURL**

```bash
# Criar estúdio
curl -X POST http://localhost:3000/api/studios \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Pilates Centro",
    "cnpj": "12345678901234",
    "plan": "FREE",
    "equipmentCount": 8,
    "operatingDays": ["MON", "TUE", "WED", "THU", "FRI"],
    "ownerName": "Maria Silva",
    "ownerCpf": "12345678901",
    "ownerBirthDate": "1985-05-15",
    "ownerEmail": "maria@pilatescentro.com",
    "ownerPassword": "senha123456",
    "ownerPhone": "11999887766"
  }'
```

---

## ✅ FASE 1 - Studios (Cadastro Público) - CONCLUÍDA

### Endpoint Disponível

**POST /api/studios** (público)
- Cria um novo estúdio
- Cria automaticamente um User ADMIN (owner)
- Retorna dados do estúdio criado

**Resposta de sucesso (201):**
```json
{
  "id": "uuid-do-studio",
  "name": "Pilates Centro",
  "slug": "pilates-centro",
  "plan": "FREE",
  "maxStudents": 20,
  "trialEndsAt": "2025-11-10T00:00:00.000Z",
  "ownerEmail": "maria@pilatescentro.com",
  "message": "Estúdio criado com sucesso! Faça login para continuar."
}
```

**Validações implementadas:**
- ✅ CNPJ único (14 dígitos)
- ✅ CPF único (11 dígitos)
- ✅ Email do owner
- ✅ Senha mínima 8 caracteres
- ✅ Slug gerado automaticamente e único
- ✅ Password hash com bcrypt
- ✅ Criação em transação (Studio + User + Theme)

---

## 🔒 FASE 2 - Auth Module (PRÓXIMO)

### Endpoints que serão criados

**POST /api/auth/login**
- Body: `{ email, password, studioSlug }`
- Retorna: `{ accessToken, user: { id, name, email, role, studioId } }`

**POST /api/auth/register** (talvez não seja necessário)

**GET /api/auth/me** (dados do usuário logado)

---

## 📊 Verificar banco de dados

```bash
# Abrir Prisma Studio (UI visual do banco)
npx prisma studio

# Acessar: http://localhost:5555
```

**Ou via psql:**

```bash
PGPASSWORD=1231aba1 psql -h localhost -U numa -d numa_new

# Queries úteis:
SELECT * FROM studios;
SELECT * FROM users;
SELECT * FROM themes;
```

---

## 🐛 Troubleshooting

### Erro: "listen EADDRINUSE"
```bash
# Matar processo na porta 3000
lsof -ti:3000 | xargs kill -9
```

### Erro: "Prisma Client not generated"
```bash
npx prisma generate
```

### Reset do banco (CUIDADO: apaga tudo)
```bash
npx prisma migrate reset
```

---

## 📝 Próximos passos

1. ✅ **FASE 1 Concluída:** Studios cadastro público
2. 🔄 **FASE 2 Em progresso:** Auth Module
3. ⏳ **FASE 3 Pendente:** Studios protegido (GET/PATCH/DELETE)
4. ⏳ **FASE 4 Pendente:** Users Module

---

**Status:** FASE 1 ✅ | Pronto para FASE 2
