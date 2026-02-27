# Plataforma de Estudo Bíblico Interativo - PRD

## Problem Statement
Plataforma de estudo bíblico interativo com estudos gratuitos e pagos, sistema de pagamento PIX manual, anotações pessoais, download e WhatsApp.

## User Personas
- Cristãos brasileiros de 18 a 70+ anos
- Diversos níveis de familiaridade com tecnologia
- Interesse em aprofundar conhecimento bíblico

## Core Requirements (Static)
- ✅ Estudo 1 gratuito
- ✅ Campo "Estudo gratuito" no admin
- ✅ Etiqueta "GRATUITO" no card da biblioteca
- ✅ Áudio opcional por estudo
- ✅ Compra individual por estudo
- ✅ PIX com QR + copia e cola
- ✅ Upload comprovante
- ✅ Liberação manual
- ✅ Anotações
- ✅ Download
- ✅ WhatsApp
- ✅ UX intuitiva (18 a 70+)

## What's Been Implemented (Jan 2026)
- Backend FastAPI completo com autenticação JWT
- Sistema de pagamento PIX manual com upload de comprovante
- CRUD de estudos com campo is_free
- Sistema de anotações por estudo
- Download de estudos em TXT
- Botão WhatsApp em todas as páginas
- Painel administrativo completo
- Design clean, elegante e acessível
- Fonte grande e legível
- Controle de tamanho de fonte no leitor

## Prioritized Backlog
### P0 (Concluído)
- Autenticação usuário
- CRUD estudos
- Pagamento PIX
- Anotações
- Admin panel

### P1 (Próximo)
- Integração PIX real (API bancária)
- Player de áudio com upload
- Notificações por email

### P2 (Futuro)
- App mobile
- Grupos de estudo
- Comentários comunitários

## Admin Access
- Email: admin@estudobiblico.com
- Senha: admin123
