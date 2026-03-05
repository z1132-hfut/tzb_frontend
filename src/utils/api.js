import axios from 'axios';
import md5 from 'md5';

axios.defaults.withCredentials = true; // 确保发送Cookie
axios.defaults.withCredentials = true; // 设置axios默认配置

const validateUsername = (username) => {
  return /^[a-zA-Z][a-zA-Z0-9_]*$/.test(username);
};

export const login = async (username, password) => {
  try {
    const response = await axios.post('/login', {
      username: username,
      password: md5(password)
    });
    return response.data;
  } catch (error) {
    console.error('登录失败:', error);
    return { success: false, msg: '登录失败' };
  }
};

export const signup = async (username, password, email) => {
  if (!validateUsername(username)) {
    return { success: false, msg: '用户名只能包含字母、数字和下划线，且必须以字母开头' };
  }

  try {
    const response = await axios.post('/signup', {
      username: username,
      password: md5(password),
      email: email
    });
    return response.data;
  } catch (error) {
    console.error('注册失败:', error);
    return { success: false, msg: error.response?.data?.msg || '注册失败' };
  }
};

// 新增获取资源API
export const getResources = async (course_name, knowledge_name) => {
  try {
    const response = await axios.get('/get_resources', {
      params: { course_name, knowledge_name }
    });
    return response;
  } catch (error) {
    console.error('获取资源失败:', error);
    return { success: false, msg: '获取资源失败' };
  }
};

// 新增提交答案API
export const submitAnswer = async (course_name, knowledge_name, answer) => {
  try {
    const response = await axios.post('/submit_q', {
      course_name,
      knowledge_name,
      answer
    });
    return response.data;
  } catch (error) {
    console.error('提交答案失败:', error);
    return { success: false, msg: '提交答案失败' };
  }
};

// 新增创建一级知识图谱API
export const createGraphL1 = async (keyword) => {
  try {
    const response = await axios.get('/create_graph_l1', {
      params: { keyword }
    });
    return response;
  } catch (error) {
    console.error('创建一级图谱失败:', error);
    return { success: false, msg: '创建一级图谱失败'};
  }
};

// 新增创建二级知识图谱API
export const createGraphL2 = async (keyword, parentId) => {
  try {
    const response = await axios.get('/create_graph_l2', {
      params: { keyword, parent_id: parentId }
    });
    return response;
  } catch (error) {
    console.error('创建二级图谱失败:', error);
    return { success: false, msg: '创建二级图谱失败' };
  }
};

// 新增AI对话API
export const streamChat = async (level, course_name, knowledge_name, messages) => {
  const promptEncoded = btoa(JSON.stringify(messages.flatMap(msg => [msg.role, msg.content])));
  return fetch(`/stream_chat?level=${level}&course_name=${encodeURIComponent(course_name)}&knowledge_name=${encodeURIComponent(knowledge_name)}&prompt_encoded=${encodeURIComponent(promptEncoded)}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      'Accept': 'text/event-stream'
    }
  });
};

// 新增获取一级知识图谱API
export const getGraphL1 = async (id) => {
  try {
    return await axios.get('/get_graph_l1', {
      params: {id},
    });
  } catch (error) {
    console.error('获取一级图谱失败:', error);
    return { success: false, msg: '获取一级图谱失败' };
  }
};

// 新增获取二级知识图谱API
export const getGraphL2 = async (id) => {
  try {
    return await axios.get('/get_graph_l2', {
      params: {id},
    });
  } catch (error) {
    console.error('获取二级图谱失败:', error);
    return { success: false, msg: '获取二级图谱失败' };
  }
};

// 新增获取职业列表API
export const listExists = async () => {
  try {
    return await axios.get('/list_exists');
  } catch (error) {
    console.error('获取职业列表失败:', error);
    return { success: false, msg: '获取职业列表失败' };
  }
};

// 新增重置进度API
export const resetProgress = async (level, nodeId) => {
  try {
    const response = await axios.post('/reset_progress', {
      level,
      node_id: nodeId
    });
    return response;
  } catch (error) {
    console.error('重置进度失败:', error);
    return { success: false, msg: '重置进度失败' };
  }
};

// 新增获取用户进度API
export const getUserProgress = async () => {
  try {
    const response = await axios.get('/get_user_progress');
    return response;
  } catch (error) {
    console.error('获取用户进度失败:', error);
    return { success: false, msg: '获取用户进度失败' };
  }
};

// 新增学习轨迹分析API
export const trackAgent = async (course) => {
  try {
    return await axios.get('/track_agent', {
      params: {course}
    });
  } catch (error) {
    console.error('获取学习轨迹分析失败:', error);
    return { success: false, msg: '获取学习轨迹分析失败' };
  }
};

// 新增获取课程列表API
export const listCourses = async () => {
  try {
    return await axios.get('/list_courses');
  } catch (error) {
    console.error('获取课程列表失败:', error);
    return { success: false, msg: '获取课程列表失败' };
  }
};
