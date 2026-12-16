import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Please sign in to use Eliakim AI.' });

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!supabaseUrl || !serviceKey || !openAiKey) {
    return res.status(503).json({ error: 'AI service is not configured. Add the required Vercel environment variables.' });
  }

  try {
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData?.user) {
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }

    const { data: records, error: recordsError } = await supabase
      .from('dairy_records')
      .select('kind,name,tag,date,quantity,unit,amount,notes')
      .limit(250);
    if (recordsError) throw recordsError;

    const messages = Array.isArray(req.body?.messages)
      ? req.body.messages.slice(-12).map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content || '').slice(0, 2000),
        })).filter(m => m.content.trim())
      : [];
    if (!messages.length) return res.status(400).json({ error: 'A message is required.' });

    const system = `You are Eliakim AI, the dairy farm assistant inside Eliakim Dairy Farm System in Kenya.
Give clear, practical answers for dairy farmers. Use Kenyan context and KES where relevant.
Use the farm records supplied below when answering farm-specific questions. Never invent animal counts,
milk yields, dates, expenses, treatments, pregnancies, stock levels or other farm facts. If information
is missing, say it is not recorded. Distinguish recorded facts from general guidance. For urgent animal
illness, difficult calving, suspected contagious disease or medication decisions, advise contacting a
qualified veterinary professional. Do not diagnose or prescribe drugs. Do not claim to have changed or
saved records. Keep responses concise and structured.

CURRENT FARM RECORDS:
${JSON.stringify(records || [])}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'system', content: system }, ...messages],
        temperature: 0.3,
        max_tokens: 700,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      console.error('OpenAI response error:', result?.error?.message || response.status);
      return res.status(502).json({ error: 'Eliakim AI is temporarily unavailable. Please try again.' });
    }
    return res.status(200).json({
      answer: result.choices?.[0]?.message?.content || 'I could not prepare an answer. Please try again.',
    });
  } catch (error) {
    console.error('Eliakim AI API error:', error);
    return res.status(500).json({ error: 'The farm assistant could not respond. Please try again.' });
  }
}
