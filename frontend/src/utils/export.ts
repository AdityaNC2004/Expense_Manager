import dayjs from 'dayjs';
import type { Expense } from '../types';

export const exportExpensesAsCsv = (expenses: Expense[]) => {
  const headers = ['Date', 'Category', 'Amount', 'Notes', 'Recurring'];
  const csvContent = [
    headers.join(','),
    ...expenses.map((expense) =>
      [
        dayjs(expense.date).format('YYYY-MM-DD'),
        `"${expense.category}"`,
        expense.amount.toFixed(2),
        `"${(expense.notes || '').replace(/"/g, '""')}"`,
        expense.recurringFlag ? 'Yes' : 'No',
      ].join(','),
    ),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `expenses_${dayjs().format('YYYYMMDD_HHmm')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

type PdfSummaryOptions = {
  title: string;
  subtitle?: string;
  sections: Array<{ heading: string; content: string }>;
  chartImages?: Array<{ title: string; dataUrl: string }>;
};

export const openPrintableSummary = ({ title, subtitle, sections, chartImages = [] }: PdfSummaryOptions) => {
  const printWindow = window.open('', '_blank', 'width=1280,height=900');

  if (!printWindow) {
    return false;
  }

  printWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 32px;
            color: #0f172a;
            background: #ffffff;
          }
          h1 {
            margin: 0 0 8px;
          }
          h2 {
            margin-top: 28px;
            font-size: 18px;
          }
          p, li {
            line-height: 1.6;
          }
          .subtitle {
            color: #475569;
            margin-bottom: 24px;
          }
          .chart {
            margin-top: 20px;
            page-break-inside: avoid;
          }
          img {
            max-width: 100%;
            border-radius: 16px;
            border: 1px solid #cbd5e1;
          }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        ${subtitle ? `<p class="subtitle">${subtitle}</p>` : ''}
        ${sections
          .map(
            (section) => `
              <section>
                <h2>${section.heading}</h2>
                <div>${section.content}</div>
              </section>
            `,
          )
          .join('')}
        ${chartImages
          .map(
            (chart) => `
              <section class="chart">
                <h2>${chart.title}</h2>
                <img src="${chart.dataUrl}" alt="${chart.title}" />
              </section>
            `,
          )
          .join('')}
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
  return true;
};
