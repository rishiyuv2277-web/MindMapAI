
import pandas as pd

data = pd.read_csv("data/combined_misconceptions.csv")

target_count = 10

print("CURRENT LABEL DISTRIBUTION")
print(data["label"].value_counts())

print("\nEXAMPLES NEEDED")

for label, count in data["label"].value_counts().items():
    if count < target_count:
        print(f"{label}: need {target_count - count} more examples")
    elif count > target_count:
        print(f"{label}: has {count - target_count} extra examples")
