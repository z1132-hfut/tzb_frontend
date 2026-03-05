import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import '../App.css';

const HistoryRecord = ({ username: propUsername, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { course_name, knowledge_name } = useParams();

  const state = location.state || {};
  const username = state.username || propUsername;
  const { career, course, l2Node, careerID } = state;

  const [historyData, setHistoryData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [selectedAction, setSelectedAction] = useState('all');
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [loading, setLoading] = useState(false);

  // 安全地从localStorage加载历史记录
  const loadHistory = () => {
    try {
      const historyStr = localStorage.getItem('learningHistory');
      if (!historyStr) return [];

      const parsed = JSON.parse(historyStr);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('解析历史记录出错:', error);
      return [];
    }
  };

  // 保存历史记录到localStorage
  const saveHistory = (data) => {
    localStorage.setItem('learningHistory', JSON.stringify(data));
  };

  useEffect(() => {
    setLoading(true);
    const history = loadHistory();
    setHistoryData(history);
    setFilteredData(history);
    setLoading(false);
  }, []);

  // 筛选函数
  const applyFilters = () => {
    let result = [...historyData];

    // 按操作类型筛选
    if (selectedAction !== 'all') {
      result = result.filter(item => item.actionType === selectedAction);
    }

    // 按搜索文本筛选
    if (searchText) {
      const lowerSearch = searchText.toLowerCase();
      result = result.filter(item =>
        (item.description && item.description.toLowerCase().includes(lowerSearch)) ||
        (item.details && item.details.toLowerCase().includes(lowerSearch))
      );
    }

    setFilteredData(result);
    setSelectAll(false);
    setSelectedItems([]);
  };

  // 重置筛选
  const resetFilters = () => {
    setSearchText('');
    setSelectedAction('all');
    setFilteredData(historyData);
    setSelectAll(false);
    setSelectedItems([]);
  };

  // 格式化日期时间
  const formatDateTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      return isNaN(date.getTime()) ? '无效日期' : date.toLocaleString();
    } catch {
      return '无效日期';
    }
  };

  // 单条记录选择切换
  const toggleSelectItem = (timestamp) => {
    setSelectedItems(prev =>
      prev.includes(timestamp)
        ? prev.filter(item => item !== timestamp)
        : [...prev, timestamp]
    );
  };

  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredData.map(item => item.timestamp));
    }
    setSelectAll(!selectAll);
  };

  // 删除单条记录
  const deleteItem = (timestamp) => {
    const newData = historyData.filter(item => item.timestamp !== timestamp);
    setHistoryData(newData);
    setFilteredData(filteredData.filter(item => item.timestamp !== timestamp));
    saveHistory(newData);
  };

  // 批量删除选中记录
  const deleteSelectedItems = () => {
    if (selectedItems.length === 0) {
      alert('请先选择要删除的记录');
      return;
    }

    if (!window.confirm(`确定要删除选中的 ${selectedItems.length} 条记录吗？`)) {
      return;
    }

    const newData = historyData.filter(item => !selectedItems.includes(item.timestamp));
    setHistoryData(newData);
    setFilteredData(filteredData.filter(item => !selectedItems.includes(item.timestamp)));
    setSelectedItems([]);
    setSelectAll(false);
    saveHistory(newData);
  };

  // 清空所有历史记录
  const clearAllHistory = () => {
    if (!window.confirm('确定要清空所有历史记录吗？此操作不可恢复！')) {
      return;
    }

    setHistoryData([]);
    setFilteredData([]);
    setSelectedItems([]);
    setSelectAll(false);
    saveHistory([]);
  };

  return (
    <div className="history-page">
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
      <div className="history-content">
        <h2>学习历史记录</h2>

        <div className="history-toolbar">
          <div className="filter-controls">
            <input
              type="text"
              placeholder="搜索描述或详情"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="search-input"
            />

            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="action-select"
            >
              <option value="all">全部操作</option>
              <option value="career-select">职业选择</option>
              <option value="course-select">课程选择</option>
              <option value="l2-node-click">详细知识图谱节点点击</option>
              <option value="quiz-answer">测验答题</option>
              <option value="ai-chat">学习助手聊天</option>
              <option value="link-click">学习链接点击</option>
              <option value="diagnose-view">学习诊断页面查看</option>
              <option value="trace-view">学习追踪页面查看</option>
              <option value="report-generate">诊断报告生成</option>
            </select>

            <button onClick={applyFilters} className="filter-button">
              搜索/筛选
            </button>

            <button onClick={resetFilters} className="reset-button">
              重置
            </button>
            <button
              onClick={deleteSelectedItems}
              className="delete-button"
              disabled={selectedItems.length === 0}
            >
              删除选中项 ({selectedItems.length})
            </button>
          </div>

        </div>

        {loading ? (
          <div className="loading">加载中...</div>
        ) : filteredData.length === 0 ? (
          <div className="no-data">暂无历史记录</div>
        ) : (
          <div className="history-table-container">
            <table className="history-table">
              <thead>
                <tr>
                  <th width="50px">
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>操作类型</th>
                  <th>描述</th>
                  <th>详情</th>
                  <th>日期时间</th>
                  <th width="100px">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item) => {
                  const typeMap = {
                    'career-select': '职业选择',
                    'course-select': '课程选择',
                    'l1-node-click': '核心知识图谱节点点击',
                    'l2-node-click': '详细知识图谱节点点击',
                    'quiz-answer': '测验答题',
                    'ai-chat': '学习助手聊天',
                    'link-click': '学习链接点击',
                    'diagnose-view': '学习诊断页面查看',
                    'trace-view': '学习追踪页面查看',
                    'report-generate': '诊断报告生成'
                  };

                  return (
                    <tr key={item.timestamp || Math.random()}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedItems.includes(item.timestamp)}
                          onChange={() => toggleSelectItem(item.timestamp)}
                        />
                      </td>
                      <td>{typeMap[item.actionType] || item.actionType}</td>
                      <td>{item.description || '--'}</td>
                      <td>{item.details || '--'}</td>
                      <td>{formatDateTime(item.timestamp)}</td>
                      <td>
                        <button
                          className="delete-item-button"
                          onClick={() => deleteItem(item.timestamp)}
                        >
                          删除
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// 安全地记录历史
export const recordHistory = (actionType, description, details = '') => {
  try {
    const historyItem = {
      actionType,
      description,
      details,
      timestamp: new Date().toISOString()
    };

    const historyStr = localStorage.getItem('learningHistory');
    const history = historyStr ? JSON.parse(historyStr) : [];

    if (!Array.isArray(history)) {
      console.error('历史记录格式错误，重置为空数组');
      localStorage.setItem('learningHistory', JSON.stringify([historyItem]));
      return;
    }

    history.unshift(historyItem);

    // 只保留最近的500条记录
    if (history.length > 500) {
      history.length = 500;
    }

    localStorage.setItem('learningHistory', JSON.stringify(history));
  } catch (error) {
    console.error('记录历史出错:', error);
  }
};

export default HistoryRecord;