import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Headphones, 
  PenTool, 
  Download, 
  Plus, 
  Trash2,
  Type,
  BookOpen,
  Clock,
  ChevronRight,
  Quote,
  Lock,
  ShoppingCart,
  CheckCircle,
  Loader2,
  Save,
  X,
  MessageSquarePlus,
  FileText,
  FileDown,
  FileCheck,
  RotateCcw,
  Award,
  Megaphone,
  ExternalLink,
  Share2,
  Copy,
  Check
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const StudyReaderPage = () => {
  const { studyId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [study, setStudy] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [activeTab, setActiveTab] = useState('content'); // content, audio, notes, quiz
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [fontSize, setFontSize] = useState('medium');
  const [readingProgress, setReadingProgress] = useState(0);
  
  // Floating notes panel state
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  
  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);
  const [quizResults, setQuizResults] = useState({}); // Track which answers are correct

  // Certificate state
  const [canGetCertificate, setCanGetCertificate] = useState(false);
  const [downloadingCertificate, setDownloadingCertificate] = useState(false);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Campaign banner state
  const [campaignBanner, setCampaignBanner] = useState(null);

  useEffect(() => {
    fetchStudy();
    fetchCampaignBanner();
  }, [studyId]);

  const fetchCampaignBanner = async () => {
    try {
      const response = await axios.get(`${API}/campaign-banner`);
      if (response.data.is_active) {
        setCampaignBanner(response.data);
      }
    } catch (error) {
      console.error('Error fetching campaign banner:', error);
    }
  };

  useEffect(() => {
    if (study && user) {
      checkAccess();
      fetchNotes();
    } else if (study && study.is_free) {
      setHasAccess(true);
    }
  }, [study, user]);

  useEffect(() => {
    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight - windowHeight;
      const scrollTop = window.scrollY;
      const progress = (scrollTop / documentHeight) * 100;
      setReadingProgress(Math.min(progress, 100));
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchStudy = async () => {
    try {
      const response = await axios.get(`${API}/studies/${studyId}`);
      setStudy(response.data);
      
      // If study is free, grant access immediately
      if (response.data.is_free) {
        setHasAccess(true);
      }
    } catch (error) {
      console.error('Error fetching study:', error);
      toast.error('Estudo não encontrado');
      navigate('/biblioteca');
    } finally {
      setLoading(false);
    }
  };

  const checkAccess = async () => {
    try {
      const response = await axios.get(`${API}/studies/${studyId}/access`);
      setHasAccess(response.data.has_access);
    } catch (error) {
      console.error('Error checking access:', error);
      setHasAccess(false);
    }
  };

  const fetchNotes = async () => {
    try {
      const response = await axios.get(`${API}/notes/study/${studyId}`);
      setNotes(response.data);
    } catch (error) {
      console.error('Error fetching notes:', error);
    }
  };

  const handleSaveNote = async () => {
    if (!newNote.trim()) {
      toast.error('Digite sua anotação');
      return;
    }

    setSavingNote(true);
    try {
      const response = await axios.post(`${API}/notes`, {
        study_id: studyId,
        content: newNote.trim()
      });
      setNotes([response.data, ...notes]);
      setNewNote('');
      toast.success('Anotação salva!');
      // Close floating panel after saving if open
      if (showNotesPanel) {
        setShowNotesPanel(false);
      }
    } catch (error) {
      toast.error('Erro ao salvar anotação');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await axios.delete(`${API}/notes/${noteId}`);
      setNotes(notes.filter(n => n.id !== noteId));
      toast.success('Anotação excluída');
    } catch (error) {
      toast.error('Erro ao excluir anotação');
    }
  };

  // Download Study as HTML
  const handleDownloadStudy = () => {
    if (!study || !hasAccess) {
      toast.error('Você não tem acesso para baixar este estudo');
      return;
    }
    
    // Convert markdown to HTML
    const convertToHtml = (content) => {
      if (!content) return '';
      
      return content
        .split('\n')
        .map(line => {
          // H1
          if (line.startsWith('# ')) {
            return `<h1 style="font-size: 28px; font-weight: bold; margin: 30px 0 15px 0; color: #1a1a1a; border-bottom: 2px solid #d97706; padding-bottom: 10px;">${line.slice(2)}</h1>`;
          }
          // H2
          if (line.startsWith('## ')) {
            return `<h2 style="font-size: 22px; font-weight: bold; margin: 25px 0 12px 0; color: #292524;">${line.slice(3)}</h2>`;
          }
          // H3
          if (line.startsWith('### ')) {
            return `<h3 style="font-size: 18px; font-weight: bold; margin: 20px 0 10px 0; color: #44403c;">${line.slice(4)}</h3>`;
          }
          // Blockquote
          if (line.startsWith('> ')) {
            return `<blockquote style="border-left: 4px solid #d97706; padding: 15px 20px; margin: 20px 0; background: #fffbeb; font-style: italic; color: #78716c;">${line.slice(2)}</blockquote>`;
          }
          // List item
          if (line.startsWith('- ')) {
            return `<li style="margin: 8px 0; padding-left: 10px;">${line.slice(2)}</li>`;
          }
          // Empty line
          if (line.trim() === '') {
            return '<br/>';
          }
          // Bold text
          const boldLine = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
          return `<p style="margin: 12px 0; line-height: 1.8; color: #44403c;">${boldLine}</p>`;
        })
        .join('\n');
    };

    const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${study.title} - Portal de Estudo Bíblico</title>
  <style>
    body {
      font-family: 'Georgia', serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
      background: #fafaf9;
      color: #292524;
    }
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 2px solid #d97706;
    }
    .header h1 {
      font-size: 32px;
      color: #1a1a1a;
      margin-bottom: 10px;
    }
    .header p {
      color: #78716c;
      font-size: 14px;
    }
    .content {
      font-size: 16px;
      line-height: 1.8;
    }
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #e7e5e4;
      text-align: center;
      font-size: 12px;
      color: #a8a29e;
    }
    @media print {
      body { background: white; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${study.title}</h1>
    ${study.subtitle ? `<p>${study.subtitle}</p>` : ''}
    <p>Portal de Estudo Bíblico Interativo</p>
  </div>
  <div class="content">
    ${convertToHtml(study.content)}
  </div>
  <div class="footer">
    <p>Baixado em ${new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
    <p>Portal de Estudo Bíblico Interativo - Todos os direitos reservados</p>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${study.title.replace(/[^a-zA-Z0-9\s]/g, '')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Estudo baixado com sucesso!');
  };

  // Download Notes as TXT
  const handleDownloadNotes = () => {
    if (!study || !hasAccess || notes.length === 0) {
      toast.error('Nenhuma anotação para baixar');
      return;
    }

    const formatDate = (dateStr) => {
      return new Date(dateStr).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    let content = `MINHAS ANOTAÇÕES\n`;
    content += `${'='.repeat(50)}\n\n`;
    content += `Estudo: ${study.title}\n`;
    content += `Data de exportação: ${new Date().toLocaleDateString('pt-BR')}\n`;
    content += `Total de anotações: ${notes.length}\n\n`;
    content += `${'='.repeat(50)}\n\n`;

    notes.forEach((note, index) => {
      content += `ANOTAÇÃO ${index + 1}\n`;
      content += `${'-'.repeat(30)}\n`;
      content += `Data: ${formatDate(note.created_at)}\n\n`;
      content += `${note.content}\n\n`;
      content += `\n`;
    });

    content += `${'='.repeat(50)}\n`;
    content += `Portal de Estudo Bíblico Interativo\n`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Anotações - ${study.title.replace(/[^a-zA-Z0-9\s]/g, '')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Anotações baixadas com sucesso!');
  };

  const handleBuyClick = () => {
    if (!user) {
      navigate('/login');
    } else {
      navigate(`/comprar/${studyId}`);
    }
  };

  const fontSizeConfig = {
    small: { class: 'text-base leading-relaxed', label: 'Pequeno' },
    medium: { class: 'text-lg leading-relaxed', label: 'Médio' },
    large: { class: 'text-xl leading-relaxed', label: 'Grande' }
  };

  const estimateReadingTime = (content) => {
    if (!content) return 0;
    const words = content.split(/\s+/).length;
    return Math.ceil(words / 200);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const renderContent = (content) => {
    if (!content) return null;
    
    const lines = content.split('\n');
    const elements = [];
    let listItems = [];
    
    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${elements.length}`} className="space-y-3 my-6 pl-1">
            {listItems.map((item, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-amber-600 mt-2.5 shrink-0"></span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        );
        listItems = [];
      }
    };

    lines.forEach((line, index) => {
      // Main title (H1)
      if (line.startsWith('# ')) {
        flushList();
        elements.push(
          <div key={index} className="mb-10">
            <h1 className="text-3xl md:text-4xl font-bold text-stone-800 leading-tight">
              {line.slice(2)}
            </h1>
            <Separator className="mt-6 bg-amber-200" />
          </div>
        );
        return;
      }
      
      // Section title (H2)
      if (line.startsWith('## ')) {
        flushList();
        elements.push(
          <div key={index} className="mt-12 mb-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1 h-8 bg-amber-600 rounded-full"></div>
              <h2 className="text-2xl md:text-3xl font-semibold text-stone-800">
                {line.slice(3)}
              </h2>
            </div>
          </div>
        );
        return;
      }
      
      // Subsection title (H3)
      if (line.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={index} className="text-xl md:text-2xl font-semibold text-stone-800 mt-8 mb-4 flex items-center gap-2">
            <ChevronRight className="h-5 w-5 text-amber-600" />
            {line.slice(4)}
          </h3>
        );
        return;
      }
      
      // Blockquote - Bible verse style
      if (line.startsWith('> ')) {
        flushList();
        elements.push(
          <div key={index} className="my-8 relative">
            <div className="absolute -left-2 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500 to-amber-300 rounded-full"></div>
            <blockquote className="pl-6 pr-4 py-4 bg-gradient-to-r from-amber-50 to-transparent rounded-r-xl">
              <Quote className="h-6 w-6 text-amber-300 mb-2" />
              <p className="text-lg md:text-xl italic text-stone-700 leading-relaxed">
                {line.slice(2)}
              </p>
            </blockquote>
          </div>
        );
        return;
      }
      
      // List items
      if (line.startsWith('- ')) {
        listItems.push(line.slice(2));
        return;
      }
      
      // Empty line
      if (line.trim() === '') {
        flushList();
        return;
      }
      
      // Regular paragraph with bold support
      flushList();
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = line.split(boldRegex);
      
      elements.push(
        <p key={index} className={`mb-5 text-stone-700 ${fontSizeConfig[fontSize].class}`}>
          {parts.map((part, i) => 
            i % 2 === 1 
              ? <strong key={i} className="font-semibold text-stone-800">{part}</strong> 
              : part
          )}
        </p>
      );
    });
    
    flushList();
    return elements;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-amber-600 mx-auto mb-4" />
          <p className="text-stone-500">Carregando estudo...</p>
        </div>
      </div>
    );
  }

  if (!study) {
    return null;
  }

  // Check if audio should be available (needs to be enabled AND have a URL)
  const canAccessAudio = hasAccess && study.audio_enabled && study.audio_url;
  
  // Check if quiz should be available
  const canAccessQuiz = hasAccess && study.quiz_enabled && study.quiz_questions?.length > 0;
  
  // Parse quiz questions from text format to structured format
  // Input: "1. Pergunta?\nA) Opção A\nB) Opção B\nC) Opção C\nD) Opção D"
  // Also supports array format without numbering and emoji numbers (1️⃣, 2️⃣, etc.)
  const parseQuizQuestions = () => {
    if (!study?.quiz_questions) return [];
    
    const questionsText = Array.isArray(study.quiz_questions) 
      ? study.quiz_questions.join('\n') 
      : study.quiz_questions;
    
    const questions = [];
    const lines = questionsText.split('\n').map(l => l.trim()).filter(l => l);
    
    let currentQuestion = null;
    let questionNumber = 0;
    
    // Map emoji numbers to regular numbers
    const emojiToNumber = {
      '1️⃣': 1, '2️⃣': 2, '3️⃣': 3, '4️⃣': 4, '5️⃣': 5,
      '6️⃣': 6, '7️⃣': 7, '8️⃣': 8, '9️⃣': 9, '🔟': 10
    };
    
    lines.forEach(line => {
      // Check if it's a numbered question (starts with number and . OR emoji number)
      const numberedMatch = line.match(/^(\d+)\.\s*(.+)/);
      
      // Check for emoji numbered questions (e.g., "1️⃣ Question text")
      let emojiMatch = null;
      for (const [emoji, num] of Object.entries(emojiToNumber)) {
        if (line.startsWith(emoji)) {
          emojiMatch = { number: num, text: line.slice(emoji.length).trim() };
          break;
        }
      }
      
      // Check if it's an option - MUST have ) or . after the letter (e.g., "A)" or "A.")
      // This prevents matching questions that start with "A " like "A Bíblia é..."
      const optionMatch = line.match(/^([A-D])[\)\.]\s*(.+)/i);
      
      if (numberedMatch) {
        // Numbered question format: "1. Question text"
        if (currentQuestion && Object.keys(currentQuestion.options).length > 0) {
          questions.push(currentQuestion);
        }
        currentQuestion = {
          number: parseInt(numberedMatch[1]),
          text: numberedMatch[2],
          options: {}
        };
      } else if (emojiMatch) {
        // Emoji numbered question format: "1️⃣ Question text"
        if (currentQuestion && Object.keys(currentQuestion.options).length > 0) {
          questions.push(currentQuestion);
        }
        currentQuestion = {
          number: emojiMatch.number,
          text: emojiMatch.text,
          options: {}
        };
      } else if (optionMatch) {
        // It's an option (must have ) or . after letter)
        if (currentQuestion) {
          currentQuestion.options[optionMatch[1].toUpperCase()] = optionMatch[2];
        }
      } else if (line.length > 15 && !line.match(/^GABARITO/i)) {
        // Likely a question without number (array format)
        // Must be longer than 15 chars and not be "GABARITO"
        if (currentQuestion && Object.keys(currentQuestion.options).length > 0) {
          questions.push(currentQuestion);
        }
        questionNumber++;
        currentQuestion = {
          number: questionNumber,
          text: line,
          options: {}
        };
      }
    });
    
    // Don't forget the last question
    if (currentQuestion && Object.keys(currentQuestion.options).length > 0) {
      questions.push(currentQuestion);
    }
    
    return questions;
  };
  
  // Parse gabarito from text format
  // Input: "1 – C\n2 – B\n3 – D" or "1️⃣ C\n2️⃣ B\n3️⃣ D"
  const parseGabarito = () => {
    if (!study?.quiz_answers) return {};
    
    const answersText = Array.isArray(study.quiz_answers) 
      ? study.quiz_answers.join('\n') 
      : study.quiz_answers;
    
    const gabarito = {};
    const lines = answersText.split('\n').map(l => l.trim()).filter(l => l);
    
    // Map emoji numbers to regular numbers
    const emojiToNumber = {
      '1️⃣': 1, '2️⃣': 2, '3️⃣': 3, '4️⃣': 4, '5️⃣': 5,
      '6️⃣': 6, '7️⃣': 7, '8️⃣': 8, '9️⃣': 9, '🔟': 10
    };
    
    lines.forEach(line => {
      // Match format: "1 – C" or "1 - C" or "1-C" or "1. C"
      const match = line.match(/^(\d+)\s*[–\-\.]\s*([A-D])/i);
      if (match) {
        gabarito[parseInt(match[1])] = match[2].toUpperCase();
      } else {
        // Check for emoji format: "1️⃣ C" or "1️⃣ – C"
        for (const [emoji, num] of Object.entries(emojiToNumber)) {
          if (line.startsWith(emoji)) {
            // Extract the answer letter after the emoji
            const afterEmoji = line.slice(emoji.length).trim();
            const letterMatch = afterEmoji.match(/^[–\-\.]?\s*([A-D])/i);
            if (letterMatch) {
              gabarito[num] = letterMatch[1].toUpperCase();
            }
            break;
          }
        }
      }
    });
    
    return gabarito;
  };

  // Submit quiz and calculate score (multiple choice)
  const handleSubmitQuiz = async () => {
    const questions = parseQuizQuestions();
    const gabarito = parseGabarito();
    
    if (questions.length === 0) return;
    
    let correctCount = 0;
    const results = {};
    
    questions.forEach((question) => {
      const userAnswer = quizAnswers[question.number]?.toUpperCase();
      const correctAnswer = gabarito[question.number];
      
      const isCorrect = userAnswer === correctAnswer;
      results[question.number] = {
        correct: isCorrect,
        userAnswer: userAnswer || null,
        correctAnswer: correctAnswer
      };
      
      if (isCorrect) {
        correctCount++;
      }
    });
    
    const score = Math.round((correctCount / questions.length) * 100);
    setQuizResults(results);
    setQuizScore(score);
    setQuizSubmitted(true);

    // Save quiz result to backend
    try {
      const formData = new FormData();
      formData.append('score', score);
      await axios.post(`${API}/quiz-results/${study.id}`, formData);
      
      // Check if can get certificate (score >= 60% AND paid study)
      if (score >= 60 && !study.is_free) {
        setCanGetCertificate(true);
      }
    } catch (error) {
      console.error('Error saving quiz result:', error);
    }
  };

  // Download certificate
  const handleDownloadCertificate = async () => {
    setDownloadingCertificate(true);
    try {
      const response = await axios.post(
        `${API}/certificates/generate/${study.id}`,
        {},
        { responseType: 'blob' }
      );
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `certificado_${study.slug || study.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Certificado baixado com sucesso!');
    } catch (error) {
      const message = error.response?.data?.detail || 'Erro ao gerar certificado';
      toast.error(message);
    } finally {
      setDownloadingCertificate(false);
    }
  };

  // Share certificate functions
  const getShareMessage = () => {
    return `🎓 Parabéns! Concluí o estudo "${study?.title}" no Portal de Estudo Bíblico e recebi meu certificado! Venha estudar você também!`;
  };

  const getShareUrl = () => {
    // Use the invite page URL so new users can see a preview and register
    // Include referrer ID for the referral discount system
    const userName = user?.name ? encodeURIComponent(user.name) : '';
    const userId = user?.id || '';
    const studySlug = study?.slug || study?.id;
    let url = `${window.location.origin}/convite/${studySlug}`;
    const params = [];
    if (userName) params.push(`by=${userName}`);
    if (userId) params.push(`ref=${userId}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return url;
  };

  const handleShareWhatsApp = () => {
    const message = encodeURIComponent(`${getShareMessage()}\n\n${getShareUrl()}`);
    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  const handleShareFacebook = () => {
    const url = encodeURIComponent(getShareUrl());
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${encodeURIComponent(getShareMessage())}`, '_blank');
  };

  const handleShareInstagram = () => {
    // Instagram doesn't have a direct share URL, so we copy to clipboard and show instructions
    const message = `${getShareMessage()}\n\n${getShareUrl()}`;
    navigator.clipboard.writeText(message);
    toast.success('Texto copiado! Cole no Instagram para compartilhar.');
  };

  const handleShareTikTok = () => {
    // TikTok doesn't have a direct share URL, so we copy to clipboard and show instructions
    const message = `${getShareMessage()}\n\n${getShareUrl()}`;
    navigator.clipboard.writeText(message);
    toast.success('Texto copiado! Cole no TikTok para compartilhar.');
  };

  const handleCopyLink = () => {
    const message = `${getShareMessage()}\n\n${getShareUrl()}`;
    navigator.clipboard.writeText(message);
    setLinkCopied(true);
    toast.success('Link copiado para a área de transferência!');
    setTimeout(() => setLinkCopied(false), 3000);
  };
  
  // Reset quiz
  const handleResetQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(null);
    setQuizResults({});
    setShowShareOptions(false);
    setLinkCopied(false);
  };
  
  // Get motivational message based on score
  const getMotivationalMessage = (score) => {
    if (score >= 90) {
      return { message: "Excelente! Você demonstrou um ótimo entendimento do estudo. Continue assim, Deus está te abençoando!", emoji: "🏆", color: "text-green-700" };
    } else if (score >= 70) {
      return { message: "Muito bem! Você está no caminho certo. Continue estudando a Palavra!", emoji: "⭐", color: "text-blue-700" };
    } else if (score >= 50) {
      return { message: "Bom esforço! Revise o estudo mais uma vez para fixar melhor o conteúdo. Deus é contigo!", emoji: "📖", color: "text-amber-700" };
    } else {
      return { message: "Não desanime! Releia o estudo com calma e tente novamente. O Senhor te fortalece!", emoji: "💪", color: "text-stone-700" };
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-amber-50/30">
      {/* Reading Progress Bar */}
      {hasAccess && (
        <div 
          className="fixed top-0 left-0 h-1 bg-amber-600 z-[60] transition-all duration-150"
          style={{ width: `${readingProgress}%` }}
        />
      )}

      {/* Header */}
      <header className="py-6 px-6 border-b border-stone-200 bg-white/60 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link 
            to="/biblioteca" 
            className="flex items-center gap-2 text-stone-600 hover:text-stone-800 transition-colors"
            data-testid="back-btn"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Biblioteca</span>
          </Link>
          
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-white" strokeWidth={1.5} />
            </div>
          </Link>

          {/* Actions */}
          {hasAccess && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadStudy}
                className="rounded-xl"
                title="Baixar estudo"
                data-testid="download-study-btn"
              >
                <FileDown className="h-4 w-4" />
              </Button>
            </div>
          )}
          {!hasAccess && <div className="w-10"></div>}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        
        {/* Study Header */}
        <div className="mb-8">
          {/* Status Badge */}
          <div className="flex items-center gap-3 mb-4">
            {study.is_free ? (
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-sm px-3 py-1">
                <CheckCircle className="h-4 w-4 mr-1" />
                GRATUITO
              </Badge>
            ) : hasAccess ? (
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-sm px-3 py-1">
                <CheckCircle className="h-4 w-4 mr-1" />
                LIBERADO
              </Badge>
            ) : (
              <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 text-sm px-3 py-1">
                {formatPrice(study.price || 0)}
              </Badge>
            )}
            
            <span className="text-sm text-stone-500 flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {estimateReadingTime(study.content)} min de leitura
            </span>
            
            {study.audio_enabled && study.audio_url && (
              <span className="text-sm text-stone-500 flex items-center gap-1">
                <Headphones className="h-4 w-4" />
                Áudio disponível
              </span>
            )}
          </div>

          {/* Title */}
          <h1 
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-800 mb-4 leading-tight"
            data-testid="study-title"
          >
            {study.title}
          </h1>

          {/* Subtitle/Description */}
          {study.subtitle && (
            <p className="text-xl text-stone-500 mb-6">
              {study.subtitle}
            </p>
          )}
        </div>

        {/* BLOCKED CONTENT - Show preview and buy button */}
        {!hasAccess && (
          <div className="mb-8">
            {/* Preview Text */}
            {study.preview_text && (
              <Card className="mb-8 border-stone-200 bg-white">
                <CardContent className="p-6 sm:p-8">
                  <h3 className="text-lg font-semibold text-stone-700 mb-4">Prévia do Estudo</h3>
                  <div className={`text-stone-600 ${fontSizeConfig[fontSize].class}`}>
                    {study.preview_text}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Blocked Content Warning */}
            <Card className="border-amber-200 bg-amber-50/50">
              <CardContent className="p-8 sm:p-12 text-center">
                <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-6">
                  <Lock className="h-10 w-10 text-amber-600" />
                </div>
                
                <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 mb-3">
                  Conteúdo Bloqueado
                </h2>
                
                <p className="text-lg text-stone-600 mb-8 max-w-md mx-auto">
                  Adquira este estudo para ter acesso completo ao conteúdo, 
                  {study.audio_enabled && study.audio_url && ' áudio,'} anotações e download.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Button
                    onClick={handleBuyClick}
                    size="lg"
                    className="rounded-2xl px-10 h-16 text-xl font-semibold bg-amber-700 hover:bg-amber-800 shadow-lg shadow-amber-200"
                    data-testid="buy-study-btn"
                  >
                    <ShoppingCart className="h-6 w-6 mr-3" />
                    Comprar por {formatPrice(study.price || 0)}
                  </Button>
                </div>

                {!user && (
                  <p className="mt-6 text-sm text-stone-500">
                    Já comprou?{' '}
                    <Link to="/login" className="text-amber-700 font-semibold hover:underline">
                      Faça login
                    </Link>
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* UNLOCKED CONTENT */}
        {hasAccess && (
          <>
            {/* Tabs */}
            <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
              <Button
                variant={activeTab === 'content' ? 'default' : 'outline'}
                onClick={() => setActiveTab('content')}
                className={`rounded-2xl px-6 h-12 ${activeTab === 'content' ? 'bg-amber-700 hover:bg-amber-800' : ''}`}
                data-testid="tab-content"
              >
                <BookOpen className="h-5 w-5 mr-2" />
                Conteúdo
              </Button>
              
              {canAccessAudio && (
                <Button
                  variant={activeTab === 'audio' ? 'default' : 'outline'}
                  onClick={() => setActiveTab('audio')}
                  className={`rounded-2xl px-6 h-12 ${activeTab === 'audio' ? 'bg-amber-700 hover:bg-amber-800' : ''}`}
                  data-testid="tab-audio"
                >
                  <Headphones className="h-5 w-5 mr-2" />
                  Áudio
                </Button>
              )}
              
              {user && (
                <Button
                  variant={activeTab === 'notes' ? 'default' : 'outline'}
                  onClick={() => setActiveTab('notes')}
                  className={`rounded-2xl px-6 h-12 ${activeTab === 'notes' ? 'bg-amber-700 hover:bg-amber-800' : ''}`}
                  data-testid="tab-notes"
                >
                  <PenTool className="h-5 w-5 mr-2" />
                  Anotações
                  {notes.length > 0 && (
                    <Badge className="ml-2 bg-white/20">{notes.length}</Badge>
                  )}
                </Button>
              )}
              
              {canAccessQuiz && (
                <Button
                  variant={activeTab === 'quiz' ? 'default' : 'outline'}
                  onClick={() => setActiveTab('quiz')}
                  className={`rounded-2xl px-6 h-12 ${activeTab === 'quiz' ? 'bg-blue-700 hover:bg-blue-800' : ''}`}
                  data-testid="tab-quiz"
                >
                  <FileCheck className="h-5 w-5 mr-2" />
                  Teste
                  {quizSubmitted && quizScore !== null && (
                    <Badge className={`ml-2 ${quizScore >= 70 ? 'bg-green-500' : 'bg-amber-500'}`}>
                      {quizScore}%
                    </Badge>
                  )}
                </Button>
              )}
            </div>

            {/* Content Tab */}
            {activeTab === 'content' && (
              <Card className="border-stone-200 bg-white shadow-sm">
                {/* Font Size Controls */}
                <div className="p-4 border-b border-stone-100 flex items-center gap-2">
                  <Type className="h-4 w-4 text-stone-400" />
                  <span className="text-sm text-stone-500 mr-2">Tamanho:</span>
                  <div className="flex gap-1">
                    {Object.entries(fontSizeConfig).map(([key, config]) => (
                      <Button
                        key={key}
                        variant={fontSize === key ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setFontSize(key)}
                        className="h-8 px-3 text-xs"
                        data-testid={`font-${key}-btn`}
                      >
                        {config.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <CardContent className="p-6 sm:p-10" data-testid="study-content">
                  {renderContent(study.content)}

                  {/* End of Study */}
                  <div className="mt-16 pt-8 border-t border-stone-200 text-center">
                    <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                      <BookOpen className="h-8 w-8 text-amber-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-stone-800 mb-2">Fim do Estudo</h3>
                    <p className="text-stone-500 mb-6">
                      Esperamos que este estudo tenha abençoado sua vida.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <Button 
                        onClick={handleDownloadStudy}
                        variant="outline"
                        className="rounded-2xl"
                        data-testid="download-study-end-btn"
                      >
                        <FileDown className="h-4 w-4 mr-2" />
                        Baixar Estudo
                      </Button>
                      <Link to="/biblioteca">
                        <Button variant="outline" className="rounded-2xl">
                          Ver Mais Estudos
                        </Button>
                      </Link>
                      {user && (
                        <Button 
                          onClick={() => setActiveTab('notes')}
                          className="rounded-2xl bg-amber-700 hover:bg-amber-800"
                        >
                          <PenTool className="h-4 w-4 mr-2" />
                          Fazer Anotação
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Audio Tab */}
            {activeTab === 'audio' && canAccessAudio && (
              <Card className="border-stone-200 bg-white shadow-sm">
                <CardHeader className="text-center pb-4">
                  <div className="w-24 h-24 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                    <Headphones className="h-12 w-12 text-amber-600" />
                  </div>
                  <CardTitle className="text-2xl text-stone-800">
                    Ouça o Estudo
                  </CardTitle>
                  <p className="text-stone-500">
                    {study.title}
                  </p>
                </CardHeader>
                <CardContent className="p-6 sm:p-10">
                  {/* HTML5 Audio Player */}
                  <div className="bg-stone-50 rounded-2xl p-6" data-testid="audio-player">
                    <audio 
                      controls 
                      className="w-full"
                      src={study.audio_url.startsWith('http') ? study.audio_url : `${study.audio_url}`}
                    >
                      Seu navegador não suporta o elemento de áudio.
                    </audio>
                  </div>

                  <p className="text-center text-sm text-stone-500 mt-4">
                    Use os controles acima para reproduzir, pausar e ajustar o volume
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Notes Tab */}
            {activeTab === 'notes' && user && (
              <Card className="border-stone-200 bg-white shadow-sm">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-xl text-stone-800">
                        <PenTool className="h-5 w-5 text-amber-600" />
                        Minhas Anotações
                      </CardTitle>
                      <p className="text-stone-500 mt-1">
                        Registre suas reflexões e insights sobre este estudo
                      </p>
                    </div>
                    {notes.length > 0 && (
                      <Button
                        variant="outline"
                        onClick={handleDownloadNotes}
                        className="rounded-xl"
                        data-testid="download-notes-btn"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Baixar Anotações
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-6" data-testid="notes-panel">
                  {/* New Note Form */}
                  <div className="mb-8 p-6 bg-stone-50 rounded-2xl">
                    <Textarea
                      placeholder="Escreva sua reflexão, anotação ou insight sobre este estudo..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="min-h-32 text-lg border-stone-200 bg-white resize-none mb-4"
                      data-testid="new-note-textarea"
                    />
                    <Button
                      onClick={handleSaveNote}
                      disabled={savingNote || !newNote.trim()}
                      className="w-full sm:w-auto rounded-2xl h-12 px-8 bg-amber-700 hover:bg-amber-800"
                      data-testid="save-note-btn"
                    >
                      {savingNote ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <Save className="h-5 w-5 mr-2" />
                          Salvar Anotação
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Notes List */}
                  <div className="space-y-4">
                    {notes.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center mx-auto mb-4">
                          <PenTool className="h-8 w-8 text-stone-300" />
                        </div>
                        <h3 className="text-lg font-medium text-stone-700 mb-2">
                          Nenhuma anotação ainda
                        </h3>
                        <p className="text-stone-500">
                          Suas anotações aparecerão aqui
                        </p>
                      </div>
                    ) : (
                      notes.map((note) => (
                        <div 
                          key={note.id} 
                          className="p-5 bg-stone-50 rounded-2xl group hover:bg-stone-100 transition-colors"
                          data-testid={`note-${note.id}`}
                        >
                          <p className="text-stone-700 text-lg whitespace-pre-wrap leading-relaxed mb-4">
                            {note.content}
                          </p>
                          <div className="flex items-center justify-between pt-3 border-t border-stone-200">
                            <span className="text-sm text-stone-500">
                              {new Date(note.created_at).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: 'long',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleDeleteNote(note.id)}
                              data-testid={`delete-note-${note.id}`}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Excluir
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quiz Tab */}
            {activeTab === 'quiz' && canAccessQuiz && (
              <Card className="border-stone-200 bg-white shadow-sm">
                <CardHeader className="border-b border-stone-100">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-bold text-stone-800 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center">
                        <FileCheck className="h-6 w-6 text-blue-700" />
                      </div>
                      Teste de Aprendizado
                    </CardTitle>
                    {quizSubmitted && (
                      <Button
                        variant="outline"
                        onClick={handleResetQuiz}
                        className="rounded-xl"
                        data-testid="reset-quiz-btn"
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Refazer Teste
                      </Button>
                    )}
                  </div>
                  <p className="text-stone-600 mt-2">
                    Responda as perguntas abaixo para testar seu conhecimento sobre o estudo.
                  </p>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {/* Score Display */}
                  {quizSubmitted && quizScore !== null && (
                    <div className={`p-6 rounded-2xl text-center ${
                      quizScore >= 70 ? 'bg-green-50 border-2 border-green-200' : 'bg-amber-50 border-2 border-amber-200'
                    }`}>
                      <div className="flex items-center justify-center gap-3 mb-3">
                        <Award className={`h-10 w-10 ${quizScore >= 70 ? 'text-green-600' : 'text-amber-600'}`} />
                        <span className="text-4xl font-bold">{quizScore}%</span>
                      </div>
                      <p className={`text-lg font-medium ${getMotivationalMessage(quizScore).color}`}>
                        {getMotivationalMessage(quizScore).emoji} {getMotivationalMessage(quizScore).message}
                      </p>
                      <p className="text-sm text-stone-500 mt-2">
                        Você acertou {Object.values(quizResults).filter(r => r.correct).length} de {parseQuizQuestions().length} questões
                      </p>
                      
                      {/* Certificate Button - only for paid studies with score >= 60% */}
                      {canGetCertificate && (
                        <div className="mt-6 pt-6 border-t border-stone-200">
                          <div className="bg-gradient-to-r from-amber-100 to-yellow-100 p-5 rounded-xl border border-amber-300">
                            <p className="text-amber-800 font-semibold mb-4 text-lg">
                              🎉 Parabéns! Você concluiu o estudo com sucesso!
                            </p>
                            
                            {/* Download and Share buttons */}
                            <div className="flex flex-col sm:flex-row gap-3 justify-center">
                              <Button
                                onClick={handleDownloadCertificate}
                                disabled={downloadingCertificate}
                                className="bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-700 hover:to-yellow-700 text-white px-6 py-3 h-auto rounded-xl shadow-lg"
                                data-testid="download-certificate-btn"
                              >
                                {downloadingCertificate ? (
                                  <>
                                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                    Gerando...
                                  </>
                                ) : (
                                  <>
                                    <Award className="h-5 w-5 mr-2" />
                                    Baixar Certificado
                                  </>
                                )}
                              </Button>
                              
                              <Button
                                onClick={() => setShowShareOptions(!showShareOptions)}
                                variant="outline"
                                className="border-amber-400 text-amber-700 hover:bg-amber-50 px-6 py-3 h-auto rounded-xl"
                                data-testid="share-certificate-btn"
                              >
                                <Share2 className="h-5 w-5 mr-2" />
                                Compartilhar
                              </Button>
                            </div>

                            {/* Share Options */}
                            {showShareOptions && (
                              <div className="mt-4 pt-4 border-t border-amber-200 animate-in slide-in-from-top-2 duration-200">
                                <p className="text-sm text-amber-700 mb-3 font-medium">
                                  Compartilhe sua conquista nas redes sociais:
                                </p>
                                <div className="flex flex-wrap justify-center gap-2">
                                  {/* WhatsApp */}
                                  <Button
                                    onClick={handleShareWhatsApp}
                                    size="sm"
                                    className="bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl px-4"
                                    data-testid="share-whatsapp-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                                    </svg>
                                    WhatsApp
                                  </Button>
                                  
                                  {/* Facebook */}
                                  <Button
                                    onClick={handleShareFacebook}
                                    size="sm"
                                    className="bg-[#1877F2] hover:bg-[#0d65d9] text-white rounded-xl px-4"
                                    data-testid="share-facebook-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                    </svg>
                                    Facebook
                                  </Button>
                                  
                                  {/* Instagram */}
                                  <Button
                                    onClick={handleShareInstagram}
                                    size="sm"
                                    className="bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] hover:opacity-90 text-white rounded-xl px-4"
                                    data-testid="share-instagram-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                                    </svg>
                                    Instagram
                                  </Button>
                                  
                                  {/* TikTok */}
                                  <Button
                                    onClick={handleShareTikTok}
                                    size="sm"
                                    className="bg-black hover:bg-gray-800 text-white rounded-xl px-4"
                                    data-testid="share-tiktok-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                                    </svg>
                                    TikTok
                                  </Button>
                                  
                                  {/* Copy Link */}
                                  <Button
                                    onClick={handleCopyLink}
                                    size="sm"
                                    variant="outline"
                                    className="border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl px-4"
                                    data-testid="copy-link-btn"
                                  >
                                    {linkCopied ? (
                                      <>
                                        <Check className="h-5 w-5 mr-2 text-green-600" />
                                        Copiado!
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-5 w-5 mr-2" />
                                        Copiar Link
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Share Options for FREE studies (no certificate, but can share) */}
                      {!canGetCertificate && quizScore >= 60 && (
                        <div className="mt-6 pt-6 border-t border-stone-200">
                          <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-5 rounded-xl border border-green-200">
                            <p className="text-green-800 font-semibold mb-4 text-lg">
                              🎉 Parabéns! Você concluiu o estudo com sucesso!
                            </p>
                            
                            <Button
                              onClick={() => setShowShareOptions(!showShareOptions)}
                              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-6 py-3 h-auto rounded-xl shadow-lg"
                              data-testid="share-success-btn"
                            >
                              <Share2 className="h-5 w-5 mr-2" />
                              Compartilhar Conquista
                            </Button>

                            {/* Share Options */}
                            {showShareOptions && (
                              <div className="mt-4 pt-4 border-t border-green-200 animate-in slide-in-from-top-2 duration-200">
                                <p className="text-sm text-green-700 mb-3 font-medium">
                                  Compartilhe sua conquista nas redes sociais:
                                </p>
                                <div className="flex flex-wrap justify-center gap-2">
                                  {/* WhatsApp */}
                                  <Button
                                    onClick={handleShareWhatsApp}
                                    size="sm"
                                    className="bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl px-4"
                                    data-testid="share-whatsapp-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                                    </svg>
                                    WhatsApp
                                  </Button>
                                  
                                  {/* Facebook */}
                                  <Button
                                    onClick={handleShareFacebook}
                                    size="sm"
                                    className="bg-[#1877F2] hover:bg-[#0d65d9] text-white rounded-xl px-4"
                                    data-testid="share-facebook-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                    </svg>
                                    Facebook
                                  </Button>
                                  
                                  {/* Instagram */}
                                  <Button
                                    onClick={handleShareInstagram}
                                    size="sm"
                                    className="bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] hover:opacity-90 text-white rounded-xl px-4"
                                    data-testid="share-instagram-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                                    </svg>
                                    Instagram
                                  </Button>
                                  
                                  {/* TikTok */}
                                  <Button
                                    onClick={handleShareTikTok}
                                    size="sm"
                                    className="bg-black hover:bg-gray-800 text-white rounded-xl px-4"
                                    data-testid="share-tiktok-btn"
                                  >
                                    <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                                    </svg>
                                    TikTok
                                  </Button>
                                  
                                  {/* Copy Link */}
                                  <Button
                                    onClick={handleCopyLink}
                                    size="sm"
                                    variant="outline"
                                    className="border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl px-4"
                                    data-testid="copy-link-btn"
                                  >
                                    {linkCopied ? (
                                      <>
                                        <Check className="h-5 w-5 mr-2 text-green-600" />
                                        Copiado!
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-5 w-5 mr-2" />
                                        Copiar Link
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Questions - Multiple Choice */}
                  <div className="space-y-6">
                    {parseQuizQuestions().map((question) => (
                      <div key={question.number} className={`p-5 rounded-xl ${
                        quizSubmitted 
                          ? quizResults[question.number]?.correct 
                            ? 'bg-green-50 border-2 border-green-300' 
                            : 'bg-red-50 border-2 border-red-300'
                          : 'bg-stone-50 border border-stone-200'
                      }`}>
                        {/* Question Header */}
                        <div className="flex items-start justify-between gap-3 mb-4">
                          <h4 className="text-lg font-semibold text-stone-800">
                            {question.number}. {question.text}
                          </h4>
                          {quizSubmitted && (
                            <span className={`px-3 py-1 rounded-full text-sm font-bold whitespace-nowrap ${
                              quizResults[question.number]?.correct 
                                ? 'bg-green-200 text-green-800' 
                                : 'bg-red-200 text-red-800'
                            }`}>
                              {quizResults[question.number]?.correct ? '✓ Correta' : '✗ Incorreta'}
                            </span>
                          )}
                        </div>
                        
                        {/* Options */}
                        <div className="space-y-2">
                          {['A', 'B', 'C', 'D'].map((letter) => {
                            if (!question.options[letter]) return null;
                            
                            const isSelected = quizAnswers[question.number] === letter;
                            const isCorrectAnswer = quizResults[question.number]?.correctAnswer === letter;
                            const isUserWrongAnswer = quizSubmitted && isSelected && !quizResults[question.number]?.correct;
                            
                            return (
                              <label
                                key={letter}
                                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                                  quizSubmitted
                                    ? isCorrectAnswer
                                      ? 'bg-green-100 border-2 border-green-400'
                                      : isUserWrongAnswer
                                        ? 'bg-red-100 border-2 border-red-400'
                                        : 'bg-white border border-stone-200'
                                    : isSelected
                                      ? 'bg-blue-100 border-2 border-blue-400'
                                      : 'bg-white border border-stone-200 hover:bg-stone-100'
                                } ${quizSubmitted ? 'pointer-events-none' : ''}`}
                              >
                                <input
                                  type="radio"
                                  name={`question-${question.number}`}
                                  value={letter}
                                  checked={isSelected}
                                  onChange={() => setQuizAnswers(prev => ({
                                    ...prev,
                                    [question.number]: letter
                                  }))}
                                  disabled={quizSubmitted}
                                  className="w-5 h-5 text-blue-600"
                                />
                                <span className={`font-bold ${
                                  quizSubmitted && isCorrectAnswer ? 'text-green-700' : 
                                  isUserWrongAnswer ? 'text-red-700' : 'text-stone-700'
                                }`}>
                                  {letter})
                                </span>
                                <span className={`flex-1 ${
                                  quizSubmitted && isCorrectAnswer ? 'text-green-800 font-medium' : 
                                  isUserWrongAnswer ? 'text-red-800' : 'text-stone-700'
                                }`}>
                                  {question.options[letter]}
                                </span>
                                {quizSubmitted && isCorrectAnswer && (
                                  <CheckCircle className="h-5 w-5 text-green-600" />
                                )}
                                {isUserWrongAnswer && (
                                  <X className="h-5 w-5 text-red-600" />
                                )}
                              </label>
                            );
                          })}
                        </div>
                        
                        {/* Show correct answer text after submission */}
                        {quizSubmitted && !quizResults[question.number]?.correct && (
                          <div className="mt-3 p-3 bg-blue-100 rounded-lg border border-blue-300">
                            <p className="text-sm font-semibold text-blue-800">
                              Resposta correta: {quizResults[question.number]?.correctAnswer}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {/* Submit Button */}
                  {!quizSubmitted && (
                    <div className="pt-4 border-t">
                      <Button
                        onClick={handleSubmitQuiz}
                        size="lg"
                        className="w-full rounded-2xl h-14 text-lg bg-blue-700 hover:bg-blue-800"
                        data-testid="submit-quiz-btn"
                      >
                        <CheckCircle className="h-5 w-5 mr-2" />
                        Gerar Resultado
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}

      </main>

      {/* Floating Notes Button - Only show when has access and logged in */}
      {hasAccess && user && activeTab !== 'notes' && (
        <button
          onClick={() => setShowNotesPanel(!showNotesPanel)}
          className={`fixed bottom-24 right-6 z-50 w-16 h-16 rounded-full shadow-xl flex items-center justify-center transition-all duration-300 ${
            showNotesPanel 
              ? 'bg-stone-800 hover:bg-stone-700' 
              : 'bg-amber-600 hover:bg-amber-700'
          }`}
          data-testid="floating-notes-btn"
          aria-label="Fazer anotação"
        >
          {showNotesPanel ? (
            <X className="h-7 w-7 text-white" />
          ) : (
            <MessageSquarePlus className="h-7 w-7 text-white" />
          )}
        </button>
      )}

      {/* Floating Notes Panel */}
      {showNotesPanel && hasAccess && user && (
        <div 
          className="fixed bottom-44 right-6 z-50 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden animate-in slide-in-from-bottom-5 duration-300"
          data-testid="floating-notes-panel"
        >
          {/* Panel Header */}
          <div className="p-4 bg-gradient-to-r from-amber-50 to-stone-50 border-b border-stone-100">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-stone-800 flex items-center gap-2">
                <PenTool className="h-5 w-5 text-amber-600" />
                Fazer Anotação
              </h3>
              <button
                onClick={() => setShowNotesPanel(false)}
                className="p-1 hover:bg-stone-200 rounded-full transition-colors"
              >
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>
            <p className="text-sm text-stone-500 mt-1">
              Anote enquanto estuda
            </p>
          </div>

          {/* Panel Content */}
          <div className="p-4">
            <Textarea
              placeholder="Escreva sua reflexão ou insight..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="min-h-28 text-base border-stone-200 bg-stone-50 resize-none mb-4 rounded-xl"
              data-testid="floating-note-textarea"
            />
            <div className="flex gap-2">
              <Button
                onClick={handleSaveNote}
                disabled={savingNote || !newNote.trim()}
                className="flex-1 h-12 rounded-xl bg-amber-600 hover:bg-amber-700"
                data-testid="floating-save-note-btn"
              >
                {savingNote ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="h-5 w-5 mr-2" />
                    Salvar
                  </>
                )}
              </Button>
            </div>

            {/* Recent Notes Preview */}
            {notes.length > 0 && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <p className="text-xs font-medium text-stone-500 mb-2">
                  Última anotação:
                </p>
                <div className="p-3 bg-stone-50 rounded-xl">
                  <p className="text-sm text-stone-600 line-clamp-2">
                    {notes[0].content}
                  </p>
                  <p className="text-xs text-stone-400 mt-1">
                    {new Date(notes[0].created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowNotesPanel(false);
                    setActiveTab('notes');
                  }}
                  className="w-full mt-2 text-sm text-amber-600 hover:text-amber-700 font-medium"
                >
                  Ver todas ({notes.length})
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-stone-200 bg-white/40 mt-12">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-stone-500 text-sm">
            © 2024 Portal de Estudo Bíblico Interativo
          </p>
        </div>
      </footer>

      {/* Campaign Banner - Fixed sidebar */}
      {campaignBanner && campaignBanner.is_active && (
        <div className="fixed top-24 right-4 z-40 hidden lg:block">
          {campaignBanner.link_url ? (
            <a 
              href={campaignBanner.link_url}
              target={campaignBanner.link_url.startsWith('http') ? '_blank' : '_self'}
              rel="noopener noreferrer"
              className="block"
            >
              <div className="w-64 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl shadow-lg border border-amber-200 overflow-hidden hover:shadow-xl transition-shadow cursor-pointer">
                {campaignBanner.image_url && (
                  <img 
                    src={campaignBanner.image_url}
                    alt={campaignBanner.title || 'Banner promocional'}
                    className="w-full h-auto"
                  />
                )}
                {(campaignBanner.title || campaignBanner.description) && (
                  <div className="p-4">
                    {campaignBanner.title && (
                      <div className="flex items-center gap-2 mb-2">
                        <Megaphone className="h-4 w-4 text-amber-600" />
                        <h4 className="font-bold text-amber-800">
                          {campaignBanner.title}
                        </h4>
                      </div>
                    )}
                    {campaignBanner.description && (
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {campaignBanner.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center text-xs text-amber-600 font-medium">
                      Saiba mais
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </div>
                  </div>
                )}
              </div>
            </a>
          ) : (
            <div className="w-64 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl shadow-lg border border-amber-200 overflow-hidden">
              {campaignBanner.image_url && (
                <img 
                  src={campaignBanner.image_url}
                  alt={campaignBanner.title || 'Banner promocional'}
                  className="w-full h-auto"
                />
              )}
              {(campaignBanner.title || campaignBanner.description) && (
                <div className="p-4">
                  {campaignBanner.title && (
                    <div className="flex items-center gap-2 mb-2">
                      <Megaphone className="h-4 w-4 text-amber-600" />
                      <h4 className="font-bold text-amber-800">
                        {campaignBanner.title}
                      </h4>
                    </div>
                  )}
                  {campaignBanner.description && (
                    <p className="text-sm text-stone-600 leading-relaxed">
                      {campaignBanner.description}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <WhatsAppButton message={`Olá! Estou interessado no estudo "${study.title}".`} />
    </div>
  );
};

export default StudyReaderPage;
