
from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.sql import func
from database import Base



class StudentProgress(Base):

    __tablename__ = "student_progress"

    id = Column(Integer, primary_key=True, index=True)

    student_name = Column(String(100), nullable=False)

    topic = Column(String(200), nullable=False)

    total_quizzes = Column(Integer, default=0)

    average_score = Column(Float, default=0.0)

    mastery_level = Column(String(50), default="Beginner")


class QuizHistory(Base):

    __tablename__ = "quiz_history"

    id = Column(Integer, primary_key=True, index=True)

    student_name = Column(String(100), nullable=False)

    topic = Column(String(200), nullable=False)

    score = Column(Integer, nullable=False)

    total_questions = Column(Integer, nullable=False)

    percentage = Column(Float, nullable=False)

    misconception = Column(String(100), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
