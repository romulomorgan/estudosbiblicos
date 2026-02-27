import { Link } from 'react-router-dom';
import { Card, CardContent, CardFooter } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { BookOpen, Headphones, Lock, CheckCircle, Clock } from 'lucide-react';

export const StudyCard = ({ study, hasAccess = false, isPurchased = false, pendingPayment = null, isAdmin = false }) => {
  const { id, title, description, price, is_free, audio_url, cover_image } = study;

  const formatPrice = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Build full cover URL
  const fullCoverUrl = cover_image?.startsWith('/uploads') 
    ? cover_image
    : cover_image;

  // Check if payment is pending approval
  const isAwaitingApproval = pendingPayment && 
    ['AGUARDANDO_LIBERACAO', 'pending'].includes(pendingPayment.status) && 
    pendingPayment.receipt_image;

  const isPendingPayment = pendingPayment && 
    ['PENDENTE', 'pending'].includes(pendingPayment.status) && 
    !pendingPayment.receipt_image;
  
  // Determine if user really has access (not just admin preview)
  const realAccess = is_free || isPurchased;
  const adminOnlyAccess = isAdmin && !realAccess;

  return (
    <Card 
      className="group overflow-hidden card-hover border-border/50 bg-card"
      data-testid={`study-card-${id}`}
    >
      {/* Cover Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {fullCoverUrl ? (
          <img
            src={fullCoverUrl}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-primary/5">
            <BookOpen className="h-16 w-16 text-primary/30" />
          </div>
        )}
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex gap-2">
          {is_free && (
            <Badge 
              className="free-badge bg-green-600 text-white font-bold px-3 py-1 text-sm"
              data-testid={`free-badge-${id}`}
            >
              GRATUITO
            </Badge>
          )}
          {audio_url && (
            <Badge variant="secondary" className="bg-white/90 backdrop-blur-sm">
              <Headphones className="h-3 w-3 mr-1" />
              Áudio
            </Badge>
          )}
        </div>

        {/* Access Status */}
        {realAccess && !is_free && (
          <div className="absolute top-3 right-3">
            <Badge className="bg-green-600 text-white">
              <CheckCircle className="h-3 w-3 mr-1" />
              Liberado
            </Badge>
          </div>
        )}
        
        {/* Admin Preview Status */}
        {adminOnlyAccess && (
          <div className="absolute top-3 right-3">
            <Badge className="bg-gray-600 text-white">
              Admin
            </Badge>
          </div>
        )}
        
        {/* Awaiting Approval Status */}
        {isAwaitingApproval && !realAccess && !adminOnlyAccess && (
          <div className="absolute top-3 right-3">
            <Badge className="bg-blue-500 text-white">
              <Clock className="h-3 w-3 mr-1" />
              Em análise
            </Badge>
          </div>
        )}
      </div>

      <CardContent className="p-5">
        <h3 className="font-semibold text-lg mb-2 line-clamp-2 group-hover:text-primary transition-colors">
          {title}
        </h3>
        <p className="text-muted-foreground text-sm line-clamp-2">
          {description}
        </p>
      </CardContent>

      <CardFooter className="px-5 pb-5 pt-0 flex items-center justify-between">
        {/* Price or Status */}
        {is_free ? (
          <span className="text-green-600 font-medium text-sm flex items-center gap-1">
            <CheckCircle className="h-4 w-4" />
            Acesso livre
          </span>
        ) : realAccess ? (
          <span className="text-green-600 font-medium text-sm flex items-center gap-1">
            <CheckCircle className="h-4 w-4" />
            Acesso liberado
          </span>
        ) : adminOnlyAccess ? (
          <span className="text-gray-500 font-medium text-sm">
            {formatPrice(price)} (Admin)
          </span>
        ) : isAwaitingApproval ? (
          <span className="text-blue-600 font-medium text-sm flex items-center gap-1">
            <Clock className="h-4 w-4" />
            Aguardando liberação
          </span>
        ) : (
          <span className="font-bold text-primary text-lg">
            {formatPrice(price)}
          </span>
        )}
        
        {/* Action Button */}
        <Link to={realAccess || is_free || adminOnlyAccess ? `/estudo/${id}` : `/pagamento/${id}`}>
          <Button 
            className="rounded-full px-5 btn-hover-lift"
            variant={realAccess || is_free ? "default" : "outline"}
            data-testid={`study-btn-${id}`}
          >
            {is_free || realAccess ? (
              <>
                <BookOpen className="h-4 w-4 mr-2" />
                Estudar
              </>
            ) : adminOnlyAccess ? (
              <>
                <BookOpen className="h-4 w-4 mr-2" />
                Visualizar
              </>
            ) : isAwaitingApproval ? (
              <>
                <Clock className="h-4 w-4 mr-2" />
                Ver Status
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 mr-2" />
                Adquirir
              </>
            )}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

export default StudyCard;
