# Portal de Estudo Bíblico Interativo - PRD

## Visão Geral
Plataforma de estudos bíblicos onde um administrador pode gerenciar conteúdo. Um estudo deve ser gratuito. Sistema de pagamento manual via PIX.

## Requisitos Funcionais

### Core Platform
- [x] Plataforma de estudos com gerenciamento admin
- [x] Um estudo gratuito obrigatório
- [x] Sistema de pagamento PIX manual
- [x] UX intuitiva para ampla faixa etária

### Sistema de Pagamento
- [x] Admin configura dados do PIX
- [x] Usuário faz upload do comprovante
- [x] Admin aprova manualmente o acesso
- [x] Admins também precisam comprar estudos pagos

### Funcionalidades de Estudo
- [x] Usuários podem fazer anotações
- [x] Conteúdo e notas podem ser baixados/exportados
- [x] Áudio opcional anexado aos estudos
- [x] Preview de conteúdo para estudos bloqueados

### Sistema de Cupons
- [x] Sistema completo de cupons de desconto
- [x] Tipos: fixo ou percentual
- [x] Limites de uso e validade

### Homepage e Auth
- [x] Homepage pública com design limpo
- [x] Sistema de autenticação (/login, /cadastro)
- [x] Dashboard de usuário logado (/app)
- [x] Perfil do usuário

### UI Redesenhada
- [x] Biblioteca (/biblioteca) com cards grandes
- [x] Leitor de estudo (/estudo/:slug)
- [x] Página de compra simplificada (/comprar/:slug)
- [x] Painel flutuante de notas

### Admin
- [x] Login via variáveis de ambiente
- [x] Gerenciamento de estudos (gratuito, áudio, preview)
- [x] Aprovação de pagamentos com UI melhorada
- [x] Configurações de PIX e WhatsApp
- [x] Gerenciamento de cupons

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
│   ├── .env (ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URL, DB_NAME)
│   ├── requirements.txt
│   └── server.py
└── frontend/
    ├── .env (REACT_APP_BACKEND_URL)
    ├── package.json
    └── src/
        ├── pages/ (HomePage, LoginPage, RegisterPage, AppPage, 
        │          LibraryPage, StudyReaderPage, PurchasePage, 
        │          ProfilePage, AdminPage)
        └── components/ui/ (Shadcn components)
```

### API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- Studies: `/api/studies`, `/api/studies/{id}`, `/api/studies/{id}/access`
- Payments: `/api/payments`, `/api/payments/{id}/approve`
- Coupons: `/api/coupons`, `/api/coupons/{code}/apply`
- Notes: `/api/notes`, `/api/notes/study/{id}`
- Settings: `/api/settings/pix`, `/api/settings/whatsapp`

### DB Schema
- users: {id, name, email, password, whatsapp, is_admin, created_at}
- studies: {id, title, subtitle, slug, content, preview_text, price, is_free, is_published, cover_image, audio_url}
- payments: {id, user_id, study_id, status, proof_url, amount_paid, discount_amount, coupon_id}
- notes: {id, user_id, study_id, content, created_at}
- coupons: {id, code, discount_type, value, max_uses, is_active, expires_at}
- settings: {id, key, value}

## Histórico de Implementação

### 2026-02-27
- [x] Criado estudo gratuito "COMPORTAMENTO CRISTÃO BASEADO NA DOUTRINA EVANGÉLICA"
- [x] Corrigido bug no endpoint /api/studies/{id}/access para aceitar slug
- [x] Adicionado campo preview_text no formulário admin
- [x] Removido arquivo antigo PaymentPage.js

### Anteriormente
- [x] Sistema completo de cupons
- [x] Homepage pública e fluxo de auth
- [x] Biblioteca e leitor redesenhados
- [x] Painel flutuante de notas
- [x] Página de compra simplificada
- [x] Admin via ENV, aprovação de pagamentos melhorada

## Próximas Tarefas (Backlog)

### P1 - Refatoração
- [ ] Dividir server.py em módulos (routes/, models/, services/)

### P2 - Melhorias
- [ ] Adicionar mais estudos de conteúdo
- [ ] Melhorar SEO da homepage
- [ ] Adicionar relatórios de vendas no admin

## Credenciais de Teste
- Admin: Configurado via ADMIN_EMAIL/ADMIN_PASSWORD no backend/.env
- Usuário: maria@teste.com / senha123
