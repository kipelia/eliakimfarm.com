import {
  router,
  json,
  error,
  requireAuth,
  requireRole,
  db,
  ai,
} from '@appdeploy/sdk';
const kinds = new Set([
  'herd',
  'milk',
  'breeding',
  'health',
  'inventory',
  'finance',
]);
const table = 'dairy_records';
export const handler = router({
  'GET /api/records': [
    requireAuth(),
    async ctx => {
      const kind = ctx.query.kind || 'herd';
      if (!kinds.has(kind)) return error('Unknown section', 400);
      const page = await db.list(table, { limit: 100, filter: { kind } });
      return json({ records: page.items });
    },
  ],
  'POST /api/records': [
    requireAuth(),
    requireRole('admin'),
    async ctx => {
      const b = ctx.body as {
        kind?: string;
        record?: {
          name?: unknown;
          tag?: unknown;
          date?: unknown;
          quantity?: unknown;
          unit?: unknown;
          amount?: unknown;
          notes?: unknown;
        };
      };
      if (
        !b ||
        !kinds.has(b.kind) ||
        !b.record ||
        typeof b.record.name !== 'string' ||
        !b.record.name.trim()
      )
        return error('Section and name are required', 400);
      const record = {
        id: crypto.randomUUID(),
        kind: b.kind,
        name: b.record.name.trim(),
        tag: String(b.record.tag || ''),
        date: String(b.record.date || ''),
        quantity: String(b.record.quantity || ''),
        unit: String(b.record.unit || ''),
        amount: String(b.record.amount || ''),
        notes: String(b.record.notes || ''),
        createdAt: new Date().toISOString(),
      };
      const [id] = await db.add(table, [record]);
      if (!id) return error('Unable to save record', 500);
      return json({ id, record }, 201);
    },
  ],
  'DELETE /api/records/:id': [
    requireAuth(),
    requireRole('admin'),
    async ctx => {
      const id = ctx.params.id;
      if (!id || id.length > 128) return error('Invalid record id', 400);
      const result = await db.delete(table, [id]);
      if (!result[0]) return error('Record not found', 404);
      return json({ deleted: true });
    },
  ],
  'POST /api/assistant/chat': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as {
        messages?: Array<{ role?: string; content?: string }>;
      };
      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        return error('A message is required', 400);
      }
      const messages = body.messages.slice(-12).map(message => ({
        role: message.role === 'assistant' ? 'assistant' as const : 'user' as const,
        content: String(message.content || '').slice(0, 2000),
      })).filter(message => message.content.trim());
      if (!messages.length) return error('A message is required', 400);

      try {
        const sections = await Promise.all(
          Array.from(kinds).map(async kind => {
            const page = await db.list(table, { limit: 30, filter: { kind } });
            return { section: kind, records: page.items.map(record => ({
              name: record.name,
              tag: record.tag,
              date: record.date,
              quantity: record.quantity,
              unit: record.unit,
              amount: record.amount,
              notes: record.notes,
            })) };
          })
        );
        const farmContext = JSON.stringify(sections);
        const result = await ai.generate({
          system: `You are Eliakim AI, the dairy farm assistant inside Eliakim Dairy Farm System in Kenya. Give clear, practical answers for dairy farmers. Use Kenyan context and KES where relevant. The signed-in user has read access to the farm records below. Use these records when answering questions about this farm. Never invent animal counts, milk yields, dates, expenses, treatments, pregnancies, stock levels or other farm facts. If the records do not contain the information, say it is not recorded and explain what should be entered. Distinguish recorded facts from general dairy management guidance. For urgent animal illness, difficult calving, suspected contagious disease or medication decisions, advise contacting a qualified veterinary professional. Do not diagnose or prescribe drugs. Do not claim to have changed or saved farm records. Keep responses concise and structured.\n\nCURRENT FARM RECORDS (up to 30 latest records per section):\n${farmContext}`,
          messages,
          maxTokens: 700,
          thinkingMode: 'FAST',
        });
        return json({ answer: result.text || 'I could not prepare an answer. Please try again.' });
      } catch (err) {
        console.error('Eliakim AI request failed', err);
        return error('The farm assistant is temporarily unavailable. Please try again.', 503);
      }
    },
  ],
});
