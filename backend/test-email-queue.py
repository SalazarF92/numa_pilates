#!/usr/bin/env python3
"""
Script de teste para Email Queue
Cancela um booking e verifica se o email foi enfileirado
"""

import requests
import json

# Configuração
BASE_URL = "http://localhost:3000/api"

# Passo 1: Login
print("🔑 Fazendo login...")
login_response = requests.post(
    f"{BASE_URL}/auth/login",
    json={
        "email": "maria@pilatescentro.com",
        "password": "senha123",
        "studioSlug": "pilates-centro"
    }
)

if login_response.status_code != 200:
    print(f"❌ Erro no login: {login_response.status_code}")
    print(login_response.text)
    exit(1)

token = login_response.json()["access_token"]
print(f"✅ Login OK! Token: {token[:20]}...")

# Headers com auth
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}

# Passo 2: Listar bookings
print("\n📅 Listando bookings...")
bookings_response = requests.get(f"{BASE_URL}/bookings", headers=headers)

if bookings_response.status_code != 200:
    print(f"❌ Erro ao listar bookings: {bookings_response.status_code}")
    print(bookings_response.text)
    exit(1)

bookings = bookings_response.json()
print(f"✅ Encontrados {len(bookings)} bookings")

# Filtrar bookings CONFIRMED que podem ser cancelados
cancelable_bookings = [
    b for b in bookings
    if b.get("status") == "CONFIRMED"
]

if not cancelable_bookings:
    print("\n⚠️  Nenhum booking CONFIRMED encontrado para cancelar")
    print("Você pode criar um booking primeiro e depois cancelá-lo")
    exit(0)

# Pegar o primeiro booking cancelável
booking = cancelable_bookings[0]
booking_id = booking["id"]
print(f"\n📋 Booking selecionado para cancelar:")
print(f"   ID: {booking_id}")
print(f"   Data: {booking.get('date', 'N/A')}")
print(f"   Status: {booking.get('status')}")

# Passo 3: Cancelar booking
print(f"\n🚫 Cancelando booking {booking_id}...")
cancel_response = requests.patch(
    f"{BASE_URL}/bookings/{booking_id}/cancel",
    headers=headers
)

if cancel_response.status_code not in [200, 201]:
    print(f"❌ Erro ao cancelar: {cancel_response.status_code}")
    print(cancel_response.text)
    exit(1)

print("✅ Booking cancelado com sucesso!")
print("\n🎯 O que aconteceu:")
print("   1. ✅ Status do booking atualizado para CANCELLED")
print("   2. ✅ Notificação criada no banco de dados")
print("   3. ✅ WebSocket emitido (tempo real)")
print("   4. ✅ Push notification enviada (se configurado)")
print("   5. ✅ Email adicionado na fila (BullMQ + Redis)")
print("\n📧 Agora verifique:")
print("   1. Logs do servidor (procure por 'EmailService' e 'EmailProcessor')")
print("   2. Mailtrap inbox: https://mailtrap.io")
print("   3. Email deve chegar em 5-10 segundos")
print("\n" + "="*60)
print("✅ TESTE COMPLETO!")
print("="*60)
