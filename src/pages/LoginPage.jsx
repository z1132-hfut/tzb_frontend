import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import md5 from 'md5'; // 导入md5库
import { login } from '../utils/api.js';
import '../login.css';

const LoginPage = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 对密码进行MD5哈希处理
      const hashedPassword = md5(password);

      // 传递哈希后的密码给login函数
      const response = await login(username, hashedPassword);
      if (response.success) {
        onLoginSuccess(username);
        navigate('/');
      } else {
        setError(response.msg || '登录失败');
      }
    } catch (err) {
      setError('登录请求失败，请检查网络连接');
      console.error('登录错误:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>用户登录</h2>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">用户名</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">密码</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? '登录中...' : '登录'}
          </button>
        </form>
        <div className="auth-footer">
          没有账号？<span onClick={() => navigate('/signup')}>立即注册</span>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;