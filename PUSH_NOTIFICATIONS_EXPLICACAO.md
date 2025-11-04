# 📱 Push Notifications - Guia Completo

## 📋 Índice

1. [O que são Push Notifications?](#o-que-são-push-notifications)
2. [Diferença: WebSocket vs Push Notifications](#diferença-websocket-vs-push-notifications)
3. [Arquitetura do Sistema](#arquitetura-do-sistema)
4. [Como Funciona (Fluxo Técnico)](#como-funciona-fluxo-técnico)
5. [Implementação Backend (NestJS)](#implementação-backend-nestjs)
6. [Implementação Mobile (Expo)](#implementação-mobile-expo)
7. [Tipos de Notificações](#tipos-de-notificações)
8. [Boas Práticas](#boas-práticas)
9. [Limitações e Considerações](#limitações-e-considerações)

---

## 1. O que são Push Notifications?

**Push Notifications** são mensagens enviadas pelo servidor para o dispositivo móvel do usuário **mesmo quando o app está fechado ou em background**.

### Exemplos do Dia a Dia:
- 📧 **WhatsApp:** "Maria enviou uma mensagem"
- 📦 **Amazon:** "Seu pedido saiu para entrega"
- ⚽ **ESPN:** "Gol do Flamengo!"
- 💰 **Nubank:** "Compra aprovada: R$ 50,00"

### No Contexto do Pilates App:
- ⏰ **Lembrete:** "Sua aula começa em 2 horas!"
- 🚫 **Cancelamento:** "João cancelou a aula de hoje às 10h"
- ✨ **Vaga Disponível:** "Nova vaga liberada para reposição!"
- 📢 **Comunicado:** "Estúdio fechado amanhã (feriado)"

---

## 2. Diferença: WebSocket vs Push Notifications

### 🌐 WebSocket (Socket.io)

**O que é:** Conexão persistente em tempo real entre app e servidor

**Quando funciona:**
- ✅ Usuário está com o **app aberto**
- ✅ Usuário está com **internet ativa**
- ✅ App está em **primeiro plano** (foreground)

**Exemplo:**
```
Usuário abre o app → Socket conecta → Notificação chega instantaneamente
```

**Limitações:**
- ❌ Não funciona se app está **fechado**
- ❌ Não funciona se app está em **background**
- ❌ Consome mais bateria (conexão sempre ativa)

---

### 📱 Push Notifications

**O que é:** Mensagem enviada via serviços nativos do sistema operacional

**Quando funciona:**
- ✅ App **fechado** ✨
- ✅ App em **background** ✨
- ✅ App em **foreground**
- ✅ Usuário com **internet** (WiFi ou dados móveis)

**Exemplo:**
```
Servidor → Expo Push Service → Apple/Google → Dispositivo → DING! 🔔
```

**Vantagens:**
- ✅ Funciona com app fechado
- ✅ Baixo consumo de bateria
- ✅ Usa infraestrutura nativa (APNs/FCM)
- ✅ Usuário vê na tela de notificações

---

### 📊 Comparação Lado a Lado

| Característica | WebSocket (Socket.io) | Push Notifications |
|----------------|----------------------|-------------------|
| **App fechado** | ❌ Não funciona | ✅ Funciona |
| **App background** | ❌ Não funciona | ✅ Funciona |
| **App aberto** | ✅ Funciona | ✅ Funciona |
| **Latência** | < 100ms | 1-5 segundos |
| **Bateria** | Alto consumo | Baixo consumo |
| **Limite de mensagens** | Ilimitado | ~100/dia (Expo Free) |
| **Dados enviados** | Qualquer JSON | Limitado (~4KB) |
| **Confiabilidade** | Depende da conexão | Alta (serviços nativos) |

---

### 🎯 Estratégia Híbrida (Recomendado)

**Use os dois juntos:**

```
┌─────────────────────────────────────────────┐
│         Usuário com APP ABERTO              │
│                                             │
│  WebSocket: Notificações instantâneas       │
│  (atualiza UI em tempo real)                │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│      Usuário com APP FECHADO/BACKGROUND     │
│                                             │
│  Push Notification: Alerta na tela          │
│  (usuário vê e pode abrir o app)            │
└─────────────────────────────────────────────┘
```

**Exemplo de código:**
```typescript
// Backend - Ao cancelar booking
async notifyBookingCancelled(booking) {
  // 1. Criar notificação no banco
  const notification = await this.create({ ... })

  // 2. Enviar via WebSocket (se usuário estiver online)
  this.gateway.emitToUser(userId, 'booking:cancelled', data)

  // 3. Enviar Push Notification (sempre)
  await this.pushService.send(user.expoPushToken, {
    title: 'Aula cancelada',
    body: 'João cancelou a aula de Seg 10h',
    data: { bookingId, type: 'BOOKING_CANCELLED' }
  })
}
```

---

## 3. Arquitetura do Sistema

### Fluxo Completo:

```
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (NestJS)                         │
│                                                             │
│  1. Evento acontece (ex: cancelamento)                      │
│  2. Cria notificação no banco                               │
│  3. Envia via WebSocket (se online)                         │
│  4. Envia Push Notification                                 │
│                                                             │
│  [PushNotificationsService]                                 │
│          ↓                                                  │
│  Usa biblioteca: expo-server-sdk                            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ↓
         ┌─────────────────────────┐
         │  EXPO PUSH SERVICE      │
         │  (Servidor da Expo)     │
         │                         │
         │  - Recebe mensagem      │
         │  - Roteia para APNs/FCM │
         │  - Retorna ticket       │
         └──────────┬──────────────┘
                    │
         ┌──────────┴──────────┐
         ↓                     ↓
┌────────────────┐    ┌────────────────┐
│ APNs (Apple)   │    │ FCM (Google)   │
│                │    │                │
│ iOS Devices    │    │ Android        │
└────────┬───────┘    └────────┬───────┘
         │                     │
         └──────────┬──────────┘
                    ↓
         ┌─────────────────────┐
         │  USER'S DEVICE      │
         │                     │
         │  📱 DING! 🔔        │
         │  "Aula cancelada"   │
         └─────────────────────┘
```

---

## 4. Como Funciona (Fluxo Técnico)

### Etapa 1: Registro do Dispositivo

Quando o usuário instala o app e faz login pela primeira vez:

```typescript
// Mobile (Expo)
import * as Notifications from 'expo-notifications';

async function registerDevice() {
  // 1. Pedir permissão ao usuário
  const { status } = await Notifications.requestPermissionsAsync();

  if (status !== 'granted') {
    alert('Você não receberá notificações!');
    return;
  }

  // 2. Obter token único do dispositivo
  const token = await Notifications.getExpoPushTokenAsync();
  // token.data = "ExponentPushToken[xxxxxxxxxxxxxx]"

  // 3. Enviar token para o backend
  await api.post('/users/push-token', {
    expoPushToken: token.data
  });
}
```

**Backend salva o token:**
```typescript
// users.service.ts
async updatePushToken(userId: string, token: string) {
  await this.prisma.user.update({
    where: { id: userId },
    data: { expoPushToken: token }
  });
}
```

---

### Etapa 2: Envio da Notificação

Quando um evento acontece (ex: cancelamento):

```typescript
// Backend (NestJS)
import { Expo, ExpoPushMessage } from 'expo-server-sdk';

@Injectable()
export class PushNotificationsService {
  private expo = new Expo();

  async sendToUser(userId: string, notification: {
    title: string;
    body: string;
    data?: any;
  }) {
    // 1. Buscar token do usuário
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { expoPushToken: true }
    });

    if (!user?.expoPushToken) {
      console.log('Usuário não tem token de push');
      return;
    }

    // 2. Validar token
    if (!Expo.isExpoPushToken(user.expoPushToken)) {
      console.error('Token inválido:', user.expoPushToken);
      return;
    }

    // 3. Criar mensagem
    const message: ExpoPushMessage = {
      to: user.expoPushToken,
      sound: 'default',
      title: notification.title,
      body: notification.body,
      data: notification.data,
      priority: 'high',
      badge: 1, // Número no ícone do app
    };

    // 4. Enviar para Expo Push Service
    try {
      const ticket = await this.expo.sendPushNotificationsAsync([message]);
      console.log('Push enviado:', ticket);
    } catch (error) {
      console.error('Erro ao enviar push:', error);
    }
  }
}
```

---

### Etapa 3: Recebimento no Dispositivo

```typescript
// Mobile (Expo) - App.tsx ou _layout.tsx

import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';

// Configurar como notificações devem aparecer
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,  // Mostra banner
    shouldPlaySound: true,  // Toca som
    shouldSetBadge: true,   // Atualiza badge
  }),
});

export default function App() {
  useEffect(() => {
    // Listener: Notificação recebida (app aberto)
    const subscription1 = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Notificação recebida:', notification);
        // Atualizar UI em tempo real
      }
    );

    // Listener: Usuário clicou na notificação
    const subscription2 = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('Usuário clicou:', response);

        const data = response.notification.request.content.data;

        // Navegar para tela específica
        if (data.bookingId) {
          navigation.navigate('BookingDetails', { id: data.bookingId });
        }
      }
    );

    return () => {
      subscription1.remove();
      subscription2.remove();
    };
  }, []);

  return <YourApp />;
}
```

---

## 5. Implementação Backend (NestJS)

### 5.1 Instalação

```bash
cd backend
npm install expo-server-sdk
```

### 5.2 Estrutura de Arquivos

```
src/modules/push-notifications/
├── push-notifications.module.ts
├── push-notifications.service.ts
└── dto/
    └── send-push.dto.ts
```

### 5.3 Service Completo

```typescript
// push-notifications.service.ts
import { Injectable } from '@nestjs/common';
import { Expo, ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PushNotificationsService {
  private expo: Expo;

  constructor(private prisma: PrismaService) {
    this.expo = new Expo();
  }

  /**
   * Envia push para um usuário específico
   */
  async sendToUser(
    userId: string,
    notification: {
      title: string;
      body: string;
      data?: Record<string, any>;
    },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { expoPushToken: true, name: true },
    });

    if (!user?.expoPushToken) {
      console.log(`Usuário ${userId} não tem token de push`);
      return null;
    }

    return this.send([user.expoPushToken], notification);
  }

  /**
   * Envia push para múltiplos usuários
   */
  async sendToMultiple(
    userIds: string[],
    notification: {
      title: string;
      body: string;
      data?: Record<string, any>;
    },
  ) {
    const users = await this.prisma.user.findMany({
      where: {
        id: { in: userIds },
        expoPushToken: { not: null }
      },
      select: { expoPushToken: true },
    });

    const tokens = users
      .map(u => u.expoPushToken)
      .filter(Boolean) as string[];

    if (tokens.length === 0) {
      console.log('Nenhum usuário com token válido');
      return null;
    }

    return this.send(tokens, notification);
  }

  /**
   * Envia push para todos os usuários do estúdio
   */
  async sendToStudio(
    studioId: string,
    notification: {
      title: string;
      body: string;
      data?: Record<string, any>;
    },
    options?: {
      roles?: ('ADMIN' | 'INSTRUCTOR' | 'CLIENT')[];
    },
  ) {
    const whereClause: any = {
      studioId,
      expoPushToken: { not: null },
      isActive: true,
    };

    if (options?.roles) {
      whereClause.role = { in: options.roles };
    }

    const users = await this.prisma.user.findMany({
      where: whereClause,
      select: { expoPushToken: true },
    });

    const tokens = users
      .map(u => u.expoPushToken)
      .filter(Boolean) as string[];

    return this.send(tokens, notification);
  }

  /**
   * Método privado que faz o envio real
   */
  private async send(
    tokens: string[],
    notification: {
      title: string;
      body: string;
      data?: Record<string, any>;
    },
  ): Promise<ExpoPushTicket[]> {
    // Filtrar tokens inválidos
    const validTokens = tokens.filter(token =>
      Expo.isExpoPushToken(token)
    );

    if (validTokens.length === 0) {
      console.log('Nenhum token válido');
      return [];
    }

    // Criar mensagens
    const messages: ExpoPushMessage[] = validTokens.map(token => ({
      to: token,
      sound: 'default',
      title: notification.title,
      body: notification.body,
      data: notification.data || {},
      priority: 'high',
      channelId: 'default',
    }));

    // Expo recomenda enviar em chunks de 100
    const chunks = this.expo.chunkPushNotifications(messages);
    const tickets: ExpoPushTicket[] = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await this.expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('Erro ao enviar push:', error);
      }
    }

    // Verificar tickets com erro
    tickets.forEach((ticket, index) => {
      if (ticket.status === 'error') {
        console.error(`Erro no ticket ${index}:`, ticket.message);

        // Se token inválido, limpar do banco
        if (ticket.details?.error === 'DeviceNotRegistered') {
          this.removeInvalidToken(validTokens[index]);
        }
      }
    });

    return tickets;
  }

  /**
   * Remove token inválido do banco
   */
  private async removeInvalidToken(token: string) {
    try {
      await this.prisma.user.updateMany({
        where: { expoPushToken: token },
        data: { expoPushToken: null },
      });
      console.log(`Token inválido removido: ${token}`);
    } catch (error) {
      console.error('Erro ao remover token:', error);
    }
  }
}
```

### 5.4 Integração com Bookings

```typescript
// bookings.service.ts
import { PushNotificationsService } from '../push-notifications/push-notifications.service';

@Injectable()
export class BookingsService {
  constructor(
    private pushService: PushNotificationsService,
    // ... outros services
  ) {}

  async cancel(bookingId: string, userId: string) {
    // ... lógica de cancelamento

    // Notificar admins via push
    await this.pushService.sendToStudio(
      booking.studioId,
      {
        title: 'Aula Cancelada',
        body: `${student.name} cancelou aula de ${formattedDate}`,
        data: {
          type: 'BOOKING_CANCELLED',
          bookingId,
          date: booking.date,
        },
      },
      { roles: ['ADMIN'] } // Apenas admins
    );

    return booking;
  }
}
```

---

## 6. Implementação Mobile (Expo)

### 6.1 Instalação

```bash
cd mobile
npx expo install expo-notifications expo-device
```

### 6.2 Configuração no app.json

```json
{
  "expo": {
    "name": "Pilates App",
    "slug": "pilates-app",
    "notification": {
      "icon": "./assets/notification-icon.png",
      "color": "#3B82F6",
      "androidMode": "default",
      "androidCollapsedTitle": "Pilates App"
    },
    "ios": {
      "infoPlist": {
        "UIBackgroundModes": ["remote-notification"]
      }
    },
    "android": {
      "permissions": [
        "RECEIVE_BOOT_COMPLETED",
        "VIBRATE"
      ],
      "googleServicesFile": "./google-services.json"
    }
  }
}
```

### 6.3 Hook Customizado

```typescript
// hooks/usePushNotifications.ts
import { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { api } from '../services/api';

// Configurar handler global
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export function usePushNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string | undefined>();
  const notificationListener = useRef<any>();
  const responseListener = useRef<any>();

  useEffect(() => {
    registerForPushNotifications().then(token => setExpoPushToken(token));

    // Listener: Notificação recebida
    notificationListener.current = Notifications.addNotificationReceivedListener(
      notification => {
        console.log('📨 Notificação recebida:', notification);
      }
    );

    // Listener: Usuário clicou
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      response => {
        console.log('👆 Usuário clicou na notificação');
        handleNotificationClick(response);
      }
    );

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  return { expoPushToken };
}

async function registerForPushNotifications() {
  let token;

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      alert('Você não receberá notificações!');
      return;
    }

    token = (await Notifications.getExpoPushTokenAsync()).data;

    // Enviar token para o backend
    await api.post('/users/push-token', { expoPushToken: token });

  } else {
    alert('Push notifications não funcionam no simulador/emulator');
  }

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#3B82F6',
    });
  }

  return token;
}

function handleNotificationClick(response: Notifications.NotificationResponse) {
  const data = response.notification.request.content.data;

  // Navegar baseado no tipo
  switch (data.type) {
    case 'BOOKING_CANCELLED':
      // Navegar para agenda
      break;
    case 'SLOT_AVAILABLE':
      // Navegar para reposição
      break;
    default:
      // Navegar para notificações
  }
}
```

### 6.4 Uso no App

```typescript
// App.tsx ou _layout.tsx
import { usePushNotifications } from './hooks/usePushNotifications';

export default function App() {
  const { expoPushToken } = usePushNotifications();

  console.log('Expo Push Token:', expoPushToken);

  return <YourAppContent />;
}
```

---

## 7. Tipos de Notificações

### No Contexto do Pilates App:

| Tipo | Quando Enviar | Destinatário | Prioridade |
|------|---------------|--------------|------------|
| **Lembrete 24h** | 24h antes da aula | Aluno | Normal |
| **Lembrete 2h** | 2h antes da aula | Aluno | Alta |
| **Aula Cancelada** | Aluno cancelou | Admin | Alta |
| **Vaga Disponível** | Cancelamento | Todos clientes | Normal |
| **Créditos Expiram** | 3 dias antes | Aluno | Normal |
| **Comunicado** | Admin envia | Todos | Alta |
| **Instrutor Ausente** | Admin notifica | Alunos da aula | Alta |

---

## 8. Boas Práticas

### ✅ DO (Faça):

1. **Pedir permissão de forma educada**
   ```typescript
   // Explique POR QUE você precisa
   "Para você receber lembretes de aulas e avisos importantes"
   ```

2. **Enviar apenas notificações relevantes**
   - Não spamme o usuário
   - Máximo 2-3 notificações por dia

3. **Usar dados estruturados**
   ```typescript
   data: {
     type: 'BOOKING_CANCELLED',
     bookingId: '123',
     date: '2025-11-10',
     action: 'VIEW_SCHEDULE'
   }
   ```

4. **Tratar erros gracefully**
   ```typescript
   try {
     await sendPush(...)
   } catch (error) {
     console.error('Erro ao enviar push, mas app continua funcionando')
   }
   ```

5. **Remover tokens inválidos**
   - Token muda se usuário reinstalar app
   - Limpar tokens com erro "DeviceNotRegistered"

### ❌ DON'T (Não faça):

1. ❌ Enviar notificações sem permissão do usuário
2. ❌ Enviar informações sensíveis (senha, CPF, etc)
3. ❌ Spammar com muitas notificações
4. ❌ Enviar notificações genéricas ("Olá!")
5. ❌ Bloquear app se usuário negar permissão

---

## 9. Limitações e Considerações

### 🔢 Limites do Expo Push Service

| Plano | Limite Diário | Preço |
|-------|---------------|-------|
| **Free** | ~100 notificações/dia | Grátis |
| **Pro** | Ilimitado | $29/mês |
| **Enterprise** | Ilimitado + SLA | Customizado |

### ⚠️ Considerações Importantes

1. **Não é 100% confiável**
   - Notificação pode não chegar (rede, bateria fraca)
   - Nunca use push para coisas críticas (ex: confirmação de pagamento)

2. **Latência**
   - Pode levar 1-5 segundos (ou mais)
   - Para tempo real, use WebSocket

3. **Tamanho da mensagem**
   - Máximo ~4KB
   - Evite enviar muitos dados no `data`

4. **Bateria**
   - Push consome menos que WebSocket
   - Mas ainda consome (especialmente muitas notificações)

5. **Permissões**
   - ~60% dos usuários aceitam notificações
   - Sempre tenha fallback (email, in-app notifications)

---

## 🎯 Resumo Final

### Push Notifications são essenciais para:
- ✅ Engajar usuários quando app está fechado
- ✅ Lembretes e alertas importantes
- ✅ Re-engagement (usuário voltar ao app)

### Mas não substitui:
- ❌ WebSocket para tempo real (app aberto)
- ❌ Email para comunicação formal
- ❌ SMS para coisas críticas

### Próximos Passos para Implementar:

1. **Semana 1:** Backend (PushNotificationsService)
2. **Semana 2:** Mobile (usePushNotifications hook)
3. **Semana 3:** Integrar com eventos (cancelamento, lembretes)
4. **Semana 4:** Testar em dispositivos reais
5. **Semana 5:** Deploy e monitoramento

---

**Estimativa de Implementação:** 2-3 dias
**Complexidade:** Média
**Prioridade:** Alta (pós-MVP completo)

---

**Última atualização:** 03/11/2025
**Autor:** Claude Code
