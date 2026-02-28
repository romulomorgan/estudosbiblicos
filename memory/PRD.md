# Portal de Estudo Bíblico Interativo - PRD

## Visão Geral
Plataforma de estudos bíblicos onde um administrador pode gerenciar conteúdo. Sistema de pagamento manual via PIX com aprovação do admin.

## Requisitos Funcionais - Todos Implementados ✅

### Core Platform
- [x] Plataforma de estudos com gerenciamento admin
- [x] Estudos gratuitos e pagos
- [x] Sistema de pagamento PIX manual
- [x] UX intuitiva para ampla faixa etária

### Sistema de Pagamento
- [x] Admin configura dados do PIX
- [x] Usuário faz upload do comprovante
- [x] Admin aprova manualmente o acesso

### Funcionalidades de Estudo
- [x] Usuários podem fazer anotações (painel flutuante)
- [x] Conteúdo e notas podem ser baixados/exportados
- [x] Áudio opcional anexado aos estudos
- [x] Preview de conteúdo para estudos bloqueados

### Sistema de Cupons
- [x] Sistema completo de cupons de desconto
- [x] Tipos: fixo ou percentual
- [x] Limites de uso e validade

### UI/UX Otimizada
- [x] Tipografia grande e legível
- [x] Botões grandes e acessíveis
- [x] Espaçamento confortável
- [x] Alto contraste
- [x] Mensagens claras
- [x] Navegação simples
- [x] Zero poluição visual
- [x] Design elegante, moderno e leve
- [x] Mobile-first responsivo

## Arquitetura Técnica

### Stack
- Frontend: React + Tailwind CSS + Shadcn/UI
- Backend: FastAPI (Python)
- Database: MongoDB
- Auth: JWT via Bearer Token

### Estrutura de Arquivos
```
/app/
├── backend/
│   ├── .env
│   ├── requirements.txt
│   ├── server.py
│   └── tests/test_complete_flow.py
└── frontend/
    ├── .env
    ├── package.json
    └── src/
        ├── pages/
        │   ├── HomePage.js
        │   ├── LoginPage.js
        │   ├── RegisterPage.js
        │   ├── AppPage.js
        │   ├── LibraryPage.js
        │   ├── StudyReaderPage.js
        │   ├── BuyPage.js
        │   ├── PurchasePage.js
        │   ├── ProfilePage.js
        │   └── AdminPage.js
        └── components/ui/
```

### API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- Studies: `/api/studies`, `/api/studies/{id}`, `/api/studies/{id}/access`
- Payments: `/api/payments`, `/api/payments/{id}/approve`
- Coupons: `/api/coupons`, `/api/coupons/{code}/apply`
- Notes: `/api/notes`, `/api/notes/study/{id}`
- Settings: `/api/settings/pix`, `/api/settings/whatsapp`

### DB Schema
- users: {id, name, email, password, whatsapp, is_admin, purchased_studies, created_at}
- studies: {id, title, subtitle, slug, content, preview_text, price, is_free, is_published, cover_image, audio_url}
- payments: {id, user_id, study_id, status, proof_url, amount_paid, discount_amount, coupon_id}
- notes: {id, user_id, study_id, content, created_at}
- coupons: {id, code, discount_type, value, max_uses, is_active, expires_at}
- settings: {id, key, value}

## Estudos Criados
1. **COMPORTAMENTO CRISTÃO BASEADO NA DOUTRINA EVANGÉLICA** - GRATUITO
2. **Introdução ao Estudo Bíblico** - GRATUITO
3. **Os Salmos: Poesia e Adoração** - R$ 9,90
4. **O Sermão do Monte** - R$ 39,90

## Testes - 100% Passando ✅

### Backend Tests (23/23)
- TestUserRegistration (2 tests)
- TestLibrary (4 tests)
- TestFreeStudyAccess (2 tests)
- TestNotes (3 tests)
- TestPaidStudyAccess (2 tests)
- TestPaymentFlow (4 tests)
- TestAdminApproval (4 tests)
- TestAdminStudiesManagement (2 tests)

### Frontend Tests (14/14)
- Homepage loads correctly
- Registration form validation
- Registration redirects to /app
- Library displays badges GRATUITO
- Library shows price badges
- Free study opens with full content
- Notes tab visible for logged-in users
- Note creation and save
- Paid study shows blocked content
- Buy button redirects to payment page
- Payment page shows PIX info
- Admin page accessible with tabs
- Admin payments tab shows pending
- Admin can approve payments

## Fluxo Completo Testado ✅
Cadastro → Biblioteca → Estudo gratuito → Anotações →
Estudo pago → Comprar → Enviar comprovante → Admin liberar → Acesso completo

## Credenciais de Teste
- Admin: emgec.contato@gmail.com / admin123
- Usuário: maria@teste.com / senha123

## Histórico

### 2026-02-28
- [x] Otimização completa UI/UX (tipografia, botões, espaçamento, contraste)
- [x] Testes E2E completos - 100% passando
- [x] Verificação fluxo completo de cadastro até liberação

### 2026-02-27
- [x] Criado estudo gratuito "COMPORTAMENTO CRISTÃO"
- [x] Corrigido bug endpoint /api/studies/{id}/access para aceitar slug
- [x] Adicionado campo preview_text no formulário admin
- [x] Removido PaymentPage.js (substituído por BuyPage/PurchasePage)

## Backlog Futuro
- [ ] P1: Refatorar server.py em módulos
- [ ] P2: Relatórios de vendas no admin
- [ ] P2: Dashboard analytics
