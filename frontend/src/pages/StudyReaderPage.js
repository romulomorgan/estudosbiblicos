import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { AudioPlayer } from '../components/AudioPlayer';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent } from '../components/ui/card';
import { Separator } from '../components/ui/separator';
import { ScrollArea } from '../components/ui/scroll-area';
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
  X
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
  const [showAudio, setShowAudio] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [fontSize, setFontSize] = useState('medium');
  const [readingProgress, setReadingProgress] = useState(0);

  useEffect(() => {
    fetchStudy();
    fetchNotes();
    checkAccess();
  }, [studyId]);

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
      if (!response.data.has_access) {
        navigate(`/pagamento/${studyId}`);
      }
    } catch (error) {
      console.error('Error checking access:', error);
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
        content: newNote
      });
      setNotes([...notes, response.data]);
      setNewNote('');
      toast.success('Anotação salva!');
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

  const handleDownload = () => {
    if (!study) return;
    
    const content = `${study.title}\n\n${study.content.replace(/#{1,3}\s/g, '').replace(/\*\*/g, '').replace(/>/g, '')}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${study.title}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Download iniciado!');
  };

  const fontSizeConfig = {
    small: { class: 'text-base', label: 'Pequeno' },
    medium: { class: 'text-lg', label: 'Médio' },
    large: { class: 'text-xl', label: 'Grande' }
  };

  const estimateReadingTime = (content) => {
    const words = content.split(/\s+/).length;
    const minutes = Math.ceil(words / 200);
    return minutes;
  };

  const renderContent = (content) => {
    const lines = content.split('\n');
    const elements = [];
    let listItems = [];
    
    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${elements.length}`} className="space-y-3 my-6 pl-1">
            {listItems.map((item, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-primary/60 mt-2.5 shrink-0"></span>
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
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight">
              {line.slice(2)}
            </h1>
            <Separator className="mt-6 bg-primary/20" />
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
              <div className="w-1 h-8 bg-primary rounded-full"></div>
              <h2 className="text-2xl md:text-3xl font-semibold text-foreground">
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
          <h3 key={index} className="text-xl md:text-2xl font-semibold text-foreground mt-8 mb-4 flex items-center gap-2">
            <ChevronRight className="h-5 w-5 text-primary" />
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
            <div className="absolute -left-2 top-0 bottom-0 w-1 bg-gradient-to-b from-primary/60 to-primary/20 rounded-full"></div>
            <blockquote className="pl-6 pr-4 py-4 bg-gradient-to-r from-primary/5 to-transparent rounded-r-xl">
              <Quote className="h-6 w-6 text-primary/30 mb-2" />
              <p className="text-lg md:text-xl italic text-foreground/90 leading-relaxed">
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
        <p key={index} className={`mb-5 leading-relaxed text-foreground/90 ${fontSizeConfig[fontSize].class}`}>
          {parts.map((part, i) => 
            i % 2 === 1 
              ? <strong key={i} className="font-semibold text-foreground">{part}</strong> 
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
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      </div>
    );
  }

  if (!study || !hasAccess) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Reading Progress Bar */}
      <div 
        className="fixed top-0 left-0 h-1 bg-primary z-[60] transition-all duration-150"
        style={{ width: `${readingProgress}%` }}
      />

      <Header />

      {/* Hero Header with Cover Image */}
      <div className="relative bg-gradient-to-b from-primary/10 to-background">
        {study.cover_image && (
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={study.cover_image}
              alt=""
              className="w-full h-full object-cover opacity-10"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/80 to-background"></div>
          </div>
        )}
        
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
          {/* Back Button */}
          <Link to="/biblioteca" className="inline-block mb-6">
            <Button 
              variant="ghost" 
              size="sm" 
              className="gap-2 text-muted-foreground hover:text-foreground"
              data-testid="back-btn"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar à Biblioteca
            </Button>
          </Link>

          {/* Study Meta */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" />
              Estudo Bíblico
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {estimateReadingTime(study.content)} min de leitura
            </span>
            {study.audio_url && (
              <span className="flex items-center gap-1.5 text-primary">
                <Headphones className="h-4 w-4" />
                Áudio disponível
              </span>
            )}
          </div>

          {/* Title */}
          <h1 
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4 leading-tight"
            data-testid="study-title"
          >
            {study.title}
          </h1>

          {/* Description */}
          <p className="text-lg text-muted-foreground max-w-2xl">
            {study.description}
          </p>
        </div>
      </div>

      {/* Floating Toolbar */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Left side - Font Size */}
            <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
              {Object.entries(fontSizeConfig).map(([key, config]) => (
                <Button
                  key={key}
                  variant={fontSize === key ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setFontSize(key)}
                  className="h-9 px-3"
                  data-testid={`font-${key}-btn`}
                >
                  <Type className={key === 'small' ? 'h-3.5 w-3.5' : key === 'medium' ? 'h-4 w-4' : 'h-5 w-5'} />
                </Button>
              ))}
            </div>

            {/* Right side - Actions */}
            <div className="flex items-center gap-2">
              {study.audio_url && (
                <Button
                  variant={showAudio ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowAudio(!showAudio)}
                  className="gap-2"
                  data-testid="toggle-audio-btn"
                >
                  <Headphones className="h-4 w-4" />
                  <span className="hidden sm:inline">Ouvir</span>
                </Button>
              )}

              <Button
                variant={showNotes ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowNotes(!showNotes)}
                className="gap-2"
                data-testid="toggle-notes-btn"
              >
                <PenTool className="h-4 w-4" />
                <span className="hidden sm:inline">Anotações</span>
                {notes.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-primary/20 rounded-full text-xs">
                    {notes.length}
                  </span>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                className="gap-2"
                data-testid="download-btn"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Baixar</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex gap-8">
          {/* Article Content */}
          <article className="flex-1 max-w-3xl mx-auto">
            <div 
              className="prose prose-lg max-w-none"
              data-testid="study-content"
            >
              {renderContent(study.content)}
            </div>

            {/* End of Article */}
            <div className="mt-16 pt-8 border-t">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                  <BookOpen className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Fim do Estudo</h3>
                <p className="text-muted-foreground mb-6">
                  Esperamos que este estudo tenha abençoado sua vida.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/biblioteca">
                    <Button variant="outline" className="rounded-full">
                      Ver Mais Estudos
                    </Button>
                  </Link>
                  <Button 
                    onClick={() => setShowNotes(true)}
                    className="rounded-full"
                  >
                    <PenTool className="h-4 w-4 mr-2" />
                    Fazer Anotação
                  </Button>
                </div>
              </div>
            </div>
          </article>

          {/* Notes Sidebar (Desktop) */}
          {showNotes && (
            <aside className="hidden lg:block w-80 shrink-0">
              <Card className="sticky top-32 border-border/50 shadow-lg" data-testid="notes-panel">
                <div className="p-4 border-b bg-muted/30">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold flex items-center gap-2">
                      <PenTool className="h-4 w-4 text-primary" />
                      Minhas Anotações
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowNotes(false)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                <CardContent className="p-4 space-y-4">
                  {/* New Note Input */}
                  <div className="space-y-3">
                    <Textarea
                      placeholder="Escreva sua reflexão ou anotação..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="min-h-24 resize-none border-dashed"
                      data-testid="new-note-textarea"
                    />
                    <Button
                      onClick={handleSaveNote}
                      disabled={savingNote}
                      className="w-full rounded-full"
                      data-testid="save-note-btn"
                    >
                      {savingNote ? 'Salvando...' : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          Salvar Anotação
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Notes List */}
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-3 pr-3">
                      {notes.length === 0 ? (
                        <div className="text-center py-8">
                          <PenTool className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                          <p className="text-sm text-muted-foreground">
                            Suas anotações aparecerão aqui
                          </p>
                        </div>
                      ) : (
                        notes.map((note) => (
                          <div 
                            key={note.id} 
                            className="group p-4 bg-muted/50 rounded-xl hover:bg-muted/70 transition-colors"
                            data-testid={`note-${note.id}`}
                          >
                            <p className="text-sm whitespace-pre-wrap leading-relaxed">
                              {note.content}
                            </p>
                            <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50">
                              <span className="text-xs text-muted-foreground">
                                {new Date(note.created_at).toLocaleDateString('pt-BR')}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => handleDeleteNote(note.id)}
                                data-testid={`delete-note-${note.id}`}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </aside>
          )}
        </div>
      </main>

      {/* Mobile Notes Panel */}
      {showNotes && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-50 bg-background border-t shadow-2xl max-h-[70vh] overflow-hidden rounded-t-2xl">
          <div className="p-4 border-b bg-muted/30 flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <PenTool className="h-4 w-4 text-primary" />
              Minhas Anotações ({notes.length})
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowNotes(false)}
            >
              Fechar
            </Button>
          </div>
          <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(70vh-60px)]">
            <div className="space-y-3">
              <Textarea
                placeholder="Escreva sua reflexão..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="min-h-20 resize-none"
              />
              <Button
                onClick={handleSaveNote}
                disabled={savingNote}
                className="w-full rounded-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Salvar
              </Button>
            </div>
            <div className="space-y-3">
              {notes.map((note) => (
                <div key={note.id} className="p-3 bg-muted/50 rounded-xl">
                  <p className="text-sm">{note.content}</p>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                    <span className="text-xs text-muted-foreground">
                      {new Date(note.created_at).toLocaleDateString('pt-BR')}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() => handleDeleteNote(note.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Audio Player */}
      {showAudio && study.audio_url && (
        <AudioPlayer
          audioUrl={study.audio_url}
          title={study.title}
          onClose={() => setShowAudio(false)}
        />
      )}

      <WhatsAppButton message={`Olá! Estou estudando "${study.title}" e gostaria de tirar uma dúvida.`} />
    </div>
  );
};

export default StudyReaderPage;
