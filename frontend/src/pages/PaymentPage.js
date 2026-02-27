import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Copy, 
  Upload, 
  CheckCircle, 
  Clock, 
  XCircle,
  Loader2,
  QrCode
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PaymentPage = () => {
  const { studyId } = useParams();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  
  const [study, setStudy] = useState(null);
  const [payment, setPayment] = useState(null);
  const [pixInfo, setPixInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchStudy();
    fetchPixInfo();
  }, [studyId]);

  useEffect(() => {
    if (study && !study.is_free) {
      checkOrCreatePayment();
    }
  }, [study]);

  const fetchStudy = async () => {
    try {
      const response = await axios.get(`${API}/studies/${studyId}`);
      setStudy(response.data);
      
      // If study is free or user has access, redirect to reader
      if (response.data.is_free || user?.purchased_studies?.includes(studyId)) {
        navigate(`/estudo/${studyId}`);
      }
    } catch (error) {
      console.error('Error fetching study:', error);
      toast.error('Estudo não encontrado');
      navigate('/biblioteca');
    } finally {
      setLoading(false);
    }
  };

  const fetchPixInfo = async () => {
    try {
      const response = await axios.get(`${API}/pix-info`);
      setPixInfo(response.data);
    } catch (error) {
      console.error('Error fetching PIX info:', error);
    }
  };

  const checkOrCreatePayment = async () => {
    try {
      // First check for existing payment
      const paymentsResponse = await axios.get(`${API}/payments`);
      const existingPayment = paymentsResponse.data.find(
        p => p.study_id === studyId && p.status === 'pending'
      );
      
      if (existingPayment) {
        setPayment(existingPayment);
      } else {
        // Create new payment
        const response = await axios.post(`${API}/payments`, { study_id: studyId });
        setPayment(response.data);
      }
    } catch (error) {
      console.error('Error with payment:', error);
    }
  };

  const handleCopyPix = async () => {
    const pixKey = pixInfo?.pix_key || payment?.pix_code;
    if (!pixKey) return;
    
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
      toast.success('Chave PIX copiada!');
      setTimeout(() => setCopied(false), 3000);
    } catch (error) {
      toast.error('Erro ao copiar');
    }
  };

  const handleUploadReceipt = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !payment) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, envie uma imagem');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máximo 5MB)');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('receipt', file);
      
      await axios.post(`${API}/payments/${payment.id}/upload-receipt`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Comprovante enviado! Aguarde a aprovação.');
      
      // Refresh payment
      const paymentsResponse = await axios.get(`${API}/payments`);
      const updatedPayment = paymentsResponse.data.find(p => p.id === payment.id);
      if (updatedPayment) setPayment(updatedPayment);
    } catch (error) {
      toast.error('Erro ao enviar comprovante');
    } finally {
      setUploading(false);
    }
  };

  const formatPrice = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getStatusBadge = (status) => {
    const badges = {
      'PENDENTE': { icon: Clock, text: 'Aguardando pagamento', color: 'text-yellow-600 bg-yellow-50' },
      'AGUARDANDO_LIBERACAO': { icon: Clock, text: 'Aguardando liberação', color: 'text-blue-600 bg-blue-50' },
      'LIBERADO': { icon: CheckCircle, text: 'Liberado', color: 'text-green-600 bg-green-50' },
      'REJEITADO': { icon: XCircle, text: 'Rejeitado', color: 'text-red-600 bg-red-50' },
      // Legacy support
      'pending': { icon: Clock, text: 'Aguardando pagamento', color: 'text-yellow-600 bg-yellow-50' },
      'approved': { icon: CheckCircle, text: 'Aprovado', color: 'text-green-600 bg-green-50' },
      'rejected': { icon: XCircle, text: 'Rejeitado', color: 'text-red-600 bg-red-50' }
    };
    const badge = badges[status] || badges['PENDENTE'];
    const Icon = badge.icon;
    
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${badge.color}`}>
        <Icon className="h-4 w-4" />
        {badge.text}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-2xl mx-auto px-4 py-8">
          <Skeleton className="h-8 w-48 mb-8" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </main>
      </div>
    );
  }

  if (!study) return null;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Back Button */}
        <Link to="/biblioteca" className="inline-block mb-6">
          <Button variant="ghost" size="sm" data-testid="payment-back-btn">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para Biblioteca
          </Button>
        </Link>

        {/* Study Info */}
        <Card className="mb-6" data-testid="payment-study-card">
          <CardContent className="p-6">
            <div className="flex gap-4">
              {study.cover_image && (
                <img
                  src={study.cover_image}
                  alt={study.title}
                  className="w-24 h-24 object-cover rounded-lg shrink-0"
                />
              )}
              <div>
                <h1 className="text-xl font-bold mb-2">{study.title}</h1>
                <p className="text-muted-foreground text-sm mb-3">{study.description}</p>
                <p className="text-2xl font-bold text-primary">
                  {formatPrice(study.price)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Card */}
        <Card data-testid="pix-payment-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-6 w-6 text-primary" />
              Pagamento via PIX
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {payment && (
              <>
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Status:</span>
                  {getStatusBadge(payment.status)}
                </div>

                {payment.status === 'LIBERADO' || payment.status === 'approved' ? (
                  <div className="text-center py-8">
                    <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold mb-2">Pagamento Aprovado!</h3>
                    <p className="text-muted-foreground mb-4">
                      Seu acesso ao estudo foi liberado.
                    </p>
                    <Link to={`/estudo/${studyId}`}>
                      <Button className="rounded-full px-8" data-testid="access-study-btn">
                        Acessar Estudo
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <>
                    {/* QR Code */}
                    <div className="flex flex-col items-center py-6">
                      {pixInfo?.qr_code_image ? (
                        <div className="w-56 h-56 bg-white rounded-xl border-2 p-3 mb-4">
                          <img 
                            src={`${process.env.REACT_APP_BACKEND_URL}${pixInfo.qr_code_image}`}
                            alt="QR Code PIX"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-48 h-48 bg-muted rounded-xl flex items-center justify-center mb-4">
                          <QrCode className="h-24 w-24 text-muted-foreground" />
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground text-center">
                        Escaneie o QR Code ou copie a chave abaixo
                      </p>
                    </div>

                    {/* Beneficiary Info */}
                    {pixInfo?.beneficiary_name && (
                      <div className="p-3 bg-muted/50 rounded-lg mb-4">
                        <p className="text-sm text-center">
                          <span className="text-muted-foreground">Beneficiário: </span>
                          <strong>{pixInfo.beneficiary_name}</strong>
                        </p>
                      </div>
                    )}

                    {/* PIX Key */}
                    <div className="space-y-2">
                      <Label>
                        Chave PIX {pixInfo?.pix_key_type && `(${pixInfo.pix_key_type})`}
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          value={pixInfo?.pix_key || payment?.pix_code || ''}
                          readOnly
                          className="font-mono text-sm"
                          data-testid="pix-code-input"
                        />
                        <Button
                          onClick={handleCopyPix}
                          className={`shrink-0 rounded-full px-6 ${
                            copied ? 'bg-green-600 hover:bg-green-700' : ''
                          }`}
                          data-testid="copy-pix-btn"
                        >
                          {copied ? (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Copiado!
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4 mr-2" />
                              Copiar
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Payment Amount */}
                    <div className="p-4 bg-primary/5 rounded-lg text-center mt-4">
                      <p className="text-sm text-muted-foreground mb-1">Valor a pagar:</p>
                      <p className="text-3xl font-bold text-primary">
                        {formatPrice(study.price)}
                      </p>
                    </div>

                    {/* Upload Receipt */}
                    <div className="space-y-3 pt-4 border-t">
                      <Label>Enviar Comprovante</Label>
                      <p className="text-sm text-muted-foreground">
                        Após realizar o pagamento, envie o comprovante para liberação manual.
                      </p>
                      
                      {payment.receipt_image ? (
                        <div className="p-4 bg-blue-50 rounded-lg">
                          <div className="flex items-center gap-2 text-blue-700">
                            <Clock className="h-5 w-5" />
                            <span className="font-medium">Comprovante enviado</span>
                          </div>
                          <p className="text-sm text-blue-600 mt-1">
                            Aguardando análise do administrador para liberação.
                          </p>
                        </div>
                      ) : (
                        <div className="relative">
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={handleUploadReceipt}
                            disabled={uploading}
                            className="hidden"
                            id="receipt-upload"
                            data-testid="receipt-upload-input"
                          />
                          <Label
                            htmlFor="receipt-upload"
                            className={`flex items-center justify-center gap-2 h-14 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                              uploading 
                                ? 'bg-muted cursor-not-allowed' 
                                : 'hover:bg-muted/50 hover:border-primary'
                            }`}
                          >
                            {uploading ? (
                              <>
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Enviando...
                              </>
                            ) : (
                              <>
                                <Upload className="h-5 w-5" />
                                Clique para enviar comprovante
                              </>
                            )}
                          </Label>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Help Text */}
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            Dúvidas? Entre em contato pelo WhatsApp
          </p>
        </div>
      </main>

      <WhatsAppButton message={`Olá! Preciso de ajuda com o pagamento do estudo "${study.title}".`} />
    </div>
  );
};

export default PaymentPage;
