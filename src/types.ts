/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SectionType = 'paragraph' | 'bullet' | 'ordered';

export interface SectionStyle {
  fontSize: number;          // in pt, standard is 12
  lineHeight: number;        // e.g. 1.5
  letterSpacing: number;     // extra letter spacing in pt/px (e.g. 0, 0.5, 1) or CSS letter-spacing
  paragraphSpacing: number;  // space after in pt
  textAlign?: 'left' | 'center' | 'right' | 'justify';
}

export interface Section {
  id: string;
  title: string;             // e.g., "1. OBJETIVO GERAL"
  type: SectionType;
  content: string;           // raw text, or line-separated for lists
  style: SectionStyle;
}

export interface LessonPlan {
  id: string;
  data: string;
  duracao: string;
  sections: Section[];
  showHeader?: boolean;
  materia?: string;
}

export interface DocumentHeader {
  schoolName: string;
  disciplina: string;
  professor: string;
  aluno: string;
  turma: string;
  turno: string;
  logoUrl: string; // Base64 or placeholder SVG data-URI
}

export interface DocumentSettings {
  fontFamily: 'Arial' | 'Times New Roman';
  margins: {
    top: number;    // default 30mm
    left: number;   // default 30mm
    right: number;  // default 20mm
    bottom: number; // default 20mm
  };
  globalLineHeight: number; // default 1.5
  globalFontSize: number;   // default 12
  globalTextAlign?: 'left' | 'center' | 'right' | 'justify';
  footerLogo?: {
    enabled: boolean;
    alignment: 'left' | 'center' | 'right';
    size: number;        // size/height in px (e.g. 24)
    borderRadius: number;// border radius in px
    grayscale: boolean;
    opacity: number;     // 0.2 to 1.0
    cropX: number;       // x translation in px
    cropY: number;       // y translation in px
    zoom: number;        // scale factor (e.g. 1.0)
    logoUrl?: string;    // Custom cropped base64 for footer if different from header
  };
  pageBorder?: {
    enabled: boolean;
    thickness: number;   // thickness in px (default 1)
    style: 'solid' | 'dashed' | 'double';
    color: string;       // hex or color name (default #000000)
    offset?: number;     // distance in mm from margins (default 4mm)
  };
}
