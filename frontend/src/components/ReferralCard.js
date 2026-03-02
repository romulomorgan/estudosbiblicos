import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { toast } from 'sonner';
import { 
  Gift, 
  Share2, 
  Copy, 
  Check,
  Users,
  Percent,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ReferralCard = ({ variant = 'full' }) => {
  const { user } = useAuth();
  const [discounts, setDiscounts] = useState({ available: [], used: [], total_available: 0, total_used: 0 });
  const [linkCopied, setLinkCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDiscounts();
    }
  }, [user]);

  const fetchDiscounts = async () => {
    try {
      const response = await axios.get(`${API}/referral/discounts`);
      setDiscounts(response.data);
    } catch (error) {
      console.error('Error fetching discounts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Generate referral link
  const getReferralLink = () => {
    const userName = user?.name ? encodeURIComponent(user.name) : '';
    const userId = user?.id || '';
    let url = `${window.location.origin}/convite`;
    const params = [];
    if (userName) params.push(`by=${userName}`);
    if (userId) params.push(`ref=${userId}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return url;
  };

  const getShareMessage = () => {
    return `Venha conhecer o Portal de Estudo Bíblico Interativo! Cadastre-se gratuitamente e aprenda mais sobre a Palavra de Deus.`;
  };

  const handleShareWhatsApp = () => {
    const message = encodeURIComponent(`${getShareMessage()}\n\n${getReferralLink()}`);
    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  const handleShareFacebook = () => {
    const url = encodeURIComponent(getReferralLink());
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${encodeURIComponent(getShareMessage())}`, '_blank');
  };

  const handleShareInstagram = () => {
    const message = `${getShareMessage()}\n\n${getReferralLink()}`;
    navigator.clipboard.writeText(message);
    toast.success('Texto copiado! Cole no Instagram para compartilhar.');
  };

  const handleShareTikTok = () => {
    const message = `${getShareMessage()}\n\n${getReferralLink()}`;
    navigator.clipboard.writeText(message);
    toast.success('Texto copiado! Cole no TikTok para compartilhar.');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(getReferralLink());
    setLinkCopied(true);
    toast.success('Link copiado para a área de transferência!');
    setTimeout(() => setLinkCopied(false), 3000);
  };

  const totalReferrals = discounts.total_available + discounts.total_used;

  // Compact version for smaller spaces
  if (variant === 'compact') {
    return (
      <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-200 flex items-center justify-center">
                <Gift className="h-5 w-5 text-green-700" />
              </div>
              <div>
                <p className="font-semibold text-green-800">Indique e Ganhe!</p>
                <p className="text-sm text-green-600">
                  {discounts.total_available > 0 
                    ? `${discounts.total_available} desconto${discounts.total_available > 1 ? 's' : ''} disponível${discounts.total_available > 1 ? 'is' : ''}`
                    : '10% de desconto por indicação'
                  }
                </p>
              </div>
            </div>
            <Button
              onClick={handleCopyLink}
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white rounded-xl"
            >
              {linkCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Full version
  return (
    <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50" data-testid="referral-card">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-3 text-green-800">
          <div className="w-10 h-10 rounded-xl bg-green-200 flex items-center justify-center">
            <Gift className="h-5 w-5 text-green-700" />
          </div>
          Indique e Ganhe 10% de Desconto!
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-green-700">
          Compartilhe o Portal de Estudo Bíblico com seus amigos e familiares. 
          Quando alguém se cadastrar através do seu link, você ganha <strong>10% de desconto</strong> para usar na compra de qualquer estudo!
        </p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/60 rounded-xl p-3 text-center border border-green-200">
            <div className="flex items-center justify-center gap-2 text-green-700 mb-1">
              <Users className="h-4 w-4" />
              <span className="text-2xl font-bold">{totalReferrals}</span>
            </div>
            <p className="text-xs text-green-600">Pessoas indicadas</p>
          </div>
          <div className="bg-white/60 rounded-xl p-3 text-center border border-green-200">
            <div className="flex items-center justify-center gap-2 text-green-700 mb-1">
              <Percent className="h-4 w-4" />
              <span className="text-2xl font-bold">{discounts.total_available}</span>
            </div>
            <p className="text-xs text-green-600">Descontos disponíveis</p>
          </div>
        </div>

        {/* Share Buttons */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-green-800">Compartilhe seu link:</p>
          <div className="flex flex-wrap gap-2">
            {/* WhatsApp */}
            <Button
              onClick={handleShareWhatsApp}
              size="sm"
              className="bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl px-4"
              data-testid="referral-whatsapp-btn"
            >
              <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              WhatsApp
            </Button>
            
            {/* Facebook */}
            <Button
              onClick={handleShareFacebook}
              size="sm"
              className="bg-[#1877F2] hover:bg-[#0d65d9] text-white rounded-xl px-4"
              data-testid="referral-facebook-btn"
            >
              <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              Facebook
            </Button>
            
            {/* Instagram */}
            <Button
              onClick={handleShareInstagram}
              size="sm"
              className="bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] hover:opacity-90 text-white rounded-xl px-4"
              data-testid="referral-instagram-btn"
            >
              <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
              </svg>
              Instagram
            </Button>
            
            {/* TikTok */}
            <Button
              onClick={handleShareTikTok}
              size="sm"
              className="bg-black hover:bg-gray-800 text-white rounded-xl px-4"
              data-testid="referral-tiktok-btn"
            >
              <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
              </svg>
              TikTok
            </Button>
            
            {/* Copy Link */}
            <Button
              onClick={handleCopyLink}
              size="sm"
              variant="outline"
              className="border-green-300 text-green-700 hover:bg-green-100 rounded-xl px-4"
              data-testid="referral-copy-btn"
            >
              {linkCopied ? (
                <>
                  <Check className="h-4 w-4 mr-2 text-green-600" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Link
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Show available discounts details */}
        {discounts.total_available > 0 && (
          <div className="pt-2">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="flex items-center gap-2 text-sm text-green-700 hover:text-green-800 font-medium"
            >
              {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              Ver meus descontos ({discounts.total_available})
            </button>
            
            {showDetails && (
              <div className="mt-3 space-y-2">
                {discounts.available.map((discount) => (
                  <div
                    key={discount.id}
                    className="flex items-center justify-between p-3 bg-white rounded-xl border border-green-200"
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
                  </div>
                ))}
                <p className="text-xs text-green-600 mt-2">
                  Use seus descontos na página de compra de qualquer estudo pago.
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export { ReferralCard };
