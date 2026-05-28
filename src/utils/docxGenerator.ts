/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  Table, 
  TableRow, 
  TableCell, 
  WidthType, 
  AlignmentType, 
  ImageRun, 
  PageBreak, 
  BorderStyle, 
  VerticalAlign,
  Footer,
  PageBorderDisplay,
  PageBorderOffsetFrom
} from 'docx';
import { LessonPlan, DocumentHeader, DocumentSettings, Section } from '../types';

/**
 * Converts a data URL base64 image (PNG or JPG) into a Uint8Array.
 */
function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return u8arr;
}

/**
 * Parses double asterisks `**` in strings and generates formatted TextRuns.
 */
export function parseTextRunsForDocx(
  text: string, 
  baseFontSize: number, 
  fontFamily: string, 
  defaultBold: boolean = false
): TextRun[] {
  const parts = text.split('**');
  return parts.map((part, index) => {
    const isBold = index % 2 === 1;
    return new TextRun({
      text: part,
      bold: defaultBold ? true : isBold,
      size: baseFontSize * 2, // docx uses half-points (24 = 12pt)
      font: fontFamily,
    });
  });
}

/**
 * Builds the customized School Header table (The "Matriz").
 */
function createHeaderTable(
  header: DocumentHeader, 
  settings: DocumentSettings
): Table {
  // Convert 12pt default or setting
  const fontSize = settings.globalFontSize;
  const font = settings.fontFamily;

  // Calculate printable A4 width in twips (total A4 width is 210mm)
  // twips = mm * 56.69
  const totalTableWidth = Math.round((210 - settings.margins.left - settings.margins.right) * 56.69);
  const logoCellWidth = Math.min(2000, Math.round(totalTableWidth * 0.22));
  const infoCellWidth = totalTableWidth - logoCellWidth;

  let logoImageRun: ImageRun | Paragraph = new Paragraph({
    children: [new TextRun({ text: "[Logo]", font, size: fontSize * 2 })],
    alignment: AlignmentType.CENTER
  });

  if (header.logoUrl) {
    try {
      const uint8 = dataUrlToUint8Array(header.logoUrl);
      const mimeMatch = header.logoUrl.match(/data:(.*?);/);
      const mimeType = mimeMatch ? mimeMatch[1] : "image/png";
      let imgType = "png";
      if (mimeType.includes("jpeg") || mimeType.includes("jpg")) imgType = "jpg";
      else if (mimeType.includes("gif")) imgType = "gif";
      else if (mimeType.includes("bmp")) imgType = "bmp";

      logoImageRun = new Paragraph({
        children: [
          new ImageRun({
            data: uint8,
            type: imgType as any,
            transformation: {
              width: 80,
              height: 96,
            },
          }),
        ],
        alignment: AlignmentType.CENTER,
      });
    } catch (e) {
      console.error("Error drawing logo inside docx", e);
    }
  }

  // Create table row
  const row = new TableRow({
    children: [
      // Left Cell: Logo
      new TableCell({
        children: [
          logoImageRun
        ],
        width: {
          size: logoCellWidth,
          type: WidthType.DXA,
        },
        verticalAlign: VerticalAlign.CENTER,
        margins: {
          top: 140,
          bottom: 140,
          left: 140,
          right: 140
        }
      }),
      // Right Cell: Metadata
      new TableCell({
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: header.schoolName.toUpperCase(),
                bold: true,
                size: (fontSize + 1.5) * 2,
                font,
              }),
            ],
            spacing: { after: 120 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Disciplina: ", bold: true, size: fontSize * 2, font }),
              new TextRun({ text: header.disciplina, size: fontSize * 2, font }),
            ],
            spacing: { after: 60, line: settings.globalLineHeight * 240 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Professor(a): ", bold: true, size: fontSize * 2, font }),
              new TextRun({ text: header.professor, size: fontSize * 2, font }),
            ],
            spacing: { after: 60, line: settings.globalLineHeight * 240 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Aluno(a): ", bold: true, size: fontSize * 2, font }),
              new TextRun({ text: header.aluno || "____________________________________________________________________", size: fontSize * 2, font }),
            ],
            spacing: { after: 60, line: settings.globalLineHeight * 240 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Turma: ", bold: true, size: fontSize * 2, font }),
              new TextRun({ text: header.turma + "        ", size: fontSize * 2, font }),
              new TextRun({ text: "Turno: ", bold: true, size: fontSize * 2, font }),
              new TextRun({ text: header.turno, size: fontSize * 2, font }),
            ],
            spacing: { line: settings.globalLineHeight * 240 },
          }),
        ],
        width: {
          size: infoCellWidth,
          type: WidthType.DXA,
        },
        margins: {
          top: 140,
          bottom: 140,
          left: 200,
          right: 140
        }
      }),
    ],
  });

  return new Table({
    width: {
      size: totalTableWidth,
      type: WidthType.DXA,
    },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
      bottom: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
      left: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
      right: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
      insideVertical: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
      insideHorizontal: { style: BorderStyle.NIL, size: 0, color: "auto" }
    },
    rows: [row],
  });
}

/**
 * Formats a Section into paragraphs (standard text, bullets, or ordinals).
 */
function createSectionDocxParagraphs(
  section: Section, 
  settings: DocumentSettings
): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  const ptToTwips = 20; // 1 pt = 20 twips for word spacing
  const font = settings.fontFamily;
  const sectionFontSize = section.style.fontSize || settings.globalFontSize;
  const sectionLineHeight = section.style.lineHeight || settings.globalLineHeight;
  const paragraphSpacingTwips = (section.style.paragraphSpacing || 6) * ptToTwips;

  const rawAlign = section.style.textAlign || settings.globalTextAlign || 'justify';
  let align: any = AlignmentType.JUSTIFIED;
  if (rawAlign === 'left') align = AlignmentType.LEFT;
  else if (rawAlign === 'center') align = AlignmentType.CENTER;
  else if (rawAlign === 'right') align = AlignmentType.RIGHT;

  // Title of standard section (e.g. "1. OBJETIVO GERAL")
  paragraphs.push(
    new Paragraph({
      children: [
        new TextRun({
          text: section.title.toUpperCase(),
          bold: true,
          size: sectionFontSize * 2,
          font,
        }),
      ],
      spacing: {
        before: 480, // Larger spacer before headings
        after: 160,  // standard ABNT spacing
        line: sectionLineHeight * 240
      },
    })
  );

  const lines = section.content.split('\n').filter(line => line.trim().length > 0);

  if (lines.length === 0) {
    paragraphs.push(
      new Paragraph({
        children: [new TextRun({ text: "", size: sectionFontSize * 2, font })],
        alignment: align,
        spacing: { after: paragraphSpacingTwips }
      })
    );
  } else if (section.type === 'paragraph') {
    lines.forEach(line => {
      paragraphs.push(
        new Paragraph({
          children: parseTextRunsForDocx(line, sectionFontSize, font),
          alignment: align,
          spacing: {
            before: 60,
            after: paragraphSpacingTwips,
            line: sectionLineHeight * 240
          },
          indent: {
            left: 0,
            firstLine: 0
          }
        })
      );
    });
  } else if (section.type === 'bullet') {
    lines.forEach(line => {
      // Clean leading bullet characters if present
      const cleanLine = line.replace(/^[●\-\*•]\s*/, '');
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: "•   ", size: sectionFontSize * 2, font }),
            ...parseTextRunsForDocx(cleanLine, sectionFontSize, font)
          ],
          alignment: align,
          spacing: {
            before: 40,
            after: paragraphSpacingTwips,
            line: sectionLineHeight * 240
          },
          indent: {
            left: 360,     // Indent for list alignment
            hanging: 360
          }
        })
      );
    });
  } else if (section.type === 'ordered') {
    lines.forEach((line, index) => {
      // Clean leading digit if helper typed it
      const cleanLine = line.replace(/^\d+[\.\)\s]+\s*/, '');
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${index + 1}. `, bold: true, size: sectionFontSize * 2, font }),
            ...parseTextRunsForDocx(cleanLine, sectionFontSize, font)
          ],
          alignment: align,
          spacing: {
            before: 40,
            after: paragraphSpacingTwips,
            line: sectionLineHeight * 240
          },
          indent: {
            left: 360,
            hanging: 360
          }
        })
      );
    });
  }

  return paragraphs;
}

/**
 * Main export function to compile multiple Lesson Plans into a single DOCX Blob.
 */
export async function generateDocxBlob(
  plans: LessonPlan[], 
  header: DocumentHeader, 
  settings: DocumentSettings
): Promise<Blob> {
  const documentChildren: any[] = [];
  
  // Calculate margins in twips (dxa = mm * 56.69)
  const topMarginDxa = Math.round(settings.margins.top * 56.69);
  const bottomMarginDxa = Math.round(settings.margins.bottom * 56.69);
  const leftMarginDxa = Math.round(settings.margins.left * 56.69);
  const rightMarginDxa = Math.round(settings.margins.right * 56.69);

  plans.forEach((plan, planIndex) => {
    // If NOT the first plan, insert a page break
    if (planIndex > 0) {
      documentChildren.push(new Paragraph({ children: [new PageBreak()] }));
    }

    // 1. Add Matriz school header table if visible
    if (plan.showHeader !== false) {
      documentChildren.push(createHeaderTable(header, settings));

      // Spacer between header table and lesson details
      documentChildren.push(new Paragraph({ spacing: { before: 240 } }));
    }

    // 2. Add Lesson Plan Basic Details: Data, Duração, and optionally Matéria (ALWAYS SHOWN)
    const detailsChildren = [
      new TextRun({ text: "Data: ", bold: true, size: settings.globalFontSize * 2, font: settings.fontFamily }),
      new TextRun({ text: (plan.data || "N/A") + "      ", size: settings.globalFontSize * 2, font: settings.fontFamily }),
      new TextRun({ text: "Duração: ", bold: true, size: settings.globalFontSize * 2, font: settings.fontFamily }),
      new TextRun({ text: (plan.duracao || "N/A") + (plan.materia ? "      " : ""), size: settings.globalFontSize * 2, font: settings.fontFamily }),
    ];

    if (plan.materia) {
      detailsChildren.push(
        new TextRun({ text: "Matéria: ", bold: true, size: settings.globalFontSize * 2, font: settings.fontFamily })
      );
      detailsChildren.push(
        new TextRun({ text: plan.materia, size: settings.globalFontSize * 2, font: settings.fontFamily })
      );
    }

    const detailsRow = new Paragraph({
      children: detailsChildren,
      spacing: { 
        before: plan.showHeader !== false ? 120 : 240, 
        after: 240,
        line: settings.globalLineHeight * 240 
      }
    });
    
    documentChildren.push(detailsRow);

    // 3. Add all custom core sections
    plan.sections.forEach(section => {
      const sectionParagraphs = createSectionDocxParagraphs(section, settings);
      documentChildren.push(...sectionParagraphs);
    });
  });

  const borderConfig = settings.pageBorder;
  const docxBorderStyle = borderConfig?.style === 'dashed'
    ? BorderStyle.DASHED
    : borderConfig?.style === 'double'
      ? BorderStyle.DOUBLE
      : BorderStyle.SINGLE;
  // Convert offset (mm) to points (pt) for word spacing (1mm = 2.834pt). Clamp between 1pt and 31pt.
  const wordBorderSpace = Math.min(31, Math.max(1, Math.round((borderConfig?.offset ?? 4) * 2.834)));

  // Generate footer content if footer logo is enabled
  const flSettings = settings.footerLogo;
  let docxFooters: any = undefined;

  if (flSettings?.enabled) {
    const footerLogoBase64 = flSettings.logoUrl || header.logoUrl;
    const footerChildren: any[] = [];

    if (footerLogoBase64) {
      try {
        const logoUint8 = dataUrlToUint8Array(footerLogoBase64);
        const mimeMatch = footerLogoBase64.match(/data:(.*?);/);
        const mimeType = mimeMatch ? mimeMatch[1] : "image/png";
        let imgType = "png";
        if (mimeType.includes("jpeg") || mimeType.includes("jpg")) imgType = "jpg";
        else if (mimeType.includes("gif")) imgType = "gif";
        else if (mimeType.includes("bmp")) imgType = "bmp";
        
        // Match alignment type
        const fAlign = flSettings.alignment === 'left'
          ? AlignmentType.LEFT
          : flSettings.alignment === 'right'
            ? AlignmentType.RIGHT
            : AlignmentType.CENTER;

        footerChildren.push(
          new Paragraph({
            children: [
              new ImageRun({
                data: logoUint8,
                type: imgType as any,
                transformation: {
                  width: flSettings.size ?? 28,
                  height: flSettings.size ?? 28,
                },
              }),
            ],
            alignment: fAlign,
          })
        );
      } catch (err) {
        console.error("Error creating footer logo run for docx:", err);
      }
    }

    if (footerChildren.length > 0) {
      docxFooters = {
        default: new Footer({
          children: footerChildren,
        }),
      };
    }
  }

  // Create the final Document structure
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: topMarginDxa,
              bottom: bottomMarginDxa,
              left: leftMarginDxa,
              right: rightMarginDxa,
            },
            size: {
              width: 11906,  
              height: 16838, 
            },
            ...(borderConfig?.enabled ? {
              borders: {
                pageBorders: {
                  display: PageBorderDisplay.ALL_PAGES,
                  offsetFrom: PageBorderOffsetFrom.TEXT,
                },
                pageBorderTop: { style: docxBorderStyle, size: Math.max(4, Math.round(borderConfig.thickness * 8)), color: borderConfig.color.replace('#', '') || "000000", space: wordBorderSpace },
                pageBorderBottom: { style: docxBorderStyle, size: Math.max(4, Math.round(borderConfig.thickness * 8)), color: borderConfig.color.replace('#', '') || "000000", space: wordBorderSpace },
                pageBorderLeft: { style: docxBorderStyle, size: Math.max(4, Math.round(borderConfig.thickness * 8)), color: borderConfig.color.replace('#', '') || "000000", space: wordBorderSpace },
                pageBorderRight: { style: docxBorderStyle, size: Math.max(4, Math.round(borderConfig.thickness * 8)), color: borderConfig.color.replace('#', '') || "000000", space: wordBorderSpace },
              }
            } : {})
          },
        },
        ...(docxFooters ? { footers: docxFooters } : {}),
        children: documentChildren,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
