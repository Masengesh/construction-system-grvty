import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

/**
 * Exports data to PDF report
 * @param {string} moduleLabel - Display label of the module
 * @param {Array} columns - Column configuration from MODULE_CONFIG
 * @param {Array} records - Records list to export
 */
export function exportToPDF(moduleLabel, columns, records) {
  if (typeof window === 'undefined') return;

  const doc = new jsPDF();
  
  // Title / Header
  doc.setFontSize(18);
  doc.setTextColor(33, 43, 54); // Slate 800
  doc.text(`CMS Report - ${moduleLabel}`, 14, 20);
  
  doc.setFontSize(9);
  doc.setTextColor(145, 158, 171); // Slate 400
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 26);
  
  // Prepare Table Data
  const headers = columns.map(col => col.label);
  headers.push('Status');

  const rows = records.map(record => {
    const rowData = columns.map(col => {
      const val = record[col.key];
      if (val === null || val === undefined || val === '') return '—';
      if (col.format === 'currency') {
        const num = parseFloat(val);
        return isNaN(num) ? val : `$${num.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
      }
      if (col.format === 'date') {
        try { return new Date(val).toLocaleDateString(); } catch { return val; }
      }
      return String(val);
    });
    
    // Status
    rowData.push(record.status ? record.status.toUpperCase() : 'PENDING');
    return rowData;
  });

  autoTable(doc, {
    startY: 32,
    head: [headers],
    body: rows,
    theme: 'striped',
    headStyles: {
      fillColor: [126, 200, 227], // Primary Color rgb(126, 200, 227)
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold'
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [51, 65, 85] // slate-700
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252] // slate-50
    },
    margin: { top: 30, right: 14, bottom: 20, left: 14 }
  });

  doc.save(`${moduleLabel.toLowerCase()}_report_${Date.now()}.pdf`);
}

/**
 * Exports data to Excel sheet
 * @param {string} moduleLabel - Display label of the module
 * @param {Array} columns - Column configuration from MODULE_CONFIG
 * @param {Array} records - Records list to export
 */
export function exportToExcel(moduleLabel, columns, records) {
  if (typeof window === 'undefined') return;

  const data = records.map(record => {
    const row = {};
    columns.forEach(col => {
      let val = record[col.key];
      if (val === null || val === undefined || val === '') {
        row[col.label] = '—';
      } else if (col.format === 'currency') {
        const num = parseFloat(val);
        row[col.label] = isNaN(num) ? val : num; // Raw numeric for excel formulas
      } else if (col.format === 'date') {
        try {
          row[col.label] = new Date(val).toLocaleDateString();
        } catch {
          row[col.label] = val;
        }
      } else {
        row[col.label] = val;
      }
    });

    row['Status'] = record.status ? record.status.toUpperCase() : 'PENDING';
    row['Admin Comment'] = record.admin_comment || '—';
    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, moduleLabel);

  XLSX.writeFile(workbook, `${moduleLabel.toLowerCase()}_report_${Date.now()}.xlsx`);
}
