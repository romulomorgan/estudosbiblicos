import { Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { BookOpen, Download, Headphones, PenTool, Users, Shield } from 'lucide-react';

const HomePage = () => {
  const features = [
    {
      icon: BookOpen,
      title: 'Estudos Profundos',
      description: 'Conteúdo bíblico elaborado para enriquecer sua fé e conhecimento.'
    },
    {
      icon: Headphones,
      title: 'Áudio Disponível',
      description: 'Ouça os estudos enquanto realiza outras atividades.'
    },
    {
      icon: PenTool,
      title: 'Anotações Pessoais',
      description: 'Faça suas próprias anotações e reflexões em cada estudo.'
    },
    {
      icon: Download,
      title: 'Download em PDF',
      description: 'Baixe os estudos para ler offline quando quiser.'
    },
    {
      icon: Users,
      title: 'Para Todas as Idades',
      description: 'Interface simples e intuitiva, do jovem ao idoso.'
    },
    {
      icon: Shield,
      title: 'Pagamento Seguro',
      description: 'PIX simples e seguro para adquirir novos estudos.'
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-10"
          style={{ 
            backgroundImage: 'url(https://images.unsplash.com/photo-1550136259-8c6c634cb197?w=1920&q=80)'
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="max-w-3xl">
            <h1 
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6 leading-tight"
              data-testid="hero-title"
            >
              Aprofunde-se na{' '}
              <span className="text-primary">Palavra de Deus</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 leading-relaxed">
              Estudos bíblicos interativos que transformam sua vida espiritual. 
              Comece gratuitamente e descubra a riqueza das Escrituras.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/biblioteca">
                <Button 
                  size="lg" 
                  className="rounded-full px-8 h-14 text-lg btn-hover-lift w-full sm:w-auto"
                  data-testid="hero-cta-btn"
                >
                  <BookOpen className="h-5 w-5 mr-2" />
                  Começar a Estudar
                </Button>
              </Link>
              <Link to="/cadastro">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="rounded-full px-8 h-14 text-lg w-full sm:w-auto"
                  data-testid="hero-register-btn"
                >
                  Criar Conta Grátis
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Free Study Highlight */}
      <section className="py-16 bg-primary/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card className="border-2 border-primary/20 bg-white overflow-hidden">
            <CardContent className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-8">
              <div className="flex-shrink-0">
                <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
                  <BookOpen className="h-10 w-10 text-green-600" />
                </div>
              </div>
              <div className="flex-1 text-center md:text-left">
                <span className="inline-block px-3 py-1 bg-green-600 text-white text-sm font-bold rounded-full mb-3">
                  GRATUITO
                </span>
                <h2 className="text-2xl md:text-3xl font-bold mb-2">
                  Seu Primeiro Estudo é Grátis!
                </h2>
                <p className="text-muted-foreground text-lg">
                  Comece sua jornada sem nenhum custo. Experimente a qualidade dos nossos estudos.
                </p>
              </div>
              <Link to="/biblioteca">
                <Button 
                  size="lg" 
                  className="rounded-full px-8 bg-green-600 hover:bg-green-700"
                  data-testid="free-study-btn"
                >
                  Acessar Agora
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Tudo que você precisa para estudar
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Uma plataforma completa pensada para tornar seu estudo bíblico mais profundo e prazeroso.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="card-hover border-border/50"
                data-testid={`feature-card-${index}`}
              >
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Pronto para começar sua jornada?
          </h2>
          <p className="text-lg opacity-90 mb-8">
            Junte-se a milhares de pessoas que estão aprofundando seu conhecimento bíblico.
          </p>
          <Link to="/biblioteca">
            <Button 
              size="lg" 
              variant="secondary"
              className="rounded-full px-8 h-14 text-lg btn-hover-lift"
              data-testid="cta-final-btn"
            >
              Ver Todos os Estudos
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground text-sm">
              © 2024 Portal de Estudo Bíblico Interativo. Todos os direitos reservados.
            </p>
            <Link 
              to="/admin" 
              className="text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors"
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
