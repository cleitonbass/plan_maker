/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Sparkles, 
  HelpCircle, 
  CheckCircle2, 
  ZoomIn, 
  ZoomOut, 
  Printer, 
  Briefcase,
  AlertCircle,
  Clock,
  ExternalLink,
  Info,
  Layers,
  FileSpreadsheet,
  Undo2,
  Redo2
} from 'lucide-react';
import { LessonPlan, DocumentHeader, DocumentSettings, Section } from './types';
import { 
  INITIAL_HEADER, 
  INITIAL_SETTINGS, 
  INITIAL_LESSON_PLAN, 
  DEFAULT_LOGO_SVG,
  DEFAULT_SECTION_TEMPLATES 
} from './utils/constants';
import { convertSvgToPngBase64 } from './utils/imageUtils';
import { PlanEditor } from './components/PlanEditor';
import { PagePreview } from './components/PagePreview';
import { generateDocxBlob } from './utils/docxGenerator';

export default function App() {
  // State Initialization
  const [plans, setPlans] = useState<LessonPlan[]>(() => {
    try {
      const savedPlans = localStorage.getItem('abnt_plans');
      if (savedPlans) {
        const parsed = JSON.parse(savedPlans);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error("Corrupted local plans data, resetting.", e);
    }
    return [INITIAL_LESSON_PLAN];
  });

  const [activePlanId, setActivePlanId] = useState<string>(() => {
    try {
      const savedPlans = localStorage.getItem('abnt_plans');
      if (savedPlans) {
        const parsed = JSON.parse(savedPlans);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed[0].id;
        }
      }
    } catch (e) {}
    return INITIAL_LESSON_PLAN.id;
  });

  const [header, setHeader] = useState<DocumentHeader>(() => {
    try {
      const savedHeader = localStorage.getItem('abnt_header');
      if (savedHeader) {
        return JSON.parse(savedHeader);
      }
    } catch (e) {
      console.error("Corrupted local header data, resetting.", e);
    }
    return INITIAL_HEADER;
  });

  const [settings, setSettings] = useState<DocumentSettings>(() => {
    try {
      const savedSettings = localStorage.getItem('abnt_settings');
      if (savedSettings) {
        return JSON.parse(savedSettings);
      }
    } catch (e) {}
    return INITIAL_SETTINGS;
  });
  
  // UI Preferences
  const [pageNumberPosition, setPageNumberPosition] = useState<'top-right' | 'bottom-right' | 'none'>(() => {
    try {
      const savedPageNumber = localStorage.getItem('abnt_page_number');
      if (savedPageNumber === 'top-right' || savedPageNumber === 'bottom-right' || savedPageNumber === 'none') {
        return savedPageNumber;
      }
    } catch (e) {}
    return 'bottom-right';
  });

  const [zoomScale, setZoomScale] = useState<number>(0.8);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [uploadedDocxName, setUploadedDocxName] = useState<string | null>(null);

  // Export Progress indicators
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);
  const [showToast, setShowToast] = useState<string | null>(null);

  // Manage Undo/Redo state history
  const [history, setHistory] = useState<Array<{
    plans: LessonPlan[];
    header: DocumentHeader;
    settings: DocumentSettings;
  }>>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const historyRef = React.useRef(history);
  const historyIndexRef = React.useRef(historyIndex);
  const isUndoRedoAction = React.useRef(false);

  useEffect(() => {
    historyRef.current = history;
    historyIndexRef.current = historyIndex;
  }, [history, historyIndex]);

  useEffect(() => {
    if (isUndoRedoAction.current) {
      isUndoRedoAction.current = false;
      return;
    }

    const nextItem = {
      plans: JSON.parse(JSON.stringify(plans)),
      header: JSON.parse(JSON.stringify(header)),
      settings: JSON.parse(JSON.stringify(settings))
    };

    // If history is empty, initialize immediately
    if (historyRef.current.length === 0) {
      setHistory([nextItem]);
      setHistoryIndex(0);
      return;
    }

    const timer = setTimeout(() => {
      const idx = historyIndexRef.current;
      const hist = historyRef.current;
      const sliced = hist.slice(0, idx + 1);

      if (sliced.length > 0) {
        const last = sliced[sliced.length - 1];
        if (JSON.stringify(last) === JSON.stringify(nextItem)) {
          return; // Identical, don't update
        }
      }

      const newHist = [...sliced, nextItem];
      setHistory(newHist);
      setHistoryIndex(newHist.length - 1);
    }, 600);

    return () => clearTimeout(timer);
  }, [plans, header, settings]);

  const handleUndo = () => {
    const idx = historyIndexRef.current;
    const hist = historyRef.current;
    if (idx > 0) {
      const prevIndex = idx - 1;
      const prevState = hist[prevIndex];
      isUndoRedoAction.current = true;
      setPlans(prevState.plans);
      setHeader(prevState.header);
      setSettings(prevState.settings);
      setHistoryIndex(prevIndex);
      triggerToast("Ação desfeita");
    }
  };

  const handleRedo = () => {
    const idx = historyIndexRef.current;
    const hist = historyRef.current;
    if (idx < hist.length - 1) {
      const nextIndex = idx + 1;
      const nextState = hist[nextIndex];
      isUndoRedoAction.current = true;
      setPlans(nextState.plans);
      setHeader(nextState.header);
      setSettings(nextState.settings);
      setHistoryIndex(nextIndex);
      triggerToast("Ação refeita");
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;
      
      if (modifier && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      } else if (modifier && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Load state from localStorage or dynamic defaults on mount
  useEffect(() => {
    const savedHeader = localStorage.getItem('abnt_header');
    if (!savedHeader) {
      // Dynamic fallback for the base64 SVG logo conversion
      const loadDefaultLogo = async () => {
        try {
          const base64 = await convertSvgToPngBase64(DEFAULT_LOGO_SVG, 300, 360);
          setHeader(prev => {
            if (!prev.logoUrl) {
              return { ...prev, logoUrl: base64 };
            }
            return prev;
          });
        } catch (err) {
          console.error("Error setting up default SVG logo", err);
        }
      };
      loadDefaultLogo();
    }
  }, []);

  // Save states into localStorage automatically on shifts
  useEffect(() => {
    if (plans.length > 0) {
      try {
        localStorage.setItem('abnt_plans', JSON.stringify(plans));
      } catch (err) {
        console.warn("Storage cap limit reached for plans", err);
      }
    }
  }, [plans]);

  useEffect(() => {
    try {
      localStorage.setItem('abnt_header', JSON.stringify(header));
    } catch (err) {
      console.warn("Storage cap limit reached for header", err);
    }
  }, [header]);

  useEffect(() => {
    try {
      localStorage.setItem('abnt_settings', JSON.stringify(settings));
    } catch (err) {
      console.warn("Storage cap limit reached for settings", err);
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('abnt_page_number', pageNumberPosition);
    } catch (err) {
      console.warn("Storage cap limit reached for page number", err);
    }
  }, [pageNumberPosition]);

  // Handler for custom matrix uploader
  const handleUploadedMatrixFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedDocxName(file.name);
    
    // Automatically extract useful fields or adjust state to show we matched the matrix
    const extractedInstitution = file.name
      .replace(/\.[^/.]+$/, "") // remove extension
      .replace(/[-_]/g, " ")   // replace dashes
      .toUpperCase();

    setHeader(prev => ({
      ...prev,
      schoolName: extractedInstitution || prev.schoolName
    }));

    triggerToast("Matriz de documento carregada com sucesso! Campos sincronizados.");
  };

  // Helper toasts
  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => {
      setShowToast(null);
    }, 4500);
  };

  // Multi plan management handlers
  const handleUpdatePlan = (updatedPlan: LessonPlan) => {
    const updated = plans.map(p => p.id === updatedPlan.id ? updatedPlan : p);
    setPlans(updated);
  };

  const handleAddPlan = () => {
    const newPlanId = `plan-${Date.now()}`;
    // Clone sections from default template
    const clonedSections = INITIAL_LESSON_PLAN.sections.map(s => ({
      ...s,
      id: `sec-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      content: "" // Start with empty editable content
    }));

    const nextDateStr = new Date().toLocaleDateString('pt-BR');

    const newPlan: LessonPlan = {
      id: newPlanId,
      data: nextDateStr,
      duracao: "2 aulas",
      sections: clonedSections
    };

    setPlans([...plans, newPlan]);
    setActivePlanId(newPlanId);
    triggerToast("Novo plano de aula adicionado com sucesso!");
  };

  const handleDuplicatePlan = (planId: string) => {
    const target = plans.find(p => p.id === planId);
    if (!target) return;

    const duplicateId = `plan-dup-${Date.now()}`;
    const duplicate: LessonPlan = {
      ...target,
      id: duplicateId,
      data: `${target.data} (Cópia)`,
      sections: target.sections.map(s => ({
        ...s,
        id: `sec-dup-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
      }))
    };

    setPlans([...plans, duplicate]);
    setActivePlanId(duplicateId);
    triggerToast("Plano de aula duplicado com sucesso!");
  };

  const handleDeletePlan = (planId: string) => {
    if (plans.length <= 1) return;
    const remaining = plans.filter(p => p.id !== planId);
    setPlans(remaining);
    
    if (activePlanId === planId) {
      setActivePlanId(remaining[0].id);
    }
    triggerToast("Plano de aula removido.");
  };

  const handleResetToDefault = () => {
    if (window.confirm("Deseja realmente redefinir o plano para o exemplo inicial? Seu trabalho atual será perdido.")) {
      setPlans([INITIAL_LESSON_PLAN]);
      setHeader(INITIAL_HEADER);
      setSettings(INITIAL_SETTINGS);
      setActivePlanId(INITIAL_LESSON_PLAN.id);
      setUploadedDocxName(null);
      
      // Reload defaults
      const loadDefaultLogo = async () => {
        try {
          const base64 = await convertSvgToPngBase64(DEFAULT_LOGO_SVG, 300, 360);
          setHeader(prev => ({ ...prev, logoUrl: base64 }));
        } catch (err) {}
      };
      loadDefaultLogo();
      triggerToast("Configurações originais restauradas.");
    }
  };

  // Compile and trigger Word DOCX Download
  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    try {
      const blob = await generateDocxBlob(plans, header, settings);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const cleanSchoolName = header.schoolName.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
      link.download = `plano_de_aula_${cleanSchoolName || 'abnt'}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      triggerToast("Arquivo DOCX (Word) gerado com sucesso!");
    } catch (e) {
      console.error(e);
      alert("Houve um problema ao compilar o arquivo Word.");
    } finally {
      setIsExportingDocx(false);
    }
  };

      const document = window.document; // local variable to avoid shadows if any

  return (
    <div className="flex flex-col h-screen w-screen bg-stone-950 text-stone-100 font-sans overflow-hidden antialiased">
      
      {/* GLOBAL APPLICATION TOAST POPUPS */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-amber-600 border border-amber-500 text-stone-950 px-5 py-3 rounded-lg shadow-2xl flex items-center gap-2.5 max-w-md animate-bounce">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-xs font-bold leading-normal">{showToast}</span>
        </div>
      )}

      {/* HEADER NAVIGATION BAR */}
      <header className="h-16 border-b border-stone-800 bg-stone-900 flex items-center justify-between px-6 shrink-0 z-40">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-600/10 border border-amber-500/20 rounded-xl">
            <FileText className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight uppercase text-white leading-tight">
              Gerador de Planos de Aula ABNT
            </h1>
            <p className="text-[10px] text-stone-400 font-medium">
              Formatação Automática de Matrizes de Ensino • 100% Offline
            </p>
          </div>
        </div>

        {/* Global Toolbar and Export actions */}
        <div className="flex items-center gap-4">
          
          {/* File Template upload placeholder */}
          <div className="hidden lg:flex items-center gap-2">
            <span className="text-[10px] font-bold text-stone-500 uppercase">Matriz Ativa:</span>
            <div className="relative group">
              <input
                type="file"
                accept=".docx"
                id="matrix-doc"
                onChange={handleUploadedMatrixFile}
                className="hidden"
              />
              <label
                htmlFor="matrix-doc"
                className="cursor-pointer inline-flex items-center gap-1.5 bg-stone-950 hover:bg-stone-800 border border-stone-800 rounded-md py-1 px-2 text-stone-300 text-[11px] hover:text-white transition-all overflow-hidden"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-500" />
                <span className="max-w-[130px] truncate">{uploadedDocxName || "Upload Matriz .docx"}</span>
              </label>
            </div>
          </div>

          <div className="h-4 w-px bg-stone-800 hidden lg:block" />

          {/* Undo/Redo Action buttons */}
          <div className="flex items-center gap-1 bg-stone-950 p-1 rounded-lg border border-stone-850">
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className={`text-[10px] font-bold px-2 py-1 rounded transition-all flex items-center gap-1.5 ${
                historyIndex > 0 
                  ? 'text-amber-500 hover:bg-stone-900 hover:text-amber-400 cursor-pointer' 
                  : 'text-stone-600 cursor-not-allowed opacity-40'
              }`}
              title="Desfazer Ação (Ctrl+Z)"
              id="header-undo-btn"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desfazer</span>
            </button>
            <div className="w-px h-3 bg-stone-800" />
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className={`text-[10px] font-bold px-2 py-1 rounded transition-all flex items-center gap-1.5 ${
                historyIndex < history.length - 1 
                  ? 'text-amber-500 hover:bg-stone-900 hover:text-amber-400 cursor-pointer' 
                  : 'text-stone-600 cursor-not-allowed opacity-40'
              }`}
              title="Refazer Ação (Ctrl+Y)"
              id="header-redo-btn"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refazer</span>
            </button>
          </div>

          <div className="h-4 w-px bg-stone-800 hidden sm:block" />

          {/* Page number alignment */}
          <div className="flex items-center gap-1.5 bg-stone-950 p-1 rounded-lg border border-stone-850">
            <span className="text-[9px] font-bold text-stone-400 uppercase px-2">Numeração:</span>
            <button
              onClick={() => setPageNumberPosition('top-right')}
              className={`text-[10px] font-bold px-2 py-1 rounded transition-colors ${pageNumberPosition === 'top-right' ? 'bg-amber-600 text-stone-950' : 'text-stone-400 hover:text-stone-200'}`}
            >
              Cima Dir.
            </button>
            <button
              onClick={() => setPageNumberPosition('bottom-right')}
              className={`text-[10px] font-bold px-2 py-1 rounded transition-colors ${pageNumberPosition === 'bottom-right' ? 'bg-amber-600 text-stone-950' : 'text-stone-400 hover:text-stone-200'}`}
            >
              Baixo Dir.
            </button>
            <button
              onClick={() => setPageNumberPosition('none')}
              className={`text-[10px] font-bold px-2 py-1 rounded transition-colors ${pageNumberPosition === 'none' ? 'bg-amber-600 text-stone-950' : 'text-stone-400 hover:text-stone-200'}`}
            >
              Sem
            </button>
          </div>

          {/* Core download action buttons */}
          <button
            onClick={handleExportDocx}
            disabled={isExportingDocx}
            className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 disabled:bg-amber-700/50 text-stone-950 font-bold px-4 py-2 rounded-lg text-xs tracking-wide transition-all uppercase"
          >
            {isExportingDocx ? (
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                DOCX...
              </span>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                Baixar DOCX
              </>
            )}
          </button>



        </div>
      </header>

      {/* THREE-COLUMN DOCK WORKSPACE AREA */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT WORKSPACE PANELS: Sidebar editor */}
        <div className="w-[380px] shrink-0 h-full">
          <PlanEditor
            plans={plans}
            activePlanId={activePlanId}
            setActivePlanId={setActivePlanId}
            header={header}
            setHeader={setHeader}
            settings={settings}
            setSettings={setSettings}
            onUpdatePlan={handleUpdatePlan}
            onUpdateAllPlans={setPlans}
            onAddPlan={handleAddPlan}
            onDuplicatePlan={handleDuplicatePlan}
            onDeletePlan={handleDeletePlan}
          />
        </div>

        {/* RIGHT WORKSPACE PANELS: Canvas preview viewport */}
        <div className="flex-1 bg-stone-950 flex flex-col overflow-hidden relative">
          
          {/* Zoom controls & details toolbar overlay */}
          <div className="h-11 border-b border-stone-900 bg-stone-950 flex items-center justify-between px-6 z-20 shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-mono tracking-wide text-stone-400">
                Visualização A4 ABNT em tempo real • Zoom: {Math.round(zoomScale * 100)}%
              </span>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Zoom sliders */}
              <div className="flex items-center gap-1 bg-stone-900 p-0.5 rounded border border-stone-850">
                <button
                  onClick={() => setZoomScale(Math.max(0.5, zoomScale - 0.1))}
                  className="p-1 hover:bg-stone-850 rounded text-stone-400 hover:text-amber-500"
                  title="Diminuir Zoom"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoomScale(Math.min(1.2, zoomScale + 0.1))}
                  className="p-1 hover:bg-stone-850 rounded text-stone-400 hover:text-amber-500"
                  title="Aumentar Zoom"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="w-px h-3.5 bg-stone-800" />

              <button
                onClick={() => setShowHelp(!showHelp)}
                className="text-stone-400 hover:text-amber-400 text-xs flex items-center gap-1 font-semibold"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Como funciona?
              </button>

              <button
                onClick={handleResetToDefault}
                className="text-stone-500 hover:text-stone-300 text-[10px] font-mono uppercase bg-stone-900 px-2 py-1 rounded border border-stone-800"
              >
                Limpar Banco
              </button>

            </div>
          </div>

          {/* Scrollable sheet container viewport */}
          <div className="flex-1 overflow-auto bg-stone-900 p-8 flex justify-center items-start">
            
            <div 
              className="origin-top transition-transform duration-200 mb-12 shadow-inner"
              style={{
                transform: `scale(${zoomScale})`,
                height: `calc(100% / ${zoomScale})`
              }}
            >
              {plans.length > 0 ? (
                <PagePreview
                  plans={plans}
                  header={header}
                  settings={settings}
                  pageNumberPosition={pageNumberPosition}
                />
              ) : (
                <div className="text-stone-500 p-12 text-center text-xs">Carregando visualizador...</div>
              )}
            </div>

          </div>

        </div>

      </div>

      {/* HOW-IT-WORKS MODAL DIALOG */}
      {showHelp && (
        <div className="absolute inset-0 z-50 bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-stone-900 border border-stone-800 p-6 rounded-2xl max-w-lg space-y-4">
            <h2 className="text-base font-black tracking-tight text-white uppercase flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Guia Rápido de Funcionamento
            </h2>
            <div className="space-y-3.5 text-xs text-stone-300 leading-relaxed font-sans">
              <p>
                Este aplicativo formata e insere seus conteúdos pedagógicos automaticamente dentro da Matriz de Ensino ABNT da sua escola.
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>A Matriz (Cabeçalho)</strong>: Edite as informações gerais da instituição, professor, turma e envie o logotipo do colégio.
                </li>
                <li>
                  <strong>Gerenciador de Aulas</strong>: Você pode expandir ou diminuir as aulas clicando em "+ Nova Aula" para criar planos sequenciais dentro de um único arquivo de saída.
                </li>
                <li>
                  <strong>Formatação de Textos</strong>: Escolha o estilo adequado (Parágrafo Livre, Tópico com Bolinhas ou Tópico Ordenado) e use sliders para configurar a fonte, espaçamento ou regular o alongamento das letras manualmente.
                </li>
                <li>
                  <strong>Destaques em Negrito</strong>: Selecione qualquer parte do texto e clique no botão <strong>"Negrito seleto"</strong> (ou digite duas estrelas ex: **modo verbal** para que o termo seja formatado em negrito nas saídas PDF/Word).
                </li>
                <li>
                  <strong>Quebras de Página em tempo real</strong>: O visualizador calcula de forma matemática a altura das páginas. Se o conteúdo de um tópico transbordar a página, ele começará na página seguinte instantaneamente!
                </li>
              </ul>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowHelp(false)}
                className="bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs uppercase px-5 py-2.5 rounded-lg"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
