const express = require('express');
const router = express.Router();

const DEFAULT_SYSTEM_PROMPT = '你是一个 SQL 专家，帮助用户生成 SQL 查询语句。如果用户要求生成 SQL，请提供清晰的 SQL 代码块（用 ```sql ... ``` 包裹）。';

// Ollama 生成请求队列：先进先出，同一时刻只执行一个任务
const generateQueue = [];
let queueRunning = false;
let currentJob = null;

async function callOllama({ model, prompt, system, context }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        system: system || DEFAULT_SYSTEM_PROMPT,
        stream: false,
        options: { num_predict: 2048, temperature: 0.7 },
        context: context || undefined
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Ollama API 错误: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    return {
      response: data.response,
      model: data.model,
      created_at: data.created_at,
      context: data.context
    };
  } catch (error) {
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function enqueueGenerate(job) {
  return new Promise((resolve, reject) => {
    generateQueue.push({ ...job, resolve, reject });
    console.info('[ollama queue] enqueue', job.requestId || '-', 'pending', generateQueue.length);
    runQueue();
  });
}

async function runQueue() {
  if (queueRunning) return;
  queueRunning = true;

  while (generateQueue.length > 0) {
    const job = generateQueue.shift();
    currentJob = job;
    console.info('[ollama queue] start', job.requestId || '-', 'pending', generateQueue.length);

    try {
      const result = await callOllama(job);
      job.resolve(result);
    } catch (error) {
      job.reject(error);
    }

    currentJob = null;
  }

  queueRunning = false;
}

// 获取 Ollama 可用模型列表
router.get('/models', async (req, res) => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch('http://localhost:11434/api/tags', {
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Ollama 返回错误: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Ollama 连接失败:', error);
    res.status(503).json({
      message: '无法连接到 Ollama 服务，请确保 Ollama 正在运行',
      error: error.message
    });
  }
});

// 查询生成队列状态，供前端展示排队情况
router.get('/queue', (req, res) => {
  res.json({
    success: true,
    data: {
      running: currentJob ? currentJob.requestId || null : null,
      queued: generateQueue.map(job => job.requestId || null),
      runningSize: currentJob ? 1 : 0,
      size: generateQueue.length
    }
  });
});

// 生成回答：请求先入队，后端按 FIFO 顺序执行并分别返回
router.post('/generate', async (req, res) => {
  try {
    let { requestId, model, prompt, system, context } = req.body;
    if (!model || !prompt) {
      return res.status(400).json({ message: '模型和提示词不能为空' });
    }

    if (prompt.length > 4000) {
      prompt = prompt.substring(0, 4000) + '…';
    }

    const data = await enqueueGenerate({
      requestId,
      model,
      prompt,
      system: system || DEFAULT_SYSTEM_PROMPT,
      context
    });

    res.json(data);
  } catch (error) {
    console.error('Ollama 生成失败:', error);
    if (error.name === 'AbortError') {
      res.status(504).json({ message: 'Ollama 响应超时，请重试' });
    } else {
      res.status(500).json({ message: 'AI 服务请求失败: ' + error.message });
    }
  }
});

module.exports = router;
