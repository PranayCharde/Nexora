/**
 * Official Meta Graph API Adapter (Facebook Pages & Instagram Professional Accounts).
 * Publishing and analytics require valid OAuth tokens and Meta App Review permissions.
 */
export async function fetchMetaPageInsights({ pageId, accessToken }) {
  if (!pageId || !accessToken) {
    return {
      connected: false,
      message: 'Connect a Facebook Page or Instagram Professional account in Integrations.',
    };
  }

  const url = `https://graph.facebook.com/v21.0/${pageId}?fields=name,followers_count,fan_count&access_token=${encodeURIComponent(
    accessToken
  )}`;
  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error?.message || 'Meta Graph API error');
  }

  return {
    connected: true,
    page: data,
  };
}

