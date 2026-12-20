import pandas as pd

data = pd.read_csv("data/combined_misconceptions.csv")

print("Dataset shape:", data.shape)

print("\nLabel distribution:")
print(data["label"].value_counts())

print("\nMissing values:")
print(data.isnull().sum())