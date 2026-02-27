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
  QrCode,
  ShieldCheck,
  Mail,
  FileCheck,
  Hourglass,
  Ticket,
  Tag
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
  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    fetchStudy();
    fetchPixInfo();
  }, [studyId]);

  useEffect(() => {
    if (study && !study.is_free) {
      // Only check for existing payment, don't create new one yet
      checkExistingPayment();
    }
  }, [study]);

  const checkExistingPayment = async () => {
    try {
      const paymentsResponse = await axios.get(`${API}/payments`);
      const existingPayment = paymentsResponse.data.find(
        p => p.study_id === studyId && ['PENDENTE', 'AGUARDANDO_LIBERACAO', 'pending'].includes(p.status)
      );
      
      if (existingPayment) {
        setPayment(existingPayment);
        // If payment has coupon, show it
        if (existingPayment.coupon_code) {
          setAppliedCoupon({
            code: existingPayment.coupon_code,
            discount_amount: existingPayment.discount_amount,
            original_price: existingPayment.original_amount,
            final_price: existingPayment.amount
          });
        }
      }
    } catch (error) {
      console.error('Error checking payment:', error);
    }
  };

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

  const createPaymentWithCoupon = async (couponId = null) => {
    try {
      const payload = { study_id: studyId };
      if (couponId) {
        payload.coupon_id = couponId;
      }
      const response = await axios.post(`${API}/payments`, payload);
      setPayment(response.data);
      
      // If payment has coupon, show it
      if (response.data.coupon_code) {
        setAppliedCoupon({
          code: response.data.coupon_code,
          discount_amount: response.data.discount_amount,
          original_price: response.data.original_amount,
          final_price: response.data.amount
        });
      }
      
      return response.data;
    } catch (error) {
      console.error('Error creating payment:', error);
      toast.error('Erro ao criar pagamento');
      return null;
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error('Digite o código do cupom');
      return;
    }

    setApplyingCoupon(true);
    try {
      const response = await axios.post(`${API}/coupons/apply`, {
        code: couponCode.trim(),
        study_id: studyId
      });

      if (response.data.valid) {
        setAppliedCoupon(response.data);
        toast.success(`Cupom aplicado! Desconto de R$ ${response.data.discount_amount.toFixed(2)}`);
        
        // Create payment with coupon
        await createPaymentWithCoupon(response.data.coupon_id);
      }
    } catch (error) {
      const msg = error.response?.data?.detail || 'Cupom inválido';
      toast.error(msg);
      setAppliedCoupon(null);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
  };

  // Function to initiate payment without coupon
  const handleStartPayment = async () => {
    if (!payment) {
      await createPaymentWithCoupon(null);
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
      toast.error('Por favor, envie uma imagem do comprovante');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máximo 10MB)');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('receipt', file);
      
      await axios.post(`${API}/payments/${payment.id}/upload-receipt`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Comprovante enviado com sucesso!');
      
      // Refresh payment status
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

  // Normalize status
  const getStatus = () => {
    // If no payment exists yet, show as PENDENTE (waiting to start)
    if (!payment) return 'PENDENTE';
    const status = payment.status;
    if (status === 'pending') return 'PENDENTE';
    if (status === 'approved') return 'LIBERADO';
    if (status === 'rejected') return 'REJEITADO';
    return status;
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

  const status = getStatus();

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
                  src={study.cover_image.startsWith('/uploads') ? study.cover_image : study.cover_image}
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

        {/* Payment Status Card */}
        <Card data-testid="pix-payment-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-6 w-6 text-primary" />
              Pagamento via PIX
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Show when payment exists for certain statuses */}
            {payment && status !== 'PENDENTE' && (
              <>
                {/* STATUS: LIBERADO */}
                {status === 'LIBERADO' && (
                  <div className="text-center py-8">
                    <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="h-10 w-10 text-green-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-green-700 mb-2">
                      Pagamento Confirmado!
                    </h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                      Seu acesso ao estudo foi liberado com sucesso. 
                      Aproveite o conteúdo!
                    </p>
                    <Link to={`/estudo/${studyId}`}>
                      <Button size="lg" className="rounded-full px-8" data-testid="access-study-btn">
                        <CheckCircle className="h-5 w-5 mr-2" />
                        Acessar Estudo Agora
                      </Button>
                    </Link>
                  </div>
                )}

                {/* STATUS: AGUARDANDO_LIBERACAO */}
                {status === 'AGUARDANDO_LIBERACAO' && (
                  <div className="text-center py-8" data-testid="payment-awaiting-approval">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-100 to-blue-100 flex items-center justify-center mx-auto mb-6 shadow-lg">
                      <ShieldCheck className="h-12 w-12 text-green-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-green-700 mb-3">
                      Comprovante Recebido com Sucesso!
                    </h3>
                    <p className="text-muted-foreground mb-6 max-w-lg mx-auto text-base leading-relaxed">
                      Agradecemos pela sua compra! Nossa equipe já está verificando o seu pagamento.
                    </p>
                    
                    <div className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-2xl p-6 max-w-lg mx-auto mb-8 shadow-sm">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <Hourglass className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="text-left">
                          <h4 className="font-bold text-blue-800 mb-2 text-lg">
                            Processando sua Compra
                          </h4>
                          <p className="text-sm text-blue-700 leading-relaxed">
                            Estamos analisando seu comprovante e o acesso ao estudo 
                            <strong> "{study.title}"</strong> será liberado em breve.
                          </p>
                          <p className="text-sm text-blue-600 mt-3 font-medium">
                            Prazo estimado: até <strong>24 horas úteis</strong>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 max-w-lg mx-auto mb-6">
                      <p className="text-sm text-amber-800 flex items-center justify-center gap-2">
                        <Mail className="h-4 w-4" />
                        Você será notificado assim que seu acesso for liberado
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <Link to="/meus-estudos">
                        <Button className="rounded-full px-6" data-testid="track-status-btn">
                          <FileCheck className="h-4 w-4 mr-2" />
                          Acompanhar Status
                        </Button>
                      </Link>
                      <Link to="/biblioteca">
                        <Button variant="outline" className="rounded-full px-6">
                          Ver Outros Estudos
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}

                {/* STATUS: REJEITADO */}
                {status === 'REJEITADO' && (
                  <div className="text-center py-8">
                    <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                      <XCircle className="h-10 w-10 text-red-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-red-700 mb-2">
                      Pagamento Não Aprovado
                    </h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                      Infelizmente não conseguimos validar seu comprovante. 
                      Por favor, entre em contato conosco pelo WhatsApp para mais informações.
                    </p>
                    <Button 
                      size="lg" 
                      className="rounded-full px-8"
                      onClick={() => {
                        window.open('https://wa.me/5511999999999?text=Olá! Preciso de ajuda com meu pagamento.', '_blank');
                      }}
                    >
                      Falar no WhatsApp
                    </Button>
                  </div>
                )}
              </>
            )}

            {/* STATUS: PENDENTE - shown even without payment */}
            {status === 'PENDENTE' && (
                  <>
                    {/* Step indicator */}
                    <div className="flex items-center justify-center gap-2 mb-6">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold">
                          1
                        </div>
                        <span className="text-sm font-medium">Pagar</span>
                      </div>
                      <div className="w-8 h-px bg-border"></div>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-bold">
                          2
                        </div>
                        <span className="text-sm text-muted-foreground">Enviar</span>
                      </div>
                      <div className="w-8 h-px bg-border"></div>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-bold">
                          3
                        </div>
                        <span className="text-sm text-muted-foreground">Acessar</span>
                      </div>
                    </div>

                    {/* QR Code */}
                    <div className="flex flex-col items-center py-4">
                      {pixInfo?.qr_code_image ? (
                        <div className="w-56 h-56 bg-white rounded-xl border-2 p-3 mb-4 shadow-sm">
                          <img 
                            src={pixInfo.qr_code_image}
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
                        Escaneie o QR Code com o app do seu banco
                      </p>
                    </div>

                    {/* Beneficiary Info */}
                    {pixInfo?.beneficiary_name && (
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-sm text-center">
                          <span className="text-muted-foreground">Beneficiário: </span>
                          <strong>{pixInfo.beneficiary_name}</strong>
                        </p>
                      </div>
                    )}

                    {/* PIX Key */}
                    <div className="space-y-2">
                      <Label className="text-base">
                        Chave PIX {pixInfo?.pix_key_type && `(${pixInfo.pix_key_type})`}
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          value={pixInfo?.pix_key || payment?.pix_code || ''}
                          readOnly
                          className="font-mono text-sm h-12"
                          data-testid="pix-code-input"
                        />
                        <Button
                          onClick={handleCopyPix}
                          size="lg"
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

                    {/* Coupon Section */}
                    <div className="space-y-3 pt-4 border-t">
                      <Label className="text-base flex items-center gap-2">
                        <Ticket className="h-4 w-4" />
                        Cupom de Desconto
                      </Label>
                      
                      {appliedCoupon ? (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-xl">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Tag className="h-5 w-5 text-green-600" />
                              <div>
                                <code className="font-bold text-green-700">{appliedCoupon.code}</code>
                                <p className="text-sm text-green-600">
                                  Desconto de {formatPrice(appliedCoupon.discount_amount)}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={handleRemoveCoupon}
                              className="text-red-500 hover:text-red-700"
                              disabled={!!payment}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <Input
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                            placeholder="Digite o código"
                            className="font-mono uppercase"
                            disabled={!!payment}
                            data-testid="coupon-code-input"
                          />
                          <Button
                            onClick={handleApplyCoupon}
                            variant="outline"
                            disabled={applyingCoupon || !!payment}
                            data-testid="apply-coupon-btn"
                          >
                            {applyingCoupon ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              'Aplicar'
                            )}
                          </Button>
                        </div>
                      )}
                      {payment && !appliedCoupon && (
                        <p className="text-xs text-muted-foreground">
                          Cupons só podem ser aplicados antes de iniciar o pagamento
                        </p>
                      )}
                    </div>

                    {/* Payment Amount */}
                    <div className="p-4 bg-primary/5 rounded-xl text-center">
                      <p className="text-sm text-muted-foreground mb-1">Valor a pagar:</p>
                      {appliedCoupon ? (
                        <div>
                          <p className="text-lg text-muted-foreground line-through">
                            {formatPrice(appliedCoupon.original_price || study.price)}
                          </p>
                          <p className="text-3xl font-bold text-green-600">
                            {formatPrice(appliedCoupon.final_price || payment?.amount || study.price)}
                          </p>
                        </div>
                      ) : (
                        <p className="text-3xl font-bold text-primary">
                          {formatPrice(payment?.amount || study.price)}
                        </p>
                      )}
                    </div>

                    {/* Button to start payment if no payment yet and no coupon */}
                    {!payment && !appliedCoupon && (
                      <Button
                        onClick={handleStartPayment}
                        className="w-full rounded-full"
                        size="lg"
                        data-testid="start-payment-btn"
                      >
                        Confirmar e Continuar
                      </Button>
                    )}

                    {/* Upload Receipt Section - only show when payment exists */}
                    {payment && (
                    <div className="space-y-3 pt-4 border-t">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold">
                          2
                        </div>
                        <Label className="text-base font-semibold">Enviar Comprovante</Label>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Após realizar o pagamento, envie o comprovante para liberarmos seu acesso.
                      </p>
                      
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
                          className={`flex items-center justify-center gap-3 h-16 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                            uploading 
                              ? 'bg-muted cursor-not-allowed border-muted' 
                              : 'hover:bg-primary/5 hover:border-primary border-primary/30'
                          }`}
                        >
                          {uploading ? (
                            <>
                              <Loader2 className="h-5 w-5 animate-spin" />
                              <span className="font-medium">Enviando comprovante...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-5 w-5 text-primary" />
                              <span className="font-medium">Clique para enviar o comprovante</span>
                            </>
                          )}
                        </Label>
                      </div>
                    </div>
                    )}
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Help Section */}
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground mb-2">
            Dúvidas sobre o pagamento?
          </p>
          <Button 
            variant="link" 
            className="text-primary"
            onClick={() => {
              window.open('https://wa.me/5511999999999?text=Olá! Tenho uma dúvida sobre o pagamento.', '_blank');
            }}
          >
            Fale conosco pelo WhatsApp
          </Button>
        </div>
      </main>

      <WhatsAppButton message={`Olá! Preciso de ajuda com o pagamento do estudo "${study.title}".`} />
    </div>
  );
};

export default PaymentPage;
