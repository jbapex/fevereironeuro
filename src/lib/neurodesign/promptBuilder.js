/**
 * Monta o prompt estruturado para geração de imagem a partir da DesignConfig.
 * Usado pela Edge Function; o client envia a config e a EF chama buildPrompt.
 * Não exibir o prompt final na UI (apenas salvar em provider_request_json para debug).
 *
 * @param {Object} config - DesignConfig do builder
 * @returns {string} prompt único para o provider
 */
export function buildPrompt(config) {
  if (!config) return '';

  const parts = [];
  const subjectOff = config.subject_enabled === false || config.subject_enabled === 'false';
  const textOff = config.text_enabled === false || config.text_enabled === 'false';

  // Restrições primeiro (obrigatório respeitar)
  if (subjectOff) {
    parts.push('OBRIGATÓRIO: Não incluir pessoas, rostos ou figuras humanas na imagem. Imagem totalmente sem sujeito/pessoa.');
  }
  if (textOff) {
    parts.push('OBRIGATÓRIO: Não incluir texto, títulos, slogans ou botões na imagem. Imagem apenas visual, sem nenhuma escrita.');
  }

  // Subject block (só se ligado)
  if (!subjectOff) {
    const numSubjects = Math.min(Math.max(Number(config.quantity) || 1, 1), 5);
    parts.push(`A imagem deve conter exatamente ${numSubjects} ${numSubjects === 1 ? 'sujeito/pessoa' : 'sujeitos/pessoas'}.`);
    const gender = config.subject_gender === 'masculino' ? 'homem' : config.subject_gender === 'feminino' ? 'mulher' : '';
    const subjectDesc = config.subject_description?.trim() || '';
    if (gender || subjectDesc) {
      parts.push(`Sujeito principal: ${[gender, subjectDesc].filter(Boolean).join(', ')}.`);
    }
  }

  // Context block
  const niche = config.niche_project?.trim();
  if (niche) {
    parts.push(`Contexto/nicho: ${niche}. Objetivo: criativo de marca/ads.`);
  }

  // Scene block
  const env = config.environment?.trim();
  if (env) {
    parts.push(`Ambiente: ${env}.`);
  }
  const useScenario = config.use_scenario_photos === true || config.use_scenario_photos === 'true';
  const scenarioUrls = Array.isArray(config.scenario_photo_urls) ? config.scenario_photo_urls : [];
  if (useScenario && scenarioUrls.length > 0) {
    parts.push('Use as imagens de cenário anexas como referência para o ambiente/fundo. O cenário da arte deve ser inspirado ou reproduzir o ambiente dessas fotos.');
  }
  const colors = [config.ambient_color, config.rim_light_color, config.fill_light_color].filter(Boolean);
  if (colors.length) {
    parts.push(`Iluminação e cores: luz ambiente e de recorte; ${colors.join(', ')}.`);
  }

  // Composition block
  const shot = config.shot_type || '';
  const layoutPos = config.layout_position || '';
  if (shot) parts.push(`Enquadramento: ${shot}.`);
  if (layoutPos) parts.push(`Posição do sujeito: ${layoutPos}.`);
  if (!textOff && config.text_enabled) {
    parts.push('Espaço reservado para texto na composição.');
    const h1 = (config.headline_h1 || '').trim();
    const h2 = (config.subheadline_h2 || '').trim();
    const cta = (config.cta_button_text || '').trim();
    const textParts = [];
    if (h1) textParts.push(`Título principal: "${h1}"`);
    if (h2) textParts.push(`Subtítulo: "${h2}"`);
    if (cta) textParts.push(`Texto do botão CTA: "${cta}"`);
    if (textParts.length) {
      parts.push('Obrigatório incluir na imagem exatamente estes textos: ' + textParts.join('. ') + '.');
    }
    const textPos = (config.text_position || '').trim();
    if (textPos) parts.push(`Posição do bloco de texto na imagem: ${textPos}.`);
    if (config.text_gradient) parts.push('Aplicar degradê no texto.');
  }

  // Style block
  const attrs = config.visual_attributes || {};
  const tags = Array.isArray(attrs.style_tags) ? attrs.style_tags : [];
  if (tags.length) parts.push(`Estilo: ${tags.join(', ')}.`);
  if (attrs.sobriety != null) {
    parts.push(`Tom visual: ${attrs.sobriety <= 50 ? 'mais criativo' : 'mais profissional'} (${attrs.sobriety}%).`);
  }
  if (attrs.ultra_realistic) parts.push('Ultra realista.');
  if (attrs.blur_enabled) parts.push('Blur de fundo suave.');
  if (attrs.lateral_gradient_enabled) parts.push('Degradê lateral.');

  // Floating elements
  if (config.floating_elements_enabled && config.floating_elements_text?.trim()) {
    parts.push(`Elementos flutuantes: ${config.floating_elements_text.trim()}.`);
  }

  // Format block
  const dims = config.dimensions || '1:1';
  const dimMap = { '9:16': 'stories 9:16', '16:9': 'horizontal 16:9', '1:1': 'feed 1:1', '4:5': 'feed 4:5' };
  parts.push(textOff ? `Formato: ${dimMap[dims] || dims}.` : `Formato: ${dimMap[dims] || dims}. Safe area para texto respeitada.`);

  // Additional prompt
  if (config.additional_prompt?.trim()) {
    parts.push(config.additional_prompt.trim());
  }

  return parts.filter(Boolean).join(' ');
}
