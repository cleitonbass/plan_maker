/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DEFAULT_LOGO_SVG } from './constants';

/**
 * Converts the default SVG logo or a custom SVG string into a PNG base64 string
 * using HTML Canvas, allowing it to be easily used in DOCX export and PDFs.
 */
export async function convertSvgToPngBase64(svgString: string = DEFAULT_LOGO_SVG, width = 300, height = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobURL = window.URL.createObjectURL(svgBlob);
      
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        
        if (context) {
          // Fill background with transparent or white if needed
          context.clearRect(0, 0, width, height);
          context.drawImage(image, 0, 0, width, height);
          
          const pngUrl = canvas.toDataURL('image/png');
          window.URL.revokeObjectURL(blobURL);
          resolve(pngUrl);
        } else {
          window.URL.revokeObjectURL(blobURL);
          reject(new Error("Could not get 2d context for canvas"));
        }
      };
      
      image.onerror = (err) => {
        window.URL.revokeObjectURL(blobURL);
        reject(err);
      };
      
      image.src = blobURL;
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Resizes a base64 image (PNG/JPG) helper to standard scale for embedding in templates.
 */
export async function resizeImageBase64(base64Str: string, maxWidth = 300, maxHeight = 360): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
}
