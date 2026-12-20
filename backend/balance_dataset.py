
import pandas as pd

# Read the current dataset
data = pd.read_csv("data/combined_misconceptions.csv")

# Select exactly 10 examples from every category
balanced_data = data.groupby("label").sample(
    n=10,
    random_state=42
).reset_index(drop=True)

# Save to a separate file
balanced_data.to_csv(
    "data/combined_misconceptions_balanced.csv",
    index=False
)

# Verify
print("FINAL LABEL DISTRIBUTION:")
print(balanced_data["label"].value_counts())

print("\nDataset shape:", balanced_data.shape)
