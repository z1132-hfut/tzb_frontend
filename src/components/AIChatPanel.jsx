import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import '../App.css';
import { streamChat } from "../utils/api";
import { useParams } from "react-router-dom";
import { recordHistory } from '../pages/HistoryRecord'; // 导入记录函数

const AIChatPanel = ({
  course_name: propCourse,
  knowledge_name: propKnowledge,
  onClose,
  onReopen // 新增的重新打开回调函数
}) => {
  const { course_name: paramCourse, knowledge_name: paramKnowledge } = useParams();

  // 统一参数来源：优先使用props，其次使用URL参数
  const effectiveCourse = propCourse ?? paramCourse;
  const effectiveKnowledge = propKnowledge ?? paramKnowledge;

  // 只有当两个必要参数都无效时才禁用聊天
  const isInvalid = !effectiveCourse || effectiveCourse === 'null' ||
                  !effectiveKnowledge || effectiveKnowledge === 'null';

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const course = effectiveCourse;
    const knowledge = effectiveKnowledge;

    if (!course || !knowledge || course === 'null' || knowledge === 'null') {
      setError('请先选择有效的课程和知识点');
      return;
    }

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);

    // 记录用户提问
    recordHistory(
      'ai-chat',
      `与学习助手对话`,
      `用户提问: ${input.substring(0, 100)}${input.length > 100 ? '...' : ''}`
    );

    setInput('');
    setLoading(true);
    setError(null);

    try {
      const messageHistory = [
        ...messages.flatMap(msg => [msg.role, msg.content]),
        'user', input
      ];

      const promptEncoded = encodeURIComponent(
        btoa(unescape(encodeURIComponent(JSON.stringify(messageHistory))))
      );

      const cleanCourse = course.trim();
      const cleanKnowledge = knowledge.trim();

      const url = `/stream_chat?level=l2&course_name=${
        encodeURIComponent(cleanCourse)
      }&knowledge_name=${
        encodeURIComponent(cleanKnowledge)
      }&prompt_encoded=${promptEncoded}`;

      const eventSource = new EventSource(url.replace(/\s+/g, ''));

      let assistantContent = '';
      const assistantMessage = { role: 'assistant', content: '' };
      setMessages(prev => [...prev, assistantMessage]);

      eventSource.onmessage = (event) => {
        if (event.data === '[DONE]') {
          eventSource.close();
          setLoading(false);
        } else {
          assistantContent += event.data;
          setMessages(prev => [
            ...prev.slice(0, -1),
            { ...assistantMessage, content: assistantContent }
          ]);
        }
      };

      eventSource.onerror = (err) => {
        eventSource.close();
        setLoading(false);
        setError('连接异常，请稍后重试');
      };

    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `错误: ${error.message}`
      }]);
      setLoading(false);
    }
  };

  return (
    <>
      <div className="ai-chat-panel">
        <div className="chat-header">
          <h3>
            {isInvalid ? 'AI助手' : `AI助手 - ${effectiveCourse}/${effectiveKnowledge}`}
          </h3>
          <button className="close-chat" onClick={onClose}>×</button>
        </div>

        {error && <div className="chat-error">{error}</div>}

        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="empty-chat">
              <p>
                {isInvalid
                  ? '请先选择要学习的知识点'
                  : `向AI提问关于${effectiveCourse}和${effectiveKnowledge}的问题`}
              </p>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} className={`message ${msg.role}`}>
                <div className="message-role">{msg.role === 'user' ? '您' : 'AI助手'}:</div>
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            ))
          )}
          {loading && (
            <div className="message assistant">
              <div className="message-role">AI助手:</div>
              <div>思考中...</div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isInvalid ? "请先选择知识点" : "输入消息..."}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            disabled={loading || isInvalid}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim() || isInvalid}
          >
            {loading ? '发送中...' : '发送'}
          </button>
        </div>
      </div>
    </>
  );
};

// 新增书签按钮组件
const ChatBookmark = ({ onClick }) => {
  return (
    <button className="chat-bookmark" onClick={onClick}>
      <span>AI助手</span>
    </button>
  );
};

// 高阶组件，管理聊天面板的显示/隐藏状态
// AIChatPanel.js
export const AIChatPanelWithToggle = (props) => {
  const [internalShowChat, setInternalShowChat] = useState(true);

  const handleClose = () => {
    setInternalShowChat(false);
    if (props.onClose) props.onClose(); // 仍然通知父组件
  };

  const handleReopen = () => {
    setInternalShowChat(true);
    if (props.onReopen) props.onReopen(); // 可选：通知父组件重新打开
  };

  return (
    <>
      {internalShowChat ? (
        <AIChatPanel {...props} onClose={handleClose} />
      ) : (
        <ChatBookmark onClick={handleReopen} />
      )}
    </>
  );
};

export default AIChatPanelWithToggle;