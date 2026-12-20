
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, confusion_matrix

# 1. Load the dataset
data = pd.read_csv("data/misconceptions.csv")

# 2. Separate input text and output labels
X = data["text"]
y = data["label"]

# 3. Split data into training and testing sets
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.25,
    random_state=42,
    stratify=y
)

# 4. Create the ML pipeline
model = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2))),
    ("classifier", LogisticRegression(max_iter=1000))
])

# 5. Train the model
model.fit(X_train, y_train)

# 6. Test the model
predictions = model.predict(X_test)

print("\nMODEL EVALUATION")
print(classification_report(y_test, predictions, zero_division=0))

print("\nCONFUSION MATRIX")
print(confusion_matrix(y_test, predictions, labels=model.classes_))
print("\nCLASS ORDER:", model.classes_)

# 7. Save the trained model
joblib.dump(model, "misconception_model.pkl")

print("\nModel trained and saved successfully!")

# 8. Try a new student answer
# 8. Test multiple student answers

student_answers = [
    "A high learning rate always makes the model converge faster",
    "Gradient descent tries to maximize the loss",
    "The gradient points towards the steepest increase",
    "A very low learning rate makes training extremely slow"
]

predictions = model.predict(student_answers)
probabilities = model.predict_proba(student_answers)

for answer, prediction, probability in zip(
    student_answers, predictions, probabilities
):
    print("\nSTUDENT ANSWER:", answer)
    print("PREDICTED MISCONCEPTION:", prediction)
    print("CONFIDENCE:", round(max(probability) * 100, 2), "%")
