/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Bold, 
  List, 
  ListOrdered, 
  AlignLeft, 
  AlignCenter,
  AlignRight,
  AlignJustify,
  Sparkles, 
  Maximize2,
  Copy,
  FolderOpen,
  Sliders,
  Calendar,
  Clock,
  Settings,
  Crop
} from 'lucide-react';
import { LogoCropper } from './LogoCropper';
import { LessonPlan, DocumentHeader, DocumentSettings, Section, SectionType } from '../types';
import { DEFAULT_SECTION_TEMPLATES } from '../utils/constants';

interface PlanEditorProps {
  plans: LessonPlan[];
  activePlanId: string;
  setActivePlanId: (id: string) => void;
  header: DocumentHeader;
  setHeader: (header: DocumentHeader) => void;
  settings: DocumentSettings;
  setSettings: (settings: DocumentSettings) => void;
  onUpdatePlan: (plan: LessonPlan) => void;
  onUpdateAllPlans?: (plans: LessonPlan[]) => void;
  onAddPlan: () => void;
  onDuplicatePlan: (planId: string) => void;
  onDeletePlan: (planId: string) => void;
}

export function PlanEditor({
  plans,
  activePlanId,
  setActivePlanId,
  header,
  setHeader,
  settings,
  setSettings,
  onUpdatePlan,
  onUpdateAllPlans,
  onAddPlan,
  onDuplicatePlan,
  onDeletePlan
}: PlanEditorProps) {
  const activePlan = plans.find(p => p.id === activePlanId) || plans[0];
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>("sec-1");
  const [activeTab, setActiveTab] = useState<'conteudo' | 'cabecalho' | 'ajustes'>('conteudo');

  // Cropping Logo states
  const [isCroppingLogo, setIsCroppingLogo] = useState(false);
  const [originalLogo, setOriginalLogo] = useState<string | null>(() => {
    try {
      return localStorage.getItem('abnt_logo_original') || null;
    } catch (e) {
      return null;
    }
  });

  const [isCroppingFooterLogo, setIsCroppingFooterLogo] = useState(false);
  const [originalFooterLogo, setOriginalFooterLogo] = useState<string | null>(() => {
    try {
      return localStorage.getItem('abnt_footer_logo_original') || null;
    } catch (e) {
      return null;
    }
  });

  if (!activePlan) {
    return (
      <div className="flex flex-col h-full bg-stone-900 border-r border-stone-800 text-stone-400 p-6 justify-center items-center">
        <span className="text-xs font-mono font-bold tracking-wider uppercase">Sem Aulas Ativas</span>
        <button
          onClick={onAddPlan}
          className="mt-4 bg-amber-600 hover:bg-amber-500 text-stone-900 font-bold px-4 py-2 text-xs rounded-lg transition-colors uppercase font-sans tracking-wide"
        >
          Criar Novo Plano
        </button>
      </div>
    );
  }

  // Handle section text area ref to insert bold markdown tokens
  const handleBoldInsert = (sectionId: string) => {
    const textarea = document.getElementById(`textarea-${sectionId}`) as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    
    let updatedText = "";
    if (start === end) {
      // No selection, insert empty bold markers
      updatedText = text.substring(0, start) + "**texto_negrito**" + text.substring(end);
    } else {
      const selectedText = text.substring(start, end);
      updatedText = text.substring(0, start) + `**${selectedText}**` + text.substring(end);
    }

    // Find the section, update it
    const updatedSections = activePlan.sections.map(s => {
      if (s.id === sectionId) {
        return { ...s, content: updatedText };
      }
      return s;
    });

    onUpdatePlan({
      ...activePlan,
      sections: updatedSections
    });

    // Refocus and restore selection
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + 2, end + 2);
    }, 50);
  };

  const handleUpdateSectionField = (sectionId: string, updates: Partial<Section>) => {
    const updatedSections = activePlan.sections.map(s => {
      if (s.id === sectionId) {
        return { ...s, ...updates };
      }
      return s;
    });
    onUpdatePlan({
      ...activePlan,
      sections: updatedSections
    });
  };

  const handleUpdateSectionStyle = (sectionId: string, itemStyleUpdates: Partial<Section['style']>) => {
    const updatedSections = activePlan.sections.map(s => {
      if (s.id === sectionId) {
        return { 
          ...s, 
          style: { ...s.style, ...itemStyleUpdates } 
        };
      }
      return s;
    });
    onUpdatePlan({
      ...activePlan,
      sections: updatedSections
    });
  };

  const handleAddSection = () => {
    const newNumber = activePlan.sections.length + 1;
    const newSec: Section = {
      id: `sec-custom-${Date.now()}`,
      title: `${newNumber}. NOVO TÓPICO`,
      type: 'paragraph',
      content: 'Insira o seu conteúdo editável aqui...',
      style: {
        fontSize: settings.globalFontSize,
        lineHeight: settings.globalLineHeight,
        letterSpacing: 0,
        paragraphSpacing: 12
      }
    };

    onUpdatePlan({
      ...activePlan,
      sections: [...activePlan.sections, newSec]
    });
    setExpandedSectionId(newSec.id);
  };

  const handleRemoveSection = (sectionId: string) => {
    const filtered = activePlan.sections.filter(s => s.id !== sectionId);
    // Renumber remaining sections automatically to maintain ABNT sequential indices
    const updated = filtered.map((s, index) => {
      // Matches leading numbers like "1. ", "5. ", etc. and overrides it with new index
      const cleanedTitle = s.title.replace(/^\d+[\.\s\-]+/, '');
      return {
        ...s,
        title: `${index + 1}. ${cleanedTitle}`
      };
    });

    onUpdatePlan({
      ...activePlan,
      sections: updated
    });
  };

  // Move sections up/down in hierarchy
  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    const sections = [...activePlan.sections];
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === sections.length - 1) return;

    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const temp = sections[index];
    sections[index] = sections[targetIdx];
    sections[targetIdx] = temp;

    // Renumber titles automatically after reordering
    const updated = sections.map((s, idx) => {
      const cleanedTitle = s.title.replace(/^\d+[\.\s\-]+/, '');
      return {
        ...s,
        title: `${idx + 1}. ${cleanedTitle}`
      };
    });

    onUpdatePlan({
      ...activePlan,
      sections: updated
    });
  };

  // File logo upload helper
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const b64 = reader.result as string;
      setHeader({
        ...header,
        logoUrl: b64
      });
      setOriginalLogo(b64);
      try {
        localStorage.setItem('abnt_logo_original', b64);
      } catch (err) {}
    };
    reader.readAsDataURL(file);
  };

  // File footer logo upload helper
  const handleFooterLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const b64 = reader.result as string;
      const flSettings = settings.footerLogo || {
        enabled: true,
        alignment: 'center' as const,
        size: 28,
        borderRadius: 2,
        grayscale: false,
        opacity: 0.8,
        cropX: 0,
        cropY: 0,
        zoom: 1.0
      };
      setSettings({
        ...settings,
        footerLogo: {
          ...flSettings,
          logoUrl: b64
        }
      });
      setOriginalFooterLogo(b64);
      try {
        localStorage.setItem('abnt_footer_logo_original', b64);
      } catch (err) {}
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-full bg-stone-900 border-r border-stone-800 text-stone-200">
      
      {/* 3-Tab Navigator Panel */}
      <div className="flex border-b border-stone-800 p-2 gap-1 bg-stone-950">
        <button
          onClick={() => setActiveTab('conteudo')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all ${
            activeTab === 'conteudo'
              ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
              : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/50'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Planos
        </button>
        <button
          onClick={() => setActiveTab('cabecalho')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all ${
            activeTab === 'cabecalho'
              ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
              : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/50'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Matriz Cabecalho
        </button>
        <button
          onClick={() => setActiveTab('ajustes')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all ${
            activeTab === 'ajustes'
              ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
              : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/50'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          Ajustes ABNT
        </button>
      </div>

      {/* Primary Panels switch */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* TAB 1: CONTENT AND PLANS PANEL */}
        {activeTab === 'conteudo' && (
          <div className="space-y-6">
            
            {/* Multi plans quickswitcher bar */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold tracking-wider text-stone-400 uppercase">Selecione o Plano</span>
                <button
                  onClick={onAddPlan}
                  className="flex items-center gap-1 text-[11px] bg-amber-600 hover:bg-amber-500 text-stone-900 font-bold px-2 py-1 rounded transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  Nova Aula
                </button>
              </div>
              <div className="flex flex-col gap-1 max-h-48 overflow-y-auto border border-stone-800 rounded-lg p-1.5 bg-stone-950">
                {plans.map((pl, idx) => (
                  <div 
                    key={pl.id}
                    className={`flex items-center justify-between p-1.5 rounded-md transition-all ${
                      activePlanId === pl.id 
                        ? 'bg-stone-800 border border-stone-750 text-white font-medium' 
                        : 'text-stone-400 hover:bg-stone-900/50 hover:text-stone-200'
                    }`}
                  >
                    <button
                      onClick={() => setActivePlanId(pl.id)}
                      className="flex-1 text-left text-xs truncate flex items-center gap-2 px-1 py-1"
                    >
                      <span className="w-5 h-5 rounded-full bg-stone-900 flex items-center justify-center text-[10px] font-bold text-amber-500 border border-amber-500/20">
                        {idx + 1}
                      </span>
                      <span className="truncate">{pl.data || "Sem Data"} • {pl.duracao || "Sem Duração"}</span>
                    </button>
                    <div className="flex items-center gap-1 pl-2">
                      <button
                        onClick={() => onDuplicatePlan(pl.id)}
                        title="Duplicar Plano"
                        className="p-1 hover:text-amber-500 text-stone-500 hover:bg-stone-700/50 rounded transition-colors"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {plans.length > 1 && (
                        <button
                          onClick={() => onDeletePlan(pl.id)}
                          title="Remover Plano"
                          className="p-1 hover:text-red-500 text-stone-500 hover:bg-stone-700/50 rounded transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Basic details row for current single selected active Plan */}
            <div className="bg-stone-950 border border-stone-850 rounded-xl p-3 space-y-3.5">
              <h3 className="text-xs font-bold text-amber-500 tracking-wider uppercase flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Duração & Enquadramento
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-stone-400 uppercase mb-1">Data da Aula</label>
                  <input
                    type="text"
                    value={activePlan.data}
                    placeholder="Ex: 04/05/2026"
                    onChange={(e) => onUpdatePlan({ ...activePlan, data: e.target.value })}
                    className="w-full text-xs bg-stone-900 border border-stone-800 rounded-md py-1.5 px-2.5 text-stone-100 placeholder-stone-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-stone-400 uppercase mb-1">Duração / Aulas</label>
                  <input
                    type="text"
                    value={activePlan.duracao}
                    placeholder="Ex: 2 aulas"
                    onChange={(e) => onUpdatePlan({ ...activePlan, duracao: e.target.value })}
                    className="w-full text-xs bg-stone-900 border border-stone-800 rounded-md py-1.5 px-2.5 text-stone-100 placeholder-stone-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-stone-400 uppercase mb-1">Matéria (Opcional)</label>
                <input
                  type="text"
                  value={activePlan.materia || ""}
                  placeholder="Ex: Ortografia, Frações, etc."
                  onChange={(e) => onUpdatePlan({ ...activePlan, materia: e.target.value })}
                  className="w-full text-xs bg-stone-900 border border-stone-800 rounded-md py-1.5 px-2.5 text-stone-100 placeholder-stone-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Toggle optional header */}
              <div className="pt-2 border-t border-stone-900 flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`toggle-header-${activePlan.id}`}
                  checked={activePlan.showHeader !== false}
                  onChange={(e) => onUpdatePlan({ ...activePlan, showHeader: e.target.checked })}
                  className="rounded border-stone-800 bg-stone-900 text-amber-500 focus:ring-0 focus:ring-offset-0 w-4 h-4 accent-amber-500 cursor-pointer"
                />
                <label 
                  htmlFor={`toggle-header-${activePlan.id}`}
                  className="text-[10px] font-bold text-stone-300 uppercase cursor-pointer select-none"
                >
                  Exibir cabeçalho de identificação para esta aula
                </label>
              </div>
            </div>

            {/* Form Fields Section List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold tracking-wider text-stone-400 uppercase">Tópicos do Plano</span>
                <button
                  onClick={handleAddSection}
                  className="flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-bold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  + Novo Tópico
                </button>
              </div>

              <div className="space-y-3.5">
                {activePlan.sections.map((sec, index) => {
                  const isExpanded = expandedSectionId === sec.id;
                  return (
                    <div 
                      key={sec.id}
                      className="border border-stone-800 rounded-xl bg-stone-950/60 overflow-hidden shadow-inner"
                    >
                      {/* Section Accordion Trigger */}
                      <div className="flex items-center justify-between p-3 bg-stone-950 border-b border-stone-900">
                        <button
                          onClick={() => setExpandedSectionId(isExpanded ? null : sec.id)}
                          className="flex-1 text-left flex items-center gap-2 cursor-pointer"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-amber-500" /> : <ChevronDown className="w-4 h-4 text-stone-500" />}
                          <span className="text-xs font-bold text-stone-200 tracking-tight select-none uppercase truncate">{sec.title}</span>
                        </button>
                        
                        {/* Control Hierarchy buttons */}
                        <div className="flex items-center gap-1.5 ml-2">
                          <button
                            onClick={() => handleMoveSection(index, 'up')}
                            disabled={index === 0}
                            title="Mover para cima"
                            className="p-1 hover:text-amber-400 text-stone-500 hover:bg-stone-800 rounded disabled:opacity-20 disabled:pointer-events-none"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleMoveSection(index, 'down')}
                            disabled={index === activePlan.sections.length - 1}
                            title="Mover para baixo"
                            className="p-1 hover:text-amber-400 text-stone-500 hover:bg-stone-800 rounded disabled:opacity-20 disabled:pointer-events-none"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleRemoveSection(sec.id)}
                            title="Remover Tópico"
                            className="p-1 hover:text-red-500 text-stone-500 hover:bg-stone-800 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Section editor content container */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="p-3.5 bg-stone-900/40 border-t border-stone-900/60 space-y-4"
                          >
                            {/* Option 1: Title input */}
                            <div>
                              <label className="block text-[10px] font-semibold text-stone-400 uppercase mb-1">Título do Tópico</label>
                              <input
                                type="text"
                                value={sec.title}
                                onChange={(e) => handleUpdateSectionField(sec.id, { title: e.target.value })}
                                className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1 px-2.5 text-stone-100"
                              />
                            </div>

                            {/* Option 2: Format & styling togglers */}
                            <div className="grid grid-cols-2 gap-3.5 p-2 bg-stone-9503/40 border border-stone-850 rounded-lg">
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-400 uppercase mb-1">Formato</label>
                                <div className="flex outline-none rounded bg-stone-950 p-0.5 border border-stone-800">
                                  <button
                                    onClick={() => handleUpdateSectionField(sec.id, { type: 'paragraph' })}
                                    className={`flex-1 flex justify-center py-1 rounded transition-colors ${sec.type === 'paragraph' ? 'bg-amber-600 text-stone-950 font-bold' : 'text-stone-400'}`}
                                    title="Texto Livre"
                                  >
                                    <AlignLeft className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleUpdateSectionField(sec.id, { type: 'bullet' })}
                                    className={`flex-1 flex justify-center py-1 rounded transition-colors ${sec.type === 'bullet' ? 'bg-amber-600 text-stone-950 font-bold' : 'text-stone-400'}`}
                                    title="Lista de Marcadores"
                                  >
                                    <List className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleUpdateSectionField(sec.id, { type: 'ordered' })}
                                    className={`flex-1 flex justify-center py-1 rounded transition-colors ${sec.type === 'ordered' ? 'bg-amber-600 text-stone-950 font-bold' : 'text-stone-400'}`}
                                    title="Lista Ordenada"
                                  >
                                    <ListOrdered className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Manual Line Spacing per-field */}
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-400 uppercase mb-1">Espaçamento Linhas</label>
                                <select
                                  value={sec.style.lineHeight}
                                  onChange={(e) => handleUpdateSectionStyle(sec.id, { lineHeight: parseFloat(e.target.value) })}
                                  className="w-full text-xs bg-stone-950 border border-stone-800 rounded py-1 px-2 text-stone-100"
                                >
                                  <option value={1.0}>1.0 (Simples)</option>
                                  <option value={1.15}>1.15</option>
                                  <option value={1.5}>1.5 (ABNT)</option>
                                  <option value={2.0}>2.0 (Duplo)</option>
                                </select>
                              </div>
                            </div>
                            
                            {/* Option 2.5: Text Alignment */}
                            <div>
                              <label className="block text-[10px] font-semibold text-stone-400 uppercase mb-1">Alinhamento</label>
                              <div className="flex bg-stone-950 border border-stone-800 rounded p-1 mb-3">
                                <button
                                  onClick={() => handleUpdateSectionStyle(sec.id, { textAlign: 'left' })}
                                  className={`flex-1 flex justify-center py-1 rounded transition-colors ${sec.style.textAlign === 'left' ? 'bg-amber-600 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-200'}`}
                                  title="À Esquerda"
                                >
                                  <AlignLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleUpdateSectionStyle(sec.id, { textAlign: 'center' })}
                                  className={`flex-1 flex justify-center py-1 rounded transition-colors ${sec.style.textAlign === 'center' ? 'bg-amber-600 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-200'}`}
                                  title="Centralizado"
                                >
                                  <AlignCenter className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleUpdateSectionStyle(sec.id, { textAlign: 'right' })}
                                  className={`flex-1 flex justify-center py-1 rounded transition-colors ${sec.style.textAlign === 'right' ? 'bg-amber-600 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-200'}`}
                                  title="À Direita"
                                >
                                  <AlignRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleUpdateSectionStyle(sec.id, { textAlign: 'justify' })}
                                  className={`flex-1 flex justify-center py-1 rounded transition-colors ${(sec.style.textAlign || settings.globalTextAlign) === 'justify' ? 'bg-amber-600 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-200'}`}
                                  title="Justificado"
                                >
                                  <AlignJustify className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Option 3: Text sliders */}
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <div className="flex justify-between text-[10px] font-semibold text-stone-400 uppercase mb-1">
                                  <span>Tamanho Fonte</span>
                                  <span className="text-amber-500 font-bold">{sec.style.fontSize}pt</span>
                                </div>
                                <input
                                  type="range"
                                  min={10}
                                  max={18}
                                  step={1}
                                  value={sec.style.fontSize}
                                  onChange={(e) => handleUpdateSectionStyle(sec.id, { fontSize: parseInt(e.target.value) })}
                                  className="w-full accent-amber-500"
                                />
                              </div>
                              <div>
                                <div className="flex justify-between text-[10px] font-semibold text-stone-400 uppercase mb-1">
                                  <span>Espaço Parágrafos</span>
                                  <span className="text-amber-500 font-bold">{sec.style.paragraphSpacing}pt</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={24}
                                  step={2}
                                  value={sec.style.paragraphSpacing}
                                  onChange={(e) => handleUpdateSectionStyle(sec.id, { paragraphSpacing: parseInt(e.target.value) })}
                                  className="w-full accent-amber-500"
                                />
                              </div>
                            </div>

                            {/* Letter spacing stretch adjustment */}
                            <div>
                              <div className="flex justify-between text-[10px] font-semibold text-stone-400 uppercase mb-1">
                                <span>Alongamento de Texto (Espaço Letras)</span>
                                <span className="text-amber-500 font-bold">{sec.style.letterSpacing}px</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={4}
                                step={0.5}
                                value={sec.style.letterSpacing}
                                onChange={(e) => handleUpdateSectionStyle(sec.id, { letterSpacing: parseFloat(e.target.value) })}
                                className="w-full accent-amber-500"
                              />
                            </div>

                            {/* Content textarea editor */}
                            <div className="space-y-1.5 animate-fade-in">
                              <div className="flex items-center justify-between">
                                <label className="block text-[10px] font-semibold text-stone-400 uppercase">Conteúdo</label>
                                <button
                                  type="button"
                                  onClick={() => handleBoldInsert(sec.id)}
                                  className="flex items-center gap-1 text-[10px] text-amber-500 hover:text-amber-400 font-bold bg-stone-950 border border-stone-850 px-2 py-0.5 rounded"
                                  title="Formatar Seleção para Negrito"
                                >
                                  <Bold className="w-3 h-3" />
                                  Negrito seleto
                                </button>
                              </div>
                              <p className="text-[10px] text-stone-500 leading-tight">
                                {sec.type !== 'paragraph' ? "Cada linha digitada representará um item da lista." : "Use duas estrelas (ex: **texto**) para realçar partes em negrito."}
                              </p>
                              <textarea
                                id={`textarea-${sec.id}`}
                                rows={sec.type === 'paragraph' ? 4 : 6}
                                value={sec.content}
                                onChange={(e) => handleUpdateSectionField(sec.id, { content: e.target.value })}
                                className="w-full text-xs font-mono bg-stone-950 border border-stone-800 rounded-lg p-3 text-stone-100 placeholder-stone-700 focus:outline-none focus:border-amber-500"
                              />
                            </div>

                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: SCHOOL HEADER TABLE EDITING PANEL (A Matriz) */}
        {activeTab === 'cabecalho' && (
          <div className="space-y-5">
            <h3 className="text-xs font-bold text-amber-500 tracking-wider uppercase mb-2">Dados da Matriz de Ensino</h3>
            
            {/* Logo Image selection uploader */}
            <div className="p-4 border border-stone-800 bg-stone-950 rounded-xl space-y-4 text-center">
              <label className="block text-xs font-bold text-stone-300 text-left uppercase">Logomarca do Colégio</label>
              <div className="flex flex-col items-center justify-center gap-3">
                {header.logoUrl ? (
                  <div className="relative group">
                    <img 
                      src={header.logoUrl} 
                      alt="Logo preview" 
                      className="max-h-24 w-auto object-contain bg-stone-900 border border-stone-800 p-2 rounded-lg"
                      referrerPolicy="no-referrer"
                    />
                    <button
                      onClick={() => setHeader({ ...header, logoUrl: "" })}
                      className="absolute -top-2 -right-2 p-1.5 bg-red-600 hover:bg-red-500 rounded-full text-white shadow"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-20 h-20 border border-dashed border-stone-700 rounded-full flex items-center justify-center text-stone-500 bg-stone-900">
                    Sem Logo
                  </div>
                )}
                <div className="space-y-2">
                  <span className="text-[10px] text-stone-500 block">PNG, JPG ou SVG. Limite de 2MB.</span>
                  <input
                    type="file"
                    accept="image/*"
                    id="logo-picker"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2 justify-center">
                    <label
                      htmlFor="logo-picker"
                      className="cursor-pointer inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-850 border border-stone-800 text-[11px] font-bold py-1.5 px-3 rounded-lg text-amber-400 transition-colors"
                    >
                      Mudar Logotipo
                    </label>
                    {header.logoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!originalLogo) {
                            setOriginalLogo(header.logoUrl);
                            try {
                              localStorage.setItem('abnt_logo_original', header.logoUrl);
                            } catch (err) {}
                          }
                          setIsCroppingLogo(true);
                        }}
                        className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-850 border border-stone-800 text-[11px] font-bold py-1.5 px-3 rounded-lg text-stone-300 hover:text-stone-100 transition-colors"
                      >
                        Recorte Livre
                      </button>
                    )}
                    {originalLogo && header.logoUrl !== originalLogo && (
                      <button
                        type="button"
                        onClick={() => {
                          setHeader({
                            ...header,
                            logoUrl: originalLogo
                          });
                        }}
                        className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-850 border border-stone-800 text-[11px] font-bold py-1.5 px-3 rounded-lg text-red-500 transition-colors"
                        title="Restaurar imagem original sem recortes"
                      >
                        Restaurar Original
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* General header parameters */}
            <div className="space-y-4 bg-stone-950 p-4 rounded-xl border border-stone-850">
              <div className="space-y-1">
                <label className="block text-[10px] font-semibold text-stone-400 uppercase">Nome da Instituição (Escola)</label>
                <input
                  type="text"
                  value={header.schoolName}
                  onChange={(e) => setHeader({ ...header, schoolName: e.target.value })}
                  className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-semibold text-stone-400 uppercase">Componente Curricular (Disciplina)</label>
                <input
                  type="text"
                  value={header.disciplina}
                  onChange={(e) => setHeader({ ...header, disciplina: e.target.value })}
                  className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-semibold text-stone-400 uppercase">Professor(a) Responsável</label>
                <input
                  type="text"
                  value={header.professor}
                  onChange={(e) => setHeader({ ...header, professor: e.target.value })}
                  className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-semibold text-stone-400 uppercase">Iniciais/Linha do Aluno</label>
                <input
                  type="text"
                  placeholder="Se vazio, exibirá a linha para assinatura"
                  value={header.aluno}
                  onChange={(e) => setHeader({ ...header, aluno: e.target.value })}
                  className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] font-semibold text-stone-400 uppercase">Turma</label>
                  <input
                    type="text"
                    value={header.turma}
                    onChange={(e) => setHeader({ ...header, turma: e.target.value })}
                    className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-semibold text-stone-400 uppercase">Turno</label>
                  <input
                    type="text"
                    value={header.turno}
                    onChange={(e) => setHeader({ ...header, turno: e.target.value })}
                    className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GLOBAL ABNT SETTINGS */}
        {activeTab === 'ajustes' && (
          <div className="space-y-5">
            <h3 className="text-xs font-bold text-amber-500 tracking-wider uppercase mb-2">Padrão ABNT de Documentos</h3>
            
            <div className="space-y-4 bg-stone-950 p-4 rounded-xl border border-stone-850">
              {/* Choice font */}
              <div className="space-y-1">
                <label className="block text-[10px] font-semibold text-stone-400 uppercase">Família da Fonte</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setSettings({ ...settings, fontFamily: 'Arial' })}
                    className={`py-1.5 rounded text-xs font-medium transition-colors ${settings.fontFamily === 'Arial' ? 'bg-amber-600 text-stone-950 font-bold' : 'bg-stone-900 text-stone-400'}`}
                  >
                    Arial (Padrão)
                  </button>
                  <button
                    onClick={() => setSettings({ ...settings, fontFamily: 'Times New Roman' })}
                    className={`py-1.5 rounded text-xs font-medium transition-colors ${settings.fontFamily === 'Times New Roman' ? 'bg-amber-600 text-stone-950 font-bold font-serif' : 'bg-stone-900 text-stone-400'}`}
                  >
                    Times New Roman
                  </button>
                </div>
              </div>

              {/* Sliders base line heights */}
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[10px] font-semibold text-stone-400 uppercase">
                  <span>Espaçamento Geral</span>
                  <span className="text-amber-500 font-bold">{settings.globalLineHeight}</span>
                </div>
                <select
                  value={settings.globalLineHeight}
                  onChange={(e) => {
                    const lh = parseFloat(e.target.value);
                    setSettings({ ...settings, globalLineHeight: lh });
                    if (onUpdateAllPlans) {
                      const updatedPlans = plans.map(p => ({
                        ...p,
                        sections: p.sections.map(s => ({
                          ...s,
                          style: { ...s.style, lineHeight: lh }
                        }))
                      }));
                      onUpdateAllPlans(updatedPlans);
                    }
                  }}
                  className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white focus:outline-none"
                >
                  <option value={1.0}>1.0 (Simples)</option>
                  <option value={1.15}>1.15</option>
                  <option value={1.5}>1.5 (Padrão ABNT)</option>
                  <option value={2.0}>2.0 (Duplo)</option>
                </select>
              </div>

              {/* Text Alignment */}
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[10px] font-semibold text-stone-400 uppercase">
                  <span>Alinhamento do Texto</span>
                </div>
                <select
                  value={settings.globalTextAlign || 'justify'}
                  onChange={(e) => {
                    const align = e.target.value as any;
                    setSettings({ ...settings, globalTextAlign: align });
                    if (onUpdateAllPlans) {
                      const updatedPlans = plans.map(p => ({
                        ...p,
                        sections: p.sections.map(s => ({
                          ...s,
                          style: { ...s.style, textAlign: align }
                        }))
                      }));
                      onUpdateAllPlans(updatedPlans);
                    }
                  }}
                  className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white focus:outline-none"
                >
                  <option value="left">À Esquerda</option>
                  <option value="center">Centralizado</option>
                  <option value="right">À Direita</option>
                  <option value="justify">Justificado</option>
                </select>
              </div>

              {/* Manual sliding Margin controls (ABNT 3-2-3-2 mm rule) */}
              <div className="space-y-3 pt-2">
                <span className="block text-[10px] font-bold text-stone-400 uppercase border-b border-stone-900 pb-1">Margens da Página</span>
                
                {/* Predefined Word Styles Select */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-semibold text-stone-400 uppercase">Predefinições (Estilo MS Word)</label>
                  <select
                    value={(() => {
                      const { top, left, bottom, right } = settings.margins;
                      if (top === 30 && left === 30 && bottom === 20 && right === 20) return 'abnt';
                      if (top === 25 && left === 30 && bottom === 25 && right === 30) return 'normal';
                      if (top === 12.7 && left === 12.7 && bottom === 12.7 && right === 12.7) return 'estreita';
                      if (top === 25.4 && left === 19.1 && bottom === 25.4 && right === 19.1) return 'moderada';
                      if (top === 25.4 && left === 50.8 && bottom === 25.4 && right === 50.8) return 'larga';
                      return 'custom';
                    })()}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'abnt') {
                        setSettings({ ...settings, margins: { top: 30, left: 30, right: 20, bottom: 20 } });
                      } else if (val === 'normal') {
                        setSettings({ ...settings, margins: { top: 25, left: 30, right: 30, bottom: 25 } });
                      } else if (val === 'estreita') {
                        setSettings({ ...settings, margins: { top: 12.7, left: 12.7, right: 12.7, bottom: 12.7 } });
                      } else if (val === 'moderada') {
                        setSettings({ ...settings, margins: { top: 25.4, left: 19.1, right: 19.1, bottom: 25.4 } });
                      } else if (val === 'larga') {
                        setSettings({ ...settings, margins: { top: 25.4, left: 50.8, right: 50.8, bottom: 25.4 } });
                      }
                    }}
                    className="w-full text-xs bg-stone-900 border border-stone-800 rounded py-1.5 px-3 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="abnt">ABNT Oficial (Sup: 3cm / Esq: 3cm / Inf: 2cm / Dir: 2cm)</option>
                    <option value="normal">Margem Normal Word (Sup: 2.5cm / Esq: 3cm / Inf: 2.5cm / Dir: 3cm)</option>
                    <option value="estreita">Margem Estreita Word (Todos os lados: 1.27cm)</option>
                    <option value="moderada">Margem Moderada Word (Sup/Inf: 2.54cm / Esq/Dir: 1.91cm)</option>
                    <option value="larga">Margem Larga Word (Sup/Inf: 2.54cm / Esq/Dir: 5.08cm)</option>
                    <option value="custom">★ Margem Personalizada (Controles individuais abaixo) ★</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1">
                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 mb-1">
                      <span>Superior</span>
                      <span className="text-amber-500 font-bold">{settings.margins.top}mm</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={0.5}
                      value={settings.margins.top}
                      onChange={(e) => setSettings({
                        ...settings,
                        margins: { ...settings.margins, top: parseFloat(e.target.value) }
                      })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 mb-1">
                      <span>Esquerda</span>
                      <span className="text-amber-500 font-bold">{settings.margins.left}mm</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={0.5}
                      value={settings.margins.left}
                      onChange={(e) => setSettings({
                        ...settings,
                        margins: { ...settings.margins, left: parseFloat(e.target.value) }
                      })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 mb-1">
                      <span>Direita</span>
                      <span className="text-amber-500 font-bold">{settings.margins.right}mm</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={0.5}
                      value={settings.margins.right}
                      onChange={(e) => setSettings({
                        ...settings,
                        margins: { ...settings.margins, right: parseFloat(e.target.value) }
                      })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 mb-1">
                      <span>Inferior</span>
                      <span className="text-amber-500 font-bold">{settings.margins.bottom}mm</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={0.5}
                      value={settings.margins.bottom}
                      onChange={(e) => setSettings({
                        ...settings,
                        margins: { ...settings.margins, bottom: parseFloat(e.target.value) }
                      })}
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>

                <div className="text-[10px] text-stone-500 border-t border-stone-900 pt-2 leading-normal">
                  * Margens podem ser selecionadas rapidamente pelas predefinições do Word ou reguladas de forma fina pelos controles individuais acima.
                </div>
              </div>
            </div>

            {/* CONFIGURABLE PAGE BORDERS CARD */}
            <div className="space-y-4 bg-stone-950 p-4 rounded-xl border border-stone-850">
              <span className="block text-[10px] font-bold text-stone-400 uppercase border-b border-stone-900 pb-1 tracking-wide">Borda Decorativa das Páginas</span>
              
              <div className="flex items-center justify-between pb-1">
                <label className="text-xs text-stone-300 font-medium cursor-pointer" htmlFor="toggle-page-border">Habilitar Borda da Página (Margens)</label>
                <input
                  id="toggle-page-border"
                  type="checkbox"
                  checked={settings.pageBorder?.enabled || false}
                  onChange={(e) => setSettings({
                    ...settings,
                    pageBorder: {
                      enabled: e.target.checked,
                      thickness: settings.pageBorder?.thickness ?? 1,
                      style: settings.pageBorder?.style ?? 'solid',
                      color: settings.pageBorder?.color ?? '#000000'
                    }
                  })}
                  className="rounded border-stone-800 bg-stone-900 text-amber-500 focus:ring-0 w-4 h-4 accent-amber-500 cursor-pointer"
                />
              </div>

              {settings.pageBorder?.enabled && (
                <div className="space-y-3 pt-2 border-t border-stone-900 animate-fade-in text-left">
                  {/* Thickness */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 uppercase">
                      <span>Espessura da Borda</span>
                      <span className="text-amber-500 font-bold">{settings.pageBorder?.thickness ?? 1} px</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={8}
                      step={0.5}
                      value={settings.pageBorder?.thickness ?? 1}
                      onChange={(e) => setSettings({
                        ...settings,
                        pageBorder: {
                          ...(settings.pageBorder ?? { enabled: true, style: 'solid', color: '#000000' }),
                          thickness: parseFloat(e.target.value)
                        }
                      })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  {/* Spacing Offset */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 uppercase">
                      <span>Distância até o Texto (Respiro)</span>
                      <span className="text-amber-500 font-bold">{settings.pageBorder?.offset ?? 4} mm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={15}
                      step={1}
                      value={settings.pageBorder?.offset ?? 4}
                      onChange={(e) => setSettings({
                        ...settings,
                        pageBorder: {
                          ...(settings.pageBorder ?? { enabled: true, style: 'solid', color: '#000000', thickness: 1 }),
                          offset: parseInt(e.target.value)
                        }
                      })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  {/* Border Style */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold text-stone-400 uppercase">Estilo do Traço</label>
                    <div className="grid grid-cols-3 gap-1.5 p-0.5 rounded bg-stone-900">
                      {(['solid', 'dashed', 'double'] as const).map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setSettings({
                            ...settings,
                            pageBorder: {
                              ...(settings.pageBorder ?? { enabled: true, thickness: 1, color: '#000000' }),
                              style
                            }
                          })}
                          className={`py-1 text-[10px] font-bold uppercase rounded transition-all ${
                            (settings.pageBorder?.style ?? 'solid') === style
                              ? 'bg-amber-600 text-stone-950 font-bold'
                              : 'text-stone-400 hover:text-stone-200'
                          }`}
                        >
                          {style === 'solid' ? 'Sólido' : style === 'dashed' ? 'Tracejado' : 'Duplo'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Color */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold text-stone-400 uppercase">Cor da Borda</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={settings.pageBorder?.color ?? '#000000'}
                        onChange={(e) => setSettings({
                          ...settings,
                          pageBorder: {
                            ...(settings.pageBorder ?? { enabled: true, thickness: 1, style: 'solid' }),
                            color: e.target.value
                          }
                        })}
                        className="w-8 h-8 rounded border border-stone-800 bg-transparent cursor-pointer p-0"
                      />
                      <input
                        type="text"
                        value={settings.pageBorder?.color ?? '#000000'}
                        placeholder="#000000"
                        onChange={(e) => setSettings({
                          ...settings,
                          pageBorder: {
                            ...(settings.pageBorder ?? { enabled: true, thickness: 1, style: 'solid' }),
                            color: e.target.value
                          }
                        })}
                        className="flex-1 bg-stone-900 border border-stone-800 text-stone-100 rounded text-xs px-2 focus:outline-none focus:border-amber-500 uppercase"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* CUSTOM FOOTER LOGO CONFIGURATOR CARD */}
            {(() => {
              const flSettings = settings.footerLogo || {
                enabled: true,
                alignment: 'center' as const,
                size: 28,
                borderRadius: 2,
                grayscale: false,
                opacity: 0.8,
                cropX: 0,
                cropY: 0,
                zoom: 1.0
              };

              const updateFooterLogoSetting = (key: string, value: any) => {
                setSettings({
                  ...settings,
                  footerLogo: {
                    ...flSettings,
                    [key]: value
                  }
                });
              };

              return (
                <div className="space-y-4 bg-stone-950 p-4 rounded-xl border border-stone-850">
                  <span className="block text-[10px] font-bold text-stone-400 uppercase border-b border-stone-900 pb-1 tracking-wide">Logo do Rodapé (Todas as Páginas)</span>

                  {/* Turn logo on/off */}
                  <div className="flex items-center justify-between pb-1">
                    <label className="text-xs text-stone-300 font-medium cursor-pointer" htmlFor="toggle-footer-logo">Exibir Logo da Escola no Rodapé</label>
                    <input
                      id="toggle-footer-logo"
                      type="checkbox"
                      checked={flSettings.enabled}
                      onChange={(e) => updateFooterLogoSetting('enabled', e.target.checked)}
                      className="rounded border-stone-800 bg-stone-900 text-amber-500 focus:ring-0 w-4 h-4 accent-amber-500 cursor-pointer"
                    />
                  </div>

                  {flSettings.enabled && (
                    <div className="space-y-3 pt-2 border-t border-stone-900 animate-fade-in text-left">
                      
                      {/* Logo Selector and Cropper for Footer */}
                      <div className="space-y-2 p-3 bg-stone-900/40 border border-stone-850 rounded-lg">
                        <label className="block text-[10px] font-semibold text-stone-400 uppercase">Imagem do Rodapé</label>
                        <div className="flex gap-3 items-center justify-between">
                          <div className="w-10 h-10 border border-stone-800 bg-black/40 rounded flex items-center justify-center overflow-hidden">
                            {(flSettings.logoUrl || header.logoUrl) ? (
                              <img
                                src={flSettings.logoUrl || header.logoUrl}
                                alt="Footer Preview"
                                className="max-w-full max-h-full object-contain"
                              />
                            ) : (
                              <span className="text-[9px] text-stone-500">None</span>
                            )}
                          </div>
                          
                          <div className="flex-1 flex flex-col gap-1.5 text-left">
                            <input
                              type="file"
                              id="footer-logo-picker"
                              accept="image/*"
                              onChange={handleFooterLogoUpload}
                              className="hidden"
                            />
                            
                            <div className="flex flex-wrap gap-1.5 justify-start">
                              <label
                                htmlFor="footer-logo-picker"
                                className="cursor-pointer inline-flex items-center gap-1 bg-stone-900 hover:bg-stone-800 border border-stone-800 text-[10px] font-bold py-1 px-2 rounded text-amber-500 transition-colors"
                              >
                                Upload
                              </label>
                              
                              {(flSettings.logoUrl || header.logoUrl) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!originalFooterLogo) {
                                      const baseImage = flSettings.logoUrl || header.logoUrl;
                                      setOriginalFooterLogo(baseImage);
                                      try {
                                        localStorage.setItem('abnt_footer_logo_original', baseImage);
                                      } catch (err) {}
                                    }
                                    setIsCroppingFooterLogo(true);
                                  }}
                                  className="inline-flex items-center gap-1 bg-stone-900 hover:bg-stone-805 border border-stone-800 text-[10px] font-bold py-1 px-2 rounded text-stone-300 hover:text-stone-100 transition-colors"
                                >
                                  Cortar Logo
                                </button>
                              )}
                              
                              {flSettings.logoUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateFooterLogoSetting('logoUrl', undefined);
                                  }}
                                  className="inline-flex items-center gap-1 bg-stone-900 hover:bg-stone-800 border border-stone-800 text-[10px] font-bold py-1 px-2 rounded text-red-500 transition-colors"
                                  title="Restaurar para herdar a logo do cabeçalho"
                                >
                                  Restaurar
                                </button>
                              )}
                            </div>
                            <span className="text-[9px] text-stone-500">
                              {flSettings.logoUrl ? "Possui imagem exclusiva no rodapé." : "Herdando a imagem do cabeçalho."}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Alignment choices */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-semibold text-stone-400 uppercase">Alinhamento do Rodapé</label>
                        <div className="grid grid-cols-3 gap-1.5 p-0.5 rounded bg-stone-900">
                          {(['left', 'center', 'right'] as const).map((align) => (
                            <button
                              key={align}
                              type="button"
                              onClick={() => updateFooterLogoSetting('alignment', align)}
                              className={`py-1 text-[10px] font-bold uppercase rounded transition-all ${
                                flSettings.alignment === align 
                                  ? 'bg-amber-600 text-stone-950 font-bold' 
                                  : 'text-stone-400 hover:text-stone-200'
                              }`}
                            >
                              {align === 'left' ? 'Esquerda' : align === 'center' ? 'Centro' : 'Direita'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Size slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-semibold text-stone-400">
                          <span>Dimensão da Logo</span>
                          <span className="text-amber-500 font-bold">{flSettings.size}px</span>
                        </div>
                        <input
                          type="range"
                          min={12}
                          max={80}
                          value={flSettings.size}
                          onChange={(e) => updateFooterLogoSetting('size', parseInt(e.target.value))}
                          className="w-full accent-amber-500"
                        />
                      </div>

                      {/* Border radius / layout rounding style */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-semibold text-stone-400">
                          <span>Arredondamento das Bordas</span>
                          <span className="text-amber-500 font-bold">{flSettings.borderRadius}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          value={flSettings.borderRadius}
                          onChange={(e) => updateFooterLogoSetting('borderRadius', parseInt(e.target.value))}
                          className="w-full accent-amber-500"
                        />
                      </div>

                      {/* Additional Styling options (Grayscale & Opacity) */}
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-semibold text-stone-400">
                            <span>Opacidade da Logo</span>
                            <span className="text-amber-500 font-bold">{Math.round(flSettings.opacity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0.1}
                            max={1.0}
                            step={0.05}
                            value={flSettings.opacity}
                            onChange={(e) => updateFooterLogoSetting('opacity', parseFloat(e.target.value))}
                            className="w-full accent-amber-500"
                          />
                        </div>

                        <div className="flex flex-col justify-end pb-1.5 pl-2">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={flSettings.grayscale}
                              onChange={(e) => updateFooterLogoSetting('grayscale', e.target.checked)}
                              className="rounded border-stone-800 bg-stone-900 text-amber-500 focus:ring-0 w-3.5 h-3.5 accent-amber-500 cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-stone-400 uppercase">Preto & Branco</span>
                          </label>
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

      </div>

      {isCroppingLogo && header.logoUrl && (
        <LogoCropper
          imageSrc={originalLogo || header.logoUrl}
          onClose={() => setIsCroppingLogo(false)}
          onCrop={(cropped) => {
            setHeader({
              ...header,
              logoUrl: cropped
            });
            setIsCroppingLogo(false);
          }}
        />
      )}

      {isCroppingFooterLogo && (header.logoUrl || settings.footerLogo?.logoUrl) && (
        <LogoCropper
          imageSrc={originalFooterLogo || settings.footerLogo?.logoUrl || header.logoUrl}
          onClose={() => setIsCroppingFooterLogo(false)}
          onCrop={(cropped) => {
            const flSettings = settings.footerLogo || {
              enabled: true,
              alignment: 'center' as const,
              size: 28,
              borderRadius: 2,
              grayscale: false,
              opacity: 0.8,
              cropX: 0,
              cropY: 0,
              zoom: 1.0
            };
            setSettings({
              ...settings,
              footerLogo: {
                ...flSettings,
                logoUrl: cropped
              }
            });
            setIsCroppingFooterLogo(false);
          }}
        />
      )}

    </div>
  );
}
