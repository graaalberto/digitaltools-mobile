import React, { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FileDown, Search, Share2 } from 'lucide-react-native';
import { DOCUMENT_TEMPLATES, type DocumentTemplate } from '@shared/documentTemplates';
import { formatDateLuanda, todayLuanda } from '@shared/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { generateAndShareDocumentPdf } from '@/services/documents';
import { checkToolAccess } from '@/services/tools';
import { Card, ErrorBanner, FormField, PrimaryButton } from '@/components/ui';

const normalizeSearch = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-PT');

const fillKnownFields = (value: string, senderName: string, recipient: string, organization: string) => {
  const replacements: Array<[string, string]> = [
    ['[nome completo, caso seja diferente do remetente]', senderName],
    ['[nome completo]', senderName],
    ['[nome da pessoa/entidade que recebe]', recipient],
    ['[nome da empresa/prestador]', organization],
    ['[nome da entidade]', organization],
    ['[nome da organização/grupo]', organization],
  ];
  return replacements.reduce(
    (result, [placeholder, replacement]) => replacement.trim() ? result.split(placeholder).join(replacement.trim()) : result,
    value,
  );
};

const containsUnfilledFields = (value: string) => /\[[^\]]+\]/.test(value);

export function DocumentGeneratorMobile() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [templateId, setTemplateId] = useState(DOCUMENT_TEMPLATES[0].id);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [organization, setOrganization] = useState('');
  const [senderName, setSenderName] = useState(user?.name || '');
  const [senderRole, setSenderRole] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [recipient, setRecipient] = useState('');
  const [recipientDetails, setRecipientDetails] = useState('');
  const [location, setLocation] = useState('Luanda');
  const [docDate, setDocDate] = useState(todayLuanda());
  const [reference, setReference] = useState('');
  const [subject, setSubject] = useState(DOCUMENT_TEMPLATES[0].defaultSubject);
  const [content, setContent] = useState(DOCUMENT_TEMPLATES[0].defaultContent);
  const [attachments, setAttachments] = useState('');
  const [cvProfessionalTitle, setCvProfessionalTitle] = useState('');
  const [cvLinkedIn, setCvLinkedIn] = useState('');
  const [cvPortfolio, setCvPortfolio] = useState('');
  const [cvProfile, setCvProfile] = useState('');
  const [cvExperience, setCvExperience] = useState('');
  const [cvEducation, setCvEducation] = useState('');
  const [cvSkills, setCvSkills] = useState('');
  const [cvDigitalSkills, setCvDigitalSkills] = useState('');
  const [cvCourses, setCvCourses] = useState('');
  const [cvLanguages, setCvLanguages] = useState('');
  const [cvOtherDetails, setCvOtherDetails] = useState('');
  const [cvReferences, setCvReferences] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeTemplate = useMemo(
    () => DOCUMENT_TEMPLATES.find((template) => template.id === templateId) ?? DOCUMENT_TEMPLATES[0],
    [templateId],
  );
  const cvSections = [
    { title: 'Perfil profissional', value: cvProfile },
    { title: 'Experiência profissional', value: cvExperience },
    { title: 'Formação académica e técnico-profissional', value: cvEducation },
    { title: 'Competências profissionais', value: cvSkills },
    { title: 'Competências informáticas', value: cvDigitalSkills },
    { title: 'Cursos e certificações', value: cvCourses },
    { title: 'Idiomas / línguas', value: cvLanguages },
    { title: 'Informações complementares', value: cvOtherDetails },
    { title: 'Referências profissionais', value: cvReferences },
  ].filter((section) => section.value.trim());
  const preparedContent = fillKnownFields(content, senderName, recipient, organization);
  const visibleTemplates = useMemo(() => {
    const search = normalizeSearch(templateSearch.trim());
    if (!search) return DOCUMENT_TEMPLATES;
    return DOCUMENT_TEMPLATES.filter((template) =>
      normalizeSearch([
        template.label,
        template.category,
        template.defaultSubject,
        ...(template.keywords ?? []),
      ].join(' ')).includes(search),
    );
  }, [templateSearch]);
  const templateCategories = useMemo(
    () => Array.from(new Set(visibleTemplates.map((template) => template.category))),
    [visibleTemplates],
  );

  const applyTemplate = (template: DocumentTemplate) => {
    setTemplateId(template.id);
    setSubject(template.defaultSubject);
    setContent(template.defaultContent);
    setTemplatePickerOpen(false);
  };

  const handleGeneratePdf = async () => {
    setError(null);
    if (activeTemplate.layout === 'cv') {
      if (!senderName.trim() || !cvProfessionalTitle.trim()) {
        setError('Preencha o nome completo e o título profissional do Curriculum Vitae.');
        return;
      }
      if (cvSections.length === 0) {
        setError('Preencha pelo menos uma secção do Curriculum Vitae, como o perfil, a experiência ou a formação.');
        return;
      }
    } else {
      if (!senderName.trim() || !subject.trim() || !preparedContent.trim()) {
        setError('Preencha o nome do responsável, o assunto e o conteúdo do documento.');
        return;
      }
      if (activeTemplate.recipientRequired && !recipient.trim()) {
        setError('Indique o destinatário deste documento.');
        return;
      }
      if (containsUnfilledFields(preparedContent) || containsUnfilledFields(subject)) {
        setError('Complete os campos por substituir entre [parênteses rectos] antes de gerar o PDF.');
        return;
      }
    }

    setGenerating(true);
    try {
      const access = await checkToolAccess('gerador-documentos');
      if (!access.allowed) {
        setError(access.message || 'O seu acesso ao Gerador de Documentos não está ativo.');
        return;
      }

      const { shared } = await generateAndShareDocumentPdf({
        template: activeTemplate,
        organization,
        senderName,
        senderRole,
        senderAddress,
        senderPhone,
        senderEmail,
        recipient,
        recipientDetails,
        location,
        docDate,
        reference,
        subject,
        content: preparedContent,
        attachments,
        cvProfessionalTitle,
        cvLinkedIn,
        cvPortfolio,
        cvSections,
      });
      if (!shared) Alert.alert('PDF criado', 'O ficheiro PDF foi gerado neste dispositivo.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível gerar o PDF.');
    } finally {
      setGenerating(false);
    }
  };

  const senderContact = [senderAddress, senderPhone, senderEmail].filter(Boolean).join('  |  ');

  return (
    <View style={styles.wrap}>
      <Card style={styles.card}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Editor de documento</Text>
        <Text style={[styles.description, { color: theme.colors.textMuted }]}>
          Escolha o tipo de documento, complete os dados e reveja o texto antes de gerar o PDF.
        </Text>

        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Tipo de documento</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setTemplateSearch('');
            setTemplatePickerOpen(true);
          }}
          style={[
            styles.templateButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.inputBg },
          ]}
        >
          <Text style={[styles.templateButtonText, { color: theme.colors.text }]}>{activeTemplate.label}</Text>
          <Search size={18} color={theme.colors.textMuted} />
        </Pressable>
        <Text style={[styles.helper, { color: theme.colors.textMuted }]}>
          {DOCUMENT_TEMPLATES.length} modelos disponíveis. {activeTemplate.help}
        </Text>
        {activeTemplate.note ? (
          <Text style={[styles.note, { color: theme.colors.warning, backgroundColor: theme.colors.warningSoft }]}>
            {activeTemplate.note}
          </Text>
        ) : null}
        {error ? <ErrorBanner message={error} /> : null}

        {activeTemplate.layout === 'cv' ? (
          <>
            <FormField label="Nome completo *" placeholder="Nome e apelidos" value={senderName} onChangeText={setSenderName} />
            <FormField
              label="Título profissional / função pretendida *"
              placeholder="Ex.: Técnico de Manutenção Industrial"
              value={cvProfessionalTitle}
              onChangeText={setCvProfessionalTitle}
            />
            <FormField label="Localidade" placeholder="Município e província" value={senderAddress} onChangeText={setSenderAddress} />
            <FormField label="Telefone / WhatsApp" placeholder="+244 9XX XXX XXX" value={senderPhone} onChangeText={setSenderPhone} keyboardType="phone-pad" />
            <FormField label="E-mail" placeholder="nome@exemplo.com" value={senderEmail} onChangeText={setSenderEmail} keyboardType="email-address" autoCapitalize="none" />
            <FormField label="LinkedIn (opcional)" value={cvLinkedIn} onChangeText={setCvLinkedIn} autoCapitalize="none" />
            <FormField label="Portefólio / website (opcional)" value={cvPortfolio} onChangeText={setCvPortfolio} autoCapitalize="none" />
            <FormField label="Perfil profissional" value={cvProfile} onChangeText={setCvProfile} multiline numberOfLines={4} />
            <FormField label="Experiência profissional" value={cvExperience} onChangeText={setCvExperience} multiline numberOfLines={6} />
            <FormField label="Formação académica e técnico-profissional" value={cvEducation} onChangeText={setCvEducation} multiline numberOfLines={4} />
            <FormField label="Competências profissionais" value={cvSkills} onChangeText={setCvSkills} multiline numberOfLines={4} />
            <FormField label="Competências informáticas (opcional)" value={cvDigitalSkills} onChangeText={setCvDigitalSkills} multiline numberOfLines={3} />
            <FormField label="Cursos e certificações (opcional)" value={cvCourses} onChangeText={setCvCourses} multiline numberOfLines={3} />
            <FormField label="Idiomas / línguas" value={cvLanguages} onChangeText={setCvLanguages} multiline numberOfLines={3} />
            <FormField label="Informações complementares (opcional)" value={cvOtherDetails} onChangeText={setCvOtherDetails} multiline numberOfLines={3} />
            <FormField label="Referências profissionais (opcional)" value={cvReferences} onChangeText={setCvReferences} multiline numberOfLines={3} />
            <Text style={[styles.helper, { color: theme.colors.textMuted }]}>
              O modelo não exige fotografia, número do BI, filiação, estado civil ou data de nascimento.
            </Text>
          </>
        ) : (
          <>
            <FormField label="Entidade / organização (opcional)" value={organization} onChangeText={setOrganization} />
            <FormField label="Nome do responsável / remetente *" placeholder="Nome completo" value={senderName} onChangeText={setSenderName} />
            <FormField label="Cargo / função" value={senderRole} onChangeText={setSenderRole} />
            <FormField label="Morada do remetente" value={senderAddress} onChangeText={setSenderAddress} />
            <FormField label="Telefone" value={senderPhone} onChangeText={setSenderPhone} keyboardType="phone-pad" />
            <FormField label="E-mail" value={senderEmail} onChangeText={setSenderEmail} keyboardType="email-address" autoCapitalize="none" />
            <FormField
              label={`Destinatário ${activeTemplate.recipientRequired ? '*' : '(opcional)'}`}
              value={recipient}
              onChangeText={setRecipient}
            />
            <FormField label="Detalhes do destinatário (opcional)" value={recipientDetails} onChangeText={setRecipientDetails} />
            <View style={styles.row}>
              <View style={styles.col}>
                <FormField label="Localidade" value={location} onChangeText={setLocation} />
              </View>
              <View style={styles.col}>
                <FormField label="Data (AAAA-MM-DD)" value={docDate} onChangeText={setDocDate} />
              </View>
            </View>
            <FormField label="Referência / número do processo (opcional)" value={reference} onChangeText={setReference} />
            <FormField label="Assunto / título *" value={subject} onChangeText={setSubject} />
            <FormField label="Conteúdo *" value={content} onChangeText={setContent} multiline numberOfLines={10} />
            <Text style={[styles.helper, { color: theme.colors.textMuted }]}>
              Substitua todos os campos entre [parênteses rectos]. O gerador impede a criação do PDF enquanto houver campos por preencher.
            </Text>
            <FormField label="Anexos (opcional)" value={attachments} onChangeText={setAttachments} />
          </>
        )}

        <View style={styles.btnStack}>
          <PrimaryButton
            title={showPreview ? 'Ocultar pré-visualização' : 'Pré-visualizar documento'}
            variant="outline"
            onPress={() => setShowPreview((previous) => !previous)}
          />
          <PrimaryButton
            title="Gerar e partilhar PDF"
            icon={showPreview ? <Share2 size={16} color="#FFFFFF" /> : <FileDown size={16} color="#FFFFFF" />}
            onPress={() => void handleGeneratePdf()}
            loading={generating}
          />
        </View>
      </Card>

      {showPreview ? (
        <View style={styles.paper}>
          {activeTemplate.layout === 'cv' ? (
            <>
              <Text style={styles.cvName}>{senderName || 'Nome completo'}</Text>
              <Text style={styles.cvTitle}>{cvProfessionalTitle || 'Título profissional / função pretendida'}</Text>
              <Text style={styles.cvContact}>
                {[senderAddress, senderPhone, senderEmail, cvLinkedIn, cvPortfolio].filter(Boolean).join('  | ') || 'Localidade | Telefone | E-mail | LinkedIn / Portefólio'}
              </Text>
              <View style={styles.cvAccent} />
              {cvSections.length ? cvSections.map((section) => (
                <View key={section.title} style={styles.cvSection}>
                  <Text style={styles.cvSectionTitle}>{section.title.toLocaleUpperCase('pt-PT')}</Text>
                  <Text style={styles.paperBody}>{section.value}</Text>
                </View>
              )) : (
                <Text style={styles.cvEmpty}>As secções do Curriculum Vitae serão apresentadas aqui à medida que preencher os campos.</Text>
              )}
            </>
          ) : (
            <>
              {organization.trim() ? <Text style={styles.orgName}>{organization}</Text> : null}
              {senderContact ? <Text style={styles.contact}>{senderContact}</Text> : null}
              <Text style={styles.paperDate}>{location.trim() || 'Luanda'}, {formatDateLuanda(docDate)}</Text>
              {activeTemplate.layout === 'internal' ? (
                <View style={styles.internalBlock}>
                  <Text style={styles.paperParty}><Text style={styles.bold}>DE:</Text> {senderName || '—'}{senderRole ? ` — ${senderRole}` : ''}</Text>
                  <Text style={styles.paperParty}><Text style={styles.bold}>PARA:</Text> {recipient || '—'}</Text>
                  {recipientDetails ? <Text style={styles.paperParty}>{recipientDetails}</Text> : null}
                  <Text style={styles.paperParty}><Text style={styles.bold}>DATA:</Text> {formatDateLuanda(docDate)}</Text>
                  <Text style={styles.paperParty}><Text style={styles.bold}>ASSUNTO:</Text> {subject || '—'}</Text>
                  {reference ? <Text style={styles.paperParty}><Text style={styles.bold}>REFERÊNCIA:</Text> {reference}</Text> : null}
                </View>
              ) : (
                <>
                  {activeTemplate.layout === 'declaration' ? (
                    <Text style={styles.declarationTitle}>{subject || 'Título do documento'}</Text>
                  ) : (
                    <View style={styles.subjectBlock}>
                      {recipient ? <Text style={styles.recipient}>{recipient}</Text> : null}
                      {recipientDetails ? <Text style={styles.recipientDetails}>{recipientDetails}</Text> : null}
                      {reference ? <Text style={styles.reference}>Referência: {reference}</Text> : null}
                      <Text style={styles.subject}>
                        {activeTemplate.layout === 'formal' || activeTemplate.layout === 'commercial' ? 'Assunto: ' : ''}
                        {subject || 'Assunto do documento'}
                      </Text>
                    </View>
                  )}
                </>
              )}
              <Text style={styles.paperBody}>{preparedContent || 'O conteúdo do documento será apresentado aqui.'}</Text>
              {activeTemplate.closing ? <Text style={styles.closing}>{activeTemplate.closing}</Text> : null}
              {attachments.trim() ? <Text style={styles.attachments}><Text style={styles.bold}>Anexos:</Text> {attachments}</Text> : null}
              <View style={styles.signature}>
                <View style={styles.sigLine} />
                <Text style={styles.sigName}>{senderName || 'Nome do responsável'}</Text>
                {senderRole ? <Text style={styles.sigCaption}>{senderRole}</Text> : null}
                {activeTemplate.signatureTitle ? <Text style={styles.sigCaption}>{activeTemplate.signatureTitle}</Text> : null}
              </View>
            </>
          )}
        </View>
      ) : null}

      <Modal visible={templatePickerOpen} animationType="slide" onRequestClose={() => setTemplatePickerOpen(false)}>
        <View style={[styles.modal, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Pesquisar documento</Text>
          <FormField
            label="Nome ou palavra relacionada"
            placeholder="Ex.: CV, demissão, atestado, férias..."
            value={templateSearch}
            onChangeText={setTemplateSearch}
            autoFocus
          />
          <Text style={[styles.resultCount, { color: theme.colors.textMuted }]}>
            {visibleTemplates.length} resultado(s) de {DOCUMENT_TEMPLATES.length} modelos
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {templateCategories.map((category) => (
              <View key={category}>
                <Text style={[styles.categoryTitle, { color: theme.colors.textSecondary }]}>{category}</Text>
                {visibleTemplates.filter((template) => template.category === category).map((template) => (
                  <Pressable
                    key={template.id}
                    onPress={() => applyTemplate(template)}
                    style={[styles.templateOption, { borderBottomColor: theme.colors.border }]}
                  >
                    <Text style={[styles.optionTitle, { color: theme.colors.text }]}>{template.label}</Text>
                    <Text style={[styles.optionHelp, { color: theme.colors.textMuted }]}>{template.help}</Text>
                  </Pressable>
                ))}
              </View>
            ))}
            {visibleTemplates.length === 0 ? (
              <Text style={[styles.noResults, { color: theme.colors.textMuted }]}>Sem resultados. Experimente outra palavra.</Text>
            ) : null}
          </ScrollView>
          <PrimaryButton title="Fechar" variant="outline" onPress={() => setTemplatePickerOpen(false)} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  card: { padding: 18 },
  title: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  description: { fontSize: 12, lineHeight: 18, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  templateButton: { minHeight: 46, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  templateButtonText: { flex: 1, fontSize: 14, fontWeight: '600', marginRight: 8 },
  helper: { fontSize: 11, lineHeight: 17, marginTop: 6, marginBottom: 10 },
  note: { fontSize: 12, lineHeight: 18, borderRadius: 8, padding: 10, marginBottom: 12 },
  row: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  btnStack: { gap: 10, marginTop: 8 },
  paper: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 22, borderWidth: 1, borderColor: '#E2E8F0' },
  orgName: { fontSize: 15, fontWeight: '700', color: '#192332', marginBottom: 3 },
  contact: { fontSize: 10, color: '#64748B', marginBottom: 12 },
  paperDate: { textAlign: 'right', fontSize: 11, color: '#64748B', marginBottom: 18 },
  subjectBlock: { marginBottom: 16 },
  recipient: { fontSize: 14, fontWeight: '700', color: '#1E293B', marginBottom: 3 },
  recipientDetails: { fontSize: 11, color: '#475569', marginBottom: 5 },
  reference: { fontSize: 10, color: '#64748B', marginBottom: 5 },
  subject: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  declarationTitle: { textAlign: 'center', fontSize: 16, fontWeight: '800', color: '#0F172A', marginVertical: 22 },
  internalBlock: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#E2E8F0', paddingVertical: 12, marginBottom: 14 },
  paperParty: { fontSize: 12, lineHeight: 19, color: '#334155' },
  bold: { fontWeight: '700', color: '#0F172A' },
  paperBody: { fontSize: 12, lineHeight: 20, color: '#1E293B' },
  closing: { fontSize: 12, color: '#334155', marginTop: 16 },
  attachments: { fontSize: 11, color: '#334155', marginTop: 16 },
  signature: { marginTop: 40 },
  sigLine: { width: 180, height: 1, backgroundColor: '#94A3B8', marginBottom: 7 },
  sigName: { fontSize: 12, fontWeight: '600', color: '#334155' },
  sigCaption: { fontSize: 11, color: '#64748B', marginTop: 3 },
  cvName: { fontSize: 22, fontWeight: '800', color: '#1C2738' },
  cvTitle: { fontSize: 13, fontWeight: '700', color: '#2563EB', marginTop: 3 },
  cvContact: { fontSize: 10, lineHeight: 16, color: '#64748B', marginTop: 12 },
  cvAccent: { height: 4, backgroundColor: '#1D4ED8', marginTop: 16, marginBottom: 6 },
  cvSection: { marginTop: 16 },
  cvSectionTitle: { fontSize: 11, fontWeight: '800', color: '#1E40AF', borderBottomWidth: 1, borderColor: '#E2E8F0', paddingBottom: 5, marginBottom: 8 },
  cvEmpty: { fontSize: 11, lineHeight: 18, color: '#64748B', marginTop: 18 },
  modal: { flex: 1, paddingTop: 60, paddingHorizontal: 18, paddingBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  resultCount: { fontSize: 12, marginVertical: 8 },
  categoryTitle: { fontSize: 13, fontWeight: '700', marginTop: 12, marginBottom: 4 },
  templateOption: { paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth },
  optionTitle: { fontSize: 14, fontWeight: '600' },
  optionHelp: { fontSize: 11, lineHeight: 16, marginTop: 3 },
  noResults: { fontSize: 13, textAlign: 'center', paddingVertical: 28 },
});
