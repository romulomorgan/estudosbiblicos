import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { BookOpen, UserPlus, LogIn, Headphones, Sparkles, BookHeart, ChevronRight } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HomePage = () => {
  const [devotional, setDevotional] = useState(null);
  const [featuredStudies, setFeaturedStudies] = useState([]);

  useEffect(() => {
    fetchDevotional();
    fetchFeaturedStudies();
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

  const fetchFeaturedStudies = async () => {
    try {
      const response = await axios.get(`${API}/featured-studies`);
      setFeaturedStudies(response.data);
    } catch (error) {
      console.error('Error fetching featured studies:', error);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const steps = [
    {
      number: '1',
      icon: UserPlus,
      title: 'Crie sua conta',
      description: 'Cadastro rápido e gratuito em poucos segundos.'
    },
    {
      number: '2',
      icon: BookOpen,
      title: 'Escolha um estudo',
      description: 'Explore nossa biblioteca de estudos bíblicos.'
    },
    {
      number: '3',
      icon: Sparkles,
      title: 'Estude, ouça e cresça',
      description: 'Estude, ouça o áudio e cresça espiritualmente.'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30">
      
      {/* Hero Section */}
      <section className="min-h-[85vh] flex flex-col items-center justify-center px-6 py-16">
        <div className="max-w-4xl mx-auto text-center space-y-10">
          
          {/* Logo/Icon */}
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center shadow-xl shadow-amber-200">
              <BookOpen className="h-10 w-10 text-white" strokeWidth={1.5} />
            </div>
          </div>

          {/* Title */}
          <div className="space-y-6">
            <h1 
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-stone-800 leading-tight tracking-tight"
              data-testid="hero-title"
            >
              Plataforma de Estudo
              <br />
              <span className="text-amber-700">Bíblico Interativo</span>
            </h1>
            
            <p className="text-xl sm:text-2xl md:text-3xl text-stone-600 font-light max-w-3xl mx-auto leading-relaxed">
              Estude a Palavra com profundidade, clareza e transformação.
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 pt-6">
            <Link to="/cadastro" className="w-full sm:w-auto">
              <Button 
                size="lg" 
                className="w-full sm:w-auto rounded-2xl px-10 h-16 text-lg font-semibold bg-amber-700 hover:bg-amber-800 shadow-lg shadow-amber-200 hover:shadow-xl hover:shadow-amber-200 transition-all duration-300"
                data-testid="hero-register-btn"
              >
                <UserPlus className="h-5 w-5 mr-3" strokeWidth={2} />
                Criar conta
              </Button>
            </Link>
            
            <Link to="/login" className="w-full sm:w-auto">
              <Button 
                variant="outline"
                size="lg" 
                className="w-full sm:w-auto rounded-2xl px-10 h-16 text-lg font-semibold border-2 border-stone-300 hover:border-amber-600 hover:bg-amber-50 text-stone-700 transition-all duration-300"
                data-testid="hero-login-btn"
              >
                <LogIn className="h-5 w-5 mr-3" strokeWidth={2} />
                Entrar
              </Button>
            </Link>
          </div>

        </div>
      </section>

      {/* Featured Studies Section - Netflix Style */}
      {featuredStudies.length > 0 && (
        <section className="py-16 px-6 bg-gradient-to-b from-stone-900 to-stone-800">
          <div className="max-w-6xl mx-auto">
            
            {/* Section Title */}
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                  Nossos Estudos
                </h2>
                <p className="text-stone-400">
                  Conheça nossos estudos bíblicos em destaque
                </p>
              </div>
              <Link to="/biblioteca">
                <Button 
                  variant="outline" 
                  className="border-stone-600 text-stone-300 hover:bg-stone-700 hover:text-white rounded-xl"
                >
                  Ver todos
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>

            {/* Studies Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredStudies.map((study) => (
                <Link 
                  key={study.id} 
                  to={`/estudo/${study.slug || study.id}`}
                  className="group"
                >
                  <div className="relative rounded-2xl overflow-hidden bg-stone-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
                    {/* Cover Image */}
                    <div className="aspect-[3/4] relative">
                      {study.cover_image ? (
                        <img 
                          src={study.cover_image}
                          alt={study.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-600 to-amber-800">
                          <BookOpen className="h-20 w-20 text-white/50" strokeWidth={1} />
                        </div>
                      )}
                      
                      {/* Overlay Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                      
                      {/* Price Badge */}
                      <div className="absolute top-3 right-3">
                        {study.is_free ? (
                          <Badge className="bg-emerald-500 text-white font-bold px-3 py-1">
                            GRATUITO
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-500 text-white font-bold px-3 py-1">
                            {formatPrice(study.price || 0)}
                          </Badge>
                        )}
                      </div>
                      
                      {/* Title */}
                      <div className="absolute bottom-0 left-0 right-0 p-5">
                        <h3 className="text-xl font-bold text-white mb-1 group-hover:text-amber-300 transition-colors">
                          {study.title}
                        </h3>
                        {study.subtitle && (
                          <p className="text-sm text-stone-300 line-clamp-2">
                            {study.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

          </div>
        </section>
      )}

      {/* Devotional Section */}
      {devotional && devotional.is_active && (
        <section className="py-16 px-6 bg-gradient-to-r from-rose-50 to-amber-50">
          <div className="max-w-3xl mx-auto">
            <Card className="border-rose-200 bg-white/80 backdrop-blur-sm shadow-xl">
              <CardContent className="p-8 sm:p-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center">
                    <BookHeart className="h-6 w-6 text-rose-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-rose-800">Devocional do Dia</h2>
                  </div>
                </div>

                {devotional.title && (
                  <h3 className="text-xl sm:text-2xl font-bold text-stone-800 mb-4">
                    {devotional.title}
                  </h3>
                )}

                {devotional.bible_verse && (
                  <blockquote className="text-lg italic text-stone-600 border-l-4 border-rose-300 pl-4 mb-4 leading-relaxed">
                    "{devotional.bible_verse}"
                    {devotional.bible_reference && (
                      <span className="block text-base font-semibold text-rose-600 mt-2 not-italic">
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
          </div>
        </section>
      )}

      {/* How It Works Section */}
      <section className="py-24 px-6 bg-white/60 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto">
          
          {/* Section Title */}
          <div className="text-center mb-20">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-800 mb-4">
              Como funciona
            </h2>
            <p className="text-lg sm:text-xl text-stone-500">
              Três passos simples para começar sua jornada
            </p>
          </div>

          {/* Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-16">
            {steps.map((step, index) => (
              <div 
                key={index}
                className="flex flex-col items-center text-center space-y-6 p-8 rounded-3xl bg-gradient-to-b from-white to-stone-50 border border-stone-100 shadow-sm hover:shadow-lg hover:border-amber-200 transition-all duration-300"
                data-testid={`step-${index + 1}`}
              >
                {/* Step Number & Icon */}
                <div className="relative">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-100 to-amber-50 flex items-center justify-center">
                    <step.icon className="h-11 w-11 text-amber-700" strokeWidth={1.5} />
                  </div>
                  <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-amber-700 flex items-center justify-center shadow-lg">
                    <span className="text-lg font-bold text-white">{step.number}</span>
                  </div>
                </div>

                {/* Step Content */}
                <div className="space-y-3">
                  <h3 className="text-2xl font-bold text-stone-800">
                    {step.title}
                  </h3>
                  <p className="text-lg text-stone-500 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Connection Lines (Desktop) */}
          <div className="hidden md:flex justify-center mt-12">
            <div className="flex items-center gap-4 text-stone-300">
              <div className="w-32 h-px bg-gradient-to-r from-transparent to-amber-300"></div>
              <Headphones className="h-6 w-6 text-amber-400" />
              <div className="w-32 h-px bg-gradient-to-r from-amber-300 to-transparent"></div>
            </div>
          </div>

        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto text-center space-y-10">
          
          <div className="space-y-4">
            <h2 className="text-3xl sm:text-4xl font-bold text-stone-800">
              Comece agora mesmo
            </h2>
            <p className="text-xl text-stone-500">
              Seu primeiro estudo é totalmente gratuito.
            </p>
          </div>

          <Link to="/cadastro">
            <Button 
              size="lg" 
              className="rounded-2xl px-12 h-16 text-xl font-semibold bg-amber-700 hover:bg-amber-800 shadow-lg shadow-amber-200 hover:shadow-xl transition-all duration-300"
              data-testid="cta-final-btn"
            >
              <Sparkles className="h-6 w-6 mr-3" />
              Começar Gratuitamente
            </Button>
          </Link>

        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 border-t border-stone-200 bg-white/40">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BookOpen className="h-6 w-6 text-amber-700" />
              <span className="font-semibold text-stone-700">Portal de Estudo Bíblico Interativo</span>
            </div>
            <p className="text-stone-500 text-sm">
              © 2024 Todos os direitos reservados.
            </p>
            <Link 
              to="/admin" 
              className="text-xs text-stone-400 hover:text-stone-600 transition-colors"
              data-testid="admin-link"
            >
              Administrador
            </Link>
          </div>
        </div>
      </footer>

      <WhatsAppButton />
    </div>
  );
};

export default HomePage;
