import { MessageCircle } from 'lucide-react';

const WHATSAPP_NUMBER = '5511999999999'; // Configure this
const DEFAULT_MESSAGE = 'Olá! Gostaria de saber mais sobre os estudos bíblicos.';

export const WhatsAppButton = ({ message = DEFAULT_MESSAGE }) => {
  const handleClick = () => {
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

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
