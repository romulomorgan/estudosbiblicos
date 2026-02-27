import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { 
  BookOpen, 
  PenTool, 
  CreditCard, 
  Clock, 
  CheckCircle, 
  XCircle,
  ArrowRight
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DashboardPage = () => {
  const { user } = useAuth();
  const [studies, setStudies] = useState([]);
  const [notes, setNotes] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [studiesRes, notesRes, paymentsRes] = await Promise.all([
        axios.get(`${API}/studies`),
        axios.get(`${API}/notes`),
        axios.get(`${API}/payments`)
      ]);
      
      setStudies(studiesRes.data);
      setNotes(notesRes.data);
      setPayments(paymentsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const myStudies = studies.filter(study => 
    study.is_free || user?.purchased_studies?.includes(study.id)
  );

  const getStudyTitle = (studyId) => {
    const study = studies.find(s => s.id === studyId);
    return study?.title || 'Estudo';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatPrice = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getStatusBadge = (status) => {
    const config = {
      'PENDENTE': { icon: Clock, text: 'Pendente', variant: 'outline' },
      'AGUARDANDO_LIBERACAO': { icon: Clock, text: 'Aguardando', variant: 'outline' },
      'LIBERADO': { icon: CheckCircle, text: 'Liberado', variant: 'default' },
      'REJEITADO': { icon: XCircle, text: 'Rejeitado', variant: 'destructive' },
      // Legacy support
      'pending': { icon: Clock, text: 'Pendente', variant: 'outline' },
      'approved': { icon: CheckCircle, text: 'Aprovado', variant: 'default' },
      'rejected': { icon: XCircle, text: 'Rejeitado', variant: 'destructive' }
    };
    const { icon: Icon, text, variant } = config[status] || config['PENDENTE'];
    
    return (
      <Badge variant={variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {text}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 py-8">
          <Skeleton className="h-10 w-64 mb-8" />
          <div className="grid gap-6">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 
            className="text-3xl md:text-4xl font-bold mb-2"
            data-testid="dashboard-title"
          >
            Olá, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-lg text-muted-foreground">
            Acompanhe seus estudos, anotações e pagamentos
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card data-testid="stat-studies">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{myStudies.length}</p>
                  <p className="text-sm text-muted-foreground">Estudos Liberados</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-notes">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center">
                  <PenTool className="h-6 w-6 text-secondary-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{notes.length}</p>
                  <p className="text-sm text-muted-foreground">Anotações</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-payments">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                  <CreditCard className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {payments.filter(p => p.status === 'approved').length}
                  </p>
                  <p className="text-sm text-muted-foreground">Compras</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="studies" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="studies" data-testid="tab-studies">
              Estudos
            </TabsTrigger>
            <TabsTrigger value="notes" data-testid="tab-notes">
              Anotações
            </TabsTrigger>
            <TabsTrigger value="payments" data-testid="tab-payments">
              Pagamentos
            </TabsTrigger>
          </TabsList>

          {/* Studies Tab */}
          <TabsContent value="studies" data-testid="studies-content">
            {myStudies.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <BookOpen className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-medium text-lg mb-2">Nenhum estudo ainda</h3>
                  <p className="text-muted-foreground mb-4">
                    Comece explorando nossa biblioteca
                  </p>
                  <Link to="/biblioteca">
                    <Button className="rounded-full">Ver Biblioteca</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {myStudies.map((study) => (
                  <Card key={study.id} className="card-hover" data-testid={`my-study-${study.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        {study.cover_image ? (
                          <img
                            src={study.cover_image}
                            alt={study.title}
                            className="w-20 h-20 object-cover rounded-lg shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center shrink-0">
                            <BookOpen className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold truncate">{study.title}</h3>
                            {study.is_free && (
                              <Badge className="bg-green-600 shrink-0">GRATUITO</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {study.description}
                          </p>
                        </div>
                        <Link to={`/estudo/${study.id}`}>
                          <Button variant="ghost" size="icon" className="shrink-0">
                            <ArrowRight className="h-5 w-5" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" data-testid="notes-content">
            {notes.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <PenTool className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-medium text-lg mb-2">Nenhuma anotação</h3>
                  <p className="text-muted-foreground">
                    Suas anotações dos estudos aparecerão aqui
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {notes.map((note) => (
                  <Card key={note.id} data-testid={`dashboard-note-${note.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <Link 
                            to={`/estudo/${note.study_id}`}
                            className="text-sm text-primary font-medium hover:underline"
                          >
                            {getStudyTitle(note.study_id)}
                          </Link>
                          <p className="mt-2 text-foreground whitespace-pre-wrap">
                            {note.content}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatDate(note.created_at)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" data-testid="payments-content">
            {payments.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <CreditCard className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-medium text-lg mb-2">Nenhum pagamento</h3>
                  <p className="text-muted-foreground">
                    Seu histórico de pagamentos aparecerá aqui
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {payments.map((payment) => (
                  <Card key={payment.id} data-testid={`payment-${payment.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1">
                          <h4 className="font-medium">{payment.study_title}</h4>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(payment.created_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{formatPrice(payment.amount)}</p>
                          <div className="mt-1">{getStatusBadge(payment.status)}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <WhatsAppButton />
    </div>
  );
};

export default DashboardPage;
