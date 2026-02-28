import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import { Badge } from '../components/ui/badge';
import { 
  Search, 
  BookOpen, 
  Lock, 
  CheckCircle, 
  Clock,
  ArrowLeft,
  Sparkles
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const LibraryPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [studies, setStudies] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchStudies();
    if (user) {
      fetchPayments();
    }
  }, [user]);

  const fetchStudies = async () => {
    try {
      const response = await axios.get(`${API}/studies`);
      // Filter only published studies
      const publishedStudies = response.data.filter(s => s.is_published !== false);
      setStudies(publishedStudies);
    } catch (error) {
      console.error('Error fetching studies:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = async () => {
    try {
      const response = await axios.get(`${API}/payments`);
      setPayments(response.data);
    } catch (error) {
      console.error('Error fetching payments:', error);
    }
  };

  const filteredStudies = studies.filter(study =>
    study.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    study.subtitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    study.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Check if user has access to a study
  const getStudyStatus = (study) => {
    // Free studies are always accessible
    if (study.is_free) {
      return 'LIBERADO';
    }
    
    // Not logged in = blocked
    if (!user) {
      return 'BLOQUEADO';
    }
    
    // Check if user purchased the study
    if (user.purchased_studies?.includes(study.id)) {
      return 'LIBERADO';
    }
    
    // Check for pending payment
    const pendingPayment = payments.find(p => 
      p.study_id === study.id && 
      ['PENDENTE', 'AGUARDANDO_LIBERACAO', 'pending'].includes(p.status)
    );
    
    if (pendingPayment) {
      return pendingPayment.status === 'AGUARDANDO_LIBERACAO' ? 'EM_ANALISE' : 'PENDENTE';
    }
    
    return 'BLOQUEADO';
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const handleStudyClick = (study) => {
    const status = getStudyStatus(study);
    
    if (status === 'LIBERADO') {
      navigate(`/estudo/${study.id}`);
    } else if (!user) {
      navigate('/login');
    } else {
      navigate(`/comprar/${study.id}`);
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'LIBERADO':
        return (
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-sm px-3 py-1">
            <CheckCircle className="h-4 w-4 mr-1" />
            LIBERADO
          </Badge>
        );
      case 'EM_ANALISE':
        return (
          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 text-sm px-3 py-1">
            <Clock className="h-4 w-4 mr-1" />
            EM ANÁLISE
          </Badge>
        );
      case 'PENDENTE':
        return (
          <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 text-sm px-3 py-1">
            <Clock className="h-4 w-4 mr-1" />
            PENDENTE
          </Badge>
        );
      default:
        return (
          <Badge className="bg-stone-100 text-stone-600 hover:bg-stone-100 text-sm px-3 py-1">
            <Lock className="h-4 w-4 mr-1" />
            BLOQUEADO
          </Badge>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30">
      
      {/* Header */}
      <header className="py-6 px-6 border-b border-stone-200 bg-white/60 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link 
            to={user ? "/app" : "/"} 
            className="flex items-center gap-2 text-stone-600 hover:text-stone-800 transition-colors"
            data-testid="back-btn"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Voltar</span>
          </Link>
          
          <Link 
            to="/" 
            className="flex items-center gap-3"
            data-testid="library-logo"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-white" strokeWidth={1.5} />
            </div>
            <span className="font-bold text-lg text-stone-800 hidden sm:block">
              Portal de Estudo Bíblico
            </span>
          </Link>
          
          <div className="w-20"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-12">
        
        {/* Page Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-700 rounded-full text-sm font-medium mb-4">
            <Sparkles className="h-4 w-4" />
            Estudos Bíblicos
          </div>
          <h1 
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-800 mb-4"
            data-testid="library-title"
          >
            Biblioteca de Estudos
          </h1>
          <p className="text-lg sm:text-xl text-stone-500 max-w-2xl mx-auto">
            Explore nossos estudos e aprofunde seu conhecimento na Palavra
          </p>
        </div>

        {/* Search */}
        <div className="mb-12">
          <div className="relative max-w-lg mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400" />
            <Input
              type="text"
              placeholder="Buscar estudos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-14 pl-12 text-lg rounded-2xl border-stone-200 focus:border-amber-500 bg-white"
              data-testid="library-search-input"
            />
          </div>
        </div>

        {/* Studies Grid */}
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-8 bg-white rounded-3xl border border-stone-100">
                <div className="flex gap-6">
                  <Skeleton className="w-48 h-32 rounded-2xl shrink-0" />
                  <div className="flex-1 space-y-4">
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredStudies.length > 0 ? (
          <div 
            className="space-y-6"
            data-testid="studies-grid"
          >
            {filteredStudies.map((study) => {
              const status = getStudyStatus(study);
              const isAccessible = status === 'LIBERADO';
              
              return (
                <div
                  key={study.id}
                  className={`group p-6 sm:p-8 bg-white rounded-3xl border border-stone-100 shadow-sm hover:shadow-lg hover:border-amber-200 transition-all duration-300 cursor-pointer ${
                    !isAccessible ? 'opacity-90' : ''
                  }`}
                  onClick={() => handleStudyClick(study)}
                  data-testid={`study-card-${study.id}`}
                >
                  <div className="flex flex-col sm:flex-row gap-6">
                    
                    {/* Cover Image */}
                    <div className="relative w-full sm:w-48 h-40 sm:h-32 rounded-2xl overflow-hidden bg-gradient-to-br from-amber-100 to-stone-100 shrink-0">
                      {study.cover_image ? (
                        <img 
                          src={study.cover_image.startsWith('http') ? study.cover_image : `${study.cover_image}`}
                          alt={study.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BookOpen className="h-12 w-12 text-amber-300" strokeWidth={1} />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        {/* Title Row with Price Badge */}
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h2 className="text-xl sm:text-2xl font-bold text-stone-800 group-hover:text-amber-700 transition-colors">
                            {study.title}
                          </h2>
                          {/* Price/Free Badge - Next to Title */}
                          {study.is_free ? (
                            <Badge className="bg-emerald-500 text-white hover:bg-emerald-500 text-sm font-bold px-3 py-1 shrink-0">
                              GRATUITO
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-600 text-white hover:bg-amber-600 text-sm font-bold px-3 py-1 shrink-0">
                              {formatPrice(study.price || 0)}
                            </Badge>
                          )}
                        </div>
                        
                        {/* Subtitle */}
                        {study.subtitle && (
                          <p className="text-lg text-stone-500 mb-4 line-clamp-2">
                            {study.subtitle}
                          </p>
                        )}
                        
                        {/* Description preview */}
                        {!study.subtitle && study.description && (
                          <p className="text-base text-stone-500 mb-4 line-clamp-2">
                            {study.description}
                          </p>
                        )}
                      </div>

                      {/* Bottom Row: Status + Action */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4 pt-4 border-t border-stone-100">
                        
                        {/* Status Badge */}
                        {user && renderStatusBadge(status)}
                        {!user && (
                          <Badge className="bg-stone-100 text-stone-600 hover:bg-stone-100 text-sm px-3 py-1">
                            <Lock className="h-4 w-4 mr-1" />
                            Faça login para acessar
                          </Badge>
                        )}
                        
                        {/* Action Button */}
                        <Button
                          className={`rounded-2xl px-6 h-12 text-base font-semibold ${
                            isAccessible 
                              ? 'bg-amber-700 hover:bg-amber-800' 
                              : 'bg-stone-600 hover:bg-stone-700'
                          }`}
                          data-testid={`study-action-${study.id}`}
                        >
                          {isAccessible ? (
                            <>
                              <BookOpen className="h-4 w-4 mr-2" />
                              Acessar Estudo
                            </>
                          ) : status === 'EM_ANALISE' ? (
                            <>
                              <Clock className="h-4 w-4 mr-2" />
                              Aguardando
                            </>
                          ) : status === 'PENDENTE' ? (
                            <>
                              <Clock className="h-4 w-4 mr-2" />
                              Continuar Pagamento
                            </>
                          ) : !user ? (
                            <>
                              <Lock className="h-4 w-4 mr-2" />
                              Entrar
                            </>
                          ) : (
                            <>
                              <Lock className="h-4 w-4 mr-2" />
                              Adquirir
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-24 h-24 rounded-full bg-stone-100 flex items-center justify-center mx-auto mb-6">
              <BookOpen className="h-12 w-12 text-stone-300" strokeWidth={1.5} />
            </div>
            <h3 className="text-2xl font-bold text-stone-700 mb-2">
              Nenhum estudo encontrado
            </h3>
            <p className="text-lg text-stone-500 mb-6">
              Tente buscar por outro termo
            </p>
            {searchTerm && (
              <Button
                variant="outline"
                onClick={() => setSearchTerm('')}
                className="rounded-2xl"
              >
                Limpar busca
              </Button>
            )}
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-stone-200 bg-white/40 mt-12">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-stone-500 text-sm">
            © 2024 Portal de Estudo Bíblico Interativo
          </p>
        </div>
      </footer>

      <WhatsAppButton />
    </div>
  );
};

export default LibraryPage;
