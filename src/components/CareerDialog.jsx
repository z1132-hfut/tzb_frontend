import React, { useState, useEffect } from 'react';
import '../App.css';
import {listCourses} from "../utils/api";

const CareerDialog = ({
  open,
  onClose,
  onSelect,
  careers,
  customCareer,
  setCustomCareer,
  onSubmitCustomCareer
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [courses, setCourses] = useState([]);
  const [activeTab, setActiveTab] = useState('career');
  const [loading, setLoading] = useState(false);
  const [showPlaceholder, setShowPlaceholder] = useState(false);

  const handleCustomCareerClick = () => {
    setSelectedItem(null);
    setSearchTerm('');
    setShowPlaceholder(true);
    document.querySelector('.search-bar input')?.focus();
  };

  const handleSearchInputFocus = () => {
    if (showPlaceholder) {
      setShowPlaceholder(false);
    }
  };

  const handleSearchInputBlur = () => {
    if (searchTerm === '') {
      setShowPlaceholder(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchTerm('');
    setSelectedItem(null);
  };

  useEffect(() => {
    if (open && activeTab === 'course') {
      fetchCourses();
    }
  }, [open, activeTab]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await listCourses();
      if (response.data.success) {
        setCourses(response.data.data);
      }
    } catch (error) {
      console.error('获取课程列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCareers = careers.filter(career =>
    career.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCourses = courses.filter(course =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = () => {
    if (selectedItem) {
      // 用户点击了匹配结果
      onSelect({
        selectedCareer: selectedItem,
        selectId: activeTab === 'career' ? 1 : 2
      });
    } else if (searchTerm.trim()) {
      // 用户输入了自定义内容
      const customItem = {
        id: Date.now().toString(), // 生成临时ID
        name: searchTerm.trim(),
        desc: '自定义内容',
        isCustom: true
      };
      onSelect({
        selectedCareer: customItem,
        selectId: activeTab === 'career' ? 1 : 2
      });
    }
  };

  const handleItemClick = (item) => {
    setSelectedItem(item);
    setSearchTerm(item.name);
  };

  // 判断是否可以提交
  const canSubmit = () => {
    // 有选中的项目
    if (selectedItem) return true;
    // 或者有搜索词且没有匹配结果（表示是自定义输入）
    if (searchTerm.trim() &&
        ((activeTab === 'career' && filteredCareers.length === 0) ||
         (activeTab === 'course' && filteredCourses.length === 0))) {
      return true;
    }
    return false;
  };

  // 判断是否显示自定义职业模块
  const shouldShowCustomCareer = () => {
    if (activeTab !== 'career') return false;

    // 如果搜索框为空，显示自定义职业
    if (searchTerm === '') return true;

    // 如果有搜索词但没有匹配结果，显示自定义职业
    if (searchTerm !== '' && filteredCareers.length === 0) return true;

    return false;
  };

  const renderItemList = () => {
    if (activeTab === 'career') {
      return (
        <div className="career-list-container">
          {/* 自定义职业板块 - 根据条件动态显示 */}
          {shouldShowCustomCareer() && (
            <div
              className="career-item custom-career-item"
              onClick={handleCustomCareerClick}
            >
              <h3 className="item-title">
                <span className="item-icon"></span>
                <span className="custom-career-text">自定义职业</span>
              </h3>
              <p className="item-description">自由创建您自己的职业路径</p>
            </div>
          )}

          {filteredCareers.length > 0 ? (
            <div className="career-list">
              {filteredCareers.map(career => (
                <div
                  key={career.id}
                  className={`career-item ${selectedItem?.id === career.id ? 'selected' : ''}`}
                  onClick={() => handleItemClick(career)}
                >
                  <h3 className="item-title">
                    <span className="item-icon"></span>
                    {career.name}
                  </h3>
                  <p className="item-description">{career.desc || '暂无描述'}</p>
                </div>
              ))}
            </div>
          ) : (
            searchTerm !== '' && ( // 只在有搜索词且无结果时显示"没有找到匹配的职业"
              <div className="no-results">
                <p>没有找到匹配的职业</p>
              </div>
            )
          )}
        </div>
      );
    } else {
      return loading ? (
        <div className="loading-spinner"></div>
      ) : filteredCourses.length > 0 ? (
        <div className="course-list">
          {filteredCourses.map(course => (
            <div
              key={course.id}
              className={`course-item ${selectedItem?.id === course.id ? 'selected' : ''}`}
              onClick={() => handleItemClick(course)}
            >
              <h3 className="item-title">
                <span className="item-icon"></span>
                {course.name}
              </h3>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-results">
          <p>没有找到匹配的课程</p>
        </div>
      );
    }
  };

  if (!open) return null;

  return (
    <div className="career-dialog-overlay">
      <div className="career-dialog">
        <div className="dialog-header">
          <h2>选择学习内容</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="dialog-tabs">
          <button
            className={`tab-button ${activeTab === 'career' ? 'active' : ''}`}
            onClick={() => handleTabChange('career')}
          >
            <span className="tab-icon"></span> 职业
          </button>
          <button
            className={`tab-button ${activeTab === 'course' ? 'active' : ''}`}
            onClick={() => handleTabChange('course')}
          >
            <span className="tab-icon"></span> 课程
          </button>
        </div>

        <div className="search-bar">
          <input
            type="text"
            placeholder={showPlaceholder ? "请输入自定义职业" : `搜索${activeTab === 'career' ? '职业' : '课程'}...`}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSelectedItem(null); // 清空选中项当输入变化时
              setShowPlaceholder(false);
            }}
            onFocus={handleSearchInputFocus}
            onBlur={handleSearchInputBlur}
          />
          <button
            className="search-button"
            onClick={handleSubmit}
            disabled={!canSubmit()}
          >
            确定
          </button>
        </div>

        <div className="list-container">
          {renderItemList()}
        </div>
      </div>
    </div>
  );
};

export default CareerDialog;