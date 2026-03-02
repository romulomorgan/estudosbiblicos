import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Copy, 
  Upload, 
  CheckCircle, 
  Loader2,
  QrCode,
  ShieldCheck,
  BookOpen,
  Clock,
  Hourglass,
  FileCheck,
  Image,
  Gift,
  Percent
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const BASE_URL = process.env.REACT_APP_BACKEND_URL;

// Helper para construir URL completa de imagens
const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${BASE_URL}${path}`;
};

const BuyPage = () => {
  const { studyId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  const [study, setStudy] = useState(null);
  const [payment, setPayment] = useState(null);
  const [pixInfo, setPixInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Referral discount state
  const [availableDiscounts, setAvailableDiscounts] = useState([]);
  const [selectedDiscount, setSelectedDiscount] = useState(null);
  const [discountedPrice, setDiscountedPrice] = useState(null);

  const [fetchingData, setFetchingData] = useState(false);

  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) return;
    
    if (!user) {
      navigate('/login');
      return;
    }
    
    // Prevent multiple fetches
    if (fetchingData) return;
    
    fetchData();
  }, [user, studyId, authLoading]);

  // Fetch referral discounts
  useEffect(() => {
    if (user) {
      fetchReferralDiscounts();
    }
  }, [user]);

  const fetchReferralDiscounts = async () => {
    try {
      const response = await axios.get(`${API}/referral/discounts`);
      setAvailableDiscounts(response.data.available || []);
    } catch (error) {
      console.error('Error fetching discounts:', error);
    }
  };

  // Calculate discounted price when discount is selected
  useEffect(() => {
    if (selectedDiscount && study) {
      const originalPrice = study.price;
      const discountPercent = selectedDiscount.discount_percent;
      const discounted = originalPrice * (1 - discountPercent / 100);
      setDiscountedPrice(discounted);
    } else {
      setDiscountedPrice(null);
    }
  }, [selectedDiscount, study]);

  const fetchData = async () => {
    if (fetchingData) return;
    setFetchingData(true);
    
    try {
      // Fetch study
      const studyResponse = await axios.get(`${API}/studies/${studyId}`);
      setStudy(studyResponse.data);

      // Fetch PIX info
      const pixResponse = await axios.get(`${API}/pix-info`);
      setPixInfo(pixResponse.data);

      // Check for existing payment or create new one
      await checkOrCreatePayment(studyResponse.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar informações');
      navigate('/biblioteca');
    } finally {
      setLoading(false);
    }
  };

  const checkOrCreatePayment = async (studyData) => {
    try {
      // Use the actual study ID from studyData, not the slug from URL
      const actualStudyId = studyData.id;
      
      // Check for existing payment
      const paymentsResponse = await axios.get(`${API}/payments`);
      const existingPayment = paymentsResponse.data.find(
        p => p.study_id === actualStudyId && ['PENDENTE', 'AGUARDANDO_LIBERACAO'].includes(p.status)
      );

      if (existingPayment) {
        setPayment(existingPayment);
        if (existingPayment.status === 'AGUARDANDO_LIBERACAO') {
          setUploadSuccess(true);
        }
      } else {
        // Create new payment with status PENDENTE using actual study ID
        const response = await axios.post(`${API}/payments`, {
          study_id: actualStudyId
        });
        setPayment(response.data);
      }
    } catch (error) {
      console.error('Error with payment:', error);
    }
  };

  const handleCopyPix = () => {
    const pixCode = pixInfo?.pix_key || payment?.pix_code || '';
    navigator.clipboard.writeText(pixCode);
    setCopied(true);
    toast.success('Código PIX copiado!');
    setTimeout(() => setCopied(false), 3000);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, envie uma imagem');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máx. 5MB)');
      return;
    }

    setUploading(true);
    
    try {
      // Convert to base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          // Upload proof and change status to AGUARDANDO_LIBERACAO
          const uploadData = {
            receipt_image: event.target.result
          };
          
          // Include discount info if applied
          if (selectedDiscount) {
            uploadData.discount_id = selectedDiscount.id;
            uploadData.discount_percent = selectedDiscount.discount_percent;
            uploadData.final_amount = discountedPrice;
          }
          
          await axios.post(`${API}/payments/${payment.id}/upload-receipt`, uploadData);

          // If discount was used, mark it as used
          if (selectedDiscount) {
            try {
              await axios.post(`${API}/referral/use-discount`, {
                discount_id: selectedDiscount.id,
                study_id: study.id
              });
            } catch (discountError) {
              console.error('Error marking discount as used:', discountError);
            }
          }

          // Refresh payment
          const paymentsResponse = await axios.get(`${API}/payments`);
          const updatedPayment = paymentsResponse.data.find(p => p.id === payment.id);
          setPayment(updatedPayment);
          
          setUploadSuccess(true);
          toast.success('Comprovante enviado com sucesso!');
        } catch (error) {
          toast.error('Erro ao enviar comprovante');
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('Erro ao processar arquivo');
      setUploading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-amber-600 mx-auto mb-4" />
          <p className="text-stone-500">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!study || !payment) {
    return null;
  }

  // Show success screen after upload
  if (uploadSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30">
        {/* Header */}
        <header className="py-6 px-6 border-b border-stone-200 bg-white/60 backdrop-blur-sm">
          <div className="max-w-2xl mx-auto flex items-center justify-center">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-white" strokeWidth={1.5} />
              </div>
              <span className="font-bold text-lg text-stone-800">Portal de Estudo Bíblico</span>
            </Link>
          </div>
        </header>

        {/* Success Content */}
        <main className="max-w-2xl mx-auto px-6 py-16">
          <Card className="border-stone-200 shadow-lg rounded-3xl overflow-hidden">
            <CardContent className="p-8 sm:p-12 text-center">
              {/* Success Icon */}
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center mx-auto mb-8 shadow-lg">
                <ShieldCheck className="h-12 w-12 text-green-600" />
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-4xl font-bold text-green-700 mb-4">
                Comprovante Recebido!
              </h1>

              {/* Message */}
              <p className="text-lg text-stone-600 mb-8 max-w-md mx-auto leading-relaxed">
                Agradecemos pela sua compra! Nossa equipe já está verificando o seu pagamento.
              </p>

              {/* Processing Box */}
              <div className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-2xl p-6 mb-8">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <Hourglass className="h-7 w-7 text-blue-600" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-bold text-blue-800 text-lg mb-2">
                      Processando sua Compra
                    </h3>
                    <p className="text-blue-700 leading-relaxed">
                      Estamos analisando seu comprovante e o acesso ao estudo 
                      <strong> "{study.title}"</strong> será liberado em breve.
                    </p>
                    <p className="text-blue-600 mt-3 font-medium">
                      Prazo estimado: até <strong>24 horas úteis</strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* Info Box */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8">
                <p className="text-amber-800 flex items-center justify-center gap-2">
                  <Clock className="h-5 w-5" />
                  Você será notificado assim que seu acesso for liberado
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/meus-estudos">
                  <Button 
                    className="w-full sm:w-auto rounded-2xl px-8 h-14 text-lg bg-amber-700 hover:bg-amber-800"
                    data-testid="track-btn"
                  >
                    <FileCheck className="h-5 w-5 mr-2" />
                    Acompanhar Status
                  </Button>
                </Link>
                <Link to="/biblioteca">
                  <Button 
                    variant="outline"
                    className="w-full sm:w-auto rounded-2xl px-8 h-14 text-lg"
                  >
                    Ver Outros Estudos
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </main>

        <WhatsAppButton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30">
      {/* Header */}
      <header className="py-6 px-6 border-b border-stone-200 bg-white/60 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Link 
            to={`/estudo/${studyId}`}
            className="flex items-center gap-2 text-stone-600 hover:text-stone-800 transition-colors"
            data-testid="back-btn"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Voltar</span>
          </Link>
          
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-white" strokeWidth={1.5} />
            </div>
          </Link>

          <div className="w-20"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-6 py-12">
        
        {/* Study Info */}
        <div className="text-center mb-10">
          <h1 
            className="text-2xl sm:text-3xl font-bold text-stone-800 mb-3"
            data-testid="study-title"
          >
            {study.title}
          </h1>
          
          {/* Price with discount */}
          {selectedDiscount ? (
            <div className="space-y-1">
              <p className="text-xl text-stone-400 line-through">
                {formatPrice(study.price)}
              </p>
              <p className="text-4xl sm:text-5xl font-bold text-green-600" data-testid="study-price">
                {formatPrice(discountedPrice)}
              </p>
              <p className="text-sm text-green-600 font-medium">
                {selectedDiscount.discount_percent}% de desconto aplicado!
              </p>
            </div>
          ) : (
            <p className="text-4xl sm:text-5xl font-bold text-amber-700" data-testid="study-price">
              {formatPrice(payment.amount || study.price)}
            </p>
          )}
        </div>

        {/* Referral Discount Section */}
        {availableDiscounts.length > 0 && !selectedDiscount && (
          <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 shadow-lg rounded-2xl overflow-hidden mb-6">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                  <Gift className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-green-800 text-lg mb-2">
                    Você tem {availableDiscounts.length} desconto{availableDiscounts.length > 1 ? 's' : ''} de indicação!
                  </h3>
                  <p className="text-green-700 text-sm mb-4">
                    Você ganhou desconto por indicar amigos para a plataforma. Use agora!
                  </p>
                  <div className="space-y-2">
                    {availableDiscounts.slice(0, 3).map((discount) => (
                      <button
                        key={discount.id}
                        onClick={() => setSelectedDiscount(discount)}
                        className="w-full flex items-center justify-between p-3 bg-white rounded-xl border border-green-200 hover:border-green-400 hover:bg-green-50 transition-all"
                        data-testid={`discount-${discount.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <Percent className="h-5 w-5 text-green-600" />
                          <span className="font-medium text-green-800">
                            {discount.discount_percent}% de desconto
                          </span>
                        </div>
                        <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">
                          Indicou: {discount.referred_user_name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Selected Discount Badge */}
        {selectedDiscount && (
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="bg-green-100 text-green-800 px-4 py-2 rounded-full flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">Desconto de {selectedDiscount.discount_percent}% aplicado</span>
            </div>
            <button
              onClick={() => setSelectedDiscount(null)}
              className="text-sm text-stone-500 hover:text-stone-700 underline"
            >
              Remover
            </button>
          </div>
        )}

        {/* Payment Card */}
        <Card className="border-stone-200 shadow-lg rounded-3xl overflow-hidden mb-8">
          <CardContent className="p-6 sm:p-8">
            
            {/* Step 1: PIX Payment */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-amber-700 text-white flex items-center justify-center font-bold text-lg">
                  1
                </div>
                <h2 className="text-xl font-bold text-stone-800">
                  Pague via PIX
                </h2>
              </div>

              {/* Important: Show discounted amount */}
              {selectedDiscount && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
                  <p className="text-green-800 font-medium text-center">
                    Valor a pagar com desconto: <strong>{formatPrice(discountedPrice)}</strong>
                  </p>
                </div>
              )}

              {/* QR Code */}
              {pixInfo?.qr_code_image && (
                <div className="flex justify-center mb-6">
                  <div className="p-4 bg-white rounded-2xl border-2 border-stone-200 shadow-sm">
                    <img 
                      src={getImageUrl(pixInfo.qr_code_image)}
                      alt="QR Code PIX"
                      className="w-48 h-48 object-contain"
                      data-testid="pix-qr-code"
                    />
                  </div>
                </div>
              )}

              {/* PIX Key Copy */}
              <div className="space-y-3">
                <Label className="text-base font-medium text-stone-700">
                  <QrCode className="h-4 w-4 inline mr-2" />
                  Código PIX (Copiar e Colar)
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={pixInfo?.pix_key || payment?.pix_code || ''}
                    readOnly
                    className="h-14 text-base font-mono bg-stone-50 border-stone-200"
                    data-testid="pix-code-input"
                  />
                  <Button
                    onClick={handleCopyPix}
                    className={`h-14 px-6 rounded-xl transition-all ${
                      copied 
                        ? 'bg-green-600 hover:bg-green-700' 
                        : 'bg-amber-700 hover:bg-amber-800'
                    }`}
                    data-testid="copy-pix-btn"
                  >
                    {copied ? (
                      <>
                        <CheckCircle className="h-5 w-5 mr-2" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-5 w-5 mr-2" />
                        Copiar
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Beneficiary Info */}
              {pixInfo?.beneficiary_name && (
                <div className="mt-4 p-4 bg-stone-50 rounded-xl">
                  <p className="text-sm text-stone-600">
                    <strong>Beneficiário:</strong> {pixInfo.beneficiary_name}
                  </p>
                  {pixInfo?.pix_key_type && (
                    <p className="text-sm text-stone-500 mt-1">
                      Tipo de chave: {pixInfo.pix_key_type}
                    </p>
                  )}
                </div>
              )}

              {/* Instructions */}
              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <h4 className="font-semibold text-amber-800 mb-2">Instruções:</h4>
                <ol className="text-sm text-amber-700 space-y-1 list-decimal list-inside">
                  <li>Escaneie o QR Code ou copie o código PIX acima</li>
                  <li>Abra o app do seu banco e faça o pagamento</li>
                  <li>Após pagar, envie o comprovante abaixo</li>
                </ol>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-stone-200 my-8"></div>

            {/* Step 2: Upload Proof */}
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-amber-700 text-white flex items-center justify-center font-bold text-lg">
                  2
                </div>
                <h2 className="text-xl font-bold text-stone-800">
                  Envie o Comprovante
                </h2>
              </div>

              <p className="text-stone-600 mb-6">
                Após realizar o pagamento, envie o comprovante para liberarmos seu acesso rapidamente.
              </p>

              {/* Upload Area */}
              <label 
                className={`block border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  uploading 
                    ? 'border-amber-400 bg-amber-50' 
                    : 'border-stone-300 hover:border-amber-500 hover:bg-amber-50/50'
                }`}
                data-testid="upload-area"
              >
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading}
                  data-testid="upload-input"
                />
                
                {uploading ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="h-12 w-12 text-amber-600 animate-spin mb-4" />
                    <p className="text-lg font-medium text-amber-700">
                      Enviando comprovante...
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mb-4">
                      <Image className="h-8 w-8 text-amber-600" />
                    </div>
                    <p className="text-lg font-medium text-stone-700 mb-2">
                      Clique para enviar o comprovante
                    </p>
                    <p className="text-sm text-stone-500">
                      Formatos aceitos: JPG, PNG (máx. 5MB)
                    </p>
                  </div>
                )}
              </label>
            </div>

          </CardContent>
        </Card>

        {/* Security Info */}
        <div className="text-center">
          <p className="text-sm text-stone-500 flex items-center justify-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Seus dados estão protegidos
          </p>
        </div>

      </main>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-stone-200 bg-white/40 mt-12">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-stone-500 text-sm">
            © 2024 Portal de Estudo Bíblico Interativo
          </p>
        </div>
      </footer>

      <WhatsAppButton />
    </div>
  );
};

export default BuyPage;
