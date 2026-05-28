/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LessonPlan, DocumentHeader, DocumentSettings } from '../types';

// Standard golden shield SVG for IMAGODEI school theme
export const DEFAULT_LOGO_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="100" height="120">
  <path d="M50 5 Q15 25 15 55 A35 35 0 0 0 50 115 A35 35 0 0 0 85 55 Q85 25 50 5 Z" fill="none" stroke="#b45309" stroke-width="3" />
  <path d="M50 10 Q19 28 19 55 A31 31 0 0 0 50 110 A31 31 0 0 0 81 55 Q81 28 50 10 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1.5" />
  <!-- Inner Cross -->
  <line x1="50" y1="20" x2="50" y2="100" stroke="#b45309" stroke-width="4" stroke-linecap="round"/>
  <line x1="30" y1="45" x2="70" y2="45" stroke="#b45309" stroke-width="4" stroke-linecap="round"/>
  <!-- Decorative small arches representing books / classical look -->
  <path d="M 33 65 Q 40 60 47 65" fill="none" stroke="#b45309" stroke-width="2" />
  <path d="M 53 65 Q 60 60 67 65" fill="none" stroke="#b45309" stroke-width="2" />
  <path d="M 33 75 Q 40 70 47 75" fill="none" stroke="#b45309" stroke-width="2" />
  <path d="M 53 75 Q 60 70 67 75" fill="none" stroke="#b45309" stroke-width="2" />
  <!-- Brand text -->
  <text x="50" y="102" font-family="'Times New Roman', serif" font-size="7" font-weight="bold" fill="#78350f" text-anchor="middle">IMAGO</text>
  <text x="50" y="108" font-family="'Times New Roman', serif" font-size="6" font-weight="bold" fill="#78350f" text-anchor="middle">DEI</text>
</svg>
`;

export const INITIAL_HEADER: DocumentHeader = {
  schoolName: "IMAGODEI – ESCOLA CRISTÃ CLÁSSICA",
  disciplina: "Língua Portuguesa",
  professor: "Ana Silva",
  aluno: "",
  turma: "6º Ano",
  turno: "Manhã",
  logoUrl: "" // Will be initialized as base64 generated from the SVG or custom uploaded logo
};

export const INITIAL_SETTINGS: DocumentSettings = {
  fontFamily: 'Arial',
  margins: {
    top: 30,    // 3cm
    left: 30,   // 3cm
    right: 20,  // 2cm
    bottom: 20  // 2cm
  },
  globalLineHeight: 1.5,
  globalFontSize: 12,
  globalTextAlign: 'justify',
  footerLogo: {
    enabled: true,
    alignment: 'center',
    size: 28,
    borderRadius: 2,
    grayscale: false,
    opacity: 0.8,
    cropX: 0,
    cropY: 0,
    zoom: 1.0
  },
  pageBorder: {
    enabled: false,
    thickness: 1,
    style: 'solid',
    color: '#000000'
  }
};

export const DEFAULT_SECTION_TEMPLATES = [
  { title: "1. OBJETIVO GERAL", type: "paragraph" as const },
  { title: "2. OBJETIVOS ESPECÍFICOS", type: "bullet" as const },
  { title: "3. CONTEÚDO", type: "bullet" as const },
  { title: "4. RECURSOS DIDÁTICOS", type: "bullet" as const },
  { title: "5. METODOLOGIA", type: "bullet" as const },
  { title: "6. AVALIAÇÃO", type: "bullet" as const },
  { title: "7. RESULTADOS ESPERADOS", type: "bullet" as const }
];

export const INITIAL_LESSON_PLAN: LessonPlan = {
  id: "plan-1",
  data: "04/05/2026",
  duracao: "2 aulas",
  sections: [
    {
      id: "sec-1",
      title: "1. OBJETIVO GERAL",
      type: "paragraph",
      content: "Compreender o conceito e a função das locuções verbais e dos tempos verbais compostos, aplicando-os corretamente na análise e produção de frases.",
      style: { fontSize: 12, lineHeight: 1.5, letterSpacing: 0, paragraphSpacing: 12 }
    },
    {
      id: "sec-2",
      title: "2. OBJETIVOS ESPECÍFICOS",
      type: "bullet",
      content: "Retomar os conceitos de modo verbal (**indicativo, subjuntivo, imperativo**) e formas nominais (**infinitivo, gerúndio, particípio**).\nIdentificar e esclarecer possíveis dúvidas remanescentes desses conteúdos.\nDefinir **locução verbal** como a união de verbo auxiliar mais verbo principal em forma nominal.\nDiferenciar **tempo verbal simples** de **tempo verbal composto**, reconhecendo sua estrutura e uso.\nAplicar os novos conhecimentos na resolução de exercícios de fixação.",
      style: { fontSize: 12, lineHeight: 1.5, letterSpacing: 0, paragraphSpacing: 6 }
    },
    {
      id: "sec-3",
      title: "3. CONTEÚDO",
      type: "bullet",
      content: "Revisão: modo verbal (indicativo, subjuntivo, imperativo) e formas nominais (infinitivo, gerúndio, particípio).\nLocução verbal: conceito, estrutura e exemplos.\nTempo verbal composto: formação com os auxiliares **ter** ou **haver** mais particípio, equivalência com tempos simples.\nExercícios práticos do Caderno de Morfologia (páginas 92 e 93).",
      style: { fontSize: 12, lineHeight: 1.5, letterSpacing: 0, paragraphSpacing: 6 }
    },
    {
      id: "sec-4",
      title: "4. RECURSOS DIDÁTICOS",
      type: "bullet",
      content: "Quadro de vidro.\nPincéis para escrever no quadro.\nCaderno de Morfologia (páginas 92, 93, 107 e 108).\nGramática normativa da Língua Portuguesa.",
      style: { fontSize: 12, lineHeight: 1.5, letterSpacing: 0, paragraphSpacing: 6 }
    },
    {
      id: "sec-5",
      title: "5. METODOLOGIA",
      type: "bullet",
      content: "Fazer a retomada dos conteúdos da aula anterior: modo verbal e formas nominais.\nPerguntar aos alunos o que lembram sobre cada conceito.\nAnotar os principais pontos no quadro de vidro com os pincéis.\nAbrir espaço para perguntas e esclarecer dúvidas, consultando a Gramática normativa quando necessário.\nExplicar locução verbal: verbo auxiliar (conjugado) + verbo principal (infinitivo ou gerúndio). Dar exemplos: “Estou estudando”, “Vou sair”.\nExplicar tempo verbal composto: **ter** ou **haver** + particípio. Dar exemplos: “Tenho estudado”, “Havia chegado”.\nComparar tempos compostos com tempos simples para facilitar a compreensão.\nResolver os exercícios das páginas 92 e 93 do Caderno de Morfologia de forma coletiva e orientada.\nCircular pela sala para atender dúvidas individuais e dar feedback imediato.\nDesignar as páginas 107 e 108 do Caderno de Morfologia como dever de casa.",
      style: { fontSize: 12, lineHeight: 1.5, letterSpacing: 0, paragraphSpacing: 6 }
    },
    {
      id: "sec-6",
      title: "6. AVALIAÇÃO",
      type: "bullet",
      content: "Observar a participação e as perguntas dos alunos durante a retomada.\nVerificar o desempenho nos exercícios das páginas 92 e 93.",
      style: { fontSize: 12, lineHeight: 1.5, letterSpacing: 0, paragraphSpacing: 6 }
    },
    {
      id: "sec-7",
      title: "7. RESULTADOS ESPERADOS",
      type: "bullet",
      content: "Os alunos diferenciam modo verbal de forma nominal.\nOs alunos diferenciam locução verbal de tempo verbal composto.\nOs alunos identificam e formam locuções verbais e tempos compostos em frases.\nOs alunos resolvem os exercícios com autonomia.\nA tarefa de casa apresenta baixo índice de erros.",
      style: { fontSize: 12, lineHeight: 1.5, letterSpacing: 0, paragraphSpacing: 6 }
    }
  ]
};
