import React from 'react';
import '../App.css';

const LearningSidebar = ({ contents, onContentClick, onClose }) => {
  return (
    <div className="learning-sidebar">
      <button className="close-sidebar" onClick={onClose}>×</button>
      <h3>学习目录</h3>
      <ul>
        {contents.map(content => (
          <li
            key={content.id}
            className={content.active ? 'active' : ''}
            onClick={() => onContentClick(content.id)}
          >
            {content.title}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default LearningSidebar;
