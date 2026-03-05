import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LearningPage from './pages/LearningPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import IntelligentDiagnose from './pages/IntelligentDiagnose';
import IntelligentTrace from './pages/IntelligentTrace';
import axios from 'axios';
import './App.css';
import HistoryRecord from "./pages/HistoryRecord";

function App() {
  const [username, setUsername] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // 检查用户登录状态
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await axios.get('/list_exists', {
          withCredentials: true
        });
        if (response.data.success) {
          const savedUsername = localStorage.getItem('username');
          if (savedUsername) {
            setUsername(savedUsername);
          }
        }
      } catch (error) {
        console.log('未登录或会话过期');
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuth();
  }, []);

  const handleLoginSuccess = (username) => {
    setUsername(username);
    localStorage.setItem('username', username);
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('username');
      setUsername(null);
      document.cookie = 'session_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    } catch (error) {
      console.error('退出登录失败:', error);
    }
  };

  if (isCheckingAuth) {
    return <div className="loading-screen">检查登录状态...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            username ? (
              <HomePage
                username={username}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/learn/:course_name/:knowledge_name"
          element={
            username ? (
              <LearningPage
              username={username}
                onLogout={handleLogout}/>
            ) : (
              <Navigate to="/login" state={{ from: '/learn' }} />
            )
          }
        />
        <Route
          path="/diagnose"
          element={
            username ? (
              <IntelligentDiagnose
              username={username}
                onLogout={handleLogout}/>
            ) : (
              <Navigate to="/login" state={{ from: '/diagnose' }} />
            )
          }
        />
        <Route
          path="/trace"
          element={
            username ? (
              <IntelligentTrace
              username={username}
                onLogout={handleLogout}/>
            ) : (
              <Navigate to="/login" state={{ from: '/trace' }} />
            )
          }
        />
        <Route
          path="/record"
          element={
            username ? (
              <HistoryRecord
              username={username}
                onLogout={handleLogout}/>
            ) : (
              <Navigate to="/login" state={{ from: '/trace' }} />
            )
          }
        />
        <Route
          path="/login"
          element={
            username ? (
              <Navigate to="/" />
            ) : (
              <LoginPage onLoginSuccess={handleLoginSuccess} />
            )
          }
        />
        <Route
          path="/signup"
          element={
            username ? (
              <Navigate to="/" />
            ) : (
              <SignupPage onLoginSuccess={handleLoginSuccess} />
            )
          }
        />

      </Routes>
    </Router>
  );
}

export default App;