import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Voucher } from './supabase';
import { formatIndianCurrency, numberToWords } from './numberToWords';
import { format } from 'date-fns';

// Helper function to create voucher HTML content
const createVoucherHTML = (voucher: Voucher): string => {
  return `
    <div style="
      width: 148mm; 
      min-height: 210mm; 
      margin: 0 auto;
      font-size: 12px;
      line-height: 1.4;
      font-family: Arial, sans-serif;
      background: white;
      padding: 20px;
      box-sizing: border-box;
    ">
      <!-- Header -->
      <div style="text-align: center; border-bottom: 2px solid black; padding-bottom: 16px; margin-bottom: 24px;">
        <h1 style="font-size: 24px; font-weight: bold; margin: 0 0 8px 0;">REIMBURSEMENT VOUCHER</h1>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <strong>Voucher No: </strong>
            <span style="font-family: monospace;">${voucher.voucher_no}</span>
          </div>
          <div>
            <strong>Date: </strong>
            ${format(new Date(voucher.date), 'dd/MM/yyyy')}
          </div>
        </div>
      </div>

      <!-- Main Table -->
      <table style="width: 100%; border-collapse: collapse; border: 2px solid black; margin-bottom: 24px;">
        <thead>
          <tr>
            <th style="border: 1px solid black; padding: 12px 8px; background-color: #f3f4f6; text-align: left;">
              Particulars
            </th>
            <th style="border: 1px solid black; padding: 12px 8px; background-color: #f3f4f6; text-align: right; width: 96px;">
              Debit (₹)
            </th>
            <th style="border: 1px solid black; padding: 12px 8px; background-color: #f3f4f6; text-align: right; width: 96px;">
              Credit (₹)
            </th>
          </tr>
        </thead>
        <tbody>
          ${voucher.debit_heads.map(head => `
            <tr>
              <td style="border: 1px solid black; padding: 8px;">
                ${head.head}
              </td>
              <td style="border: 1px solid black; padding: 8px; text-align: right; font-family: monospace;">
                ${formatIndianCurrency(head.amount).replace('₹', '₹ ')}
              </td>
              <td style="border: 1px solid black; padding: 8px;"></td>
            </tr>
          `).join('')}
          
          <!-- Credit Entry -->
          <tr>
            <td style="border: 1px solid black; padding: 8px;">
              <strong>${voucher.employee?.name} (Reimbursement)</strong>
            </td>
            <td style="border: 1px solid black; padding: 8px;"></td>
            <td style="border: 1px solid black; padding: 8px; text-align: right; font-family: monospace;">
              <strong>${formatIndianCurrency(voucher.total_amount).replace('₹', '₹ ')}</strong>
            </td>
          </tr>

          <!-- Total Row -->
          <tr style="background-color: #f9fafb;">
            <td style="border: 1px solid black; padding: 12px 8px;">
              <strong>TOTAL</strong>
            </td>
            <td style="border: 1px solid black; padding: 12px 8px; text-align: right; font-family: monospace;">
              <strong>${formatIndianCurrency(voucher.total_amount).replace('₹', '₹ ')}</strong>
            </td>
            <td style="border: 1px solid black; padding: 12px 8px; text-align: right; font-family: monospace;">
              <strong>${formatIndianCurrency(voucher.total_amount).replace('₹', '₹ ')}</strong>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Amount in Words -->
      <div style="margin-bottom: 24px; border: 1px solid black; padding: 12px;">
        <div style="font-weight: 600; margin-bottom: 4px;">Amount in Words:</div>
        <div style="font-style: italic;">${numberToWords(voucher.total_amount)}</div>
      </div>

      <!-- Signatures -->
      <div style="display: flex; justify-content: space-between; margin-top: 48px;">
        <div style="text-align: center; width: 45%;">
          <div style="border-top: 1px solid black; margin-top: 64px; padding-top: 8px;">
            <strong>Prepared By</strong>
            ${voucher.prepared_by ? `<div style="font-size: 10px; margin-top: 4px;">${voucher.prepared_by}</div>` : ''}
          </div>
        </div>
        <div style="text-align: center; width: 45%;">
          <div style="border-top: 1px solid black; margin-top: 64px; padding-top: 8px;">
            <strong>Approved By</strong>
            ${voucher.approved_by ? `<div style="font-size: 10px; margin-top: 4px;">${voucher.approved_by}</div>` : ''}
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div style="text-center; font-size: 10px; color: #6b7280; margin-top: 32px; border-top: 1px solid #d1d5db; padding-top: 16px;">
        Generated on ${format(new Date(), 'dd/MM/yyyy HH:mm:ss')}
      </div>
    </div>
  `;
};

// Helper function to create optimized canvas
const createOptimizedCanvas = async (element: HTMLElement): Promise<HTMLCanvasElement> => {
  const canvas = await html2canvas(element, {
    scale: 2, // High resolution for crisp text
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false, // Disable logging for performance
    imageTimeout: 0, // Disable image timeout
    removeContainer: true // Clean up DOM after rendering
  });
  
  return canvas;
};

export async function exportVoucherToPDF(voucher: Voucher, element?: HTMLElement): Promise<void> {
  try {
    let canvas: HTMLCanvasElement;
    
    if (element) {
      // Use provided element (from preview)
      canvas = await createOptimizedCanvas(element);
    } else {
      // Create temporary container for standalone export
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '-9999px';
      tempContainer.style.backgroundColor = 'white';
      tempContainer.style.overflow = 'hidden';
      
      tempContainer.innerHTML = createVoucherHTML(voucher);
      document.body.appendChild(tempContainer);
      
      canvas = await createOptimizedCanvas(tempContainer);
      document.body.removeChild(tempContainer);
    }

    // Create PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5',
      compress: true
    });

    // Convert canvas to JPEG data URL for better compression
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    
    // A5 dimensions in mm
    const pdfWidth = 148;
    const pdfHeight = 210;
    
    // Add image to PDF
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    
    // Save the PDF
    pdf.save(`${voucher.voucher_no.replace(/\//g, '-')}.pdf`);
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF. Please try again.');
  }
}

export async function exportVouchersToPDF(vouchers: Voucher[]): Promise<void> {
  if (vouchers.length === 0) return;

  try {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5',
      compress: true
    });

    for (let i = 0; i < vouchers.length; i++) {
      const voucher = vouchers[i];
      
      // Create temporary container for each voucher
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '-9999px';
      tempContainer.style.backgroundColor = 'white';
      tempContainer.style.overflow = 'hidden';
      
      tempContainer.innerHTML = createVoucherHTML(voucher);
      document.body.appendChild(tempContainer);

      // Convert to canvas
      const canvas = await createOptimizedCanvas(tempContainer);
      
      // Remove temporary container
      document.body.removeChild(tempContainer);

      // Add new page if not the first voucher
      if (i > 0) {
        pdf.addPage();
      }

      // Convert canvas to JPEG data URL
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      
      // A5 dimensions in mm
      const pdfWidth = 148;
      const pdfHeight = 210;
      
      // Add image to PDF
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    }

    // Generate filename
    const fileName = vouchers.length === 1 
      ? `${vouchers[0].voucher_no.replace(/\//g, '-')}.pdf`
      : `Vouchers_${vouchers.length}_${format(new Date(), 'yyyyMMdd')}.pdf`;

    pdf.save(fileName);
    
  } catch (error) {
    console.error('Error generating batch PDF:', error);
    throw new Error('Failed to generate PDF. Please try again.');
  }
}