import React from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types'; // 添加prop-types用于类型检查
import '../App.css';
import { recordHistory } from '../pages/HistoryRecord';

const Header = ({ title,
                    showBackButton,
                    username,
                    onLogout,
                    onBack,
                    onLearningClick,
                    onDiagnoseClick,
                    onTraceClick,
                    onHistoryClick
                }) => {
  const navigate = useNavigate();

  // 包装导航函数以添加历史记录
  const handleDiagnoseClick = (e) => {
    recordHistory('diagnose-view', `查看了学习诊断页面`);
    if (onDiagnoseClick) {
      onDiagnoseClick(e);
    }
  };

  const handleTraceClick = (e) => {
    recordHistory('trace-view', `查看了学习追踪页面`);
    if (onTraceClick) {
      onTraceClick(e);
    }
  };

  return (
    <header className="header">
      <h1 className="header-title">{title}</h1>
        <div className="header-center">
        <nav className="nav-menu">
           <button
            className="nav-button"
            onClick={onBack}
          >
            知识图谱
          </button>
          <button
            className="nav-button"
            onClick={onLearningClick}
          >
            学习平台
          </button>
          <button
            className="nav-button"
            onClick={handleDiagnoseClick}
          >
            学习诊断
          </button>
          <button
            className="nav-button"
            onClick={handleTraceClick}
          >
            学习追踪
          </button>

           <button
            className="nav-button"
            onClick={onHistoryClick}
          >
            历史记录
          </button>
        </nav>
      </div>
      <div className="user-section">
        {username ? (
          <>
            <span className="username">{username}</span>
            <span className="separator">|</span>
            <button className="logout-button" onClick={onLogout}>
              重新登录
            </button>
          </>
        ) : (
          <button className="login-button" onClick={() => navigate('/login')}>
            登录
          </button>
        )}
      </div>
    </header>
  );
};

// 添加prop类型检查
Header.propTypes = {
  title: PropTypes.string.isRequired,
  showBackButton: PropTypes.bool,
  username: PropTypes.string,
  onLogout: PropTypes.func
};

// 设置默认props
Header.defaultProps = {
  showBackButton: false,
  username: null,
  onLogout: () => {}
};

export default Header;