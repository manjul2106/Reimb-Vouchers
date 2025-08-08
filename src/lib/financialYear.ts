import { format, isAfter, isBefore } from 'date-fns';

export function getCurrentFinancialYear(): string {
  const now = new Date();
  const currentYear = now.getFullYear();
  const financialYearStart = new Date(currentYear, 3, 1); // April 1st
  
  if (isAfter(now, financialYearStart) || now.getTime() === financialYearStart.getTime()) {
    // Current year April 1st or later - FY is current-next
    return `${currentYear.toString().slice(-2)}-${(currentYear + 1).toString().slice(-2)}`;
  } else {
    // Before April 1st - FY is previous-current
    return `${(currentYear - 1).toString().slice(-2)}-${currentYear.toString().slice(-2)}`;
  }
}

export function getFinancialYearFromDate(date: Date): string {
  const year = date.getFullYear();
  const financialYearStart = new Date(year, 3, 1); // April 1st
  
  if (isAfter(date, financialYearStart) || date.getTime() === financialYearStart.getTime()) {
    return `${year.toString().slice(-2)}-${(year + 1).toString().slice(-2)}`;
  } else {
    return `${(year - 1).toString().slice(-2)}-${year.toString().slice(-2)}`;
  }
}

export function getFinancialYearBounds(financialYear: string): { start: Date; end: Date } {
  const [startYearStr, endYearStr] = financialYear.split('-');
  const startYear = 2000 + parseInt(startYearStr);
  const endYear = 2000 + parseInt(endYearStr);
  
  return {
    start: new Date(startYear, 3, 1), // April 1st
    end: new Date(endYear, 2, 31) // March 31st
  };
}

export function isDateInCurrentOrPastFY(date: Date): boolean {
  const currentFY = getCurrentFinancialYear();
  const dateFY = getFinancialYearFromDate(date);
  const currentFYBounds = getFinancialYearBounds(currentFY);
  
  // Date should be in current FY or before current FY end
  return isBefore(date, new Date()) || date.getTime() === new Date().getTime();
}