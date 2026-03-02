import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { ReferralCard } from '../components/ReferralCard';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { BookOpen, ArrowLeft, User, Mail, Calendar, Loader2 } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ProfilePage = () => {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(user?.name || '');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error('O nome não pode estar vazio');
      return;
    }

    setLoading(true);
    try {
      await axios.put(`${API}/auth/profile`, { name: name.trim() });
      await refreshUser();
      toast.success('Perfil atualizado com sucesso!');
    } catch (error) {
      const message = error.response?.data?.detail || 'Erro ao atualizar perfil';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30">
      
      {/* Header */}
      <header className="py-6 px-6 border-b border-stone-200 bg-white/60 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Link 
            to="/app" 
            className="flex items-center gap-2 text-stone-600 hover:text-stone-800 transition-colors"
            data-testid="back-btn"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Voltar</span>
          </Link>
          
          <Link 
            to="/" 
            className="flex items-center gap-2"
            data-testid="profile-logo"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-white" strokeWidth={1.5} />
            </div>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-6 py-12">
        
        {/* Profile Header */}
        <div className="text-center mb-10">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center mx-auto mb-4">
            <User className="h-12 w-12 text-blue-600" strokeWidth={1.5} />
          </div>
          <h1 className="text-3xl font-bold text-stone-800 mb-2">
            Meu Perfil
          </h1>
          <p className="text-stone-500">
            Gerencie suas informações pessoais
          </p>
        </div>

        {/* Profile Card */}
        <Card className="border-stone-100 shadow-sm mb-8">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              Informações Pessoais
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-base">Nome completo</Label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 text-lg"
                  disabled={loading}
                  data-testid="profile-name-input"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-base flex items-center gap-2">
                  <Mail className="h-4 w-4 text-stone-400" />
                  Email
                </Label>
                <Input
                  type="email"
                  value={user?.email || ''}
                  className="h-12 text-lg bg-stone-50"
                  disabled
                  data-testid="profile-email-input"
                />
                <p className="text-xs text-stone-400">
                  O email não pode ser alterado
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-base flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-stone-400" />
                  Membro desde
                </Label>
                <Input
                  type="text"
                  value={formatDate(user?.created_at)}
                  className="h-12 text-lg bg-stone-50"
                  disabled
                />
              </div>

              <Button
                type="submit"
                className="w-full h-14 text-lg rounded-2xl bg-amber-700 hover:bg-amber-800"
                disabled={loading}
                data-testid="save-profile-btn"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  'Salvar Alterações'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Stats Card */}
        <Card className="border-stone-100 shadow-sm mb-8">
          <CardHeader>
            <CardTitle className="text-xl">Seus Números</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-emerald-50 text-center">
                <p className="text-3xl font-bold text-emerald-700">
                  {user?.purchased_studies?.length || 0}
                </p>
                <p className="text-sm text-emerald-600">Estudos adquiridos</p>
              </div>
              <div className="p-4 rounded-2xl bg-blue-50 text-center">
                <p className="text-3xl font-bold text-blue-700">
                  {user?.is_admin ? 'Admin' : 'Aluno'}
                </p>
                <p className="text-sm text-blue-600">Tipo de conta</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral Card - Meu Link de Indicação */}
        <div className="mb-8">
          <ReferralCard variant="full" />
        </div>

        {/* Logout Button */}
        <Button
          onClick={handleLogout}
          variant="outline"
          className="w-full h-14 text-lg rounded-2xl border-2 border-red-200 hover:border-red-400 hover:bg-red-50 text-red-600"
          data-testid="profile-logout-btn"
        >
          Sair da Conta
        </Button>

      </main>

      <WhatsAppButton />
    </div>
  );
};

export default ProfilePage;
