import os, joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import RandomForestClassifier

DATA = "bank churn dataset.csv"

OUT = "artifacts"
os.makedirs(OUT, exist_ok=True)

df = pd.read_csv(DATA)
X = df.drop(columns=["RowNumber", "CustomerId", "Surname", "Exited"])
y = df["Exited"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

pre = ColumnTransformer([
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["Geography", "Gender"]),
    ("num", StandardScaler(),
     ["CreditScore", "Age", "Tenure", "Balance",
      "NumOfProducts", "HasCrCard", "IsActiveMember", "EstimatedSalary"]),
])
pipe = Pipeline([("pre", pre), ("clf", RandomForestClassifier(
    n_estimators=200, min_samples_leaf=2,
    class_weight="balanced", random_state=42))])
pipe.fit(X_tr, y_tr)
joblib.dump(pipe, os.path.join(OUT, "random_forest.joblib"))
print("saved artifacts/random_forest.joblib")