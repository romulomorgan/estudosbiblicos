import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { ReferralCard } from '../components/ReferralCard';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { 
  BookOpen, 
  Library, 
  User, 
  LogOut, 
  Sparkles, 
  Lightbulb, 
  Send, 
  Loader2,
  CheckCircle,
  BookHeart
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AppPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  // Suggestion state
  const [suggestion, setSuggestion] = useState('');
  const [sendingSuggestion, setSendingSuggestion] = useState(false);
  const [suggestionSent, setSuggestionSent] = useState(false);
  const maxChars = 500;

  // Devotional state
  const [devotional, setDevotional] = useState(null);

  useEffect(() => {
    fetchDevotional();
  }, []);

  const fetchDevotional = async () => {
    try {
      const response = await axios.get(`${API}/devotional`);
      if (response.data.is_active) {
        setDevotional(response.data);
      }
    } catch (error) {
      console.error('Error fetching devotional:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSendSuggestion = async () => {
    if (suggestion.trim().length < 10) {
      toast.error('A sugestão deve ter pelo menos 10 caracteres');
      return;
    }

    setSendingSuggestion(true);
    try {
      await axios.post(`${API}/suggestions`, {
        content: suggestion.trim()
      });
      toast.success('Sugestão enviada com sucesso! Obrigado!');
      setSuggestion('');
      setSuggestionSent(true);
      
      // Reset after 5 seconds
      setTimeout(() => setSuggestionSent(false), 5000);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar sugestão');
    } finally {
      setSendingSuggestion(false);
    }
  };

  const menuItems = [
    {
      icon: Library,
      title: 'Biblioteca',
      description: 'Explore todos os estudos disponíveis',
      href: '/biblioteca',
      color: 'bg-amber-100 text-amber-700'
    },
    {
      icon: BookOpen,
      title: 'Meus Estudos',
      description: 'Acesse os estudos que você adquiriu',
      href: '/meus-estudos',
      color: 'bg-emerald-100 text-emerald-700'
    },
    {
      icon: User,
      title: 'Perfil',
      description: 'Gerencie suas informações',
      href: '/perfil',
      color: 'bg-blue-100 text-blue-700'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30">
      
      {/* Header */}
      <header className="py-6 px-6 border-b border-stone-200 bg-white/60 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link 
            to="/" 
            className="flex items-center gap-3"
            data-testid="app-logo"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-white" strokeWidth={1.5} />
            </div>
            <span className="font-bold text-lg text-stone-800 hidden sm:block">
              Portal de Estudo Bíblico
            </span>
          </Link>
          
          <div className="flex items-center gap-4">
            <span className="text-stone-600 text-sm hidden sm:block">
              Olá, <strong className="text-stone-800">{user?.name?.split(' ')[0]}</strong>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12">
        
        {/* Welcome Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-700 rounded-full text-sm font-medium mb-4">
            <Sparkles className="h-4 w-4" />
            Bem-vindo de volta!
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-stone-800 mb-3">
            Olá, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-lg text-stone-500">
            O que você gostaria de fazer hoje?
          </p>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {menuItems.map((item, index) => (
            <Link 
              key={index}
              to={item.href}
              className="group"
              data-testid={`menu-${item.title.toLowerCase().replace(' ', '-')}`}
            >
              <div className="h-full p-8 rounded-3xl bg-white border border-stone-100 shadow-sm hover:shadow-lg hover:border-amber-200 transition-all duration-300 flex flex-col items-center text-center">
                <div className={`w-20 h-20 rounded-2xl ${item.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <item.icon className="h-10 w-10" strokeWidth={1.5} />
                </div>
                <h2 className="text-xl font-bold text-stone-800 mb-2">
                  {item.title}
                </h2>
                <p className="text-stone-500">
                  {item.description}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {/* Referral Card - Indique e Ganhe */}
        <div className="mb-12">
          <ReferralCard variant="full" />
        </div>

        {/* Devotional Card */}
        {devotional && devotional.is_active && (
          <Card className="mb-12 border-rose-200 bg-gradient-to-br from-rose-50 to-amber-50">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-3 text-rose-800">
                <div className="w-10 h-10 rounded-xl bg-rose-200 flex items-center justify-center">
                  <BookHeart className="h-5 w-5 text-rose-700" />
                </div>
                Devocional do Dia
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {devotional.title && (
                <h3 className="text-xl font-bold text-stone-800">
                  {devotional.title}
                </h3>
              )}

              {devotional.bible_verse && (
                <blockquote className="italic text-stone-600 border-l-4 border-rose-300 pl-4 leading-relaxed">
                  "{devotional.bible_verse}"
                  {devotional.bible_reference && (
                    <span className="block text-sm font-semibold text-rose-600 mt-2 not-italic">
                      — {devotional.bible_reference}
                    </span>
                  )}
                </blockquote>
              )}

              {devotional.content && (
                <p className="text-stone-700 leading-relaxed whitespace-pre-wrap">
                  {devotional.content}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Suggestion Box */}
        <Card className="mb-12 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-3 text-amber-800">
              <div className="w-10 h-10 rounded-xl bg-amber-200 flex items-center justify-center">
                <Lightbulb className="h-5 w-5 text-amber-700" />
              </div>
              Sugira um Tema de Estudo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-stone-600">
              Tem uma sugestão de tema para um novo estudo bíblico? 
              Compartilhe conosco! Sua opinião é muito importante para nós.
            </p>
            
            {suggestionSent ? (
              <div className="flex items-center gap-3 p-4 bg-emerald-100 text-emerald-700 rounded-xl">
                <CheckCircle className="h-6 w-6" />
                <div>
                  <p className="font-semibold">Sugestão enviada!</p>
                  <p className="text-sm">Obrigado por contribuir. Analisaremos sua sugestão.</p>
                </div>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Textarea
                    value={suggestion}
                    onChange={(e) => {
                      if (e.target.value.length <= maxChars) {
                        setSuggestion(e.target.value);
                      }
                    }}
                    placeholder="Ex: Gostaria de um estudo sobre os Provérbios de Salomão..."
                    className="min-h-24 bg-white border-amber-200 focus:border-amber-400 resize-none"
                    data-testid="suggestion-input"
                  />
                  <div className="absolute bottom-2 right-2 text-xs text-stone-400">
                    {suggestion.length}/{maxChars}
                  </div>
                </div>
                
                <Button
                  onClick={handleSendSuggestion}
                  disabled={sendingSuggestion || suggestion.trim().length < 10}
                  className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 rounded-xl h-12 px-6"
                  data-testid="send-suggestion-btn"
                >
                  {sendingSuggestion ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Enviar Sugestão
                    </>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Logout Button */}
        <div className="flex justify-center">
          <Button
            onClick={handleLogout}
            variant="outline"
            size="lg"
            className="rounded-2xl px-10 h-16 text-lg font-semibold border-2 border-red-200 hover:border-red-400 hover:bg-red-50 text-red-600 transition-all duration-300"
            data-testid="logout-btn"
          >
            <LogOut className="h-5 w-5 mr-3" strokeWidth={2} />
            Sair
          </Button>
        </div>

      </main>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-stone-200 bg-white/40 mt-auto">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-stone-500 text-sm">
            © 2024 Portal de Estudo Bíblico Interativo
          </p>
        </div>
      </footer>

      <WhatsAppButton />
    </div>
  );
};

export default AppPage;
