import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Sparkles, 
  Printer, 
  RefreshCw, 
  Copy, 
  Check, 
  X, 
  CheckCircle2, 
  Layers, 
  HelpCircle, 
  ChevronRight,
  Calculator,
  ArrowRight,
  ExternalLink,
  Table as TableIcon
} from 'lucide-react';
import mermaid from 'mermaid';

// Initialize mermaid once
try {
  mermaid.initialize({
    startOnLoad: false,
    theme: 'neutral',
    securityLevel: 'loose',
    fontFamily: 'Inter, system-ui, sans-serif'
  });
} catch (e) {
  console.warn('Mermaid initialization warning:', e);
}

function MermaidViewer({ code, id }) {
  const containerRef = useRef(null);
  const [svgContent, setSvgContent] = useState('');
  const [renderError, setRenderError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (!code) return;

    const renderDiagram = async () => {
      try {
        const uniqueId = `mermaid-${id}-${Math.floor(Math.random() * 100000)}`;
        const { svg } = await mermaid.render(uniqueId, code);
        if (isMounted) {
          setSvgContent(svg);
          setRenderError(false);
        }
      } catch (err) {
        console.warn('Mermaid render error:', err);
        if (isMounted) setRenderError(true);
      }
    };

    renderDiagram();
    return () => { isMounted = false; };
  }, [code, id]);

  if (renderError || !code) {
    return (
      <div className="p-4 rounded-xl bg-[#F9F9F9] border border-[#E5E5E5] text-xs font-mono text-[#606060] whitespace-pre-wrap">
        <div className="text-[10px] uppercase font-bold text-[#909090] mb-1">Architecture / Concept Flowchart</div>
        {code}
      </div>
    );
  }

  return (
    <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-[#E5E5E5] flex flex-col items-center justify-center overflow-x-auto my-3 shadow-xs">
      <div className="w-full flex items-center justify-between text-[11px] font-bold text-[#606060] border-b border-[#EBEBEB] pb-2 mb-3">
        <span className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[#2E7D32]" />
          <span>Concept Hierarchy & Workflow Diagram</span>
        </span>
        <span className="text-[10px] text-[#909090] font-mono">Mermaid.js</span>
      </div>
      <div 
        ref={containerRef} 
        className="w-full flex justify-center py-2 overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: svgContent }} 
      />
    </div>
  );
}

export default function SmartNotesModal({ courseId, courseName, onClose }) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [notes, setNotes] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState(null);

  const STAGES = [
    "Reading Faster-Whisper Transcripts & Speech Anchors...",
    "Analyzing Concept Hierarchy, Prerequisites & Domain Models...",
    "Synthesizing Textbook-Grade Explanations via Claude API...",
    "Generating Concept Diagrams & Architectural Flowcharts...",
    "Compiling Comparison Tables & Formulations...",
    "Finalizing Teacher-Quality Study Notes & Quick Revision..."
  ];

  // Fetch or check if notes exist
  useEffect(() => {
    fetchNotes(false);
  }, [courseId]);

  // Handle stage simulation when generating
  useEffect(() => {
    if (!generating) return;
    const interval = setInterval(() => {
      setStageIndex(prev => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => clearInterval(interval);
  }, [generating]);

  const fetchNotes = async (force = false) => {
    if (force) {
      setGenerating(true);
      setStageIndex(0);
    } else {
      setLoading(true);
    }
    setError('');

    const token = localStorage.getItem('learnai_token');
    try {
      const url = force 
        ? `/api/v1/student/courses/${courseId}/notes/generate` 
        : `/api/v1/student/courses/${courseId}/notes`;
      
      const method = force ? 'POST' : 'GET';
      const body = force ? JSON.stringify({ force_regenerate: true }) : null;

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body
      });

      const data = await res.json();
      if (res.ok) {
        if (data.exists && data.sections && data.sections.length > 0) {
          setNotes(data);
          if (data.sections.length > 0) {
            setActiveSection(data.sections[0].section_number);
          }
        } else {
          // Notes do not exist yet
          setNotes(null);
        }
      } else {
        setError(data.detail || data.message || 'Failed to fetch smart notes.');
      }
    } catch (err) {
      setError(err.message || 'Network error while retrieving notes.');
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    if (!notes) return;
    let fullText = `${notes.unit_title}\n${notes.subtitle}\n\n`;
    if (notes.summary) fullText += `SUMMARY:\n${notes.summary}\n\n`;

    notes.sections.forEach(sec => {
      fullText += `----------------------------------------\n`;
      fullText += `${sec.section_number} ${sec.title}\n`;
      fullText += `----------------------------------------\n`;
      fullText += `${sec.explanation}\n\n`;

      if (sec.definitions && sec.definitions.length > 0) {
        fullText += `DEFINITIONS:\n`;
        sec.definitions.forEach(d => {
          fullText += `• ${d.term}: ${d.definition} (${d.significance || ''})\n`;
        });
        fullText += `\n`;
      }

      if (sec.components_table && sec.components_table.length > 0) {
        fullText += `KEY COMPONENTS:\n`;
        sec.components_table.forEach(c => {
          fullText += `• ${c.name} | ${c.function} | ${c.details || ''}\n`;
        });
        fullText += `\n`;
      }

      if (sec.equations && sec.equations.length > 0) {
        fullText += `FORMULATIONS:\n`;
        sec.equations.forEach(eq => {
          fullText += `• ${eq.formula}: ${eq.description}\n`;
        });
        fullText += `\n`;
      }
    });

    if (notes.quick_revision && notes.quick_revision.length > 0) {
      fullText += `========================================\n`;
      fullText += `QUICK REVISION & EXAM TAKEAWAYS:\n`;
      fullText += `========================================\n`;
      notes.quick_revision.forEach(point => {
        fullText += `✓ ${point}\n`;
      });
    }

    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      
      {/* Print-specific style */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-notes-area, #printable-notes-area * {
            visibility: visible;
          }
          #printable-notes-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .page-break {
            page-break-before: always;
          }
        }
      `}</style>

      <div 
        id="printable-notes-area"
        className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden print:max-h-none print:border-none print:shadow-none print:rounded-none"
      >
        
        {/* Top Header / Actions Bar (no-print) */}
        <header className="px-6 py-4 border-b border-[#E5E5E5] flex items-center justify-between bg-[#FFFFFF] shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F0F0F] text-white flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5 text-[#00E676]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#0F0F0F] tracking-tight">
                  AI Smart Notes Generator
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#E8F5E9] text-[#2E7D32] px-2 py-0.5 rounded-full border border-[#C8E6C9]">
                  Teacher-Quality
                </span>
              </div>
              <p className="text-xs text-[#606060]">
                Synthesized from Faster-Whisper transcripts & concept structure
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {notes && (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F2F2] hover:bg-[#E5E5E5] text-xs font-semibold text-[#0F0F0F] transition-colors"
                  title="Copy full notes to clipboard"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#2E7D32]" /> : <Copy className="w-3.5 h-3.5 text-[#606060]" />}
                  <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F2F2] hover:bg-[#E5E5E5] text-xs font-semibold text-[#0F0F0F] transition-colors"
                  title="Print or export as PDF"
                >
                  <Printer className="w-3.5 h-3.5 text-[#606060]" />
                  <span className="hidden sm:inline">Export PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => fetchNotes(true)}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F2F2] hover:bg-[#E5E5E5] text-xs font-semibold text-[#0F0F0F] transition-colors disabled:opacity-50"
                  title="Regenerate notes"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#606060] ${generating ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Regenerate</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-[#F2F2F2] text-[#606060] hover:text-[#0F0F0F] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          
          {/* Loading Initial State */}
          {loading && (
            <div className="py-20 flex flex-col items-center justify-center space-y-3 text-center">
              <div className="w-10 h-10 border-3 border-[#0F0F0F] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-semibold text-[#606060]">Checking existing notes database...</p>
            </div>
          )}

          {/* Generating Animated State */}
          {generating && (
            <div className="py-16 max-w-md mx-auto text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-[#FFEBEE] text-[#FF0000] flex items-center justify-center mx-auto shadow-inner animate-pulse">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-bold text-[#0F0F0F]">Synthesizing Teacher-Quality Notes</h3>
                <p className="text-xs text-[#606060] leading-relaxed">
                  Executing multi-stage academic enrichment from existing Faster-Whisper transcripts and concept maps.
                </p>
              </div>

              {/* Progress Steps */}
              <div className="p-4 rounded-2xl bg-[#F9F9F9] border border-[#E5E5E5] text-left space-y-2.5">
                {STAGES.map((stg, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    {i < stageIndex ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                    ) : i === stageIndex ? (
                      <div className="w-4 h-4 rounded-full border-2 border-[#FF0000] border-t-transparent animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-[#D0D0D0] shrink-0" />
                    )}
                    <span className={`text-[11px] ${i <= stageIndex ? 'font-semibold text-[#0F0F0F]' : 'text-[#909090]'}`}>
                      {stg}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && !generating && (
            <div className="p-4 rounded-2xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#C62828] text-xs flex items-center justify-between">
              <span>{error}</span>
              <button 
                type="button" 
                onClick={() => fetchNotes(true)}
                className="underline font-bold text-xs"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Not Generated Yet State */}
          {!loading && !generating && !notes && !error && (
            <div className="py-14 text-center max-w-lg mx-auto space-y-5">
              <div className="w-16 h-16 rounded-3xl bg-[#F2F2F2] flex items-center justify-center mx-auto text-[#0F0F0F]">
                <BookOpen className="w-8 h-8 text-[#FF0000]" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-[#0F0F0F]">Generate Teacher-Quality Classroom Notes</h3>
                <p className="text-xs text-[#606060] leading-relaxed">
                  Transform this video lecture into formal, textbook-grade study material complete with chapter numbering, definitions, comparison tables, Mermaid diagrams, equations, and quick-revision summaries.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F9F9F9] border border-[#E5E5E5] text-left text-xs text-[#606060] space-y-1.5">
                <div className="font-bold text-[#0F0F0F] mb-1">Architecture Pipeline:</div>
                <div className="flex items-center gap-2">✓ Reuses existing Faster-Whisper transcripts (zero re-transcription)</div>
                <div className="flex items-center gap-2">✓ Grounded in lecture concepts & syllabus mappings</div>
                <div className="flex items-center gap-2">✓ Automatic Mermaid flowcharts & mathematical formulations</div>
                <div className="flex items-center gap-2">✓ Final Quick Revision section for fast exam prep</div>
              </div>

              <button
                type="button"
                onClick={() => fetchNotes(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF0000] hover:bg-[#D32F2F] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Smart Notes Now</span>
              </button>
            </div>
          )}

          {/* Rendered Notes View */}
          {notes && !generating && (
            <article className="space-y-8">
              
              {/* Unit Title Header */}
              <div className="border-b-2 border-[#0F0F0F] pb-4 space-y-1 text-center sm:text-left">
                <div className="text-[10px] uppercase font-bold tracking-widest text-[#FF0000]">
                  {notes.subject || "Course Notes"}
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-[#0F0F0F] tracking-tight uppercase">
                  {notes.unit_title}
                </h1>
                <p className="text-xs font-semibold text-[#606060]">
                  {notes.subtitle}
                </p>
                {notes.summary && (
                  <p className="text-xs text-[#0F0F0F] mt-2 italic bg-[#F9F9F9] p-3 rounded-xl border border-[#EBEBEB]">
                    "{notes.summary}"
                  </p>
                )}
              </div>

              {/* Table of Contents Bar (no-print) */}
              {notes.sections && notes.sections.length > 0 && (
                <nav className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#E5E5E5] text-xs no-print">
                  <span className="text-[11px] font-bold text-[#606060] uppercase shrink-0 mr-1">Contents:</span>
                  {notes.sections.map(sec => (
                    <a
                      key={sec.section_number}
                      href={`#sec-${sec.section_number}`}
                      className="px-3 py-1 rounded-full bg-[#F2F2F2] hover:bg-[#E5E5E5] text-[11px] font-semibold text-[#0F0F0F] whitespace-nowrap transition-colors"
                    >
                      {sec.section_number} {sec.title}
                    </a>
                  ))}
                  <a
                    href="#quick-revision"
                    className="px-3 py-1 rounded-full bg-[#FFEBEE] hover:bg-[#FFCDD2] text-[11px] font-bold text-[#C62828] whitespace-nowrap transition-colors"
                  >
                    Quick Revision
                  </a>
                </nav>
              )}

              {/* Sections List */}
              <div className="space-y-10">
                {notes.sections.map((sec, idx) => (
                  <section 
                    key={sec.section_number || idx} 
                    id={`sec-${sec.section_number}`}
                    className="space-y-4 pt-2"
                  >
                    
                    {/* Section Header */}
                    <div className="flex items-baseline justify-between border-b border-[#E5E5E5] pb-2">
                      <h3 className="text-lg sm:text-xl font-extrabold text-[#0F0F0F] tracking-tight">
                        <span className="text-[#FF0000] font-mono mr-2">{sec.section_number}</span>
                        {sec.title}
                      </h3>
                      {sec.timestamp_start && (
                        <span className="text-[11px] font-mono text-[#909090] bg-[#F2F2F2] px-2 py-0.5 rounded">
                          {sec.timestamp_start} – {sec.timestamp_end}
                        </span>
                      )}
                    </div>

                    {/* Academic Explanation */}
                    <div className="text-xs sm:text-[13px] text-[#0F0F0F] leading-relaxed space-y-2 whitespace-pre-line font-serif">
                      {sec.explanation}
                    </div>

                    {/* Highlighted Definitions Callouts */}
                    {sec.definitions && sec.definitions.length > 0 && (
                      <div className="space-y-2.5 my-3">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#2E7D32] flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Formal Definitions</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {sec.definitions.map((def, dIdx) => (
                            <div 
                              key={dIdx} 
                              className="p-3.5 rounded-2xl bg-[#F0FDF4] border-l-4 border-[#2E7D32] border-t border-r border-b border-[#DCFCE7] shadow-xs space-y-1"
                            >
                              <div className="font-bold text-xs text-[#166534]">{def.term}</div>
                              <p className="text-[11px] text-[#14532D] leading-relaxed">{def.definition}</p>
                              {def.significance && (
                                <div className="text-[10px] text-[#15803D] pt-1 border-t border-[#BBF7D0]">
                                  <em>Significance:</em> {def.significance}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mermaid Diagram / Architecture Flowchart */}
                    {sec.diagram_code && (
                      <MermaidViewer code={sec.diagram_code} id={sec.section_number || idx} />
                    )}

                    {/* Structured Component / Comparison Table */}
                    {sec.components_table && sec.components_table.length > 0 && (
                      <div className="my-3 space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F0F0F] flex items-center gap-1.5">
                          <TableIcon className="w-3.5 h-3.5 text-[#0F0F0F]" />
                          <span>Component Architecture & Roles</span>
                        </div>
                        <div className="overflow-x-auto rounded-xl border border-[#E5E5E5]">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#F2F2F2] border-b border-[#E5E5E5] text-[#0F0F0F] font-bold">
                                <th className="p-2.5 w-1/4">Component / Entity</th>
                                <th className="p-2.5 w-2/5">Primary Function</th>
                                <th className="p-2.5">Key Attributes & Details</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EBEBEB]">
                              {sec.components_table.map((row, rIdx) => (
                                <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-[#FAFAFA]' : 'bg-[#FFFFFF]'}>
                                  <td className="p-2.5 font-semibold text-[#0F0F0F]">{row.name}</td>
                                  <td className="p-2.5 text-[#606060]">{row.function}</td>
                                  <td className="p-2.5 text-[#606060]">{row.details || "Standard specification"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Mathematical Formulations / Equations */}
                    {sec.equations && sec.equations.length > 0 && (
                      <div className="p-4 rounded-2xl bg-[#F9F9F9] border border-[#E5E5E5] space-y-2 my-3">
                        <div className="text-[11px] font-bold text-[#0F0F0F] flex items-center gap-1.5">
                          <Calculator className="w-3.5 h-3.5 text-[#C62828]" />
                          <span>Mathematical & Algorithmic Formulation</span>
                        </div>
                        {sec.equations.map((eq, eIdx) => (
                          <div key={eIdx} className="space-y-1.5">
                            <div className="text-center font-mono font-bold text-sm bg-white p-2.5 rounded-xl border border-[#EBEBEB] text-[#0F0F0F]">
                              {eq.formula}
                            </div>
                            <p className="text-[11px] text-[#606060] italic">{eq.description}</p>
                            {eq.variables && Object.keys(eq.variables).length > 0 && (
                              <div className="text-[10px] text-[#606060] grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
                                {Object.entries(eq.variables).map(([k, v]) => (
                                  <div key={k}>
                                    <strong className="font-mono text-[#0F0F0F]">{k}</strong>: {v}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Practical Examples / Case Studies */}
                    {sec.examples && sec.examples.length > 0 && (
                      <div className="p-3 rounded-xl bg-[#FFF8E1] border border-[#FFE082] text-xs text-[#7F4E00] space-y-1">
                        <div className="font-bold text-[11px] uppercase tracking-wider text-[#B78103]">Practical Examples & Case Studies</div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                          {sec.examples.map((ex, exIdx) => (
                            <li key={exIdx}>{ex}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                  </section>
                ))}
              </div>

              {/* Quick Revision Section (At the End, Required) */}
              <section 
                id="quick-revision"
                className="p-6 rounded-3xl bg-[#0F0F0F] text-white space-y-4 shadow-lg page-break"
              >
                <div className="flex items-center justify-between border-b border-white/20 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#FF0000] flex items-center justify-center font-bold text-sm">
                      ⚡
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold uppercase tracking-tight">Quick Revision & Core Takeaways</h3>
                      <p className="text-[11px] text-white/70">Essential high-yield points for fast review & exams</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider bg-white/10 px-2.5 py-1 rounded-full text-white/80">
                    Final Summary
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {notes.quick_revision && notes.quick_revision.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-white/90">
                      <div className="w-4 h-4 rounded-full bg-[#00E676] text-[#0F0F0F] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                        ✓
                      </div>
                      <span className="leading-relaxed">{item}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-white/60">
                  <span>LearnAI Academic Notes Engine • Model: {notes.model_used || "Claude / Gemini"}</span>
                  <span className="font-mono">End of Topic</span>
                </div>
              </section>

            </article>
          )}

        </div>

        {/* Footer (no-print) */}
        <footer className="px-6 py-3 border-t border-[#E5E5E5] bg-[#F9F9F9] flex items-center justify-between text-xs text-[#606060] shrink-0 no-print">
          <div className="flex items-center gap-2">
            <span>Course: <strong>{courseName}</strong></span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#0F0F0F] text-white font-medium text-xs hover:bg-[#272727] transition-colors"
          >
            Close Notes
          </button>
        </footer>

      </div>
    </div>
  );
}
