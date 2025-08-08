const ones = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];

const tens = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

const scales = ['', 'Thousand', 'Lakh', 'Crore'];

function convertGroupToWords(num: number): string {
  let result = '';
  
  if (num >= 100) {
    result += ones[Math.floor(num / 100)] + ' Hundred ';
    num %= 100;
  }
  
  if (num >= 20) {
    result += tens[Math.floor(num / 10)] + ' ';
    num %= 10;
  }
  
  if (num > 0) {
    result += ones[num] + ' ';
  }
  
  return result.trim();
}

export function numberToWords(amount: number): string {
  if (amount === 0) return 'Zero Rupees Only';
  
  let rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  
  let result = '';
  
  if (rupees > 0) {
    // Handle crores
    if (rupees >= 10000000) {
      const crores = Math.floor(rupees / 10000000);
      result += convertGroupToWords(crores) + ' Crore ';
      rupees %= 10000000;
    }
    
    // Handle lakhs
    if (rupees >= 100000) {
      const lakhs = Math.floor(rupees / 100000);
      result += convertGroupToWords(lakhs) + ' Lakh ';
      rupees %= 100000;
    }
    
    // Handle thousands
    if (rupees >= 1000) {
      const thousands = Math.floor(rupees / 1000);
      result += convertGroupToWords(thousands) + ' Thousand ';
      rupees %= 1000;
    }
    
    // Handle remaining hundreds, tens, and ones
    if (rupees > 0) {
      result += convertGroupToWords(rupees);
    }
    
    result = result.trim() + ' Rupees';
  }
  
  if (paise > 0) {
    if (result) result += ' and ';
    result += convertGroupToWords(paise) + ' Paise';
  }
  
  return result + ' Only';
}

export function formatIndianCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}