from database import engine, Base
from models import StudentProgress
from user import User

Base.metadata.create_all(bind=engine)

print("Tables created successfully!")