import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { BookOpen, Eye, EyeOff, Loader2 } from 'lucide-react';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!name || !email || !password || !confirmPassword) {
      toast.error('Preencha todos os campos');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }

    if (password.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    setLoading(true);
    try {
      // Check if there's a referrer ID from invitation link
      const referrerId = localStorage.getItem('referrerId');
      await register(email, password, name, referrerId);
      toast.success('Conta criada com sucesso!');
      
      // Check if there's a redirect URL (from invite page)
      const redirectUrl = localStorage.getItem('redirectAfterRegister');
      if (redirectUrl) {
        localStorage.removeItem('redirectAfterRegister');
        navigate(redirectUrl);
      } else {
        navigate('/app');
      }
    } catch (error) {
      const message = error.response?.data?.detail || 'Erro ao criar conta';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30 flex flex-col">
      {/* Header */}
      <header className="py-6 px-6">
        <Link 
          to="/" 
          className="flex items-center gap-3 w-fit"
          data-testid="register-logo"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-white" strokeWidth={1.5} />
          </div>
          <span className="font-bold text-lg text-stone-800">Portal de Estudo Bíblico</span>
        </Link>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <Card className="w-full max-w-md border-stone-100 shadow-lg rounded-3xl">
          <CardHeader className="text-center pb-2 pt-8">
            <CardTitle className="text-3xl font-bold text-stone-800">Criar Conta</CardTitle>
            <CardDescription className="text-lg text-stone-500 mt-2">
              Cadastre-se para começar a estudar
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-base font-medium text-stone-700">Nome completo</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-14 text-lg rounded-2xl border-stone-200 focus:border-amber-500"
                  data-testid="register-name-input"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-base font-medium text-stone-700">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-14 text-lg rounded-2xl border-stone-200 focus:border-amber-500"
                  data-testid="register-email-input"
                  disabled={loading}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-base font-medium text-stone-700">Senha</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-14 text-lg rounded-2xl border-stone-200 focus:border-amber-500 pr-12"
                    data-testid="register-password-input"
                    disabled={loading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-stone-400" />
                    ) : (
                      <Eye className="h-5 w-5 text-stone-400" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-base font-medium text-stone-700">Confirmar senha</Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Repita a senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-14 text-lg rounded-2xl border-stone-200 focus:border-amber-500"
                  data-testid="register-confirm-password-input"
                  disabled={loading}
                />
              </div>

              <Button
                type="submit"
                className="w-full h-14 text-lg font-semibold rounded-2xl bg-amber-700 hover:bg-amber-800 shadow-lg shadow-amber-200 mt-4"
                disabled={loading}
                data-testid="register-submit-btn"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  'Criar Conta'
                )}
              </Button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-stone-500">
                Já tem uma conta?{' '}
                <Link 
                  to="/login" 
                  className="text-amber-700 font-semibold hover:underline"
                  data-testid="register-login-link"
                >
                  Entrar
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default RegisterPage;
