/** Opens a PDF (ticket, shipment note) in a new tab for printing; the object URL is released after a minute. */
export function openPdf(pdf: Blob) {
  const url = URL.createObjectURL(pdf);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
