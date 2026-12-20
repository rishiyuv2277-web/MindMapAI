
import joblib

# 1. Load the trained model
model = joblib.load("combined_misconception_model.pkl")

# 2. Create a new student response
student_response = (
    "Question: What is the goal of gradient descent? "
    "Selected option: Maximize loss "
    "Correct option: Minimize loss "
    "Is correct: false "
    "Student explanation: Gradient descent increases the loss "
    "to improve the model"
)

# 3. Predict the misconception
prediction = model.predict([student_response])

# 4. Get prediction probabilities
probabilities = model.predict_proba([student_response])

# 5. Display result
print("STUDENT RESPONSE:")
print(student_response)

print("\nPREDICTED MISCONCEPTION:")
print(prediction[0])

print("\nCLASS PROBABILITIES:")

for label, probability in zip(model.classes_, probabilities[0]):
    print(label, ":", round(probability * 100, 2), "%")
