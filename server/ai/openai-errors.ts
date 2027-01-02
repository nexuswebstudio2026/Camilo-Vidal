export function openAiError(status: number, message: string, code?: string, type?: string, retryAfter?: string | null): Error {
  if (status === 401) return new Error('OpenAI rechazó la clave configurada. Revisa OPENAI_API_KEY en el servidor.');
  if (status === 403) return new Error('OpenAI denegó el acceso al proyecto o modelo configurado. Revisa los permisos de la API.');
  if (status === 429) {
    const billingCodes = new Set(['insufficient_quota', 'credit_balance_exhausted', 'organization_usage_limit_exceeded',
      'organization_spend_limit_exceeded', 'project_spend_limit_exceeded', 'api_key_spend_limit_exceeded']);
    if (billingCodes.has(code || '') || (type === 'insufficient_quota' && code !== 'rate_limit_exceeded')) {
      return new Error('OpenAI informó un límite de saldo o gasto de la API. Revisa la facturación y los límites del proyecto en platform.openai.com.');
    }
    if (code === 'rate_limit_exceeded' || type === 'requests' || type === 'tokens') {
      const seconds = retryAfter ? Number(retryAfter) : NaN;
      const wait = Number.isFinite(seconds) && seconds > 0 ? ` Espera aproximadamente ${Math.ceil(seconds / 60)} minutos antes de reintentar.` : ' Espera un momento antes de reintentar.';
      return new Error('OpenAI alcanzó un límite temporal de solicitudes o tokens.' + wait);
    }
    return new Error('OpenAI devolvió un límite temporal o de cuota (HTTP 429). Revisa los límites y el uso de la API.');
  }
  if (status === 404) return new Error('OpenAI no encontró el modelo configurado. Revisa OPENAI_MODEL.');
  if (status >= 500) return new Error('OpenAI presenta un problema temporal. Inténtalo de nuevo en unos minutos.');
  return new Error(`OpenAI no pudo completar la solicitud (HTTP ${status}): ${message.slice(0, 240)}`);
}
