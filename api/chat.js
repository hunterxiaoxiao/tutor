// Vercel Serverless Function - 扣子API代理
export default async function handler(req, res) {
  // 设置CORS头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // 处理预检请求
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { subject, grade, message, systemPrompt, conversationId } = req.body;

  if (!message) {
    res.status(400).json({ error: 'Missing message' });
    return;
  }

  const COZE_BOT_ID = '7626567449689063443';
  const COZE_TOKEN = 'pat_6rFw3HSu0kmmeHHO6ICWnEfI5FPlknNZtX9gToGoqOGs9glnucCRnVjqDKlHRCbz';

  const GRADES = ['', '一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '七年级', '八年级', '九年级'];
  const prompt = systemPrompt || `你是一名${subject || '全科'}老师，正在教${GRADES[grade || 1]}学生。`;

  const payload = {
    bot_id: COZE_BOT_ID,
    user_id: 'student_' + Date.now(),
    stream: true,
    auto_save_history: true,
    additional_messages: [
      { role: 'system', content: prompt, content_type: 'text' },
      { role: 'user', content: message, content_type: 'text' }
    ]
  };

  if (conversationId) {
    payload.conversation_id = conversationId;
  }

  try {
    const response = await fetch('https://api.coze.cn/v3/chat', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${COZE_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    // 流式转发响应
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    
    const reader = response.body.getReader();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
    
    res.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
