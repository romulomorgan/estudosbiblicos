import { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const DEFAULT_MESSAGE = 'Olá! Gostaria de saber mais sobre os estudos bíblicos.';

export const WhatsAppButton = ({ message }) => {
  const [whatsappConfig, setWhatsappConfig] = useState(null);

  useEffect(() => {
    fetchWhatsAppConfig();
  }, []);

  const fetchWhatsAppConfig = async () => {
    try {
      const response = await axios.get(`${API}/whatsapp-info`);
      if (response.data.configured) {
        setWhatsappConfig(response.data);
      }
    } catch (error) {
      console.error('Error fetching WhatsApp config:', error);
    }
  };

  const handleClick = () => {
    if (!whatsappConfig?.whatsapp_number) return;
    
    const finalMessage = message || whatsappConfig.whatsapp_message || DEFAULT_MESSAGE;
    const encodedMessage = encodeURIComponent(finalMessage);
    const whatsappUrl = `https://wa.me/${whatsappConfig.whatsapp_number}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  // Don't render if not configured
  if (!whatsappConfig?.whatsapp_number) {
    return null;
  }

  return (
    <button
      onClick={handleClick}
      className="whatsapp-btn"
      data-testid="whatsapp-btn"
      aria-label="Contato via WhatsApp"
    >
      <MessageCircle className="h-7 w-7" fill="currentColor" />
    </button>
  );
};

export default WhatsAppButton;
