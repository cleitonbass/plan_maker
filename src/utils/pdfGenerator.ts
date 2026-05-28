/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper to convert OKLCH to standard RGB
function oklchToRgb(l: number, c: number, h: number): [number, number, number] {
  if (isNaN(h)) h = 0;
  
  // Convert hue to radians
  const hRad = (h * Math.PI) / 180;
  
  // OKLCH to OKLab
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);
  
  // OKLab to LMS
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;
  
  // LMS cubed
  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;
  
  // LMS cubed to Linear sRGB
  const r = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const b_ = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;
  
  // Linear sRGB to standard sRGB
  const gamma = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    return clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };
  
  const R = Math.round(gamma(r) * 255);
  const G = Math.round(gamma(g) * 255);
  const B = Math.round(gamma(b_) * 255);
  
  return [R, G, B];
}

// Replaces all occurrences of oklch(...) inside CSS text with valid rgb/rgba equivalent
function replaceOklchWithRgb(cssText: string): string {
  return cssText.replace(/oklch\(([^)]+)\)/g, (match, content) => {
    try {
      const parts = content.trim().replace(/,/g, ' ').split(/\s+/);
      if (parts.length < 3) return match;
      
      const lStr = parts[0];
      const cStr = parts[1];
      const hStr = parts[2];
      
      const l = lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
      const c = cStr.endsWith('%') ? parseFloat(cStr) / 100 : parseFloat(cStr);
      let h = hStr === 'none' ? 0 : (hStr.endsWith('deg') ? parseFloat(hStr.slice(0, -3)) : parseFloat(hStr));
      
      if (isNaN(l) || isNaN(c)) return match;
      if (isNaN(h)) h = 0;
      
      const [r, g, b] = oklchToRgb(l, c, h);
      
      const slashIndex = parts.indexOf('/');
      if (slashIndex !== -1 && parts[slashIndex + 1]) {
        const alphaStr = parts[slashIndex + 1];
        let alpha = 1;
        if (alphaStr.startsWith('var(')) {
          alpha = 1;
        } else {
          alpha = alphaStr.endsWith('%') ? parseFloat(alphaStr) / 100 : parseFloat(alphaStr);
          if (isNaN(alpha)) alpha = 1;
        }
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
      
      return `rgb(${r}, ${g}, ${b})`;
    } catch (e) {
      console.error("Error parsing oklch color:", e);
      return match;
    }
  });
}

function cleanCloneStyles(clonedDoc: Document) {
  // 1. Force clean system fonts on everything inside the sheets, bypassing web font rendering issues & overlaps
  const anySheet = clonedDoc.querySelector('.sheet-a4') as HTMLElement | null;
  if (anySheet) {
    const isTimes = anySheet.style.fontFamily.includes('Times New Roman') || anySheet.style.fontFamily.includes('Times');
    const overrideFont = isTimes ? '"Times New Roman", Times, serif' : 'Arial, Helvetica, sans-serif';
    
    // Inject custom stylesheet inside cloned document to force perfect system standard fonts & styling
    const overrideStyle = clonedDoc.createElement('style');
    overrideStyle.textContent = `
      .sheet-a4, .sheet-a4 * {
        font-family: ${overrideFont} !important;
        text-rendering: optimizeLegibility !important;
        -webkit-font-smoothing: antialiased !important;
        letter-spacing: normal !important;
      }
    `;
    clonedDoc.head.appendChild(overrideStyle);
  }

  // 2. Convert <style> tags
  const styleTags = Array.from(clonedDoc.getElementsByTagName('style'));
  styleTags.forEach(style => {
    try {
      if (style.textContent && style.textContent.includes('oklch')) {
        style.textContent = replaceOklchWithRgb(style.textContent);
      }
    } catch (e) {
      console.error(e);
    }
  });

  // 3. Convert <link rel="stylesheet"> rules
  const links = Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]'));
  links.forEach(link => {
    try {
      const sheet = (link as any).sheet as CSSStyleSheet;
      if (sheet) {
        let cssText = '';
        try {
          const rules = sheet.cssRules || sheet.rules;
          if (rules) {
            cssText = Array.from(rules).map(r => r.cssText).join('\n');
          }
        } catch (e) {
          console.warn("Could not read stylesheet rules", e);
        }

        if (cssText && cssText.includes('oklch')) {
          const cleanCss = replaceOklchWithRgb(cssText);
          const styleNode = clonedDoc.createElement('style');
          styleNode.textContent = cleanCss;
          if (link.parentNode) {
            link.parentNode.replaceChild(styleNode, link);
          }
        }
      }
    } catch (e) {
      console.error("Error processing stylesheet link tag:", e);
    }
  });

  // 4. Convert inline styles on all elements
  const allElements = Array.from(clonedDoc.getElementsByTagName('*')) as HTMLElement[];
  allElements.forEach(el => {
    try {
      if (el.style && el.style.cssText && el.style.cssText.includes('oklch')) {
        el.style.cssText = replaceOklchWithRgb(el.style.cssText);
      }
    } catch (e) {
      console.error(e);
    }
  });
}

/**
 * Generates a beautiful PDF from DOM elements representing A4 sheets.
 * It iterates through each sheet, locks styles, captures via high-resolution canvas,
 * and compiles into a multi-page A4 PDF file directly in the browser.
 * 
 * @param sheetClass The CSS class identifying all visible A4 sheet divs in the preview.
 * @param fileName Output file name.
 * @param onProgress Callback to show capture progress.
 */
export async function generatePdfFromSheets(
  sheetClass: string,
  fileName: string = 'plano_de_aula_abnt.pdf',
  onProgress?: (progress: number) => void
): Promise<void> {
  const sheets = Array.from(document.querySelectorAll(`.${sheetClass}`)) as HTMLElement[];
  if (sheets.length === 0) {
    throw new Error("Nenhuma folha do plano de aula encontrada para exportação.");
  }

  // A4 Dimensions in jsPDF with mm: 210 x 297
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i];
    
    // Notify progress
    if (onProgress) {
      onProgress(Math.round(((i) / sheets.length) * 100));
    }

    // Capture the A4 sheet DOM element
    const canvas = await html2canvas(sheet, {
      scale: 2, // High resolution (retina format)
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff', // Guarantee solid white background
      windowWidth: 794,  // Rigid virtual window scale matching 96dpi A4 width
      windowHeight: 1123, // Rigid virtual window scale matching 96dpi A4 height
      onclone: (clonedDoc) => {
        cleanCloneStyles(clonedDoc);
      }
    });

    const imgData = canvas.toDataURL('image/png', 0.95);
    
    if (i > 0) {
      pdf.addPage();
    }
    
    // Add image stretching exactly across the whole A4 layout
    pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  }

  if (onProgress) {
    onProgress(100);
  }

  pdf.save(fileName);
}
