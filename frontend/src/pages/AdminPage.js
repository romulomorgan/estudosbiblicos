import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription,
  DialogTrigger
} from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  BookOpen, 
  CreditCard, 
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  Eye,
  Upload,
  Music,
  X,
  Image,
  Settings,
  QrCode,
  Copy,
  MessageCircle,
  Phone,
  Ticket,
  Percent,
  DollarSign,
  Calendar,
  Megaphone,
  Link as LinkIcon,
  Lightbulb,
  Mail,
  BookHeart,
  BarChart3,
  TrendingUp,
  Award,
  RefreshCw,
  Crown,
  UserPlus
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

const AdminPage = () => {
  const { user } = useAuth();
  const [studies, setStudies] = useState([]);
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Dialog states
  const [showStudyDialog, setShowStudyDialog] = useState(false);
  const [editingStudy, setEditingStudy] = useState(null);
  const [showReceiptDialog, setShowReceiptDialog] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  
  // Form state
  const [studyForm, setStudyForm] = useState({
    title: '',
    description: '',
    preview_text: '',
    content: '',
    price: 0,
    is_free: false,
    featured_home: false,
    audio_url: '',
    audio_enabled: false,
    quiz_enabled: false,
    quiz_questions: '',
    quiz_answers: '',
    cover_image: '',
    order: 0
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  
  // PIX Settings state
  const [pixSettings, setPixSettings] = useState({
    pix_key: '',
    pix_key_type: 'email',
    beneficiary_name: '',
    qr_code_image: null
  });
  const [savingPix, setSavingPix] = useState(false);
  const [uploadingQrCode, setUploadingQrCode] = useState(false);

  // WhatsApp Settings state
  const [whatsappSettings, setWhatsappSettings] = useState({
    whatsapp_number: '',
    whatsapp_message: 'Olá! Gostaria de saber mais sobre os estudos bíblicos.'
  });
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);

  // Coupons state
  const [coupons, setCoupons] = useState([]);
  const [showCouponDialog, setShowCouponDialog] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: 10,
    max_uses: '',
    max_uses_per_user: '',
    valid_until: '',
    is_active: true,
    description: ''
  });
  const [savingCoupon, setSavingCoupon] = useState(false);

  // Campaign Banner state
  const [bannerSettings, setBannerSettings] = useState({
    is_active: false,
    title: '',
    description: '',
    image_url: null,
    link_url: ''
  });
  const [savingBanner, setSavingBanner] = useState(false);
  const [uploadingBannerImage, setUploadingBannerImage] = useState(false);

  // Suggestions state
  const [suggestions, setSuggestions] = useState([]);

  // Devotional state
  const [devotionalSettings, setDevotionalSettings] = useState({
    is_active: false,
    title: '',
    content: '',
    bible_verse: '',
    bible_reference: ''
  });
  const [savingDevotional, setSavingDevotional] = useState(false);

  // Reports state
  const [reports, setReports] = useState(null);
  const [loadingReports, setLoadingReports] = useState(false);

  // Subscription state
  const [subscriptionSettings, setSubscriptionSettings] = useState({
    is_active: false,
    price_quarterly: 0,
    price_semiannual: 0,
    price_annual: 0,
    description: ''
  });
  const [savingSubscription, setSavingSubscription] = useState(false);
  const [subscriptions, setSubscriptions] = useState([]);
  const [showAddSubscriptionDialog, setShowAddSubscriptionDialog] = useState(false);
  const [selectedUserForSubscription, setSelectedUserForSubscription] = useState('');
  const [selectedPlanType, setSelectedPlanType] = useState('quarterly');

  useEffect(() => {
    fetchData();
    fetchPixSettings();
    fetchWhatsappSettings();
    fetchCoupons();
    fetchBannerSettings();
    fetchSuggestions();
    fetchDevotionalSettings();
    fetchReports();
    fetchSubscriptionSettings();
    fetchSubscriptions();
  }, []);

  const fetchSubscriptionSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/subscription-settings`);
      setSubscriptionSettings(response.data);
    } catch (error) {
      console.error('Error fetching subscription settings:', error);
    }
  };

  const fetchSubscriptions = async () => {
    try {
      const response = await axios.get(`${API}/admin/subscriptions`);
      setSubscriptions(response.data);
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
    }
  };

  const handleSaveSubscriptionSettings = async () => {
    setSavingSubscription(true);
    try {
      await axios.put(`${API}/admin/subscription-settings`, subscriptionSettings);
      toast.success('Configurações de assinatura salvas!');
    } catch (error) {
      toast.error('Erro ao salvar configurações');
    } finally {
      setSavingSubscription(false);
    }
  };

  const handleCreateSubscription = async () => {
    if (!selectedUserForSubscription) {
      toast.error('Selecione um usuário');
      return;
    }
    try {
      await axios.post(`${API}/admin/subscriptions`, {
        user_id: selectedUserForSubscription,
        plan_type: selectedPlanType
      });
      toast.success('Assinatura criada com sucesso!');
      fetchSubscriptions();
      setShowAddSubscriptionDialog(false);
      setSelectedUserForSubscription('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar assinatura');
    }
  };

  const handleCancelSubscription = async (subscriptionId) => {
    if (!confirm('Tem certeza que deseja cancelar esta assinatura?')) return;
    try {
      await axios.delete(`${API}/admin/subscriptions/${subscriptionId}`);
      toast.success('Assinatura cancelada!');
      fetchSubscriptions();
    } catch (error) {
      toast.error('Erro ao cancelar assinatura');
    }
  };

  const fetchReports = async () => {
    setLoadingReports(true);
    try {
      const response = await axios.get(`${API}/admin/reports`);
      setReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoadingReports(false);
    }
  };

  const fetchCoupons = async () => {
    try {
      const response = await axios.get(`${API}/admin/coupons`);
      setCoupons(response.data);
    } catch (error) {
      console.error('Error fetching coupons:', error);
    }
  };

  const fetchBannerSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/campaign-banner`);
      setBannerSettings(response.data);
    } catch (error) {
      console.error('Error fetching banner settings:', error);
    }
  };

  const fetchSuggestions = async () => {
    try {
      const response = await axios.get(`${API}/admin/suggestions`);
      setSuggestions(response.data);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    }
  };

  const fetchDevotionalSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/devotional`);
      setDevotionalSettings(response.data);
    } catch (error) {
      console.error('Error fetching devotional settings:', error);
    }
  };

  const handleSaveDevotional = async () => {
    setSavingDevotional(true);
    try {
      await axios.put(`${API}/admin/devotional`, {
        is_active: devotionalSettings.is_active,
        title: devotionalSettings.title,
        content: devotionalSettings.content,
        bible_verse: devotionalSettings.bible_verse,
        bible_reference: devotionalSettings.bible_reference
      });
      toast.success('Devocional atualizado!');
    } catch (error) {
      toast.error('Erro ao salvar devocional');
    } finally {
      setSavingDevotional(false);
    }
  };

  const handleMarkSuggestionRead = async (suggestionId) => {
    try {
      await axios.put(`${API}/admin/suggestions/${suggestionId}/read`);
      setSuggestions(prev => 
        prev.map(s => s.id === suggestionId ? { ...s, is_read: true } : s)
      );
    } catch (error) {
      toast.error('Erro ao marcar sugestão');
    }
  };

  const handleDeleteSuggestion = async (suggestionId) => {
    if (!confirm('Tem certeza que deseja excluir esta sugestão?')) return;
    
    try {
      await axios.delete(`${API}/admin/suggestions/${suggestionId}`);
      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
      toast.success('Sugestão removida!');
    } catch (error) {
      toast.error('Erro ao excluir sugestão');
    }
  };

  const fetchWhatsappSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/whatsapp-settings`);
      setWhatsappSettings(response.data);
    } catch (error) {
      console.error('Error fetching WhatsApp settings:', error);
    }
  };

  const fetchPixSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/pix-settings`);
      setPixSettings(response.data);
    } catch (error) {
      console.error('Error fetching PIX settings:', error);
    }
  };

  const fetchData = async () => {
    try {
      const [studiesRes, paymentsRes, usersRes] = await Promise.all([
        axios.get(`${API}/studies`),
        axios.get(`${API}/admin/payments`),
        axios.get(`${API}/admin/users`)
      ]);
      
      setStudies(studiesRes.data);
      setPayments(paymentsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenStudyDialog = (study = null) => {
    if (study) {
      setEditingStudy(study);
      setStudyForm({
        title: study.title,
        description: study.description,
        preview_text: study.preview_text || '',
        content: study.content,
        price: study.price,
        is_free: study.is_free,
        featured_home: study.featured_home || false,
        audio_url: study.audio_url || '',
        audio_enabled: study.audio_enabled || false,
        quiz_enabled: study.quiz_enabled || false,
        quiz_questions: Array.isArray(study.quiz_questions) 
          ? study.quiz_questions.join('\n') 
          : (study.quiz_questions || ''),
        quiz_answers: Array.isArray(study.quiz_answers) 
          ? study.quiz_answers.join('\n') 
          : (study.quiz_answers || ''),
        cover_image: study.cover_image || '',
        order: study.order
      });
    } else {
      setEditingStudy(null);
      setStudyForm({
        title: '',
        description: '',
        preview_text: '',
        content: '',
        price: 0,
        is_free: false,
        featured_home: false,
        audio_url: '',
        audio_enabled: false,
        quiz_enabled: false,
        quiz_questions: '',
        quiz_answers: '',
        cover_image: '',
        order: studies.length + 1
      });
    }
    setShowStudyDialog(true);
  };

  const handleSaveStudy = async () => {
    if (!studyForm.title || !studyForm.description || !studyForm.content) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    setSaving(true);
    try {
      // Parse quiz questions and answers from textarea (one per line)
      const quizQuestions = studyForm.quiz_questions
        ? studyForm.quiz_questions.split('\n').filter(q => q.trim())
        : [];
      const quizAnswers = studyForm.quiz_answers
        ? studyForm.quiz_answers.split('\n').filter(a => a.trim())
        : [];

      const data = {
        ...studyForm,
        price: Number(studyForm.price),
        order: Number(studyForm.order),
        preview_text: studyForm.preview_text || null,
        audio_url: studyForm.audio_url || null,
        audio_enabled: studyForm.audio_enabled || false,
        quiz_enabled: studyForm.quiz_enabled || false,
        quiz_questions: quizQuestions.length > 0 ? quizQuestions : null,
        quiz_answers: quizAnswers.length > 0 ? quizAnswers : null,
        cover_image: studyForm.cover_image || null
      };

      if (editingStudy) {
        await axios.put(`${API}/admin/studies/${editingStudy.id}`, data);
        toast.success('Estudo atualizado!');
      } else {
        await axios.post(`${API}/admin/studies`, data);
        toast.success('Estudo criado!');
      }

      setShowStudyDialog(false);
      fetchData();
    } catch (error) {
      toast.error('Erro ao salvar estudo');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudy = async (studyId) => {
    if (!confirm('Tem certeza que deseja excluir este estudo?')) return;

    try {
      await axios.delete(`${API}/admin/studies/${studyId}`);
      toast.success('Estudo excluído!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao excluir estudo');
    }
  };

  const handleUploadAudio = async (studyId, file) => {
    if (!file) return;
    
    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/x-m4a'];
    const fileName = file.name?.toLowerCase() || '';
    const validExtensions = ['.mp3', '.m4a', '.wav', '.ogg'];
    const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));
    
    if (!allowedTypes.includes(file.type) && !hasValidExtension) {
      toast.error('Formato não suportado. Use MP3, M4A ou WAV.');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máximo 50MB)');
      return;
    }

    setUploadingAudio(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await axios.post(`${API}/admin/studies/${studyId}/audio`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Áudio enviado com sucesso!');
      fetchData();
      
      // Update form if editing
      if (editingStudy?.id === studyId) {
        setStudyForm(prev => ({ ...prev, audio_url: response.data.audio_url }));
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar áudio');
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleDeleteAudio = async (studyId) => {
    try {
      await axios.delete(`${API}/admin/studies/${studyId}/audio`);
      toast.success('Áudio removido!');
      fetchData();
      
      if (editingStudy?.id === studyId) {
        setStudyForm(prev => ({ ...prev, audio_url: '' }));
      }
    } catch (error) {
      toast.error('Erro ao remover áudio');
    }
  };

  const handleUploadCover = async (studyId, file) => {
    if (!file) return;
    
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Formato não suportado. Use JPG, PNG, WebP ou GIF.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máximo 10MB)');
      return;
    }

    setUploadingCover(true);
    try {
      const formData = new FormData();
      formData.append('cover', file);
      
      const response = await axios.post(`${API}/admin/studies/${studyId}/upload-cover`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Capa enviada com sucesso!');
      fetchData();
      
      if (editingStudy?.id === studyId) {
        setStudyForm(prev => ({ ...prev, cover_image: response.data.cover_url }));
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar capa');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleDeleteCover = async (studyId) => {
    try {
      await axios.delete(`${API}/admin/studies/${studyId}/cover`);
      toast.success('Capa removida!');
      fetchData();
      
      if (editingStudy?.id === studyId) {
        setStudyForm(prev => ({ ...prev, cover_image: '' }));
      }
    } catch (error) {
      toast.error('Erro ao remover capa');
    }
  };

  // PIX Settings handlers
  const handleSavePixSettings = async () => {
    if (!pixSettings.pix_key || !pixSettings.beneficiary_name) {
      toast.error('Preencha a chave PIX e o nome do beneficiário');
      return;
    }

    setSavingPix(true);
    try {
      await axios.put(`${API}/admin/pix-settings`, {
        pix_key: pixSettings.pix_key,
        pix_key_type: pixSettings.pix_key_type,
        beneficiary_name: pixSettings.beneficiary_name
      });
      toast.success('Configurações PIX salvas!');
    } catch (error) {
      toast.error('Erro ao salvar configurações PIX');
    } finally {
      setSavingPix(false);
    }
  };

  const handleUploadQrCode = async (file) => {
    if (!file) return;
    
    // Accept more image types
    const allowedTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 
      'image/gif', 'image/bmp', 'image/heic', 'image/heif'
    ];
    
    // Also check extension
    const fileName = file.name?.toLowerCase() || '';
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.heic', '.heif'];
    const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));
    
    if (!allowedTypes.includes(file.type) && !hasValidExtension) {
      toast.error(`Formato não suportado (${file.type || 'desconhecido'}). Use JPG, PNG ou WebP.`);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máximo 10MB)');
      return;
    }

    setUploadingQrCode(true);
    try {
      const formData = new FormData();
      formData.append('qrcode', file);
      
      const response = await axios.post(`${API}/admin/pix-settings/upload-qrcode`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setPixSettings(prev => ({ ...prev, qr_code_image: response.data.qr_code_image }));
      toast.success('QR Code enviado!');
    } catch (error) {
      console.error('Upload error:', error);
      const errorMsg = error.response?.data?.detail || 'Erro ao enviar QR Code';
      toast.error(errorMsg);
    } finally {
      setUploadingQrCode(false);
    }
  };

  const handleDeleteQrCode = async () => {
    try {
      await axios.delete(`${API}/admin/pix-settings/qrcode`);
      setPixSettings(prev => ({ ...prev, qr_code_image: null }));
      toast.success('QR Code removido!');
    } catch (error) {
      toast.error('Erro ao remover QR Code');
    }
  };

  // WhatsApp Settings handlers
  const handleSaveWhatsappSettings = async () => {
    if (!whatsappSettings.whatsapp_number) {
      toast.error('Preencha o número do WhatsApp');
      return;
    }

    // Clean phone number - remove non-numeric characters
    const cleanNumber = whatsappSettings.whatsapp_number.replace(/\D/g, '');
    if (cleanNumber.length < 10) {
      toast.error('Número de WhatsApp inválido. Use o formato com DDD: 5511999999999');
      return;
    }

    setSavingWhatsapp(true);
    try {
      await axios.put(`${API}/admin/whatsapp-settings`, {
        whatsapp_number: cleanNumber,
        whatsapp_message: whatsappSettings.whatsapp_message
      });
      setWhatsappSettings(prev => ({ ...prev, whatsapp_number: cleanNumber }));
      toast.success('Configurações WhatsApp salvas!');
    } catch (error) {
      toast.error('Erro ao salvar configurações WhatsApp');
    } finally {
      setSavingWhatsapp(false);
    }
  };

  // Campaign Banner handlers
  const handleSaveBannerSettings = async () => {
    setSavingBanner(true);
    try {
      await axios.put(`${API}/admin/campaign-banner`, {
        is_active: bannerSettings.is_active,
        title: bannerSettings.title,
        description: bannerSettings.description,
        link_url: bannerSettings.link_url
      });
      toast.success('Banner de campanha atualizado!');
    } catch (error) {
      toast.error('Erro ao salvar banner');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleUploadBannerImage = async (file) => {
    if (!file) return;
    
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Formato não suportado. Use JPG, PNG ou WebP.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máximo 10MB)');
      return;
    }

    setUploadingBannerImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await axios.post(`${API}/admin/campaign-banner/upload-image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setBannerSettings(prev => ({ ...prev, image_url: response.data.image_url }));
      toast.success('Imagem do banner enviada!');
    } catch (error) {
      toast.error('Erro ao enviar imagem');
    } finally {
      setUploadingBannerImage(false);
    }
  };

  const handleDeleteBannerImage = async () => {
    try {
      await axios.delete(`${API}/admin/campaign-banner/image`);
      setBannerSettings(prev => ({ ...prev, image_url: null }));
      toast.success('Imagem do banner removida!');
    } catch (error) {
      toast.error('Erro ao remover imagem');
    }
  };

  // Coupon handlers
  const handleOpenCouponDialog = (coupon = null) => {
    if (coupon) {
      setEditingCoupon(coupon);
      setCouponForm({
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
        max_uses: coupon.max_uses || '',
        max_uses_per_user: coupon.max_uses_per_user || '',
        valid_until: coupon.valid_until ? coupon.valid_until.split('T')[0] : '',
        is_active: coupon.is_active,
        description: coupon.description || ''
      });
    } else {
      setEditingCoupon(null);
      setCouponForm({
        code: '',
        discount_type: 'percentage',
        discount_value: 10,
        max_uses: '',
        max_uses_per_user: '',
        valid_until: '',
        is_active: true,
        description: ''
      });
    }
    setShowCouponDialog(true);
  };

  const handleSaveCoupon = async () => {
    if (!couponForm.code || !couponForm.discount_value) {
      toast.error('Preencha o código e valor do desconto');
      return;
    }

    setSavingCoupon(true);
    try {
      const data = {
        code: couponForm.code.toUpperCase(),
        discount_type: couponForm.discount_type,
        discount_value: Number(couponForm.discount_value),
        max_uses: couponForm.max_uses ? Number(couponForm.max_uses) : null,
        max_uses_per_user: couponForm.max_uses_per_user ? Number(couponForm.max_uses_per_user) : null,
        valid_until: couponForm.valid_until ? new Date(couponForm.valid_until).toISOString() : null,
        is_active: couponForm.is_active,
        description: couponForm.description || null
      };

      if (editingCoupon) {
        await axios.put(`${API}/admin/coupons/${editingCoupon.id}`, data);
        toast.success('Cupom atualizado!');
      } else {
        await axios.post(`${API}/admin/coupons`, data);
        toast.success('Cupom criado!');
      }

      setShowCouponDialog(false);
      fetchCoupons();
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao salvar cupom';
      toast.error(msg);
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleDeleteCoupon = async (couponId) => {
    if (!confirm('Tem certeza que deseja excluir este cupom?')) return;

    try {
      await axios.delete(`${API}/admin/coupons/${couponId}`);
      toast.success('Cupom excluído!');
      fetchCoupons();
    } catch (error) {
      toast.error('Erro ao excluir cupom');
    }
  };

  const handleToggleCouponActive = async (coupon) => {
    try {
      await axios.put(`${API}/admin/coupons/${coupon.id}`, {
        is_active: !coupon.is_active
      });
      toast.success(coupon.is_active ? 'Cupom desativado' : 'Cupom ativado');
      fetchCoupons();
    } catch (error) {
      toast.error('Erro ao atualizar cupom');
    }
  };

  const handleApprovePayment = async (paymentId) => {
    try {
      await axios.post(`${API}/admin/payments/${paymentId}/approve`);
      toast.success('Pagamento aprovado!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao aprovar pagamento');
    }
  };

  const handleRejectPayment = async (paymentId) => {
    try {
      await axios.post(`${API}/admin/payments/${paymentId}/reject`);
      toast.success('Pagamento rejeitado');
      fetchData();
    } catch (error) {
      toast.error('Erro ao rejeitar pagamento');
    }
  };

  const handleViewReceipt = (payment) => {
    setSelectedPayment(payment);
    setShowReceiptDialog(true);
  };

  const formatPrice = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const config = {
      'PENDENTE': { icon: Clock, text: 'Pendente', className: 'bg-yellow-100 text-yellow-800' },
      'AGUARDANDO_LIBERACAO': { icon: Clock, text: 'Aguardando Liberação', className: 'bg-blue-100 text-blue-800' },
      'LIBERADO': { icon: CheckCircle, text: 'Liberado', className: 'bg-green-100 text-green-800' },
      'REJEITADO': { icon: XCircle, text: 'Rejeitado', className: 'bg-red-100 text-red-800' },
      // Legacy status support
      'pending': { icon: Clock, text: 'Pendente', className: 'bg-yellow-100 text-yellow-800' },
      'approved': { icon: CheckCircle, text: 'Liberado', className: 'bg-green-100 text-green-800' },
      'rejected': { icon: XCircle, text: 'Rejeitado', className: 'bg-red-100 text-red-800' }
    };
    const { icon: Icon, text, className } = config[status] || config['PENDENTE'];
    
    return (
      <Badge className={`${className} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {text}
      </Badge>
    );
  };

  const pendingPayments = payments.filter(p => 
    p.status === 'PENDENTE' || p.status === 'AGUARDANDO_LIBERACAO' || p.status === 'pending'
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 
            className="text-3xl md:text-4xl font-bold mb-2"
            data-testid="admin-title"
          >
            Administração
          </h1>
          <p className="text-lg text-muted-foreground">
            Gerencie estudos, pagamentos e usuários
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <BookOpen className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{studies.length}</p>
                  <p className="text-sm text-muted-foreground">Estudos</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold">{pendingPayments.length}</p>
                  <p className="text-sm text-muted-foreground">Pendentes</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <CreditCard className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {payments.filter(p => p.status === 'approved').length}
                  </p>
                  <p className="text-sm text-muted-foreground">Aprovados</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{users.length}</p>
                  <p className="text-sm text-muted-foreground">Usuários</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="reports" className="space-y-6">
          <TabsList className="flex flex-wrap justify-start gap-1 w-full max-w-6xl">
            <TabsTrigger value="reports" data-testid="admin-tab-reports" className="text-xs">
              Relatórios
            </TabsTrigger>
            <TabsTrigger value="studies" data-testid="admin-tab-studies" className="text-xs">
              Estudos
            </TabsTrigger>
            <TabsTrigger value="payments" data-testid="admin-tab-payments" className="text-xs">
              Pagamentos
              {pendingPayments.length > 0 && (
                <Badge className="ml-1 bg-yellow-500 text-xs px-1">{pendingPayments.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="subscriptions" data-testid="admin-tab-subscriptions" className="text-xs">
              Assinatura
              {subscriptionSettings.is_active && (
                <Badge className="ml-1 bg-purple-500 text-xs px-1">ON</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="suggestions" data-testid="admin-tab-suggestions" className="text-xs">
              Sugestões
              {suggestions.filter(s => !s.is_read).length > 0 && (
                <Badge className="ml-1 bg-amber-500 text-xs px-1">{suggestions.filter(s => !s.is_read).length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="devotional" data-testid="admin-tab-devotional" className="text-xs">
              Devocional
            </TabsTrigger>
            <TabsTrigger value="banner" data-testid="admin-tab-banner" className="text-xs">
              Banner
            </TabsTrigger>
            <TabsTrigger value="coupons" data-testid="admin-tab-coupons" className="text-xs">
              Cupons
            </TabsTrigger>
            <TabsTrigger value="pix" data-testid="admin-tab-pix" className="text-xs">
              PIX
            </TabsTrigger>
            <TabsTrigger value="whatsapp" data-testid="admin-tab-whatsapp" className="text-xs">
              WhatsApp
            </TabsTrigger>
            <TabsTrigger value="users" data-testid="admin-tab-users" className="text-xs">
              Usuários
            </TabsTrigger>
          </TabsList>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <div className="space-y-6">
              {/* Header with refresh */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-stone-800">Relatórios</h2>
                  <p className="text-muted-foreground">Visão geral do seu negócio</p>
                </div>
                <Button 
                  variant="outline" 
                  onClick={fetchReports}
                  disabled={loadingReports}
                  className="rounded-xl"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${loadingReports ? 'animate-spin' : ''}`} />
                  Atualizar
                </Button>
              </div>

              {loadingReports && !reports ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : reports ? (
                <>
                  {/* Stats Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Revenue Card */}
                    <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
                            <DollarSign className="h-5 w-5 text-white" />
                          </div>
                          <span className="text-sm font-medium text-emerald-700">Receita Total</span>
                        </div>
                        <p className="text-3xl font-bold text-emerald-800">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(reports.revenue?.total || 0)}
                        </p>
                        <p className="text-sm text-emerald-600 mt-2">
                          {reports.revenue?.month_name}: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(reports.revenue?.monthly || 0)}
                        </p>
                      </CardContent>
                    </Card>

                    {/* Users Card */}
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center">
                            <Users className="h-5 w-5 text-white" />
                          </div>
                          <span className="text-sm font-medium text-blue-700">Usuários</span>
                        </div>
                        <p className="text-3xl font-bold text-blue-800">
                          {reports.users?.total || 0}
                        </p>
                        <p className="text-sm text-blue-600 mt-2">
                          +{reports.users?.this_month || 0} este mês
                        </p>
                      </CardContent>
                    </Card>

                    {/* Completions Card */}
                    <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center">
                            <CheckCircle className="h-5 w-5 text-white" />
                          </div>
                          <span className="text-sm font-medium text-amber-700">Conclusões</span>
                        </div>
                        <p className="text-3xl font-bold text-amber-800">
                          {reports.completions?.total || 0}
                        </p>
                        <p className="text-sm text-amber-600 mt-2">
                          Quizzes completados
                        </p>
                      </CardContent>
                    </Card>

                    {/* Certificates Card */}
                    <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-purple-500 flex items-center justify-center">
                            <Award className="h-5 w-5 text-white" />
                          </div>
                          <span className="text-sm font-medium text-purple-700">Certificados</span>
                        </div>
                        <p className="text-3xl font-bold text-purple-800">
                          {reports.certificates?.issued || 0}
                        </p>
                        <p className="text-sm text-purple-600 mt-2">
                          Emitidos
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Rankings */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Top Selling Studies */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <TrendingUp className="h-5 w-5 text-emerald-600" />
                          Estudos Mais Vendidos
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {reports.studies?.top_selling?.length > 0 ? (
                          <div className="space-y-3">
                            {reports.studies.top_selling.map((study, index) => (
                              <div key={study.study_id} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
                                    index === 0 ? 'bg-amber-500' : index === 1 ? 'bg-stone-400' : index === 2 ? 'bg-amber-700' : 'bg-stone-300'
                                  }`}>
                                    {index + 1}
                                  </div>
                                  <span className="font-medium text-stone-700">{study.title}</span>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold text-emerald-600">
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(study.revenue)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">{study.sales_count} vendas</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                            <BarChart3 className="h-10 w-10 mx-auto mb-2 opacity-50" />
                            <p>Nenhuma venda ainda</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Most Completed Studies */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <CheckCircle className="h-5 w-5 text-amber-600" />
                          Estudos Mais Concluídos
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {reports.completions?.ranking?.length > 0 ? (
                          <div className="space-y-3">
                            {reports.completions.ranking.map((study, index) => (
                              <div key={study.study_id} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
                                    index === 0 ? 'bg-amber-500' : index === 1 ? 'bg-stone-400' : index === 2 ? 'bg-amber-700' : 'bg-stone-300'
                                  }`}>
                                    {index + 1}
                                  </div>
                                  <span className="font-medium text-stone-700">{study.title}</span>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold text-amber-600">{study.completions}</p>
                                  <p className="text-xs text-muted-foreground">conclusões</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                            <BarChart3 className="h-10 w-10 mx-auto mb-2 opacity-50" />
                            <p>Nenhuma conclusão ainda</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Quick Stats */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Resumo Rápido</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="p-4 bg-muted/30 rounded-xl text-center">
                          <p className="text-2xl font-bold text-stone-800">{reports.studies?.total || 0}</p>
                          <p className="text-sm text-muted-foreground">Estudos cadastrados</p>
                        </div>
                        <div className="p-4 bg-muted/30 rounded-xl text-center">
                          <p className="text-2xl font-bold text-yellow-600">{reports.payments?.pending || 0}</p>
                          <p className="text-sm text-muted-foreground">Pagamentos pendentes</p>
                        </div>
                        <div className="p-4 bg-muted/30 rounded-xl text-center">
                          <p className="text-2xl font-bold text-stone-800">{reports.suggestions?.total || 0}</p>
                          <p className="text-sm text-muted-foreground">Sugestões recebidas</p>
                        </div>
                        <div className="p-4 bg-muted/30 rounded-xl text-center">
                          <p className="text-2xl font-bold text-amber-600">{reports.suggestions?.unread || 0}</p>
                          <p className="text-sm text-muted-foreground">Sugestões não lidas</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <div className="text-center py-20 text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Erro ao carregar relatórios</p>
                  <Button variant="outline" onClick={fetchReports} className="mt-4">
                    Tentar novamente
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Studies Tab */}
          <TabsContent value="studies">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Estudos</CardTitle>
                <Button 
                  onClick={() => handleOpenStudyDialog()}
                  className="rounded-full"
                  data-testid="add-study-btn"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Estudo
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {studies.map((study) => (
                    <div 
                      key={study.id} 
                      className="flex items-center gap-4 p-4 border rounded-xl"
                      data-testid={`admin-study-${study.id}`}
                    >
                      {study.cover_image ? (
                        <img
                          src={getImageUrl(study.cover_image)}
                          alt={study.title}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
                          <BookOpen className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium truncate">{study.title}</h4>
                          {study.is_free && (
                            <Badge className="bg-green-600 shrink-0">GRATUITO</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {formatPrice(study.price)} • Ordem: {study.order}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {/* Audio upload button */}
                        <div className="relative">
                          <input
                            type="file"
                            accept="audio/*"
                            onChange={(e) => handleUploadAudio(study.id, e.target.files?.[0])}
                            className="hidden"
                            id={`audio-upload-${study.id}`}
                            disabled={uploadingAudio}
                          />
                          <label htmlFor={`audio-upload-${study.id}`}>
                            <Button
                              variant="outline"
                              size="icon"
                              asChild
                              className={study.audio_url ? 'text-green-600 border-green-600' : ''}
                              data-testid={`upload-audio-${study.id}`}
                            >
                              <span>
                                {uploadingAudio ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Music className="h-4 w-4" />
                                )}
                              </span>
                            </Button>
                          </label>
                        </div>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenStudyDialog(study)}
                          data-testid={`edit-study-${study.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDeleteStudy(study.id)}
                          className="text-destructive hover:text-destructive"
                          data-testid={`delete-study-${study.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Pagamentos
                  {pendingPayments.length > 0 && (
                    <Badge className="bg-amber-500 text-white ml-2">
                      {pendingPayments.length} pendente{pendingPayments.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <div className="text-center py-12">
                    <CreditCard className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                    <p className="text-muted-foreground">Nenhum pagamento registrado</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Pending Payments Section - Highlighted */}
                    {pendingPayments.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="font-semibold text-amber-700 flex items-center gap-2">
                          <Clock className="h-5 w-5" />
                          Aguardando Liberação ({pendingPayments.length})
                        </h3>
                        <div className="space-y-4">
                          {pendingPayments.map((payment) => {
                            const paymentUser = users.find(u => u.id === payment.user_id);
                            return (
                              <div 
                                key={payment.id} 
                                className="p-6 border-2 border-amber-200 bg-amber-50 rounded-2xl"
                                data-testid={`pending-payment-${payment.id}`}
                              >
                                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                                  <div className="flex-1">
                                    <h4 className="font-bold text-lg text-stone-800">{payment.study_title}</h4>
                                    <p className="text-stone-600">
                                      {paymentUser?.name || paymentUser?.email || 'Usuário'} • {formatDate(payment.created_at)}
                                    </p>
                                    <p className="text-2xl font-bold text-amber-700 mt-2">
                                      {formatPrice(payment.amount)}
                                    </p>
                                    {payment.coupon_code && (
                                      <p className="text-sm text-amber-600 mt-1">
                                        Cupom aplicado: {payment.coupon_code}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex flex-col sm:flex-row gap-3">
                                    {payment.receipt_image && (
                                      <Button
                                        variant="outline"
                                        size="lg"
                                        onClick={() => handleViewReceipt(payment)}
                                        className="rounded-xl"
                                        data-testid={`view-receipt-${payment.id}`}
                                      >
                                        <Eye className="h-5 w-5 mr-2" />
                                        Ver Comprovante
                                      </Button>
                                    )}
                                    <Button
                                      size="lg"
                                      onClick={() => handleApprovePayment(payment.id)}
                                      className="bg-green-600 hover:bg-green-700 rounded-xl h-14 px-8 text-lg font-bold"
                                      data-testid={`approve-payment-${payment.id}`}
                                    >
                                      <CheckCircle className="h-6 w-6 mr-2" />
                                      LIBERAR
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="lg"
                                      onClick={() => handleRejectPayment(payment.id)}
                                      className="text-destructive hover:bg-destructive/10 rounded-xl"
                                      data-testid={`reject-payment-${payment.id}`}
                                    >
                                      <XCircle className="h-5 w-5 mr-2" />
                                      Rejeitar
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Divider if both sections exist */}
                    {pendingPayments.length > 0 && payments.filter(p => !['PENDENTE', 'AGUARDANDO_LIBERACAO', 'pending'].includes(p.status)).length > 0 && (
                      <div className="border-t border-stone-200 pt-6">
                        <h3 className="font-semibold text-stone-600 mb-4">Histórico de Pagamentos</h3>
                      </div>
                    )}

                    {/* Completed/Rejected Payments */}
                    {payments.filter(p => !['PENDENTE', 'AGUARDANDO_LIBERACAO', 'pending'].includes(p.status)).map((payment) => {
                      const paymentUser = users.find(u => u.id === payment.user_id);
                      return (
                        <div 
                          key={payment.id} 
                          className="flex items-center gap-4 p-4 border rounded-xl bg-white"
                          data-testid={`admin-payment-${payment.id}`}
                        >
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium">{payment.study_title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {paymentUser?.name || paymentUser?.email || 'Usuário'} • {formatDate(payment.created_at)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{formatPrice(payment.amount)}</p>
                            <div className="mt-1">{getStatusBadge(payment.status)}</div>
                          </div>
                          {payment.receipt_image && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewReceipt(payment)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Ver
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent value="subscriptions">
            <div className="space-y-6">
              {/* Settings Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Crown className="h-5 w-5 text-purple-600" />
                    Modo de Assinatura
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <p className="text-sm text-muted-foreground">
                    Configure o sistema de assinatura. Quando ativado, os usuários podem pagar uma assinatura 
                    e ter acesso a todos os estudos pagos. Estudos gratuitos continuam gratuitos.
                  </p>

                  {/* Enable/Disable Toggle */}
                  <div className="flex items-center justify-between p-4 border rounded-xl bg-muted/30">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        subscriptionSettings.is_active ? 'bg-purple-100' : 'bg-stone-100'
                      }`}>
                        <Crown className={`h-5 w-5 ${
                          subscriptionSettings.is_active ? 'text-purple-600' : 'text-stone-400'
                        }`} />
                      </div>
                      <div>
                        <p className="font-medium">
                          {subscriptionSettings.is_active ? 'Assinatura ATIVA' : 'Assinatura DESATIVADA'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {subscriptionSettings.is_active 
                            ? 'Usuários podem assinar e acessar todos os estudos' 
                            : 'Sistema de venda por estudo individual está ativo'}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={subscriptionSettings.is_active}
                      onCheckedChange={(checked) => setSubscriptionSettings(prev => ({ ...prev, is_active: checked }))}
                      data-testid="subscription-active-switch"
                    />
                  </div>

                  {/* Prices */}
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="space-y-2 p-4 border rounded-xl">
                      <Label className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Plano Trimestral (3 meses)
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                        <Input
                          type="number"
                          value={subscriptionSettings.price_quarterly}
                          onChange={(e) => setSubscriptionSettings(prev => ({ ...prev, price_quarterly: parseFloat(e.target.value) || 0 }))}
                          className="pl-10"
                          placeholder="0.00"
                          data-testid="price-quarterly"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 p-4 border rounded-xl bg-purple-50 border-purple-200">
                      <Label className="flex items-center gap-2 text-purple-700">
                        <Calendar className="h-4 w-4" />
                        Plano Semestral (6 meses)
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                        <Input
                          type="number"
                          value={subscriptionSettings.price_semiannual}
                          onChange={(e) => setSubscriptionSettings(prev => ({ ...prev, price_semiannual: parseFloat(e.target.value) || 0 }))}
                          className="pl-10"
                          placeholder="0.00"
                          data-testid="price-semiannual"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 p-4 border rounded-xl">
                      <Label className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Plano Anual (12 meses)
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                        <Input
                          type="number"
                          value={subscriptionSettings.price_annual}
                          onChange={(e) => setSubscriptionSettings(prev => ({ ...prev, price_annual: parseFloat(e.target.value) || 0 }))}
                          className="pl-10"
                          placeholder="0.00"
                          data-testid="price-annual"
                        />
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={handleSaveSubscriptionSettings}
                    disabled={savingSubscription}
                    className="w-full"
                    data-testid="save-subscription-settings-btn"
                  >
                    {savingSubscription ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Salvar Configurações
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Active Subscriptions */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-purple-600" />
                      Assinantes Ativos
                    </CardTitle>
                    <Dialog open={showAddSubscriptionDialog} onOpenChange={setShowAddSubscriptionDialog}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="bg-purple-600 hover:bg-purple-700">
                          <UserPlus className="h-4 w-4 mr-2" />
                          Adicionar Assinante
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Adicionar Assinatura</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label>Selecione o Usuário</Label>
                            <select
                              value={selectedUserForSubscription}
                              onChange={(e) => setSelectedUserForSubscription(e.target.value)}
                              className="w-full h-10 px-3 rounded-md border border-input bg-background"
                            >
                              <option value="">Selecione...</option>
                              {users.filter(u => !u.is_admin).map(u => (
                                <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <Label>Tipo de Plano</Label>
                            <select
                              value={selectedPlanType}
                              onChange={(e) => setSelectedPlanType(e.target.value)}
                              className="w-full h-10 px-3 rounded-md border border-input bg-background"
                            >
                              <option value="quarterly">Trimestral (3 meses)</option>
                              <option value="semiannual">Semestral (6 meses)</option>
                              <option value="annual">Anual (12 meses)</option>
                            </select>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setShowAddSubscriptionDialog(false)}>
                            Cancelar
                          </Button>
                          <Button onClick={handleCreateSubscription} className="bg-purple-600 hover:bg-purple-700">
                            Criar Assinatura
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {subscriptions.length === 0 ? (
                    <div className="text-center py-12">
                      <Crown className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                      <p className="text-muted-foreground">Nenhuma assinatura ainda</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Clique em "Adicionar Assinante" após aprovar o pagamento PIX
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {subscriptions.map((sub) => {
                        const isExpired = new Date(sub.end_date) < new Date();
                        const isCancelled = sub.status === 'cancelled';
                        return (
                          <div 
                            key={sub.id}
                            className={`p-4 border rounded-xl ${
                              isCancelled ? 'bg-red-50 border-red-200' :
                              isExpired ? 'bg-stone-50 border-stone-200' :
                              'bg-purple-50 border-purple-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                  isCancelled ? 'bg-red-100' :
                                  isExpired ? 'bg-stone-100' :
                                  'bg-purple-100'
                                }`}>
                                  <Crown className={`h-5 w-5 ${
                                    isCancelled ? 'text-red-600' :
                                    isExpired ? 'text-stone-400' :
                                    'text-purple-600'
                                  }`} />
                                </div>
                                <div>
                                  <p className="font-medium">{sub.user_name}</p>
                                  <p className="text-sm text-muted-foreground">{sub.user_email}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <Badge className={
                                  isCancelled ? 'bg-red-500' :
                                  isExpired ? 'bg-stone-400' :
                                  'bg-purple-500'
                                }>
                                  {isCancelled ? 'Cancelada' :
                                   isExpired ? 'Expirada' :
                                   sub.plan_type === 'quarterly' ? 'Trimestral' :
                                   sub.plan_type === 'semiannual' ? 'Semestral' : 'Anual'}
                                </Badge>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {isExpired || isCancelled ? 'Expirou em' : 'Expira em'}: {new Date(sub.end_date).toLocaleDateString('pt-BR')}
                                </p>
                              </div>
                              {!isCancelled && !isExpired && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleCancelSubscription(sub.id)}
                                  className="ml-4 text-red-600 hover:text-red-700"
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Suggestions Tab */}
          <TabsContent value="suggestions">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-amber-500" />
                  Sugestões dos Usuários
                  {suggestions.filter(s => !s.is_read).length > 0 && (
                    <Badge className="bg-amber-500 ml-2">
                      {suggestions.filter(s => !s.is_read).length} nova{suggestions.filter(s => !s.is_read).length > 1 ? 's' : ''}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {suggestions.length === 0 ? (
                  <div className="text-center py-12">
                    <Lightbulb className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                    <p className="text-muted-foreground">Nenhuma sugestão recebida ainda</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      As sugestões dos usuários aparecerão aqui
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {suggestions.map((suggestion) => (
                      <div 
                        key={suggestion.id} 
                        className={`p-5 border rounded-2xl transition-colors ${
                          suggestion.is_read 
                            ? 'bg-white border-stone-200' 
                            : 'bg-amber-50 border-amber-200'
                        }`}
                        data-testid={`suggestion-${suggestion.id}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            {/* User info */}
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
                                <Users className="h-4 w-4 text-amber-600" />
                              </div>
                              <div>
                                <p className="font-medium text-stone-800">
                                  {suggestion.user_name}
                                </p>
                                <p className="text-xs text-stone-500 flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {suggestion.user_email}
                                </p>
                              </div>
                              {!suggestion.is_read && (
                                <Badge className="bg-amber-500 text-white ml-2">Nova</Badge>
                              )}
                            </div>
                            
                            {/* Suggestion content */}
                            <p className="text-stone-700 leading-relaxed bg-white p-4 rounded-xl border border-stone-100">
                              "{suggestion.content}"
                            </p>
                            
                            {/* Date */}
                            <p className="text-xs text-stone-400 mt-2">
                              {new Date(suggestion.created_at).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                          
                          {/* Actions */}
                          <div className="flex flex-col gap-2">
                            {!suggestion.is_read && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleMarkSuggestionRead(suggestion.id)}
                                className="text-xs"
                              >
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Marcar lida
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteSuggestion(suggestion.id)}
                              className="text-xs text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Excluir
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Devotional Tab */}
          <TabsContent value="devotional">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookHeart className="h-5 w-5 text-rose-600" />
                  Devocional do Dia
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  Configure o devocional que aparecerá na página inicial e na área do usuário.
                  Cole o texto, habilite e ele ficará visível para todos.
                </p>

                {/* Enable/Disable Toggle */}
                <div className="flex items-center justify-between p-4 border rounded-xl bg-muted/30">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      devotionalSettings.is_active ? 'bg-rose-100' : 'bg-stone-100'
                    }`}>
                      <BookHeart className={`h-5 w-5 ${
                        devotionalSettings.is_active ? 'text-rose-600' : 'text-stone-400'
                      }`} />
                    </div>
                    <div>
                      <p className="font-medium">
                        {devotionalSettings.is_active ? 'Devocional Ativo' : 'Devocional Desativado'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {devotionalSettings.is_active 
                          ? 'O devocional está aparecendo para todos' 
                          : 'Ative para exibir o devocional'}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={devotionalSettings.is_active}
                    onCheckedChange={(checked) => setDevotionalSettings(prev => ({ ...prev, is_active: checked }))}
                    data-testid="devotional-active-switch"
                  />
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Título do Devocional</Label>
                    <Input
                      value={devotionalSettings.title}
                      onChange={(e) => setDevotionalSettings(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Ex: A Paz que Excede Todo Entendimento"
                      data-testid="devotional-title-input"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Versículo Bíblico</Label>
                      <Textarea
                        value={devotionalSettings.bible_verse}
                        onChange={(e) => setDevotionalSettings(prev => ({ ...prev, bible_verse: e.target.value }))}
                        placeholder="Ex: E a paz de Deus, que excede todo o entendimento, guardará os vossos corações..."
                        className="min-h-20"
                        data-testid="devotional-verse-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Referência</Label>
                      <Input
                        value={devotionalSettings.bible_reference}
                        onChange={(e) => setDevotionalSettings(prev => ({ ...prev, bible_reference: e.target.value }))}
                        placeholder="Ex: Filipenses 4:7"
                        data-testid="devotional-reference-input"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Reflexão / Mensagem</Label>
                    <Textarea
                      value={devotionalSettings.content}
                      onChange={(e) => setDevotionalSettings(prev => ({ ...prev, content: e.target.value }))}
                      placeholder="Cole aqui a reflexão do devocional..."
                      className="min-h-32"
                      data-testid="devotional-content-input"
                    />
                  </div>

                  <Button
                    onClick={handleSaveDevotional}
                    disabled={savingDevotional}
                    className="w-full"
                    data-testid="save-devotional-btn"
                  >
                    {savingDevotional ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Salvar Devocional
                      </>
                    )}
                  </Button>
                </div>

                {/* Preview */}
                {(devotionalSettings.title || devotionalSettings.content || devotionalSettings.bible_verse) && (
                  <div className="mt-6 p-4 bg-rose-50 rounded-xl border border-rose-200">
                    <h4 className="font-medium mb-3 flex items-center gap-2 text-rose-800">
                      <Eye className="h-4 w-4" />
                      Prévia do Devocional
                    </h4>
                    <div className="bg-white rounded-xl p-6 border border-rose-200">
                      {devotionalSettings.title && (
                        <h5 className="font-bold text-xl text-rose-800 mb-3">
                          {devotionalSettings.title}
                        </h5>
                      )}
                      {devotionalSettings.bible_verse && (
                        <blockquote className="italic text-stone-600 border-l-4 border-rose-300 pl-4 mb-3">
                          "{devotionalSettings.bible_verse}"
                          {devotionalSettings.bible_reference && (
                            <span className="block text-sm font-semibold text-rose-600 mt-1">
                              — {devotionalSettings.bible_reference}
                            </span>
                          )}
                        </blockquote>
                      )}
                      {devotionalSettings.content && (
                        <p className="text-stone-700 whitespace-pre-wrap">
                          {devotionalSettings.content}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Campaign Banner Tab */}
          <TabsContent value="banner">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-amber-600" />
                  Banner de Campanha
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  Configure um banner promocional que aparecerá na página de leitura dos estudos. 
                  Use para anunciar novos lançamentos ou promoções.
                </p>

                {/* Enable/Disable Toggle */}
                <div className="flex items-center justify-between p-4 border rounded-xl bg-muted/30">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      bannerSettings.is_active ? 'bg-green-100' : 'bg-stone-100'
                    }`}>
                      <Megaphone className={`h-5 w-5 ${
                        bannerSettings.is_active ? 'text-green-600' : 'text-stone-400'
                      }`} />
                    </div>
                    <div>
                      <p className="font-medium">
                        {bannerSettings.is_active ? 'Banner Ativo' : 'Banner Desativado'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {bannerSettings.is_active 
                          ? 'O banner está aparecendo para todos os usuários' 
                          : 'Ative para exibir o banner nos estudos'}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={bannerSettings.is_active}
                    onCheckedChange={(checked) => setBannerSettings(prev => ({ ...prev, is_active: checked }))}
                    data-testid="banner-active-switch"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Left Column - Form */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Título do Banner</Label>
                      <Input
                        value={bannerSettings.title}
                        onChange={(e) => setBannerSettings(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="Ex: Em Breve!"
                        data-testid="banner-title-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Descrição / Mensagem</Label>
                      <Textarea
                        value={bannerSettings.description}
                        onChange={(e) => setBannerSettings(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Ex: Novo estudo sobre Apocalipse chegando em março!"
                        className="min-h-24"
                        data-testid="banner-description-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <LinkIcon className="h-4 w-4" />
                        Link (opcional)
                      </Label>
                      <Input
                        value={bannerSettings.link_url}
                        onChange={(e) => setBannerSettings(prev => ({ ...prev, link_url: e.target.value }))}
                        placeholder="Ex: /biblioteca ou https://..."
                        data-testid="banner-link-input"
                      />
                      <p className="text-xs text-muted-foreground">
                        Se preenchido, o banner será clicável
                      </p>
                    </div>

                    <Button
                      onClick={handleSaveBannerSettings}
                      disabled={savingBanner}
                      className="w-full"
                      data-testid="save-banner-btn"
                    >
                      {savingBanner ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Salvar Configurações
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Right Column - Image Upload */}
                  <div className="space-y-4">
                    <Label>Imagem do Banner</Label>
                    {bannerSettings.image_url ? (
                      <div className="space-y-3">
                        <div className="relative rounded-xl overflow-hidden border-2 border-dashed border-primary/30 bg-white">
                          <img 
                            src={getImageUrl(bannerSettings.image_url)}
                            alt="Banner de campanha"
                            className="w-full h-auto object-contain"
                          />
                        </div>
                        <Button
                          variant="outline"
                          onClick={handleDeleteBannerImage}
                          className="w-full text-destructive"
                          data-testid="delete-banner-image-btn"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remover Imagem
                        </Button>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleUploadBannerImage(e.target.files?.[0])}
                          className="hidden"
                          id="banner-image-upload"
                          disabled={uploadingBannerImage}
                        />
                        <label htmlFor="banner-image-upload">
                          <div className={`flex flex-col items-center justify-center gap-3 h-48 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                            uploadingBannerImage 
                              ? 'bg-muted cursor-not-allowed' 
                              : 'hover:bg-muted/50 hover:border-primary'
                          }`}>
                            {uploadingBannerImage ? (
                              <>
                                <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">Enviando...</span>
                              </>
                            ) : (
                              <>
                                <Image className="h-12 w-12 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground text-center px-4">
                                  Clique para enviar a imagem do banner
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  JPG, PNG, WebP (até 10MB)
                                </span>
                              </>
                            )}
                          </div>
                        </label>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground text-center">
                      Recomendado: imagem vertical ou quadrada para melhor visualização
                    </p>
                  </div>
                </div>

                {/* Preview */}
                {(bannerSettings.title || bannerSettings.description || bannerSettings.image_url) && (
                  <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-200">
                    <h4 className="font-medium mb-3 flex items-center gap-2 text-amber-800">
                      <Eye className="h-4 w-4" />
                      Prévia do Banner
                    </h4>
                    <div className="bg-white rounded-xl p-4 border border-amber-200 max-w-sm mx-auto">
                      {bannerSettings.image_url && (
                        <img 
                          src={getImageUrl(bannerSettings.image_url)}
                          alt="Preview"
                          className="w-full h-auto rounded-lg mb-3"
                        />
                      )}
                      {bannerSettings.title && (
                        <h5 className="font-bold text-lg text-amber-800 mb-1">
                          {bannerSettings.title}
                        </h5>
                      )}
                      {bannerSettings.description && (
                        <p className="text-sm text-stone-600">
                          {bannerSettings.description}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Coupons Tab */}
          <TabsContent value="coupons">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="h-5 w-5" />
                  Cupons de Desconto
                </CardTitle>
                <Button 
                  onClick={() => handleOpenCouponDialog()}
                  className="rounded-full"
                  data-testid="add-coupon-btn"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Cupom
                </Button>
              </CardHeader>
              <CardContent>
                {coupons.length === 0 ? (
                  <div className="text-center py-8">
                    <Ticket className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                    <p className="text-muted-foreground">
                      Nenhum cupom cadastrado
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Crie cupons para oferecer descontos aos seus alunos
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {coupons.map((coupon) => (
                      <div 
                        key={coupon.id} 
                        className={`flex items-center gap-4 p-4 border rounded-xl ${!coupon.is_active ? 'opacity-60 bg-muted/30' : ''}`}
                        data-testid={`coupon-${coupon.id}`}
                      >
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          coupon.discount_type === 'percentage' ? 'bg-blue-100' : 'bg-green-100'
                        }`}>
                          {coupon.discount_type === 'percentage' ? (
                            <Percent className="h-6 w-6 text-blue-600" />
                          ) : (
                            <DollarSign className="h-6 w-6 text-green-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <code className="font-bold text-lg bg-muted px-2 py-0.5 rounded">
                              {coupon.code}
                            </code>
                            {!coupon.is_active && (
                              <Badge variant="outline" className="text-muted-foreground">
                                Inativo
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {coupon.discount_type === 'percentage' 
                              ? `${coupon.discount_value}% de desconto`
                              : `R$ ${coupon.discount_value.toFixed(2)} de desconto`
                            }
                            {coupon.description && ` • ${coupon.description}`}
                          </p>
                          <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                            {coupon.max_uses && (
                              <span>Usos: {coupon.times_used || 0}/{coupon.max_uses}</span>
                            )}
                            {coupon.max_uses_per_user && (
                              <span>Limite por usuário: {coupon.max_uses_per_user}</span>
                            )}
                            {coupon.valid_until && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                Válido até: {new Date(coupon.valid_until).toLocaleDateString('pt-BR')}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleToggleCouponActive(coupon)}
                            title={coupon.is_active ? 'Desativar' : 'Ativar'}
                          >
                            {coupon.is_active ? (
                              <XCircle className="h-4 w-4 text-yellow-600" />
                            ) : (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleOpenCouponDialog(coupon)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleDeleteCoupon(coupon.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>Usuários</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users.map((u) => (
                    <div 
                      key={u.id} 
                      className="flex items-center gap-4 p-4 border rounded-xl"
                      data-testid={`admin-user-${u.id}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">{u.name}</h4>
                        <p className="text-sm text-muted-foreground">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-muted-foreground">
                          {u.purchased_studies?.length || 0} estudos
                        </span>
                        {u.is_admin && (
                          <Badge>Admin</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* PIX Settings Tab */}
          <TabsContent value="pix">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-5 w-5" />
                  Configurações do PIX
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  Configure aqui os dados do PIX que aparecerão para os usuários no momento do pagamento.
                </p>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Left Column - Form */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Tipo da Chave PIX</Label>
                      <select
                        value={pixSettings.pix_key_type}
                        onChange={(e) => setPixSettings(prev => ({ ...prev, pix_key_type: e.target.value }))}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background"
                        data-testid="pix-key-type-select"
                      >
                        <option value="email">E-mail</option>
                        <option value="cpf">CPF</option>
                        <option value="cnpj">CNPJ</option>
                        <option value="telefone">Telefone</option>
                        <option value="aleatoria">Chave Aleatória</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label>Chave PIX *</Label>
                      <Input
                        value={pixSettings.pix_key}
                        onChange={(e) => setPixSettings(prev => ({ ...prev, pix_key: e.target.value }))}
                        placeholder="Digite a chave PIX"
                        data-testid="pix-key-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Nome do Beneficiário *</Label>
                      <Input
                        value={pixSettings.beneficiary_name}
                        onChange={(e) => setPixSettings(prev => ({ ...prev, beneficiary_name: e.target.value }))}
                        placeholder="Nome que aparece no PIX"
                        data-testid="pix-beneficiary-input"
                      />
                    </div>

                    <Button
                      onClick={handleSavePixSettings}
                      disabled={savingPix}
                      className="w-full"
                      data-testid="save-pix-settings-btn"
                    >
                      {savingPix ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Salvar Configurações
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Right Column - QR Code */}
                  <div className="space-y-4">
                    <Label>QR Code do PIX</Label>
                      {pixSettings.qr_code_image ? (
                      <div className="space-y-3">
                        <div className="relative aspect-square max-w-[250px] mx-auto rounded-xl overflow-hidden border-2 border-dashed border-primary/30 bg-white p-4">
                          <img 
                            src={getImageUrl(pixSettings.qr_code_image)}
                            alt="QR Code PIX"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <Button
                          variant="outline"
                          onClick={handleDeleteQrCode}
                          className="w-full text-destructive"
                          data-testid="delete-qrcode-btn"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remover QR Code
                        </Button>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleUploadQrCode(e.target.files?.[0])}
                          className="hidden"
                          id="qrcode-upload"
                          disabled={uploadingQrCode}
                        />
                        <label htmlFor="qrcode-upload">
                          <div className={`flex flex-col items-center justify-center gap-3 aspect-square max-w-[250px] mx-auto border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                            uploadingQrCode 
                              ? 'bg-muted cursor-not-allowed' 
                              : 'hover:bg-muted/50 hover:border-primary'
                          }`}>
                            {uploadingQrCode ? (
                              <>
                                <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">Enviando...</span>
                              </>
                            ) : (
                              <>
                                <QrCode className="h-12 w-12 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground text-center px-4">
                                  Clique para enviar a imagem do QR Code
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  JPG, PNG, WebP (até 10MB)
                                </span>
                              </>
                            )}
                          </div>
                        </label>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground text-center">
                      Envie uma imagem clara do QR Code gerado pelo seu banco
                    </p>
                  </div>
                </div>

                {/* Preview */}
                {pixSettings.pix_key && (
                  <div className="mt-6 p-4 bg-muted/50 rounded-xl">
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Prévia (como aparecerá para o usuário)
                    </h4>
                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      {pixSettings.qr_code_image && (
                        <img 
                          src={getImageUrl(pixSettings.qr_code_image)}
                          alt="QR Code"
                          className="w-32 h-32 object-contain bg-white rounded-lg p-2"
                        />
                      )}
                      <div className="flex-1 space-y-2">
                        <p className="text-sm"><strong>Beneficiário:</strong> {pixSettings.beneficiary_name}</p>
                        <p className="text-sm"><strong>Chave PIX ({pixSettings.pix_key_type}):</strong></p>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 p-2 bg-background rounded border text-sm break-all">
                            {pixSettings.pix_key}
                          </code>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard.writeText(pixSettings.pix_key);
                              toast.success('Chave copiada!');
                            }}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* WhatsApp Settings Tab */}
          <TabsContent value="whatsapp">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-green-600" />
                  Configurações do WhatsApp
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  Configure o número de WhatsApp que aparecerá no botão de contato em todo o site.
                </p>

                <div className="max-w-md space-y-4">
                  <div className="space-y-2">
                    <Label>Número do WhatsApp *</Label>
                    <div className="flex gap-2">
                      <div className="flex items-center px-3 bg-muted rounded-l-md border border-r-0">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <Input
                        value={whatsappSettings.whatsapp_number}
                        onChange={(e) => setWhatsappSettings(prev => ({ ...prev, whatsapp_number: e.target.value }))}
                        placeholder="5511999999999"
                        className="rounded-l-none"
                        data-testid="whatsapp-number-input"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Inclua o código do país (55 para Brasil) e DDD. Exemplo: 5511999999999
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Mensagem Padrão</Label>
                    <Textarea
                      value={whatsappSettings.whatsapp_message}
                      onChange={(e) => setWhatsappSettings(prev => ({ ...prev, whatsapp_message: e.target.value }))}
                      placeholder="Olá! Gostaria de saber mais sobre os estudos bíblicos."
                      className="min-h-20"
                      data-testid="whatsapp-message-input"
                    />
                    <p className="text-xs text-muted-foreground">
                      Mensagem que será pré-preenchida quando o usuário clicar no botão
                    </p>
                  </div>

                  <Button
                    onClick={handleSaveWhatsappSettings}
                    disabled={savingWhatsapp}
                    className="w-full bg-green-600 hover:bg-green-700"
                    data-testid="save-whatsapp-settings-btn"
                  >
                    {savingWhatsapp ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Salvar Configurações
                      </>
                    )}
                  </Button>
                </div>

                {/* Preview */}
                {whatsappSettings.whatsapp_number && (
                  <div className="mt-6 p-4 bg-green-50 rounded-xl border border-green-200">
                    <h4 className="font-medium mb-3 flex items-center gap-2 text-green-800">
                      <Eye className="h-4 w-4" />
                      Prévia do Botão WhatsApp
                    </h4>
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center shadow-lg">
                        <MessageCircle className="h-7 w-7 text-white" fill="white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-green-800">
                          Número: +{whatsappSettings.whatsapp_number}
                        </p>
                        <p className="text-xs text-green-600 mt-1">
                          O botão aparecerá no canto inferior direito de todas as páginas
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {!whatsappSettings.whatsapp_number && (
                  <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                    <p className="text-sm text-amber-800 flex items-center gap-2">
                      <MessageCircle className="h-4 w-4" />
                      Configure o número do WhatsApp para ativar o botão de contato no site
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Study Dialog */}
      <Dialog open={showStudyDialog} onOpenChange={setShowStudyDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingStudy ? 'Editar Estudo' : 'Novo Estudo'}
            </DialogTitle>
            <DialogDescription>
              Preencha os campos abaixo para {editingStudy ? 'atualizar o' : 'criar um novo'} estudo.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Título *</Label>
                <Input
                  value={studyForm.title}
                  onChange={(e) => setStudyForm({ ...studyForm, title: e.target.value })}
                  placeholder="Título do estudo"
                  data-testid="study-form-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Ordem</Label>
                <Input
                  type="number"
                  value={studyForm.order}
                  onChange={(e) => setStudyForm({ ...studyForm, order: e.target.value })}
                  data-testid="study-form-order"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Descrição *</Label>
              <Textarea
                value={studyForm.description}
                onChange={(e) => setStudyForm({ ...studyForm, description: e.target.value })}
                placeholder="Breve descrição do estudo"
                className="min-h-20"
                data-testid="study-form-description"
              />
            </div>

            <div className="space-y-2">
              <Label>Texto de Prévia (para estudos pagos)</Label>
              <Textarea
                value={studyForm.preview_text}
                onChange={(e) => setStudyForm({ ...studyForm, preview_text: e.target.value })}
                placeholder="Este texto será exibido para usuários que ainda não compraram o estudo. Use para dar uma amostra do conteúdo."
                className="min-h-24"
                data-testid="study-form-preview-text"
              />
              <p className="text-sm text-muted-foreground">
                Deixe em branco para estudos gratuitos. Este texto aparece na página de prévia do estudo.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Conteúdo *</Label>
                {studyForm.content && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(studyForm.content);
                      toast.success('Conteúdo copiado!');
                    }}
                    className="h-8 text-xs"
                    data-testid="copy-content-btn"
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copiar Conteúdo
                  </Button>
                )}
              </div>
              <Textarea
                value={studyForm.content}
                onChange={(e) => setStudyForm({ ...studyForm, content: e.target.value })}
                placeholder="Conteúdo completo do estudo (suporta Markdown)"
                className="min-h-40 font-mono text-sm"
                data-testid="study-form-content"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Price field - hidden when is_free */}
              {!studyForm.is_free && (
                <div className="space-y-2">
                  <Label>Preço (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={studyForm.price}
                    onChange={(e) => setStudyForm({ ...studyForm, price: e.target.value })}
                    placeholder="0.00"
                    data-testid="study-form-price"
                  />
                </div>
              )}
              <div className={`space-y-2 ${studyForm.is_free ? 'col-span-2' : ''}`}>
                <Label className="flex items-center gap-2">
                  Estudo Gratuito
                  {studyForm.is_free && (
                    <Badge className="bg-emerald-100 text-emerald-700">GRATUITO</Badge>
                  )}
                </Label>
                <div className="flex items-center gap-3 h-10">
                  <Switch
                    checked={studyForm.is_free}
                    onCheckedChange={(checked) => setStudyForm({ 
                      ...studyForm, 
                      is_free: checked,
                      price: checked ? 0 : studyForm.price 
                    })}
                    data-testid="study-form-is-free"
                  />
                  <span className="text-sm text-muted-foreground">
                    {studyForm.is_free ? 'Sim - Acesso livre para todos' : 'Não - Requer pagamento'}
                  </span>
                </div>
              </div>

              {/* Featured on Home */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  Destacar na Home
                  {studyForm.featured_home && (
                    <Badge className="bg-amber-100 text-amber-700">DESTAQUE</Badge>
                  )}
                </Label>
                <div className="flex items-center gap-3 h-10">
                  <Switch
                    checked={studyForm.featured_home || false}
                    onCheckedChange={(checked) => setStudyForm({ 
                      ...studyForm, 
                      featured_home: checked
                    })}
                    data-testid="study-form-featured"
                  />
                  <span className="text-sm text-muted-foreground">
                    {studyForm.featured_home ? 'Sim - Aparece na vitrine da homepage' : 'Não - Usa modo automático'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Imagem de Capa</Label>
              {editingStudy ? (
                <div className="space-y-3">
                  {studyForm.cover_image ? (
                    <div className="space-y-3">
                      <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                        <img 
                          src={getImageUrl(studyForm.cover_image)} 
                          alt="Capa do estudo"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentNode.innerHTML = '<div class="flex items-center justify-center h-full text-muted-foreground">Erro ao carregar imagem</div>';
                          }}
                        />
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteCover(editingStudy.id)}
                          className="absolute top-2 right-2"
                        >
                          <X className="h-4 w-4 mr-1" />
                          Remover
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleUploadCover(editingStudy.id, e.target.files?.[0])}
                          className="hidden"
                          id="cover-upload-form"
                          disabled={uploadingCover}
                        />
                        <label htmlFor="cover-upload-form">
                          <div className={`flex flex-col items-center justify-center gap-2 h-32 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                            uploadingCover 
                              ? 'bg-muted cursor-not-allowed' 
                              : 'hover:bg-muted/50 hover:border-primary'
                          }`}>
                            {uploadingCover ? (
                              <>
                                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">Enviando...</span>
                              </>
                            ) : (
                              <>
                                <Image className="h-8 w-8 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">Clique para enviar imagem</span>
                                <span className="text-xs text-muted-foreground">(JPG, PNG, WebP ou GIF)</span>
                              </>
                            )}
                          </div>
                        </label>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-background px-2 text-muted-foreground">ou use URL</span>
                        </div>
                      </div>
                      <Input
                        value={studyForm.cover_image}
                        onChange={(e) => setStudyForm({ ...studyForm, cover_image: e.target.value })}
                        placeholder="https://exemplo.com/imagem.jpg"
                        data-testid="study-form-cover-url"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Salve o estudo primeiro, depois adicione a capa por upload.
                  </p>
                  <Input
                    value={studyForm.cover_image}
                    onChange={(e) => setStudyForm({ ...studyForm, cover_image: e.target.value })}
                    placeholder="https://exemplo.com/imagem.jpg (ou envie após criar)"
                    data-testid="study-form-cover"
                  />
                </div>
              )}
            </div>

            <div className="space-y-4 p-4 border rounded-xl bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-base font-semibold">Áudio do Estudo</Label>
                  <p className="text-sm text-muted-foreground">
                    Habilite para exibir o player de áudio na página do estudo
                  </p>
                </div>
                <Switch
                  checked={studyForm.audio_enabled}
                  onCheckedChange={(checked) => setStudyForm({ ...studyForm, audio_enabled: checked })}
                  data-testid="audio-enabled-switch"
                />
              </div>
              
              {studyForm.audio_enabled && (
                <div className="space-y-3 pt-2 border-t">
                  <Label className="text-sm">Arquivo de Áudio</Label>
                  {editingStudy ? (
                    <>
                      {studyForm.audio_url ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                            <Music className="h-5 w-5 text-green-600" />
                            <span className="text-sm text-green-700 flex-1">Áudio anexado</span>
                            <audio 
                              src={getImageUrl(studyForm.audio_url)} 
                              controls 
                              className="h-8"
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteAudio(editingStudy.id)}
                              className="text-destructive"
                              title="Remover áudio"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          {/* Option to replace audio */}
                          <div className="relative">
                            <input
                              type="file"
                              accept="audio/*"
                              onChange={(e) => handleUploadAudio(editingStudy.id, e.target.files?.[0])}
                              className="hidden"
                              id="audio-replace-form"
                              disabled={uploadingAudio}
                            />
                            <label htmlFor="audio-replace-form">
                              <div className={`flex items-center justify-center gap-2 h-12 border-2 border-dashed rounded-xl cursor-pointer transition-colors text-sm ${
                                uploadingAudio 
                                  ? 'bg-muted cursor-not-allowed' 
                                  : 'hover:bg-muted/50 hover:border-amber-500'
                              }`}>
                                {uploadingAudio ? (
                                  <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Enviando áudio...
                                  </>
                                ) : (
                                  <>
                                    <Upload className="h-4 w-4" />
                                    Clique aqui para trocar o áudio
                                  </>
                                )}
                              </div>
                            </label>
                          </div>
                        </div>
                      ) : (
                        <div className="relative">
                          <input
                            type="file"
                            accept="audio/*"
                            onChange={(e) => handleUploadAudio(editingStudy.id, e.target.files?.[0])}
                            className="hidden"
                            id="audio-upload-form"
                            disabled={uploadingAudio}
                          />
                          <label htmlFor="audio-upload-form">
                            <div className={`flex items-center justify-center gap-2 h-14 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                              uploadingAudio 
                                ? 'bg-muted cursor-not-allowed' 
                                : 'hover:bg-muted/50 hover:border-primary'
                            }`}>
                              {uploadingAudio ? (
                                <>
                                  <Loader2 className="h-5 w-5 animate-spin" />
                                  Enviando áudio...
                                </>
                              ) : (
                                <>
                                  <Upload className="h-5 w-5" />
                                  Clique para enviar arquivo de áudio (MP3, WAV, OGG, M4A)
                                </>
                              )}
                            </div>
                          </label>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
                      Salve o estudo primeiro, depois adicione o áudio.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Quiz / Teste de Aprendizado Section */}
            <div className="space-y-4 p-4 border rounded-xl bg-blue-50/50">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-base font-semibold">Teste de Aprendizado</Label>
                  <p className="text-sm text-muted-foreground">
                    Habilite para adicionar um teste com perguntas e gabarito
                  </p>
                </div>
                <Switch
                  checked={studyForm.quiz_enabled}
                  onCheckedChange={(checked) => setStudyForm({ ...studyForm, quiz_enabled: checked })}
                  data-testid="quiz-enabled-switch"
                />
              </div>
              
              {studyForm.quiz_enabled && (
                <div className="space-y-4 pt-3 border-t">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Perguntas (Múltipla Escolha)</Label>
                    <p className="text-xs text-muted-foreground">
                      Cole as perguntas com as alternativas A, B, C, D (uma pergunta por bloco)
                    </p>
                    <Textarea
                      value={studyForm.quiz_questions}
                      onChange={(e) => setStudyForm({ ...studyForm, quiz_questions: e.target.value })}
                      placeholder="Cole aqui as perguntas..."
                      className="min-h-48 font-mono text-sm"
                      data-testid="quiz-questions"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Gabarito</Label>
                    <p className="text-xs text-muted-foreground">
                      Formato: 1 – C, 2 – B (uma resposta por linha)
                    </p>
                    <Textarea
                      value={studyForm.quiz_answers}
                      onChange={(e) => setStudyForm({ ...studyForm, quiz_answers: e.target.value })}
                      placeholder="Cole aqui o gabarito..."
                      className="min-h-24 font-mono text-sm"
                      data-testid="quiz-answers"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowStudyDialog(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveStudy}
              disabled={saving}
              data-testid="study-form-submit"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={showReceiptDialog} onOpenChange={setShowReceiptDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Comprovante de Pagamento</DialogTitle>
            <DialogDescription>
              {selectedPayment?.study_title}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment?.receipt_image && (
            <div className="mt-4">
              <img
                src={selectedPayment.receipt_image}
                alt="Comprovante"
                className="w-full rounded-lg"
              />
            </div>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowReceiptDialog(false)}
            >
              Fechar
            </Button>
            {(selectedPayment?.status === 'PENDENTE' || selectedPayment?.status === 'AGUARDANDO_LIBERACAO' || selectedPayment?.status === 'pending') && (
              <>
                <Button
                  onClick={() => {
                    handleApprovePayment(selectedPayment.id);
                    setShowReceiptDialog(false);
                  }}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Aprovar
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    handleRejectPayment(selectedPayment.id);
                    setShowReceiptDialog(false);
                  }}
                  className="text-destructive"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Rejeitar
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Coupon Dialog */}
      <Dialog open={showCouponDialog} onOpenChange={setShowCouponDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCoupon ? 'Editar Cupom' : 'Novo Cupom'}
            </DialogTitle>
            <DialogDescription>
              {editingCoupon ? 'Atualize as informações do cupom' : 'Crie um novo cupom de desconto'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Código do Cupom *</Label>
              <Input
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                placeholder="EX: DESCONTO10"
                className="font-mono uppercase"
                data-testid="coupon-form-code"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tipo de Desconto</Label>
                <select
                  value={couponForm.discount_type}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  data-testid="coupon-form-type"
                >
                  <option value="percentage">Percentual (%)</option>
                  <option value="fixed">Valor Fixo (R$)</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Valor do Desconto *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {couponForm.discount_type === 'percentage' ? '%' : 'R$'}
                  </span>
                  <Input
                    type="number"
                    step={couponForm.discount_type === 'percentage' ? '1' : '0.01'}
                    min="0"
                    max={couponForm.discount_type === 'percentage' ? '100' : undefined}
                    value={couponForm.discount_value}
                    onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })}
                    className="pl-10"
                    data-testid="coupon-form-value"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Descrição (opcional)</Label>
              <Input
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                placeholder="Ex: Promoção de Natal"
                data-testid="coupon-form-description"
              />
            </div>

            <div className="border-t pt-4">
              <p className="text-sm font-medium mb-3 text-muted-foreground">
                Restrições (opcional)
              </p>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Máx. usos totais</Label>
                  <Input
                    type="number"
                    min="1"
                    value={couponForm.max_uses}
                    onChange={(e) => setCouponForm({ ...couponForm, max_uses: e.target.value })}
                    placeholder="Ilimitado"
                    data-testid="coupon-form-max-uses"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Máx. por usuário</Label>
                  <Input
                    type="number"
                    min="1"
                    value={couponForm.max_uses_per_user}
                    onChange={(e) => setCouponForm({ ...couponForm, max_uses_per_user: e.target.value })}
                    placeholder="Ilimitado"
                    data-testid="coupon-form-max-per-user"
                  />
                </div>
              </div>

              <div className="space-y-2 mt-4">
                <Label className="text-sm">Válido até</Label>
                <Input
                  type="date"
                  value={couponForm.valid_until}
                  onChange={(e) => setCouponForm({ ...couponForm, valid_until: e.target.value })}
                  data-testid="coupon-form-valid-until"
                />
              </div>

              <div className="flex items-center gap-2 mt-4">
                <Switch
                  checked={couponForm.is_active}
                  onCheckedChange={(checked) => setCouponForm({ ...couponForm, is_active: checked })}
                  data-testid="coupon-form-active"
                />
                <Label className="text-sm">Cupom ativo</Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCouponDialog(false)}
              disabled={savingCoupon}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveCoupon}
              disabled={savingCoupon}
              data-testid="coupon-form-submit"
            >
              {savingCoupon ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPage;
