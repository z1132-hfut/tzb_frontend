import React from 'react';
import '../css/LearningPage.css';

const ContentArea = ({ content, onQuizClick }) => {
  return (
    <div className="content-area">
      <div
        className="content-body"
        dangerouslySetInnerHTML={{ __html: content.body }}
      />
      <button className="quiz-button" onClick={onQuizClick}>
        答题检验
      </button>
    </div>
  );
};

export default ContentArea;