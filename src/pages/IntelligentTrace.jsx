import React, { useState } from 'react';
import {useNavigate, useParams, useLocation} from 'react-router-dom';
import Header from '../components/Header';
import '../App.css';

const IntelligentTrace = ({ username: propUsername, onLogout }) => {
  const location = useLocation(); // 获取location对象
  const { course_name, knowledge_name } = useParams();

  const state = location.state || {};
  const username = location.state?.username || propUsername;
  const { career, course, l2Node ,careerID} = state;
  console.log(career, course,  l2Node, careerID);

  const navigate = useNavigate();
  // 模拟数据 - 实际应从后端获取
  const [coursePreferences, setCoursePreferences] = useState({
    preferredCategories: ['前端开发', 'JavaScript框架', 'UI/UX设计'],
    timeSpent: {
      '前端基础': 15,
      'React高级': 28,
      'Node.js': 12,
      '设计模式': 8
    },
    completionRate: 78
  });

  const [studyHabits, setStudyHabits] = useState({
    preferredTime: '晚上(19:00-22:00)',
    studyDuration: '1.5-2小时/次',
    frequency: '5天/周',
    preferredFormat: '视频课程(65%) + 实践项目(35%)'
  });

  const [learningType, setLearningType] = useState({
    type: '视觉型学习者',
    characteristics: [
      '偏好图表和可视化内容',
      '通过观看演示学习效果最佳',
      '对颜色和布局敏感',
      '记忆图像比文字更容易'
    ],
    suggestions: [
      '多使用思维导图整理知识',
      '选择带有丰富图示的教程',
      '尝试将概念可视化',
      '观看视频教程时做视觉笔记'
    ]
  });

  return (
    <div className="trace-page">
      <Header
        title="学途智导"
        showBackButton={false}
        username={username}
        onLogout={onLogout}

        onBack={() => navigate('/', {
          state: {
            username,
            career,
            careerID,
            course,
            l2Node
          }
        })}
        onLearningClick={() => {
          if (!course_name || !knowledge_name) {
            navigate('/learn/null/null', {
          state: {
            username,
            career,
            careerID,
            course,
            l2Node
          }
        }); // 跳转到知识网络选择页面
          } else {
            navigate(`/learn/${course_name}/${knowledge_name}`, {
          state: {
            username,
            career,
            careerID,
            course,
            l2Node
          }
        });
          }
        }}
        onDiagnoseClick={() => navigate('/diagnose', {
          state: {
            username,
            career,
            careerID,
            course,
            l2Node
          }
        })}
        onTraceClick={() => navigate('/trace', {
          state: {
            username,
            career,
            careerID,
            course,
            l2Node
          }
        })}
        onHistoryClick={() => navigate('/record', { state: { username, career, careerID, course, l2Node } })}

        // username="访客用户"
      />

      <div className="trace-content">
        {/* 1. 课程内容偏好 */}
        <div className="preference-card">
          <h2>您的课程内容偏好</h2>
          <div className="preference-section">
            <div className="preference-item">
              <h3>最常学习的分类</h3>
              <ul className="preference-list">
                {coursePreferences.preferredCategories.map((category, index) => (
                  <li key={index}>{category}</li>
                ))}
              </ul>
            </div>

            <div className="preference-item">
              <h3>各科目学习时间分布</h3>
              <div className="time-distribution">
                {Object.entries(coursePreferences.timeSpent).map(([course, hours]) => (
                  <div key={course} className="time-item">
                    <span className="course-name">{course}</span>
                    <div className="time-bar-container">
                      <div
                        className="time-bar"
                        style={{ width: `${(hours / 30) * 100}%` }}
                      ></div>
                    </div>
                    <span className="hours">{hours}小时</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="preference-item">
  <h3>课程完成率</h3>
  <div className="completion-rate">
    <div className="completion-circle">
      <div
        className="completion-fill"
        style={{
          '--target-rotation': `${(coursePreferences.completionRate / 100) * 180}deg`
        }}
      ></div>
      <span className="rate-text">{coursePreferences.completionRate}%</span>
    </div>
    <p>高于72%的用户</p>
  </div>
</div>
          </div>
        </div>

        {/* 2. 学习习惯偏好 */}
        <div className="habits-card">
          <h2>您的学习习惯</h2>
          <div className="habits-grid">
            <div className="habit-item">
              <div className="habit-icon">🕒</div>
              <h3>偏好学习时段</h3>
              <p>{studyHabits.preferredTime}</p>
            </div>

            <div className="habit-item">
              <div className="habit-icon">⏱️</div>
              <h3>单次学习时长</h3>
              <p>{studyHabits.studyDuration}</p>
            </div>

            <div className="habit-item">
              <div className="habit-icon">📅</div>
              <h3>每周学习频率</h3>
              <p>{studyHabits.frequency}</p>
            </div>

            <div className="habit-item">
              <div className="habit-icon">🎬</div>
              <h3>偏好学习形式</h3>
              <p>{studyHabits.preferredFormat}</p>
            </div>
          </div>
        </div>

        {/* 3. 学习类型分析 */}
        <div className="analysis-card">
          <h2>您的学习类型分析</h2>
          <div className="analysis-content">
            <div className="type-display">
              <h3 className="type-title">{learningType.type}</h3>
              <div className="type-characteristics">
                <h4>特征：</h4>
                <ul>
                  {learningType.characteristics.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="type-suggestions">
              <h4>个性化建议：</h4>
              <ul>
                {learningType.suggestions.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntelligentTrace;