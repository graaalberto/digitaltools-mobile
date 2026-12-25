import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { DocumentTemplate } from '@shared/documentTemplates';
import { escapeHtml, formatDateLuanda } from '@shared/utils';

export interface DocumentDraft {
  template: DocumentTemplate;
  organization: string;
  senderName: string;
  senderRole: string;
  senderAddress: string;
  senderPhone: string;
  senderEmail: string;
  recipient: string;
  recipientDetails: string;
  location: string;
  docDate: string;
  reference: string;
  subject: string;
  content: string;
  attachments: string;
  cvProfessionalTitle: string;
  cvLinkedIn: string;
  cvPortfolio: string;
  cvSections: Array<{ title: string; value: string }>;
}

const escapeLines = (value: string) => escapeHtml(value.trim()).replace(/\r\n|\n/g, '<br/>');

export function buildSafeDocumentHtml(draft: DocumentDraft): string {
  const senderContact = [draft.senderAddress, draft.senderPhone, draft.senderEmail]
    .map((value) => value.trim())
    .filter(Boolean)
    .map(escapeHtml)
    .join(' &nbsp;|&nbsp; ');

  const body = draft.template.layout === 'cv'
    ? `
      <header class="cv-header">
        <h1>${escapeHtml(draft.senderName.trim())}</h1>
        <p class="cv-title">${escapeHtml(draft.cvProfessionalTitle.trim())}</p>
        <p class="cv-contact">${[
          draft.senderAddress,
          draft.senderPhone,
          draft.senderEmail,
          draft.cvLinkedIn,
          draft.cvPortfolio,
        ].map((value) => value.trim()).filter(Boolean).map(escapeHtml).join(' &nbsp;|&nbsp; ')}</p>
      </header>
      ${draft.cvSections.map((section) => `
        <section class="cv-section">
          <h2>${escapeHtml(section.title.toLocaleUpperCase('pt-PT'))}</h2>
          <p>${escapeLines(section.value)}</p>
        </section>
      `).join('')}`
    : `
      ${draft.organization.trim() ? `<div class="organization">${escapeHtml(draft.organization.trim())}</div>` : ''}
      ${senderContact ? `<div class="contact">${senderContact}</div>` : ''}
      <p class="meta-date">${escapeHtml(draft.location.trim() || 'Luanda')}, ${escapeHtml(formatDateLuanda(draft.docDate))}</p>
      ${draft.template.layout === 'internal'
        ? `<div class="internal">
            <p><strong>DE:</strong> ${escapeHtml(draft.senderName.trim())}${draft.senderRole.trim() ? ` — ${escapeHtml(draft.senderRole.trim())}` : ''}</p>
            ${draft.recipient.trim() ? `<p><strong>PARA:</strong> ${escapeHtml(draft.recipient.trim())}</p>` : ''}
            ${draft.recipientDetails.trim() ? `<p>${escapeHtml(draft.recipientDetails.trim())}</p>` : ''}
            <p><strong>DATA:</strong> ${escapeHtml(formatDateLuanda(draft.docDate))}</p>
            <p><strong>ASSUNTO:</strong> ${escapeHtml(draft.subject.trim())}</p>
            ${draft.reference.trim() ? `<p><strong>REFERÊNCIA:</strong> ${escapeHtml(draft.reference.trim())}</p>` : ''}
          </div>`
        : draft.template.layout === 'declaration'
          ? `<h1 class="declaration-title">${escapeHtml(draft.subject.trim())}</h1>
            ${draft.reference.trim() ? `<p class="reference">Referência: ${escapeHtml(draft.reference.trim())}</p>` : ''}`
          : `<div class="subject-block">
              ${draft.recipient.trim() ? `<p class="recipient">${escapeHtml(draft.recipient.trim())}</p>` : ''}
              ${draft.recipientDetails.trim() ? `<p class="recipient-details">${escapeHtml(draft.recipientDetails.trim())}</p>` : ''}
              ${draft.reference.trim() ? `<p class="reference">Referência: ${escapeHtml(draft.reference.trim())}</p>` : ''}
              <h1>${draft.template.layout === 'formal' || draft.template.layout === 'commercial' ? 'Assunto: ' : ''}${escapeHtml(draft.subject.trim())}</h1>
            </div>`}
      <div class="content">${escapeLines(draft.content)}</div>
      ${draft.template.closing ? `<p class="closing">${escapeHtml(draft.template.closing)}</p>` : ''}
      ${draft.attachments.trim() ? `<p class="attachments"><strong>Anexos:</strong> ${escapeHtml(draft.attachments.trim())}</p>` : ''}
      <div class="signature">
        <div class="sig-line"></div>
        <p class="sig-name">${escapeHtml(draft.senderName.trim())}</p>
        ${draft.senderRole.trim() ? `<p class="sig-caption">${escapeHtml(draft.senderRole.trim())}</p>` : ''}
        ${draft.template.signatureTitle ? `<p class="sig-caption">${escapeHtml(draft.template.signatureTitle)}</p>` : ''}
      </div>`;

  return `<!DOCTYPE html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    @page { size: A4; margin: 22mm 24mm; }
    body { font-family: Helvetica, Arial, sans-serif; color: #0F172A; margin: 0; font-size: 12px; line-height: 1.65; }
    .organization { font-size: 15px; font-weight: bold; color: #192332; }
    .contact, .cv-contact { color: #64748B; font-size: 9px; margin-top: 3px; }
    .meta-date { text-align: right; color: #64748B; font-size: 10px; margin: 22px 0; }
    h1 { font-size: 14px; margin: 6px 0 14px; color: #0F172A; }
    .subject-block { margin: 20px 0 16px; }
    .recipient { font-weight: bold; margin: 0 0 2px; }
    .recipient-details, .reference { color: #64748B; font-size: 10px; margin: 3px 0; }
    .declaration-title { text-align: center; text-transform: uppercase; margin: 34px 0 26px; }
    .internal { border-top: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0; padding: 10px 0; margin-bottom: 20px; }
    .internal p { margin: 4px 0; }
    .content { white-space: normal; color: #1E293B; min-height: 180px; }
    .closing { margin-top: 16px; }
    .attachments { margin-top: 16px; font-size: 10px; }
    .signature { margin-top: 58px; }
    .sig-line { width: 190px; border-top: 1px solid #94A3B8; margin-bottom: 7px; }
    .sig-name { font-weight: bold; margin: 0; }
    .sig-caption { color: #64748B; font-size: 10px; margin: 2px 0 0; }
    .cv-header { border-bottom: 2px solid #2563EB; padding-bottom: 12px; margin-bottom: 18px; }
    .cv-header h1 { font-size: 22px; margin: 0; }
    .cv-title { color: #2563EB; font-size: 12px; font-weight: bold; margin: 2px 0 0; }
    .cv-section { margin: 16px 0; }
    .cv-section h2 { font-size: 10px; color: #204170; border-bottom: 1px solid #CDD5E0; padding-bottom: 4px; margin: 0 0 7px; }
    .cv-section p { color: #30343C; margin: 0; }
  </style>
</head>
<body>${body}</body>
</html>`;
}

export async function generateAndShareDocumentPdf(draft: DocumentDraft): Promise<{ uri: string; shared: boolean }> {
  const html = buildSafeDocumentHtml(draft);
  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: draft.subject.trim() || 'Partilhar documento PDF',
      UTI: 'com.adobe.pdf',
    });
    return { uri, shared: true };
  }
  return { uri, shared: false };
}
