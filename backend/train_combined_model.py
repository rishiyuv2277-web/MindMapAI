
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, confusion_matrix

# 1. Load balanced dataset
data = pd.read_csv("data/combined_misconceptions_balanced.csv")

# 2. Combine all input fields into one text
data["combined_text"] = (
    "Question: " + data["question"] +
    " Selected option: " + data["selected_option"] +
    " Correct option: " + data["correct_option"] +
    " Is correct: " + data["is_correct"].astype(str) +
    " Student explanation: " + data["explanation"]
)

# 3. Separate input and output
X = data["combined_text"]
y = data["label"]

# 4. Split training and testing data
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# 5. Create ML pipeline
model = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2))),
    ("classifier", LogisticRegression(max_iter=1000))
])

# 6. Train model
model.fit(X_train, y_train)

# 7. Evaluate model
predictions = model.predict(X_test)

print("\nCLASSIFICATION REPORT")
print(classification_report(y_test, predictions, zero_division=0))

print("\nCONFUSION MATRIX")
print(confusion_matrix(y_test, predictions, labels=model.classes_))

print("\nCLASS ORDER:")
print(model.classes_)

# 8. Save trained model
joblib.dump(model, "combined_misconception_model.pkl")

print("\nCombined model trained and saved successfully!")
