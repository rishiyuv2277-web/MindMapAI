from database import engine
from sqlalchemy import text

try:
    with engine.connect() as connection:
        result = connection.execute(text("SELECT DATABASE()"))
        print("Connected to database:", result.scalar())

except Exception as e:
    print("Database connection failed:", e)