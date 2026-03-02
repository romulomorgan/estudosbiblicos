import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { 
  BookOpen, 
  Award, 
  ChevronRight,
  Sparkles,
  Users,
  Clock,
  CheckCircle,
  ArrowRight,
  Eye
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const InvitePage = () => {
  const { studySlug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [study, setStudy] = useState(null);
  const [featuredStudies, setFeaturedStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Get the name of the person who shared (optional)
  const sharedBy = searchParams.get('by') || 'Um amigo';
  // Get the referrer ID for the discount system
  const referrerId = searchParams.get('ref');
  
  // Check if this is a generic invite (no study) or study-specific invite
  const isGenericInvite = !studySlug;

  useEffect(() => {
    // Always fetch featured studies for the preview
    fetchFeaturedStudies();
    
    if (studySlug) {
      fetchStudy();
    } else {
      setLoading(false);
    }
  }, [studySlug]);

  const fetchFeaturedStudies = async () => {
    try {
      const response = await axios.get(`${API}/studies`);
      // Get the 3 most recent studies
      const studies = response.data.slice(0, 3);
      setFeaturedStudies(studies);
    } catch (error) {
      console.error('Error fetching featured studies:', error);
    }
  };

  const fetchStudy = async () => {
    try {
      const response = await axios.get(`${API}/studies/by-slug/${studySlug}`);
      setStudy(response.data);
    } catch (error) {
      // Try by ID if slug fails
      try {
        const response = await axios.get(`${API}/studies/${studySlug}`);
        setStudy(response.data);
      } catch (err) {
        console.error('Error fetching study:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = () => {
    // Save the study to redirect after registration (if there's a study)
    if (study) {
      localStorage.setItem('redirectAfterRegister', `/estudo/${study?.slug || studySlug}`);
    } else {
      localStorage.setItem('redirectAfterRegister', '/app');
    }
    // Save referrer ID for the referral discount system
    if (referrerId) {
      localStorage.setItem('referrerId', referrerId);
    }
    navigate('/cadastro');
  };

  const estimateReadingTime = (content) => {
    if (!content) return 0;
    const words = content.split(/\s+/).length;
    return Math.ceil(words / 200);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-stone-50 to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-stone-600">Carregando convite...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-stone-50 to-orange-50">
      {/* Header */}
      <header className="py-6 px-6 bg-white/60 backdrop-blur-sm border-b border-stone-200">
        <div className="max-w-4xl mx-auto flex items-center justify-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center shadow-lg">
              <BookOpen className="h-6 w-6 text-white" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-stone-800">Portal de Estudo Bíblico</h1>
              <p className="text-sm text-stone-500">Interativo</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12">
        
        {/* Generic Invite (no specific study) */}
        {isGenericInvite ? (
          <>
            {/* Welcome Badge */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-800 px-6 py-3 rounded-full border border-amber-200 shadow-sm">
                <Sparkles className="h-6 w-6 text-amber-600" />
                <span className="font-semibold text-lg">Convite Especial</span>
              </div>
            </div>

            {/* Main Message */}
            <div className="text-center mb-10">
              <h2 className="text-3xl sm:text-4xl font-bold text-stone-800 mb-4">
                {sharedBy} te convidou!
              </h2>
              <p className="text-xl text-stone-600 max-w-2xl mx-auto">
                Venha conhecer o Portal de Estudo Bíblico Interativo e transforme sua jornada espiritual!
              </p>
            </div>

            {/* Features Card */}
            <Card className="mb-10 overflow-hidden border-0 shadow-2xl bg-white">
              <CardContent className="p-8">
                <h3 className="text-2xl font-bold text-stone-800 mb-6 text-center">
                  O que você vai encontrar:
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                      <BookOpen className="h-6 w-6 text-amber-700" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-stone-800">Estudos Bíblicos</h4>
                      <p className="text-sm text-stone-600">Conteúdo profundo e acessível para todos os níveis</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
                      <CheckCircle className="h-6 w-6 text-green-700" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-stone-800">Testes de Conhecimento</h4>
                      <p className="text-sm text-stone-600">Avalie seu aprendizado com quizzes interativos</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                      <Award className="h-6 w-6 text-blue-700" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-stone-800">Certificados</h4>
                      <p className="text-sm text-stone-600">Receba certificados ao completar os estudos</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
                      <Users className="h-6 w-6 text-purple-700" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-stone-800">Comunidade</h4>
                      <p className="text-sm text-stone-600">Faça parte de uma comunidade que busca conhecimento</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            {/* Study-specific invite content */}
            {/* Success Badge */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 px-6 py-3 rounded-full border border-green-200 shadow-sm">
                <Award className="h-6 w-6 text-green-600" />
                <span className="font-semibold text-lg">Certificado de Conclusão</span>
                <Sparkles className="h-5 w-5 text-yellow-500" />
              </div>
            </div>

            {/* Main Message */}
            <div className="text-center mb-10">
              <h2 className="text-3xl sm:text-4xl font-bold text-stone-800 mb-4">
                🎉 {sharedBy} concluiu este estudo!
              </h2>
              <p className="text-xl text-stone-600 max-w-2xl mx-auto">
                E foi aprovado no teste de conhecimento. Que tal você também conhecer esse conteúdo transformador?
              </p>
            </div>

            {/* Study Card */}
            {study && (
              <Card className="mb-10 overflow-hidden border-0 shadow-2xl bg-white">
                <div className="md:flex">
                  {/* Study Cover */}
                  <div className="md:w-2/5 relative">
                    {study.cover_image ? (
                      <img 
                        src={study.cover_image.startsWith('http') ? study.cover_image : `${study.cover_image}`}
                        alt={study.title}
                        className="w-full h-64 md:h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-64 md:h-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                        <BookOpen className="h-24 w-24 text-amber-300" />
                      </div>
                    )}
                    
                    {/* Overlay with badge */}
                    <div className="absolute top-4 left-4">
                      {study.is_free ? (
                        <Badge className="bg-emerald-500 text-white text-sm px-4 py-1.5 shadow-lg">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          GRATUITO
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-500 text-white text-sm px-4 py-1.5 shadow-lg">
                          Estudo Completo
                        </Badge>
                      )}
                    </div>

                    {/* Certificate overlay */}
                    <div className="absolute bottom-4 right-4">
                      <div className="bg-white/90 backdrop-blur-sm rounded-xl px-4 py-2 shadow-lg flex items-center gap-2">
                        <Award className="h-5 w-5 text-amber-600" />
                        <span className="text-sm font-semibold text-stone-700">Com Certificado</span>
                      </div>
                    </div>
                  </div>

                  {/* Study Info */}
                  <CardContent className="md:w-3/5 p-8">
                    <h3 className="text-2xl sm:text-3xl font-bold text-stone-800 mb-3">
                      {study.title}
                    </h3>
                    
                    {study.subtitle && (
                      <p className="text-lg text-stone-500 mb-4">{study.subtitle}</p>
                    )}

                    <p className="text-stone-600 mb-6 leading-relaxed">
                      {study.description || study.preview_text}
                    </p>

                    {/* Study Stats */}
                    <div className="flex flex-wrap gap-4 mb-6">
                      <div className="flex items-center gap-2 text-stone-500">
                        <Clock className="h-5 w-5" />
                        <span>{estimateReadingTime(study.content)} min de leitura</span>
                      </div>
                      {study.quiz_enabled && (
                        <div className="flex items-center gap-2 text-stone-500">
                          <CheckCircle className="h-5 w-5" />
                          <span>Teste de conhecimento</span>
                        </div>
                      )}
                    </div>

                    {/* Preview text */}
                    {study.preview_text && study.description && (
                      <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                        <p className="text-sm text-amber-800 italic line-clamp-3">
                          "{study.preview_text}"
                        </p>
                      </div>
                    )}
                  </CardContent>
                </div>
              </Card>
            )}
          </>
        )}

        {/* Featured Studies Preview - Netflix style mini cards with orange background */}
        {featuredStudies.length > 0 && (
          <Card className="bg-gradient-to-br from-amber-600 to-orange-600 border-0 shadow-2xl overflow-hidden mb-6">
            <CardContent className="p-6 sm:p-8 relative">
              {/* Decorative elements */}
              <div className="absolute top-0 left-0 w-48 h-48 bg-white/10 rounded-full -translate-y-1/2 -translate-x-1/2"></div>
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-white/10 rounded-full translate-y-1/2 translate-x-1/2"></div>
              
              <div className="relative z-10">
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-2 text-white/80 mb-2">
                    <Eye className="h-5 w-5" />
                    <span className="text-sm font-medium uppercase tracking-wider">Confira alguns estudos</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white">
                    Veja o que você vai encontrar
                  </h3>
                </div>
                
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  {featuredStudies.map((featuredStudy) => (
                    <div
                      key={featuredStudy.id}
                      className="group relative rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105 cursor-pointer bg-white/10 backdrop-blur-sm"
                      onClick={handleRegister}
                    >
                      {/* Study Cover */}
                      <div className="aspect-[3/4] relative">
                        {featuredStudy.cover_image ? (
                          <img
                            src={featuredStudy.cover_image.startsWith('http') ? featuredStudy.cover_image : `${featuredStudy.cover_image}`}
                            alt={featuredStudy.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                            <BookOpen className="h-8 w-8 sm:h-12 sm:w-12 text-amber-300" />
                          </div>
                        )}
                        
                        {/* Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        
                        {/* Badge */}
                        <div className="absolute top-2 left-2">
                          {featuredStudy.is_free ? (
                            <Badge className="bg-emerald-500 text-white text-xs px-2 py-0.5 shadow">
                              Grátis
                            </Badge>
                          ) : (
                            <Badge className="bg-white text-amber-700 text-xs px-2 py-0.5 shadow font-bold">
                              R$ {featuredStudy.price?.toFixed(0) || '0'}
                            </Badge>
                          )}
                        </div>
                        
                        {/* Title */}
                        <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-3">
                          <h4 className="text-white font-semibold text-xs sm:text-sm line-clamp-2 leading-tight">
                            {featuredStudy.title}
                          </h4>
                        </div>
                        
                        {/* Hover Effect */}
                        <div className="absolute inset-0 bg-white/0 group-hover:bg-white/20 transition-colors flex items-center justify-center">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-white rounded-full p-2 shadow-lg">
                              <ArrowRight className="h-5 w-5 text-amber-600" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <p className="text-center text-sm text-white/80 mt-5">
                  Cadastre-se para acessar estes e outros estudos!
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* CTA Section */}
        <Card className="bg-gradient-to-br from-amber-600 to-orange-600 border-0 shadow-2xl overflow-hidden">
          <CardContent className="p-8 sm:p-12 text-center relative">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2"></div>
            
            <div className="relative z-10">
              <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-6">
                <Users className="h-10 w-10 text-white" />
              </div>
              
              <h3 className="text-2xl sm:text-3xl font-bold text-white mb-4">
                Venha conhecer a plataforma!
              </h3>
              
              <p className="text-lg text-white/90 mb-8 max-w-xl mx-auto">
                Cadastre-se gratuitamente e tenha acesso a estudos bíblicos interativos, 
                testes de conhecimento, certificados e muito mais!
              </p>

              {/* Benefits */}
              <div className="flex flex-wrap justify-center gap-4 mb-8">
                <div className="flex items-center gap-2 bg-white/20 rounded-full px-4 py-2 text-white text-sm">
                  <CheckCircle className="h-4 w-4" />
                  Cadastro gratuito
                </div>
                <div className="flex items-center gap-2 bg-white/20 rounded-full px-4 py-2 text-white text-sm">
                  <CheckCircle className="h-4 w-4" />
                  Estudos exclusivos
                </div>
                <div className="flex items-center gap-2 bg-white/20 rounded-full px-4 py-2 text-white text-sm">
                  <CheckCircle className="h-4 w-4" />
                  Certificados
                </div>
              </div>

              <Button
                onClick={handleRegister}
                size="lg"
                className="bg-white text-amber-700 hover:bg-amber-50 rounded-2xl px-10 h-16 text-xl font-bold shadow-xl hover:shadow-2xl transition-all transform hover:scale-105"
                data-testid="register-btn"
              >
                Criar minha conta grátis
                <ArrowRight className="h-6 w-6 ml-2" />
              </Button>

              <p className="text-white/70 text-sm mt-4">
                Já tem conta? <a href="/login" className="text-white underline hover:no-underline">Faça login</a>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer info */}
        <div className="text-center mt-10">
          <p className="text-stone-500 text-sm">
            Portal de Estudo Bíblico Interativo • Transformando vidas através da Palavra
          </p>
        </div>
      </main>
    </div>
  );
};

export default InvitePage;
