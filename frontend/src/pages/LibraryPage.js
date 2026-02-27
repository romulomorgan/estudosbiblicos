import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { StudyCard } from '../components/StudyCard';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Input } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import { Search, BookOpen } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const LibraryPage = () => {
  const { user } = useAuth();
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
      setStudies(response.data);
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
    study.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    study.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const hasAccess = (studyId, isFree) => {
    if (isFree) return true;
    if (!user) return false;
    // Apenas usuários que compraram - admin NÃO tem acesso automático
    return user.purchased_studies?.includes(studyId);
  };

  const getPendingPayment = (studyId) => {
    return payments.find(p => 
      p.study_id === studyId && 
      ['PENDENTE', 'AGUARDANDO_LIBERACAO', 'pending'].includes(p.status)
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 
            className="text-3xl md:text-4xl font-bold mb-2"
            data-testid="library-title"
          >
            Biblioteca de Estudos
          </h1>
          <p className="text-lg text-muted-foreground">
            Explore nossos estudos bíblicos e aprofunde seu conhecimento
          </p>
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar estudos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-12 pl-11 text-lg"
              data-testid="library-search-input"
            />
          </div>
        </div>

        {/* Studies Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-[4/3] rounded-xl" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : filteredStudies.length > 0 ? (
          <div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            data-testid="studies-grid"
          >
            {filteredStudies.map((study) => (
              <StudyCard
                key={study.id}
                study={study}
                hasAccess={hasAccess(study.id, study.is_free)}
                isPurchased={user?.purchased_studies?.includes(study.id)}
                pendingPayment={getPendingPayment(study.id)}
                isAdmin={user?.is_admin}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <BookOpen className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-muted-foreground mb-2">
              Nenhum estudo encontrado
            </h3>
            <p className="text-muted-foreground">
              Tente buscar por outro termo
            </p>
          </div>
        )}
      </main>

      <WhatsAppButton />
    </div>
  );
};

export default LibraryPage;
