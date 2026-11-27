import { jsPDF } from 'jspdf';
import { Recipe } from '../types/recipe';
import { formatScaledQuantity } from './recipeStorage';

interface ExportRecipePdfOptions {
  recipe: Recipe;
  categoryName?: string;
  scaleRatio?: number;
  displayYieldText?: string;
}

export function exportRecipeToPdf({
  recipe,
  categoryName,
  scaleRatio = 1,
  displayYieldText,
}: ExportRecipePdfOptions): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  const ensurePageSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      y = 20;
    }
  };

  // Top header bar in MR Terapias brand palette
  doc.setFillColor(255, 245, 248);
  doc.roundedRect(margin, y - 6, contentWidth, 24, 4, 4, 'F');
  doc.setDrawColor(252, 231, 239);
  doc.roundedRect(margin, y - 6, contentWidth, 24, 4, 4, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(248, 69, 124);
  doc.text('MR Terapias · Receita', margin + 5, y + 1);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(31, 41, 55);
  const titleLines = doc.splitTextToSize(recipe.name, contentWidth - 10);
  doc.text(titleLines[0] || recipe.name, margin + 5, y + 10);

  y += 25;

  if (titleLines.length > 1) {
    for (let i = 1; i < titleLines.length; i++) {
      doc.text(titleLines[i], margin, y);
      y += 7;
    }
    y += 2;
  }

  // Metadata row
  const metaParts: string[] = [];
  if (categoryName) metaParts.push(`Categoria: ${categoryName}`);
  if (displayYieldText) {
    metaParts.push(`Rendimento: ${displayYieldText}`);
  } else if (recipe.yieldAmount || recipe.yieldUnit) {
    metaParts.push(`Rendimento: ${[recipe.yieldAmount, recipe.yieldUnit].filter(Boolean).join(' ')}`);
  }

  if (metaParts.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(107, 114, 128);
    doc.text(metaParts.join('   ·   '), margin, y);
    y += 8;
  }

  doc.setDrawColor(252, 231, 239);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Ingredients Section
  ensurePageSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(248, 69, 124);
  doc.text('Ingredientes', margin, y);
  y += 6;

  if (recipe.ingredients.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(107, 114, 128);
    doc.text('Nenhum ingrediente cadastrado.', margin, y);
    y += 8;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(31, 41, 55);

    for (const ing of recipe.ingredients) {
      const scaledQty = formatScaledQuantity(ing.quantity, scaleRatio);
      const qtyUnit = [scaledQty, ing.unit].filter(Boolean).join(' ');
      const lineText = qtyUnit ? `• ${qtyUnit} — ${ing.name}` : `• ${ing.name}`;
      const wrapped = doc.splitTextToSize(lineText, contentWidth - 4);
      ensurePageSpace(wrapped.length * 5.5 + 2);
      doc.text(wrapped, margin + 2, y);
      y += wrapped.length * 5.5 + 1.5;
    }
    y += 4;
  }

  // Instructions Section
  if (recipe.instructions.trim()) {
    ensurePageSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(248, 69, 124);
    doc.text('Modo de fazer', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(31, 41, 55);
    const stepLines = doc.splitTextToSize(recipe.instructions.trim(), contentWidth);
    for (const line of stepLines) {
      ensurePageSpace(6);
      doc.text(line, margin, y);
      y += 5.5;
    }
    y += 5;
  }

  // Observations Section
  if (recipe.notes.trim()) {
    ensurePageSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(248, 69, 124);
    doc.text('Observações', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(75, 85, 99);
    const noteLines = doc.splitTextToSize(recipe.notes.trim(), contentWidth);
    for (const line of noteLines) {
      ensurePageSpace(6);
      doc.text(line, margin, y);
      y += 5.5;
    }
  }

  const slug = recipe.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  doc.save(`mr-terapias-${slug || 'receita'}.pdf`);
}
