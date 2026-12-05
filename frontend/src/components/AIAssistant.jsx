import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box, Typography, Select, MenuItem, FormControl, InputLabel,
  TextField, IconButton, List, ListItem, ListItemText, Divider, Chip, Tooltip
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import TableChartIcon from '@mui/icons-material/TableChart';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import api from '../services/api';
import { appendSqlToCurrent } from '../store/slices/mainSlice';
import { clearAll, removeTable } from '../store/slices/focusedTablesSlice';

// 检查浏览器是否支持语音识别
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const supportsSpeechRecognition = !!SpeechRecognition;

const TASK_STATUS = {
  queued: { label: '等待', color: 'default' },
  running: { label: '运行中', color: 'info' },
  done: { label: '完成', color: 'success' },
  error: { label: '失败', color: 'error' }
};

const createRequestId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const AIAssistant = ({ open, onClose }) => {
  const dispatch = useDispatch();
  const datasource = useSelector(state => state.data.datasource);
  const connections = useSelector(state => state.data.connections);
  const connectionLabel = connections.find(item => item.id === datasource)?.name || datasource;
  const focusedTables = useSelector(state => state.focusedTables.tables);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [messages, setMessages] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [queueState, setQueueState] = useState({ running: null, queued: [], size: 0 });
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  const activeTasks = tasks.filter(task => task.status === 'queued' || task.status === 'running');
  const runningCount = activeTasks.filter(task => task.status === 'running').length;
  const queuedCount = activeTasks.filter(task => task.status === 'queued').length;

  // 构建关注表的描述文本
  const buildSchemaText = () => {
    if (focusedTables.length === 0) {
      return '当前没有关注任何表。请双击左侧资源树中的表来添加关注。';
    }
    let text = `当前数据源: ${connectionLabel}\n关注的表结构如下:\n`;
    for (const table of focusedTables) {
      text += `数据库: ${table.database}, 表: ${table.tableName}\n`;
      if (table.columns && table.columns.length) {
        text += `  字段: ${table.columns.map(c => `${c.name} (${c.type})`).join(', ')}\n`;
      } else {
        text += `  字段: 无字段信息\n`;
      }
    }
    return text;
  };

  // 获取模型列表
  useEffect(() => {
    if (!open) return;
    api.get('/rest/ollama/models')
      .then(res => {
        const modelList = res.data.models || [];
        setModels(modelList);
        setSelectedModel(prev => prev || modelList[0]?.name || '');
      })
      .catch(err => console.error('获取模型列表失败:', err));
  }, [open]);

  // 轮询后端队列状态
  useEffect(() => {
    if (!open) return undefined;
    const loadQueue = () => {
      api.get('/rest/ollama/queue')
        .then(res => setQueueState(res.data?.data || { running: null, queued: [], size: 0 }))
        .catch(() => {});
    };
    loadQueue();
    const timer = setInterval(loadQueue, 1000);
    return () => clearInterval(timer);
  }, [open]);

  // 根据队列状态更新本地任务状态
  useEffect(() => {
    setTasks(prev => prev.map(task => {
      if (task.status !== 'queued' && task.status !== 'running') return task;
      if (task.id === queueState.running) return { ...task, status: 'running' };
      if (queueState.queued.includes(task.id)) return { ...task, status: 'queued' };
      return task;
    }));
  }, [queueState]);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // 初始化语音识别
  useEffect(() => {
    if (!supportsSpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'zh-CN';
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + transcript);
      setIsListening(false);
    };

    recognition.onerror = (event) => {
      console.error('语音识别错误:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, []);

  const toggleListening = () => {
    if (!supportsSpeechRecognition) {
      alert('您的浏览器不支持语音识别，请使用 Chrome 或 Edge');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  // 清理
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 发送后立即返回，可继续提交后续任务；结果由后端队列依次返回
  const sendMessage = () => {
    const content = input.trim();
    if (!content) return;
    if (!selectedModel) {
      alert('请先选择本地模型');
      return;
    }

    const requestId = createRequestId();
    const userMsg = { role: 'user', content, requestId };
    setMessages(prev => [...prev, userMsg]);
    setTasks(prev => [...prev, {
      id: requestId,
      prompt: content,
      status: 'queued',
      createdAt: Date.now()
    }]);
    setInput('');

    const history = [...messages, userMsg];
    let prompt = '';
    for (const msg of history) {
      if (msg.role === 'user') prompt += `用户: ${msg.content}\n`;
      else if (msg.role === 'assistant') prompt += `助手: ${msg.content}\n`;
    }
    prompt += '助手:';

    const systemPrompt = `你是一个 SQL 专家，帮助用户生成 SQL 查询语句。请用 \`\`\`sql ... \`\`\` 代码块输出 SQL。\n\n${buildSchemaText()}`;

    api.post('/rest/ollama/generate', {
      requestId,
      model: selectedModel,
      prompt,
      system: systemPrompt
    }, { timeout: 0 })
      .then(res => {
        const answer = res.data.response || '';
        setTasks(prev => prev.map(task => task.id === requestId
          ? { ...task, status: 'done', answer }
          : task));
        setMessages(prev => [...prev, { role: 'assistant', content: answer, requestId }]);
      })
      .catch(err => {
        console.error('AI 调用失败:', err);
        const errorText = err.response?.data?.message || '抱歉，AI 服务暂时不可用，请稍后再试。';
        setTasks(prev => prev.map(task => task.id === requestId
          ? { ...task, status: 'error', error: errorText }
          : task));
        setMessages(prev => [...prev, { role: 'assistant', content: errorText, requestId }]);
      });
  };

  // 提取 SQL
  const extractSQL = (text) => {
    const codeBlockRegex = /```sql\n([\s\S]*?)\n```/i;
    const match = text.match(codeBlockRegex);
    if (match && match[1]) return match[1].trim();
    const sqlRegex = /(SELECT|INSERT|UPDATE|DELETE|WITH)[\s\S]*?(;|$)/i;
    const sqlMatch = text.match(sqlRegex);
    return sqlMatch ? sqlMatch[0].trim() : null;
  };

  const handleDoubleClick = (content) => {
    const sql = extractSQL(content);
    if (sql) {
      dispatch(appendSqlToCurrent(sql));
    }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 2, boxSizing: 'border-box', overflow: 'hidden', bgcolor: 'background.paper' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, flexShrink: 0 }}>
        <Box sx={{
          width: 34,
          height: 34,
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.light',
          color: 'primary.dark'
        }}>
          <SmartToyIcon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>AI 助手</Typography>
          <Typography variant="caption" color="text.secondary">双击回答中的 SQL 可插入编辑器</Typography>
        </Box>
        <Tooltip title="收起 AI 助手">
          <IconButton onClick={onClose} aria-label="收起 AI 助手">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <FormControl fullWidth size="small" sx={{ mb: 1.5, flexShrink: 0 }}>
        <InputLabel>本地模型</InputLabel>
        <Select value={selectedModel} label="本地模型" onChange={(e) => setSelectedModel(e.target.value)}>
          {models.map(m => <MenuItem key={m.name} value={m.name}>{m.name}</MenuItem>)}
        </Select>
      </FormControl>

      {activeTasks.length > 0 && (
        <Box sx={{
          mb: 1.5,
          flexShrink: 0,
          p: 1,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: '#FAFCFD'
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>任务队列</Typography>
            <Typography variant="caption" color="text.secondary">
              {runningCount} 运行中 · {queuedCount} 等待
            </Typography>
          </Box>
          <Box sx={{ mt: 0.75, display: 'flex', flexWrap: 'wrap', gap: 0.5, maxHeight: 72, overflowY: 'auto' }}>
            {activeTasks.map(task => (
              <Chip
                key={task.id}
                size="small"
                color={TASK_STATUS[task.status].color}
                variant={task.status === 'running' ? 'filled' : 'outlined'}
                label={`${TASK_STATUS[task.status].label} ${task.prompt.slice(0, 14)}${task.prompt.length > 14 ? '…' : ''}`}
                sx={{ height: 22, fontSize: 11 }}
              />
            ))}
          </Box>
        </Box>
      )}

      <Box sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: '#F8FAFC',
        overflow: 'hidden'
      }}>
        <List sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 1.25 }}>
          {messages.length === 0 && (
            <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
              <SmartToyIcon sx={{ fontSize: 32, color: 'text.disabled', mb: 1 }} />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>开始和 AI 聊聊你的 SQL 需求</Typography>
              <Typography variant="caption">例如：统计每个月的订单数量</Typography>
            </Box>
          )}
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const task = tasks.find(item => item.id === msg.requestId);
            const taskLabel = task && (task.status === 'queued' || task.status === 'running')
              ? ` · ${TASK_STATUS[task.status].label}`
              : '';
            return (
              <ListItem key={idx} sx={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', px: 0, py: 0.5 }}>
                <Box sx={{
                  maxWidth: '88%',
                  px: 1.5,
                  py: 1,
                  borderRadius: 2,
                  bgcolor: isUser ? 'primary.main' : '#fff',
                  color: isUser ? '#fff' : 'text.primary',
                  border: isUser ? 0 : '1px solid',
                  borderColor: 'divider',
                  boxShadow: isUser ? 'none' : '0 1px 2px rgba(15,23,42,0.04)'
                }}>
                  <Typography variant="caption" sx={{ opacity: 0.75, display: 'block', mb: 0.5 }}>
                    {isUser ? `我${taskLabel}` : 'AI'}
                  </Typography>
                  <Typography
                    variant="body2"
                    component="div"
                    sx={{ whiteSpace: 'pre-wrap', cursor: 'pointer', lineHeight: 1.65, fontSize: 13 }}
                    onDoubleClick={() => handleDoubleClick(msg.content)}
                  >
                    {msg.content}
                  </Typography>
                </Box>
              </ListItem>
            );
          })}
          <div ref={messagesEndRef} />
        </List>
      </Box>

      <Divider sx={{ my: 1.5, flexShrink: 0 }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75, flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Typography variant="subtitle2">关注表</Typography>
          <Chip label={focusedTables.length} size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: 11 }} />
        </Box>
        <Tooltip title="清空全部">
          <IconButton size="small" onClick={() => dispatch(clearAll())}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
      <List dense sx={{ maxHeight: 140, overflowY: 'auto', flexShrink: 0, mb: 1, p: 0, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
        {focusedTables.map(table => (
          <ListItem
            key={`${table.database}.${table.tableName}`}
            sx={{ py: 0.5, px: 1, borderBottom: '1px solid', borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}
          >
            <TableChartIcon sx={{ fontSize: 16, mr: 1, color: 'primary.main' }} />
            <ListItemText
              primary={`${table.database}.${table.tableName}`}
              secondary={table.columns ? `${table.columns.length} 个字段` : '加载中...'}
              primaryTypographyProps={{ fontSize: 12 }}
              secondaryTypographyProps={{ fontSize: 11 }}
            />
            <Tooltip title="移除关注">
              <IconButton edge="end" size="small" onClick={() => dispatch(removeTable({ database: table.database, tableName: table.tableName }))}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </ListItem>
        ))}
        {focusedTables.length === 0 && (
          <ListItem sx={{ py: 1.25, px: 1.5 }}>
            <Typography variant="caption" color="text.secondary">暂无关注表，请双击左侧资源树中的表添加。</Typography>
          </ListItem>
        )}
      </List>
      <Divider sx={{ my: 1, flexShrink: 0 }} />
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end', flexShrink: 0, p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: '#FCFDFE' }}>
        <TextField
          fullWidth
          size="small"
          variant="standard"
          InputProps={{ disableUnderline: true }}
          placeholder="输入问题或 SQL 需求..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          sx={{ '& .MuiInputBase-input': { fontSize: 13 } }}
        />
        <Tooltip title={isListening ? '停止录音' : '语音输入'}>
          <IconButton
            color={isListening ? 'error' : 'primary'}
            onClick={toggleListening}
            sx={{ border: '1px solid', borderColor: 'divider', bgcolor: '#fff' }}
          >
            {isListening ? <StopIcon fontSize="small" /> : <MicIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
        <Tooltip title="发送（Enter）">
          <IconButton
            onClick={sendMessage}
            disabled={!input.trim()}
            sx={{ bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' } }}
          >
            <SendIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
};

export default AIAssistant;
