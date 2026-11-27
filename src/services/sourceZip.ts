export async function downloadCompleteSourceZip(): Promise<void> {
  const [{ default: JSZip }, { sourceFiles }] = await Promise.all([
    import('jszip'),
    import('virtual:mr-terapias-source'),
  ]);
  const zip = new JSZip();

  for (const file of sourceFiles) {
    if (file.isBase64) {
      zip.file(file.path, file.content, { base64: true });
    } else {
      zip.file(file.path, file.content);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mr-terapias-receitas-codigo-fonte.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
