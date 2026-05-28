/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useLayoutEffect, useRef, useState, useEffect, CSSProperties } from 'react';
import { LessonPlan, DocumentHeader, DocumentSettings, Section } from '../types';
import { FormattedText } from './FormattedText';

interface PagePreviewProps {
  plans: LessonPlan[];
  header: DocumentHeader;
  settings: DocumentSettings;
  pageNumberPosition: 'top-right' | 'bottom-right' | 'none';
}

interface RenderElement {
  type: 'header' | 'details' | 'section';
  planId: string;
  sectionId?: string;
  domId: string;
  data?: any;
}

export function PagePreview({ 
  plans, 
  header, 
  settings, 
  pageNumberPosition = 'bottom-right'
}: PagePreviewProps) {
  const shadowRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<RenderElement[][]>([]);
  const [measuredHeights, setMeasuredHeights] = useState<Record<string, number>>({});
  const [logoBase64, setLogoBase64] = useState<string>(header.logoUrl);

  // Synced state for header logo update
  useEffect(() => {
    setLogoBase64(header.logoUrl);
  }, [header.logoUrl]);

  // A4 layout metrics in pixels at standard 96 DPI
  const A4_HEIGHT_PX = 1123;
  const A4_WIDTH_PX = 794;
  
  // Convert settings mm to px (1 mm = 3.7795 px)
  const pxPerMm = 3.7795;
  const paddingLeft = Math.round(settings.margins.left * pxPerMm);
  const paddingRight = Math.round(settings.margins.right * pxPerMm);
  const paddingTop = Math.round(settings.margins.top * pxPerMm);
  const paddingBottom = Math.round(settings.margins.bottom * pxPerMm);
  const printableHeight = A4_HEIGHT_PX - paddingTop - paddingBottom;

  const lfConfig = settings.footerLogo || {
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

  // Compile all layout elements in structural order
  const getLayoutSequence = (): RenderElement[] => {
    const sequence: RenderElement[] = [];
    
    plans.forEach((plan) => {
      // 1. The School Matrix header (Matriz) for this plan (only if showHeader is true/undefined)
      if (plan.showHeader !== false) {
        sequence.push({
          type: 'header',
          planId: plan.id,
          domId: `shadow-header-${plan.id}`
        });
      }

      // 2. Plan basic details (Data, Duração) - ALWAYS SHOWN
      sequence.push({
        type: 'details',
        planId: plan.id,
        domId: `shadow-details-${plan.id}`,
        data: { data: plan.data, duracao: plan.duracao }
      });

      // 3. Sections
      plan.sections.forEach((sec) => {
        sequence.push({
          type: 'section',
          planId: plan.id,
          sectionId: sec.id,
          domId: `shadow-section-${plan.id}-${sec.id}`,
          data: sec
        });
      });
    });

    return sequence;
  };

  const sequence = getLayoutSequence();

  // Run DOM measurement pass on content change
  useLayoutEffect(() => {
    const shadowContainer = shadowRef.current;
    if (!shadowContainer) return;

    // Retrieve offset Heights of all shadow items
    const heights: Record<string, number> = {};
    sequence.forEach((el) => {
      const domNode = document.getElementById(el.domId);
      if (domNode) {
        // Retrieve full computed height including margin collapsing approximations
        const style = window.getComputedStyle(domNode);
        const marginTop = parseFloat(style.marginTop) || 0;
        const marginBottom = parseFloat(style.marginBottom) || 0;
        heights[el.domId] = Math.max(domNode.offsetHeight, domNode.getBoundingClientRect().height) + marginTop + marginBottom;
      }
    });

    setMeasuredHeights(heights);
  }, [plans, header, settings, logoBase64]);

  // Paginate elements based on measured heights
  useEffect(() => {
    if (sequence.length === 0) return;

    const distributedPages: RenderElement[][] = [[]];
    let currentPageIndex = 0;
    let currentHeightSum = 0;

    sequence.forEach((el, index) => {
      const height = measuredHeights[el.domId] || 120; // fallback height if not loaded yet
      
      // Determine if a page break is manually triggered or automatic
      let forcePageBreak = false;
      const nextEl = sequence[index + 1];

      // A page break naturally separates different lesson plans
      if (index > 0 && el.type === 'header') {
        forcePageBreak = true;
      }

      // If adding this element exceeds the printable height, flow to next page
      if (currentHeightSum + height > printableHeight || forcePageBreak) {
        distributedPages.push([el]);
        currentPageIndex++;
        currentHeightSum = height;
      } else {
        distributedPages[currentPageIndex].push(el);
        currentHeightSum += height;
      }
    });

    setPages(distributedPages);
  }, [measuredHeights, plans]);

  // Inline font CSS classes
  const fontClass = settings.fontFamily === 'Times New Roman' ? 'font-serif' : 'font-sans';

  return (
    <div className="flex flex-col items-center gap-8 py-6">
      
      {/* SHADOW RENDER - Hidden rendering to measure heights before paging */}
      <div 
        ref={shadowRef}
        className="absolute -top-[9999px] -left-[9999px] bg-white opacity-0 pointer-events-none"
        style={{
          width: `${A4_WIDTH_PX}px`,
          paddingLeft: `${paddingLeft}px`,
          paddingRight: `${paddingRight}px`,
          paddingTop: `${paddingTop}px`,
          paddingBottom: `${paddingBottom}px`,
          fontFamily: settings.fontFamily === 'Times New Roman' ? "'Times New Roman', Times, serif" : "Arial, Helvetica, sans-serif"
        }}
      >
        {plans.map((plan) => (
          <div key={plan.id} className="w-full">
            {/* Header Matrix Table */}
            {plan.showHeader !== false && (
              <div 
                id={`shadow-header-${plan.id}`}
                className="border-2 border-black w-full flex text-black mb-6"
              >
                {/* Logo Box */}
                <div className="w-[120px] p-2 border-r-2 border-black flex items-center justify-center shrink-0">
                  {logoBase64 ? (
                    <img 
                      src={logoBase64} 
                      alt="Logo Colégio" 
                      className="max-h-24 max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-16 h-16 border border-dashed border-gray-400 rounded-full flex items-center justify-center text-[10px] text-gray-500">Logo</div>
                  )}
                </div>
                {/* Info Box */}
                <div className="flex-1 p-3 text-left">
                  <h1 className="text-sm font-bold tracking-tight uppercase border-b-2 border-transparent pb-1 leading-tight mb-2">
                    {header.schoolName}
                  </h1>
                  <div className="text-[12px] space-y-1">
                    <div><strong>Disciplina:</strong> {header.disciplina}</div>
                    <div><strong>Professor(a):</strong> {header.professor}</div>
                    <div><strong>Aluno(a):</strong> {header.aluno || "____________________________________________________________________"}</div>
                    <div className="flex gap-12">
                      <div><strong>Turma:</strong> {header.turma}</div>
                      <div><strong>Turno:</strong> {header.turno}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Basic details Row */}
            <div 
              id={`shadow-details-${plan.id}`}
              className="flex flex-wrap gap-x-8 gap-y-1 text-[12px] pb-3 mb-2 border-b border-stone-200 text-black text-left font-medium"
            >
              <div><strong>Data:</strong> {plan.data || "N/A"}</div>
              <div><strong>Duração:</strong> {plan.duracao || "N/A"}</div>
              {plan.materia && (
                <div><strong>Matéria:</strong> {plan.materia}</div>
              )}
            </div>

            {/* All interactive sections */}
            {plan.sections.map((sec) => (
              <div 
                key={sec.id} 
                id={`shadow-section-${plan.id}-${sec.id}`}
                className="mb-8 text-black"
                style={{
                  fontSize: `${sec.style.fontSize}pt`,
                  lineHeight: sec.style.lineHeight,
                  letterSpacing: `${sec.style.letterSpacing}px`,
                  marginBottom: `${sec.style.paragraphSpacing}px`,
                  textAlign: (sec.style.textAlign || settings.globalTextAlign || 'justify') as any
                }}
              >
                <h2 className="font-bold uppercase mb-4" style={{ fontSize: `${sec.style.fontSize}pt`, textAlign: 'left' }}>
                  {sec.title}
                </h2>
                {sec.type === 'paragraph' ? (
                  <div className="whitespace-pre-wrap">
                    {sec.content.split('\n').filter(l => l.trim()).map((line, i) => (
                      <p key={i} className="mb-2">
                        <FormattedText text={line} />
                      </p>
                    ))}
                  </div>
                ) : sec.type === 'bullet' ? (
                  <ul className="list-none space-y-1 pl-4">
                    {sec.content.split('\n').filter(l => l.trim()).map((line, i) => (
                      <li key={i} className="relative before:content-['•'] before:absolute before:-left-4 before:text-black">
                        <FormattedText text={line.replace(/^[●\-\*•]\s*/, '')} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ol className="list-none space-y-1 pl-4">
                    {sec.content.split('\n').filter(l => l.trim()).map((line, i) => (
                      <li key={i} className="relative before:content-[attr(data-num)] before:absolute before:-left-6 before:font-bold before:text-black" data-num={`${i+1}.`}>
                        <FormattedText text={line.replace(/^\d+[\.\)\s]+\s*/, '')} />
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* RENDERED VISUAL PAGES - Stream of beautiful realistic A4 pages */}
      <div className="flex flex-col gap-10 select-text">
        {pages.map((pElements, pageIndex) => {
          return (
            <div key={pageIndex} className="relative flex flex-col items-center">
              
              {/* Physical A4 Sheet */}
              <div 
                id={`a4-page-sheet-${pageIndex}`}
                className="sheet-a4 shadow-2xl bg-white border border-gray-300 relative transition-transform overflow-hidden text-black"
                style={{
                  width: `${A4_WIDTH_PX}px`,
                  height: `${A4_HEIGHT_PX}px`,
                  paddingLeft: `${paddingLeft}px`,
                  paddingRight: `${paddingRight}px`,
                  paddingTop: `${paddingTop}px`,
                  paddingBottom: `${paddingBottom}px`,
                  fontFamily: settings.fontFamily === 'Times New Roman' ? "'Times New Roman', Times, serif" : "Arial, Helvetica, sans-serif"
                }}
              >
                {/* Physical A4 Sheet border following margins */}
                {settings.pageBorder?.enabled && (() => {
                  const mmOffset = settings.pageBorder?.offset ?? 4;
                  const borderOffsetPx = Math.round(mmOffset * pxPerMm);
                  // Clamp so border does not go off the physical page edge
                  const borderTop = Math.max(5, paddingTop - borderOffsetPx);
                  const borderLeft = Math.max(5, paddingLeft - borderOffsetPx);
                  const borderRight = Math.max(5, paddingRight - borderOffsetPx);
                  const borderBottom = Math.max(5, paddingBottom - borderOffsetPx);

                  return (
                    <div 
                      className="absolute pointer-events-none" 
                      style={{
                        top: `${borderTop}px`,
                        left: `${borderLeft}px`,
                        width: `${A4_WIDTH_PX - borderLeft - borderRight}px`,
                        height: `${A4_HEIGHT_PX - borderTop - borderBottom}px`,
                        border: `${settings.pageBorder.thickness}px ${settings.pageBorder.style} ${settings.pageBorder.color}`,
                        boxSizing: 'border-box',
                        zIndex: 10
                      }}
                    />
                  );
                })()}
                {/* Header Page Number style */}
                {pageNumberPosition === 'top-right' && pageIndex > 0 && (
                  <div className="absolute top-6 right-8 text-[10px] text-gray-500">
                    Página {pageIndex + 1}
                  </div>
                )}

                {/* Page Contents */}
                <div className="w-full h-full flex flex-col justify-start">
                  {pElements.map((el, elIdx) => {
                    const plan = plans.find(pl => pl.id === el.planId);
                    if (!plan) return null;

                    if (el.type === 'header') {
                      return (
                        <div key={el.domId} className="border-2 border-black w-full flex mb-6">
                          {/* Logo */}
                          <div className="w-[120px] p-2 border-r-2 border-black flex items-center justify-center shrink-0 bg-stone-50">
                            {logoBase64 ? (
                              <img 
                                src={logoBase64} 
                                alt="Logo Colégio" 
                                className="max-h-24 max-w-full object-contain"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="w-16 h-16 border border-dashed border-gray-400 rounded-full flex items-center justify-center text-[10px] text-gray-500">Logo</div>
                            )}
                          </div>
                          {/* Metadata fields */}
                          <div className="flex-1 p-3 text-left">
                            <h1 className="text-sm font-bold tracking-tight uppercase leading-tight mb-2">
                              {header.schoolName}
                            </h1>
                            <div className="text-[12px] space-y-1">
                              <div><strong>Disciplina:</strong> {header.disciplina}</div>
                              <div><strong>Professor(a):</strong> {header.professor}</div>
                              <div className="truncate"><strong>Aluno(a):</strong> {header.aluno || "____________________________________________________________________"}</div>
                              <div className="flex gap-12">
                                <div><strong>Turma:</strong> {header.turma}</div>
                                <div><strong>Turno:</strong> {header.turno}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    if (el.type === 'details') {
                      return (
                        <div key={el.domId} className="flex flex-wrap gap-x-8 gap-y-1 text-[12px] pb-3 mb-3 text-black text-left border-b border-stone-200 font-medium">
                          <div><strong>Data:</strong> {plan.data || "N/A"}</div>
                          <div><strong>Duração:</strong> {plan.duracao || "N/A"}</div>
                          {plan.materia ? (
                            <div><strong>Matéria:</strong> {plan.materia}</div>
                          ) : null}
                        </div>
                      );
                    }

                    if (el.type === 'section') {
                      const sec = plan.sections.find(s => s.id === el.sectionId);
                      if (!sec) return null;

                      return (
                        <div 
                          key={sec.id}
                          className="mb-8 text-black"
                          style={{
                            fontSize: `${sec.style.fontSize}pt`,
                            lineHeight: sec.style.lineHeight,
                            letterSpacing: `${sec.style.letterSpacing}px`,
                            marginBottom: `${sec.style.paragraphSpacing}px`,
                            textAlign: (sec.style.textAlign || settings.globalTextAlign || 'justify') as any
                          }}
                        >
                          <h2 className="font-bold uppercase mb-4" style={{ fontSize: `${sec.style.fontSize}pt`, textAlign: 'left' }}>
                            {sec.title}
                          </h2>
                          {sec.type === 'paragraph' ? (
                            <div className="whitespace-pre-wrap">
                              {sec.content.split('\n').filter(l => l.trim()).map((line, i) => (
                                <p key={i} className="mb-2">
                                  <FormattedText text={line} />
                                </p>
                              ))}
                            </div>
                          ) : sec.type === 'bullet' ? (
                            <ul className="list-none space-y-1 pl-4">
                              {sec.content.split('\n').filter(l => l.trim()).map((line, i) => (
                                <li key={i} className="relative before:content-['•'] before:absolute before:-left-4 before:text-black">
                                  <FormattedText text={line.replace(/^[●\-\*•]\s*/, '')} />
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <ol className="list-none space-y-1 pl-4">
                              {sec.content.split('\n').filter(l => l.trim()).map((line, i) => (
                                <li key={i} className="relative before:content-[attr(data-num)] before:absolute before:-left-6 before:font-bold before:text-black" data-num={`${i+1}.`}>
                                  <FormattedText text={line.replace(/^\d+[\.\)\s]+\s*/, '')} />
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      );
                    }

                    return null;
                  })}
                </div>

                {/* Footer Page Number style */}
                {pageNumberPosition === 'bottom-right' && (
                  <div className="absolute bottom-6 right-8 text-[11px] font-medium text-gray-500">
                    Página {pageIndex + 1}
                  </div>
                )}

                {/* Footer Logo */}
                {lfConfig.enabled && (lfConfig.logoUrl || logoBase64) && (
                  <div 
                    className="absolute bottom-6 flex items-center justify-center transition-all"
                    style={{
                      left: lfConfig.alignment === 'left' 
                        ? '32px' 
                        : lfConfig.alignment === 'center' 
                          ? '50%' 
                          : 'auto',
                      right: lfConfig.alignment === 'right' 
                        ? '32px' 
                        : 'auto',
                      transform: lfConfig.alignment === 'center' 
                        ? 'translateX(-50%)' 
                        : 'none',
                    }}
                  >
                    <div
                      style={{
                        width: `${lfConfig.size}px`,
                        height: `${lfConfig.size}px`,
                        borderRadius: `${lfConfig.borderRadius}px`,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: lfConfig.opacity,
                        filter: lfConfig.grayscale ? 'grayscale(100%)' : 'none'
                      }}
                    >
                      <img
                        src={lfConfig.logoUrl || logoBase64}
                        alt="Logo Footer"
                        referrerPolicy="no-referrer"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          transform: `scale(${lfConfig.zoom ?? 1.0}) translate(${lfConfig.cropX ?? 0}px, ${lfConfig.cropY ?? 0}px)`,
                          transformOrigin: 'center center'
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Decorative Visual Label below each Page */}
              <div className="mt-2 text-xs text-stone-500 font-mono flex gap-4">
                <span>PÁGINA {pageIndex + 1}</span>
                <span>•</span>
                <span>{A4_WIDTH_PX} x {A4_HEIGHT_PX} px (A4 ABNT)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
