import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { AudioPlayer } from '../components/AudioPlayer';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Headphones, 
  PenTool, 
  Download, 
  Plus, 
  Trash2, 
  Save,
  Type,
  Lock
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const StudyReaderPage = () => {
  const { studyId } = useParams();
  const { user, refreshUser } = useAuth();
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

  useEffect(() => {
    fetchStudy();
    fetchNotes();
    checkAccess();
  }, [studyId]);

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
    
    const content = `${study.title}\n\n${study.content}`;
    const blob = new Blob([content], { type: 'text/plain' });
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

  const fontSizeClasses = {
    small: 'font-size-small',
    medium: 'font-size-medium',
    large: 'font-size-large',
    xlarge: 'font-size-xlarge'
  };

  const renderContent = (content) => {
    const lines = content.split('\n');
    return lines.map((line, index) => {
      if (line.startsWith('# ')) {
        return <h1 key={index} className="text-3xl md:text-4xl font-bold mb-6 mt-8">{line.slice(2)}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={index} className="text-2xl md:text-3xl font-semibold mb-4 mt-8">{line.slice(3)}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={index} className="text-xl md:text-2xl font-semibold mb-3 mt-6">{line.slice(4)}</h3>;
      }
      if (line.startsWith('> ')) {
        return (
          <blockquote key={index} className="border-l-4 border-primary/30 pl-4 py-2 my-4 italic bg-muted/50 rounded-r-lg">
            {line.slice(2)}
          </blockquote>
        );
      }
      if (line.startsWith('- ')) {
        return <li key={index} className="ml-6 mb-2">{line.slice(2)}</li>;
      }
      if (line.trim() === '') {
        return <br key={index} />;
      }
      // Handle bold text
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = line.split(boldRegex);
      return (
        <p key={index} className="mb-4 leading-relaxed">
          {parts.map((part, i) => 
            i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
          )}
        </p>
      );
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-3xl mx-auto px-4 py-8">
          <Skeleton className="h-8 w-48 mb-4" />
          <Skeleton className="h-12 w-full mb-8" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4 mb-2" />
          <Skeleton className="h-4 w-5/6" />
        </main>
      </div>
    );
  }

  if (!study || !hasAccess) {
    return null;
  }

  return (
    <div className={`min-h-screen bg-background ${fontSizeClasses[fontSize]}`}>
      <Header />

      {/* Toolbar */}
      <div className="sticky top-16 z-40 bg-white/95 backdrop-blur-md border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <Link to="/biblioteca">
              <Button variant="ghost" size="sm" data-testid="back-btn">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </Link>

            <div className="flex items-center gap-2">
              {/* Font Size */}
              <div className="hidden sm:flex items-center gap-1 border rounded-lg p-1">
                <Button
                  variant={fontSize === 'small' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setFontSize('small')}
                  className="h-8 w-8 p-0"
                  data-testid="font-small-btn"
                >
                  <Type className="h-3 w-3" />
                </Button>
                <Button
                  variant={fontSize === 'medium' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setFontSize('medium')}
                  className="h-8 w-8 p-0"
                  data-testid="font-medium-btn"
                >
                  <Type className="h-4 w-4" />
                </Button>
                <Button
                  variant={fontSize === 'large' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setFontSize('large')}
                  className="h-8 w-8 p-0"
                  data-testid="font-large-btn"
                >
                  <Type className="h-5 w-5" />
                </Button>
              </div>

              {/* Audio Button */}
              {study.audio_url && (
                <Button
                  variant={showAudio ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowAudio(!showAudio)}
                  data-testid="toggle-audio-btn"
                >
                  <Headphones className="h-4 w-4 mr-2" />
                  Áudio
                </Button>
              )}

              {/* Notes Button */}
              <Button
                variant={showNotes ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowNotes(!showNotes)}
                data-testid="toggle-notes-btn"
              >
                <PenTool className="h-4 w-4 mr-2" />
                Anotações
              </Button>

              {/* Download Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                data-testid="download-btn"
              >
                <Download className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Baixar</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-8">
          {/* Main Content */}
          <article className="flex-1 max-w-3xl">
            <div className="reading-content" data-testid="study-content">
              {renderContent(study.content)}
            </div>
          </article>

          {/* Notes Sidebar */}
          {showNotes && (
            <aside className="hidden lg:block w-80 shrink-0">
              <Card className="sticky top-40" data-testid="notes-panel">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <PenTool className="h-5 w-5" />
                    Minhas Anotações
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* New Note */}
                  <div className="space-y-2">
                    <Textarea
                      placeholder="Escreva sua anotação..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="min-h-24 resize-none"
                      data-testid="new-note-textarea"
                    />
                    <Button
                      onClick={handleSaveNote}
                      disabled={savingNote}
                      className="w-full"
                      data-testid="save-note-btn"
                    >
                      {savingNote ? (
                        'Salvando...'
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          Adicionar Anotação
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Notes List */}
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {notes.length === 0 ? (
                      <p className="text-center text-muted-foreground py-4 text-sm">
                        Nenhuma anotação ainda
                      </p>
                    ) : (
                      notes.map((note) => (
                        <div 
                          key={note.id} 
                          className="p-3 bg-muted/50 rounded-lg group"
                          data-testid={`note-${note.id}`}
                        >
                          <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-muted-foreground">
                              {new Date(note.created_at).toLocaleDateString('pt-BR')}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleDeleteNote(note.id)}
                              data-testid={`delete-note-${note.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </aside>
          )}
        </div>

        {/* Mobile Notes Panel */}
        {showNotes && (
          <div className="lg:hidden fixed inset-x-0 bottom-0 z-50 bg-white border-t shadow-lg max-h-[60vh] overflow-y-auto">
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Minhas Anotações</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowNotes(false)}
                >
                  Fechar
                </Button>
              </div>
              <div className="space-y-2">
                <Textarea
                  placeholder="Escreva sua anotação..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="min-h-20 resize-none"
                />
                <Button
                  onClick={handleSaveNote}
                  disabled={savingNote}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar
                </Button>
              </div>
              <div className="space-y-2">
                {notes.map((note) => (
                  <div key={note.id} className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm">{note.content}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-muted-foreground">
                        {new Date(note.created_at).toLocaleDateString('pt-BR')}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleDeleteNote(note.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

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
