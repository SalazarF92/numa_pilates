/**
 * Script de teste para Socket.io (Notificações)
 *
 * Como usar:
 * 1. npm install socket.io-client (se ainda não instalou)
 * 2. node test-socket.js
 */

const io = require('socket.io-client');

// Configuração
const SOCKET_URL = 'http://localhost:3000/notifications';

// Dados do usuário de teste (ajuste conforme seu seed/dados)
const TEST_USER = {
  userId: 'f3bda9de-51af-45ce-97e6-e855a1718ee1', // UUID do João (exemplo)
  studioId: '103a2a5c-4c9d-4ab8-a8bc-269b58c43b76', // UUID do studio
  role: 'CLIENT' // ADMIN, INSTRUCTOR ou CLIENT
};

console.log('🔌 Conectando ao WebSocket...');
console.log(`URL: ${SOCKET_URL}`);
console.log('Usuário de teste:', TEST_USER);
console.log('---');

// Conectar ao socket
const socket = io(SOCKET_URL, {
  transports: ['websocket'],
  reconnection: true,
  reconnectionDelay: 1000,
});

// Eventos de conexão
socket.on('connect', () => {
  console.log('✅ Conectado ao socket!');
  console.log('Socket ID:', socket.id);
  console.log('---');

  // Entrar nas rooms
  console.log('📨 Enviando evento "join"...');
  socket.emit('join', TEST_USER);
});

socket.on('disconnect', () => {
  console.log('❌ Desconectado do socket');
});

socket.on('connect_error', (error) => {
  console.error('❌ Erro de conexão:', error.message);
});

// Evento de sucesso ao entrar
socket.on('joined', (data) => {
  console.log('✅ Entrou nas rooms com sucesso!');
  console.log('Dados recebidos:', JSON.stringify(data, null, 2));
  console.log('---');
  console.log('🔔 Aguardando notificações...');
  console.log('---');
});

// Eventos de notificações (Server → Client)
socket.on('booking:cancelled', (data) => {
  console.log('🚫 NOTIFICAÇÃO: Aula cancelada');
  console.log(JSON.stringify(data, null, 2));
  console.log('---');
});

socket.on('booking:created', (data) => {
  console.log('🆕 NOTIFICAÇÃO: Nova reposição agendada');
  console.log(JSON.stringify(data, null, 2));
  console.log('---');
});

socket.on('slot:available', (data) => {
  console.log('✨ NOTIFICAÇÃO: Vaga disponível');
  console.log(JSON.stringify(data, null, 2));
  console.log('---');
});

socket.on('announcement', (data) => {
  console.log('📢 NOTIFICAÇÃO: Comunicado');
  console.log(JSON.stringify(data, null, 2));
  console.log('---');
});

socket.on('error', (error) => {
  console.error('❌ Erro do servidor:', error.message);
});

// Comandos interativos
console.log('\n📝 Comandos disponíveis:');
console.log('- Digite "mark <id>" para marcar notificação como lida');
console.log('- Digite "markall" para marcar todas como lidas');
console.log('- Digite "quit" para sair\n');

// Listener de input do terminal
process.stdin.setEncoding('utf8');
process.stdin.on('data', (data) => {
  const input = data.trim();

  if (input === 'quit') {
    console.log('👋 Encerrando...');
    socket.disconnect();
    process.exit(0);
  } else if (input === 'markall') {
    console.log('📨 Marcando todas como lidas...');
    socket.emit('mark_all_read', { userId: TEST_USER.userId, studioId: TEST_USER.studioId });
  } else if (input.startsWith('mark ')) {
    const notificationId = input.replace('mark ', '');
    console.log(`📨 Marcando notificação ${notificationId} como lida...`);
    socket.emit('mark_read', { notificationId, userId: TEST_USER.userId });
  }
});

// Manter processo vivo
process.stdin.resume();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Encerrando...');
  socket.disconnect();
  process.exit(0);
});
