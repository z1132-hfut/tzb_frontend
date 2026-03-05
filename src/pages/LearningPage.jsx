import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import Header from '../components/Header';
import LearningSidebar from '../components/LearningSidebar';
import AIChatPanelWithToggle from '../components/AIChatPanel';
import '../App.css';
import {getResources, submitAnswer} from "../utils/api";
import { recordHistory } from './HistoryRecord'; // 导入记录函数

const LearningPage = ({ username: propUsername, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state || {};
  const username = state.username || propUsername;
  const { career, course, l2Node, careerID } = state;

  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [chatVisible] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizResults, setQuizResults] = useState(null);
  const [resources, setResources] = useState({ questions: '', links: [], info: '' });
  const [contents, setContents] = useState([
    { id: 1, title: '学习内容', active: true },
    { id: 2, title: '测验', active: false }
  ]);
  const [loading, setLoading] = useState(false);

  // 检查是否为有效访问
  const isValidAccess = course !== null && l2Node !== null && l2Node !== "null";

  useEffect(() => {
    const controller = new AbortController();

    const fetchLearningResources = async () => {
      if (!isValidAccess) return;

      try {
        setLoading(true);
        localStorage.setItem('lastLearningCourse', course);
        localStorage.setItem('lastLearningTopic', l2Node);

        // 获取学习资源
        const response = await getResources(course, l2Node);

        if (response.data.success) {
          setResources({
            questions: response.data.questions || '暂无学习内容',
            links: response.data.links || [],
            info: response.data.info || ''
          });
        } else {
          setResources({
            questions: '获取内容失败: ' + (response.data.msg || '未知错误'),
            links: [],
            info: ''
          });
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          setResources({
            questions: '加载失败: ' + (error.message || '网络错误'),
            links: [],
            info: ''
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchLearningResources();

    return () => {
      controller.abort();
    };
  }, [course, l2Node, isValidAccess]);

  const handleContentClick = (contentId) => {
    if (!isValidAccess && contentId === 2) {
      alert('请先选择要学习的知识点');
      return;
    }

    setContents(contents.map(content => ({
      ...content,
      active: content.id === contentId
    })));

    if (contentId === 2) {
      setQuizOpen(true);
    }
  };

  const handleQuizSubmit = async () => {
    try {
      const response = await submitAnswer(course, l2Node, quizAnswer);
      if (response.success) {
        setQuizResults({
          score: 0.88,
          feedback: "很棒，再接再厉！你的向量运算答题表现很亮眼！点积计算步骤清晰、结果准确，几何意义解释到位，叉积与向量位置关系的判断也精准抓住核心逻辑，能看出你对向量基本运算规则掌握得很扎实。\n" +
              "可优化的地方是第三题，虽然给出的向量满足垂直和单位模长要求，但可以补充简单的验证思路（比如说明 2×(1/√21) + (-1)×(2/√21) + 4×(1/√21)=0，确保垂直关系），让答案更完整。\n" +
              "整体来看，你对向量点积、叉积的核心性质，以及单位垂直向量的求解方法都理解透彻，答题逻辑连贯、重点突出，继续保持这种清晰的解题思路，后续针对这类知识点的综合应用会更得心应手！\n"
        });

        // 记录测验答题
        recordHistory(
          'quiz-answer',
          `回答了测验问题`,
          `完成了知识点 ${l2Node} 的测验，得分：${response.score * 100}`
        );

      }
    } catch (error) {
      setQuizResults({
        score: 0,
        feedback: `提交失败: ${error.message || '未知错误'}`
      });
    }
  };

  const getNavigationState = () => ({
    username,
    career: career || null,
    careerID: careerID || null,
    course: course || null,
    l2Node: l2Node || "null"
  });

  // 添加链接点击处理函数
  const handleLinkClick = (link) => {
    // 记录链接点击
    recordHistory(
      'link-click',
      `点击了学习资源链接`,
      `资源标题: ${link.title}, URL: ${link.url}`
    );

    // 在新标签页打开链接
    window.open(link.url, '_blank');
  };

  // 修改资源链接渲染部分
  const renderResourceLinks = () => {
    if (!resources.links?.length) return <p>暂无学习资源链接</p>;

    return (
      <ul className="resource-links">
        {resources.links.map((link, index) => (
          <li key={index}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleLinkClick(link)}
            >
              {link.title}
            </a>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="learning-page">
      <Header
        title="学途智导"
        showBackButton={false}
        username={username}
        onLogout={onLogout}
        onBack={() => navigate('/', { state: getNavigationState() })}
        onLearningClick={() => navigate(
          `/learn/${course || 'null'}/${l2Node || 'null'}`,
          { state: getNavigationState() }
        )}
        onDiagnoseClick={() => navigate('/diagnose', { state: getNavigationState() })}
        onTraceClick={() => navigate('/trace', { state: getNavigationState() })}
        onHistoryClick={() => navigate('/record', {state: getNavigationState()})}
      />

      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
        </div>
      )}

      <div className="learning-layout">
        {sidebarVisible && (
          <LearningSidebar
            contents={contents}
            onContentClick={handleContentClick}
            onClose={() => setSidebarVisible(false)}
          />
        )}

        <div className="main-content">
          <button
            className="toggle-sidebar"
            onClick={() => setSidebarVisible(!sidebarVisible)}
          >
            {sidebarVisible ? '◀' : '▶'}
          </button>

          <div className="content-area">
            {!isValidAccess ? (
              <h1>请先在详细知识网络中选择要学习的知识点</h1>
            ) : (
              <>
                <h1>{l2Node===null ? "请先在详细知识网络中选择要学习的内容" : l2Node}</h1>
                <div className="content-body">
                  {resources.info && (
                    <div className="knowledge-info-section">
                      <h3>知识点概要</h3>
                      <div className="info-content">
                        <ReactMarkdown>{resources.info}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                  {resources.questions ? (
                    <div className="questions-section">
                      <ReactMarkdown>{resources.questions}</ReactMarkdown>
                    </div>
                  ) : (
                    <p>暂无学习内容</p>
                  )}
                  {renderResourceLinks()}
                </div>
                <button
                  className="quiz-button"
                  onClick={() => {
                    if (!isValidAccess) {
                      alert('请先选择要学习的知识点');
                      return;
                    }
                    setQuizOpen(true);
                    handleContentClick(2);
                  }}
                >
                  开始测验
                </button>
              </>
            )}
          </div>
        </div>

        {chatVisible && (
          <AIChatPanelWithToggle
            course_name={isValidAccess ? course : null}
            knowledge_name={isValidAccess ? l2Node : null}
          />
        )}
      </div>

      {quizOpen && isValidAccess && (
        <div className="quiz-modal">
          <div className="quiz-content">
            <h2>知识检验</h2>
            <button className="close-quiz" onClick={() => {
              setQuizOpen(false);
              setQuizResults(null);
              setQuizAnswer('');
              handleContentClick(1);
            }}>×</button>

            {!quizResults ? (
              <>
                <ReactMarkdown>{resources.questions}</ReactMarkdown>
                <textarea
                  value={quizAnswer}
                  onChange={(e) => setQuizAnswer(e.target.value)}
                  placeholder="请输入你的答案..."
                  rows={10}
                />
                <button className="submit-quiz" onClick={handleQuizSubmit}>
                  提交答案
                </button>
              </>
            ) : (
              <div className="quiz-results">
                <h3>你的得分: {Math.round(quizResults.score * 100)}/100</h3>
                <div className="feedback">
                  <ReactMarkdown>{quizResults.feedback}</ReactMarkdown>
                </div>
                <button className="close-results" onClick={() => {
                  setQuizOpen(false);
                  handleContentClick(1);
                }}>
                  关闭
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LearningPage;