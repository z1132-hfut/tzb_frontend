import React, { useState, useEffect, useRef } from 'react';
import Header from '../components/Header';
import NetworkGraph from '../components/NetworkGraph';
import CareerDialog from '../components/CareerDialog';
import { Fullscreen, FullscreenExit } from '@mui/icons-material';
import '../App.css';
import { useNavigate, useLocation } from 'react-router-dom';
import { recordHistory } from './HistoryRecord';
import {
  getGraphL1,
  getGraphL2,
  createGraphL1,
  createGraphL2,
  listExists
} from '../utils/api';

const HomePage = ({ username, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const { career, course, l2Node, careerID } = state;

  const [selectId, setSelectId] = useState(null);
  const [selectedCareer, setSelectedCareer] = useState(null);
  const [showCareerDialog, setShowCareerDialog] = useState(false);
  const [level1Data, setLevel1Data] = useState(null);
  const [level2Data, setLevel2Data] = useState(null);
  const [careers, setCareers] = useState([]);
  const [customCareer, setCustomCareer] = useState('');
  const [loading, setLoading] = useState(false);
  const [fullscreenGraph, setFullscreenGraph] = useState(null);
  const [creatingGraph, setCreatingGraph] = useState(false);
  const level1ContainerRef = useRef(null);
  const level2ContainerRef = useRef(null);
  const [currentCourse, setCurrentCourse] = useState(course || null);

  // 使用 ref 来跟踪是否已经初始化
  const initializedRef = useRef(false);

  // 统一的图谱加载函数
  const loadGraphs = async (careerInfo, courseInfo) => {
    try {
      setLoading(true);

      // 加载 L1 图谱
      if (careerInfo && careerInfo.id) {
        const response = await getGraphL1(careerInfo.id);
        if (response.data.success) {
          setLevel1Data(parseGraphData(response.data.graph, response.data.progress));
          setLevel2Data(null); // 清空 L2 图谱
        } else {
          // 如果没有现有图谱，创建新的
          await createAndSetL1Graph(careerInfo.name);
        }
      }

      // 加载 L2 图谱
      if (courseInfo) {
        const response = await getGraphL2(courseInfo);
        if (response.data.success) {
          setLevel2Data({
            ...parseGraphData(response.data.graph, response.data.progress),
            title: courseInfo
          });
        }
      }
    } catch (error) {
      console.error('获取知识图谱失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 创建 L1 图谱的函数
  const createAndSetL1Graph = async (careerName) => {
    try {
      setCreatingGraph(true);
      const response_create = await createGraphL1(careerName);
      if (response_create.data.success) {
        const graphData_create = parseGraphData(response_create.data.graph, response_create.data.progress);
        setLevel1Data(graphData_create);
        setLevel2Data(null);
      }
    } catch (error) {
      console.error('生成一级图谱失败:', error);
    } finally {
      setCreatingGraph(false);
    }
  };

  // 简化的初始化 useEffect
  useEffect(() => {
    const controller = new AbortController();

    const initializeData = async () => {
      // 防止重复初始化
      if (initializedRef.current) return;
      initializedRef.current = true;

      try {
        // 获取职业列表
        const careersResponse = await listExists();
        if (careersResponse.data.success) {
          setCareers(careersResponse.data.data);

          // 如果有路由状态，设置选中的职业
          if (career && careersResponse.data.data) {
            const matchedCareer = careersResponse.data.data.find(c => c.name === career);
            if (matchedCareer) {
              setSelectedCareer(matchedCareer);
              // 加载图谱
              await loadGraphs(matchedCareer, course);
              return;
            }
          }
        }

        // 如果没有路由状态但有课程信息，只加载课程
        if (course) {
          await loadGraphs(null, course);
        }
      } catch (error) {
        console.error('初始化数据失败:', error);
      }
    };

    initializeData();

    return () => {
      controller.abort();
    };
  }, [career, course, careerID]);

  // handleCareerSelect 函数，避免重复逻辑
  const handleCareerSelect = async ({ selectedCareer, selectId }) => {
    setSelectId(selectId);
    setLevel1Data(null);
    setLevel2Data(null);
    setCurrentCourse(null);
    setSelectedCareer(selectedCareer);
    setShowCareerDialog(false);

    if (!selectedCareer.id) return;

    try {
      setLoading(true);
      if (selectId === 1) {
        recordHistory('career-select', `选择了职业: ${selectedCareer.name}`);

        // 使用统一的加载函数
        await loadGraphs(selectedCareer, null);
      }
    } catch (error) {
      console.error('获取图谱失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // handleLevel1NodeClick 函数
  const handleLevel1NodeClick = async (node) => {
    try {
      setCurrentCourse(node.id);
      console.log('Selected course:', node.id);
      setLoading(true);

      const response = await getGraphL2(node.id);
      recordHistory('course-select', `选择了课程: ${node.id}`);
      if (response.data.success) {
        const graphData = parseGraphData(response.data.graph, response.data.progress);
        if (graphData.nodes.length === 0) {
          alert('该节点暂无详细知识图谱数据');
          return;
        }
        setLevel2Data({
          ...graphData,
          title: node.id
        });
      } else {
        // 创建 L2 图谱
        try {
          setCreatingGraph(true);
          const response_create = await createGraphL2(node.id, selectedCareer?.name);
          if (response_create.data.success) {
            const graphData_create = parseGraphData(response_create.data.graph, response_create.data.progress);
            setLevel2Data({
              ...graphData_create,
              title: node.id
            });
          }
        } catch (error) {
          console.error('生成二级图谱失败:', error);
        } finally {
          setCreatingGraph(false);
        }
      }
    } catch (error) {
      console.error('获取二级图谱失败:', error);
      alert('获取详细知识图谱时发生错误');
    } finally {
      setLoading(false);
    }
  };

  // 切换全屏
  const toggleFullscreen = (graphType) => {
    if (!document.fullscreenEnabled) {
      alert("您的浏览器不支持全屏功能");
      return;
    }

    const container = graphType === 'level1' ? level1ContainerRef.current : level2ContainerRef.current;

    if (fullscreenGraph === graphType) {
      // 退出全屏
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
      setFullscreenGraph(null);
    } else {
      // 进入全屏
      if (container.requestFullscreen) {
        container.requestFullscreen();
      } else if (container.webkitRequestFullscreen) {
        container.webkitRequestFullscreen();
      } else if (container.msRequestFullscreen) {
        container.msRequestFullscreen();
      }
      setFullscreenGraph(graphType);
    }
    // 强制重置尺寸
    setTimeout(() => {
      const svg = container.querySelector('svg');
      if (svg) {
        svg.style.height = '100vh';
        svg.style.minHeight = '100vh';
      }
    }, 100);
  };

  const handleSubmitCustomCareer = () => {
    if (customCareer.trim()) {
      handleCareerSelect({ name: customCareer.trim() });
      setShowCareerDialog(false);
    }
  };

  const handleLevel2NodeClick = (node) => {
    // 记录L2节点点击
    recordHistory('l2-node-click', `点击了详细知识图谱节点: ${node.id}`);

    if (!currentCourse) {
      console.error('No course selected!');
      alert('请先选择课程');
      return;
    }

    console.log(`Navigating to: /learn/${currentCourse}/${node.id}`);
    navigate(`/learn/${encodeURIComponent(currentCourse)}/${encodeURIComponent(node.id)}`,{
      state: {
        username,
        career: selectedCareer?.name,
        course: currentCourse,
        careerID: selectedCareer?.id,
        l2Node: node.id
      }
    });
  };

  const parseGraphData = (graphStr, progress) => {
    const nodes = new Set();
    const links = [];

    if (!graphStr || typeof graphStr !== 'string') {
      return { nodes: [], links: [] };
    }

    const linkArray = graphStr.split(';');
    linkArray.forEach((link) => {
      const trimmedLink = link.trim();
      if (!trimmedLink) return;

      const [source, target] = trimmedLink.split('->').map(item => item.trim());
      if (!source || !target) return;

      nodes.add(source);
      nodes.add(target);
      links.push({ source, target, value: 1 });
    });

    const resultNodes = Array.from(nodes).map(id => ({
      id,
      name: id,
      mastery: progress?.[id] || 0,
      group: 1
    }));

    return { nodes: resultNodes, links };
  };

  const handleResetSuccess = async ({ level, nodeId }) => {
    try {
      setLoading(true);

      // 强制清除缓存，确保获取最新数据
      const timestamp = Date.now();

      if (level === 1) {
        // 强制重新加载L1图谱
        await loadGraphs(selectedCareer, null);
      } else if (level === 2 && currentCourse) {
        // 强制重新加载L2图谱
        await loadGraphs(null, currentCourse);

        // 额外确保UI刷新
        setLevel2Data(prev => ({ ...prev, _version: timestamp }));
      }
    } catch (error) {
      console.error('重新加载图谱失败:', error);
      alert(`刷新失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getNavigationState = () => {
    if (selectId === 2) {
      // 选择的是课程
      return {
        username,
        career: null,
        careerID: null,
        course: selectedCareer.name,
        l2Node: "null"
      };
    } else {
      // 选择的是职业或默认情况
      return {
        username,
        career: selectedCareer?.name,
        careerID: selectedCareer?.id,
        course: currentCourse,
        l2Node: "null"
      };
    }
  };

  // 监听全屏变化
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenGraph(null);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('msfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('msfullscreenchange', handleFullscreenChange);
    };
  }, []);

  return (
    <div className="home-page">
      <Header
        title="学途智导"
        showBackButton={false}
        username={username}
        onLogout={onLogout}
        onBack={() => navigate('/', {
          state: getNavigationState()
        })}
        onLearningClick={() => {
          navigate(`/learn/${currentCourse || 'null'}/${level2Data?.title || 'null'}`, {
            state: getNavigationState()
          });
        }}
        onDiagnoseClick={() => navigate('/diagnose', {
          state: getNavigationState()
        })}
        onTraceClick={() => navigate('/trace', {
          state: getNavigationState()
        })}
        onHistoryClick={() => navigate('/record', {
          state: getNavigationState()
        })}
      />

      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
        </div>
      )}

      {/* 新增：图谱生成等待动画 */}
      {creatingGraph && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <div className="loading-text">请等待</div>
        </div>
      )}

      <div className="career-section">
        <h2 className="career-title" onClick={() => setShowCareerDialog(true)}>
          {selectedCareer ? selectedCareer.name : '请选择职业或课程'}
        </h2>
      </div>

      <div className="network-graphs-container">
        <div
          className={`graph-column ${fullscreenGraph === 'level1' ? 'fullscreen-active' : ''}`}
          ref={level1ContainerRef}
        >
          <button
            className="fullscreen-button"
            onClick={() => toggleFullscreen('level1')}
            title={fullscreenGraph === 'level1' ? "退出全屏" : "全屏显示"}
          >
            {fullscreenGraph === 'level1' ? <FullscreenExit /> : <Fullscreen />}
          </button>
          <NetworkGraph
            data={level1Data}
            level={1}
            l1GName={selectedCareer?.name}
            onNodeClick={handleLevel1NodeClick}
            title="核心知识网络"
            emptyMessage={selectedCareer ? "请点击左侧节点查看详情" : "请先选择职业"}
            onResetSuccess={handleResetSuccess}
          />
        </div>
        <div
          className={`graph-column ${fullscreenGraph === 'level2' ? 'fullscreen-active' : ''}`}
          ref={level2ContainerRef}
        >
          <button
            className="fullscreen-button"
            onClick={() => toggleFullscreen('level2')}
            title={fullscreenGraph === 'level2' ? "退出全屏" : "全屏显示"}
          >
            {fullscreenGraph === 'level2' ? <FullscreenExit /> : <Fullscreen />}
          </button>
          <NetworkGraph
            key={level2Data ? level2Data.title : 'empty'}
            data={level2Data}
            level={2}
            l2GName={currentCourse}
            onNodeClick={handleLevel2NodeClick}
            title={level2Data?.title || "详细知识网络"}
            emptyMessage="请点击核心知识网络中的节点"
            onResetSuccess={handleResetSuccess}
          />
        </div>
      </div>

      <CareerDialog
        open={showCareerDialog}
        onClose={() => setShowCareerDialog(false)}
        onSelect={handleCareerSelect}
        careers={careers}
        customCareer={customCareer}
        setCustomCareer={setCustomCareer}
        onSubmitCustomCareer={handleSubmitCustomCareer}
      />
    </div>
  );
};

export default HomePage;