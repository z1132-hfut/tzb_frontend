import React, { useState, useEffect, useRef } from 'react';
import Header from '../components/Header';
import NetworkGraph from '../components/NetworkGraph';
import { Fullscreen, FullscreenExit } from '@mui/icons-material';
import '../App.css';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import ReactMarkdown from "react-markdown";
import { recordHistory } from './HistoryRecord';
import {getGraphL1, getGraphL2, trackAgent} from "../utils/api";

const IntelligentDiagnose = ({ username: propUsername, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { course_name, knowledge_name } = useParams();
  const state = location.state || {};
  const username = location.state?.username || propUsername;
  const { career, course, l2Node, careerID } = state;

  const [progress, setProgress] = useState(0);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    summary: false,
    analysys: false
  });
  const [coreKnowledgeData, setCoreKnowledgeData] = useState(null);
  const [detailKnowledgeData, setDetailKnowledgeData] = useState(null);
  const [fullscreenGraph, setFullscreenGraph] = useState(null);
  const coreContainerRef = useRef(null);
  const detailContainerRef = useRef(null);

  // 使用 ref 来跟踪是否已经初始化
  const initializedRef = useRef(false);

  // 计算进度
  const calculateProgress = (progressData) => {
    if (!progressData) return 0;

    const nodes = Object.keys(progressData);
    if (nodes.length === 0) return 0;

    const totalMastery = nodes.reduce((sum, node) => sum + (progressData[node] || 0), 0);
    const averageMastery = (totalMastery / nodes.length) * 100;

    return Math.round(averageMastery * 10) / 10; // 保留一位小数
  };

  // 统一的图谱加载函数
  const loadKnowledgeGraphs = async (careerInfo, courseInfo) => {
    try {
      setLoading(true);

      // 加载核心知识图谱 (L1)
      if (careerInfo && careerInfo.id) {
        const coreResponse = await getGraphL1(careerInfo.id);
        if (coreResponse.data.success) {
          setCoreKnowledgeData(parseGraphData(coreResponse.data.graph, coreResponse.data.progress));
        }
      }

      // 加载详细知识图谱 (L2)
      if (courseInfo) {
        const detailResponse = await getGraphL2(courseInfo);
        if (detailResponse.data.success) {
          const progressData = detailResponse.data.progress;
          const graphData = {
            ...parseGraphData(detailResponse.data.graph, progressData),
            title: courseInfo
          };
          setDetailKnowledgeData(graphData);
          // 计算并设置进度
          setProgress(calculateProgress(progressData));
        }
      }
    } catch (error) {
      console.error('获取知识图谱失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 简化的初始化 useEffect
  useEffect(() => {
    const controller = new AbortController();

    const initializeData = async () => {
      // 防止重复初始化
      if (initializedRef.current || !location.state) return;
      initializedRef.current = true;

      try {
        await loadKnowledgeGraphs({ id: careerID }, course);
      } catch (error) {
        console.error('初始化知识图谱失败:', error);
      }
    };

    initializeData();

    return () => {
      controller.abort();
    };
  }, [careerID, course, location.state]); // 依赖项简化

  // 切换全屏
  const toggleFullscreen = (graphType) => {
    if (!document.fullscreenEnabled) {
      alert("您的浏览器不支持全屏功能");
      return;
    }

    const container = graphType === 'core' ? coreContainerRef.current : detailContainerRef.current;

    if (fullscreenGraph === graphType) {
      if (document.exitFullscreen) document.exitFullscreen();
      setFullscreenGraph(null);
    } else {
      if (container.requestFullscreen) container.requestFullscreen();
      setFullscreenGraph(graphType);
    }

    setTimeout(() => {
      const svg = container.querySelector('svg');
      if (svg) {
        svg.style.height = '100vh';
        svg.style.minHeight = '100vh';
      }
    }, 100);
  };

  // 监听全屏变化
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenGraph(null);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const parseGraphData = (graphStr, progress) => {
    const nodes = new Set();
    const links = [];

    if (!graphStr || typeof graphStr !== 'string') {
      return { nodes: [], links: [] };
    }

    const linkArray = graphStr.split(';');
    linkArray.forEach((link) => {
      const [source, target] = link.trim().split('->').map(item => item.trim());
      if (source && target) {
        nodes.add(source);
        nodes.add(target);
        links.push({ source, target, value: 1 });
      }
    });

    return {
      nodes: Array.from(nodes).map(id => ({
        id,
        name: id,
        mastery: progress?.[id] || 0,
        group: 1
      })),
      links
    };
  };

  const handleNodeClick = (node) => {
    // 不需要节点点击后的逻辑
  };

  const generateDiagnosisReport = async () => {
    if (!course) {
      alert('请先选择课程');
      return;
    }

    try {
      setGeneratingReport(true);
      const response = await trackAgent(course);

      if (response.data.success) {
        setReportData(response.data.data);

        // 记录报告生成
        recordHistory('report-generate', `生成了课程 ${course} 的学习诊断报告`);

      } else {
        throw new Error(response.data.message || '生成报告失败');
      }
    } catch (error) {
      console.error('生成诊断报告失败:', error);
      alert(`生成报告失败: ${error.message}`);
    } finally {
      setGeneratingReport(false);
    }
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  return (
    <div className="diagnose-page">
      <Header
        title="学途智导"
        showBackButton={false}
        username={username}
        onLogout={onLogout}
        onBack={() => navigate('/', { state: { username, career, careerID, course, l2Node } })}
        onLearningClick={() => navigate(
          `/learn/${course_name || 'null'}/${knowledge_name || 'null'}`,
          { state: { username, career, careerID, course, l2Node } }
        )}
        onDiagnoseClick={() => navigate('/diagnose', { state: { username, career, careerID, course, l2Node } })}
        onTraceClick={() => navigate('/trace', { state: { username, career, careerID, course, l2Node } })}
        onHistoryClick={() => navigate('/record', { state: { username, career, careerID, course, l2Node } })}
      />

      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
        </div>
      )}

      <div className="diagnose-content">
        {/* 1. 学习进度概览 */}
        <div className="progress-section">
          <h2>学习进度概览</h2>
          <div className="progress-container">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>
            <span className="progress-text">{progress}%</span>
          </div>
          <p className="progress-description">
            当前课程整体掌握程度：{progress}%（基于所有知识点的平均熟练度）
          </p>
        </div>

        {/* 2. 知识网络图 */}
        <div className="knowledge-graphs-section">
          <h2>知识掌握情况</h2>
          <div className="knowledge-graphs-container">
            <div
              className={`graph-column ${fullscreenGraph === 'core' ? 'fullscreen-active' : ''}`}
              ref={coreContainerRef}
            >
              <button
                className="fullscreen-button"
                onClick={() => toggleFullscreen('core')}
                title={fullscreenGraph === 'core' ? "退出全屏" : "全屏显示"}
              >
                {fullscreenGraph === 'core' ? <FullscreenExit /> : <Fullscreen />}
              </button>
              <NetworkGraph
                data={coreKnowledgeData}
                title="核心知识网络"
                onNodeClick={handleNodeClick}
                emptyMessage={career ? "暂无核心知识图谱数据" : "请先选择职业"}
              />
            </div>
            <div
              className={`graph-column ${fullscreenGraph === 'detail' ? 'fullscreen-active' : ''}`}
              ref={detailContainerRef}
            >
              <button
                className="fullscreen-button"
                onClick={() => toggleFullscreen('detail')}
                title={fullscreenGraph === 'detail' ? "退出全屏" : "全屏显示"}
              >
                {fullscreenGraph === 'detail' ? <FullscreenExit /> : <Fullscreen />}
              </button>
              <NetworkGraph
                data={detailKnowledgeData}
                title={detailKnowledgeData?.title || "详细知识网络"}
                onNodeClick={handleNodeClick}
                emptyMessage={course ? "暂无详细知识图谱数据" : "请先选择课程"}
              />
            </div>
          </div>
        </div>

        {/* 3. 诊断报告生成区域 */}
        <div className="diagnosis-report-section">
          <h2>学习诊断报告</h2>

          {!reportData ? (
            <div className="generate-report-container">
              <p>点击下方按钮生成您的专属学习诊断报告</p>
              <button
                className="generate-report-button"
                onClick={generateDiagnosisReport}
                disabled={generatingReport}
              >
                {generatingReport ? (
                  <>
                    <span className="spinner"></span>
                    正在生成报告...
                  </>
                ) : '开始生成您的专属学习诊断报告'}
              </button>
            </div>
          ) : (
            <div className="report-content">
              {/* 总结部分 - 可折叠 */}
              <div className={`report-section ${expandedSections.summary ? 'expanded' : ''}`}>
                <div className="section-header" onClick={() => toggleSection('summary')}>
                  <h3>学习总结</h3>
                  <span className="toggle-icon">
                    {expandedSections.summary ? '▼' : '▶'}
                  </span>
                </div>
                {expandedSections.summary && (
                  <div className="section-content">
                    <ReactMarkdown>{reportData.summary}</ReactMarkdown>
                  </div>
                )}
              </div>

              {/* 分析部分 - 可折叠 */}
              <div className={`report-section ${expandedSections.analysys ? 'expanded' : ''}`}>
                <div className="section-header" onClick={() => toggleSection('analysys')}>
                  <h3>详细分析</h3>
                  <span className="toggle-icon">
                    {expandedSections.analysys ? '▼' : '▶'}
                  </span>
                </div>
                {expandedSections.analysys && (
                  <div className="section-content">
                    <ReactMarkdown>{reportData.analysys}</ReactMarkdown>
                  </div>
                )}
              </div>

              {/* 最终建议部分 - 默认展开 */}
              <div className="report-section expanded">
                <div className="section-header">
                  <h3>学习建议</h3>
                </div>
                <div className="section-content">
                  <ReactMarkdown>{reportData.final}</ReactMarkdown>
                </div>
              </div>

              <button
                className="regenerate-button"
                onClick={generateDiagnosisReport}
                disabled={generatingReport}
              >
                {generatingReport ? '重新生成中...' : '重新生成报告'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IntelligentDiagnose;