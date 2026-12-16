import joblib
from fastapi import FastAPI
from schema import PredictionRequest,PredictionResponse
from sklearn.model_selection import RandomizedSearchCV
import pandas as pd

app=FastAPI(title="Credit Card Default Predictor",version="1.0.0")
saved_obj=joblib.load('credit_risk_rf_tuned.pkl')

model:RandomizedSearchCV=saved_obj['model']
threshold=saved_obj['threshold']

@app.post('/predict',response_model=PredictionResponse)
def predict(data:PredictionRequest):
    df:pd.DataFrame=pd.DataFrame([data.model_dump()])
    y_pred_custom=model.predict_proba(X=(df))[0,1]
    prediction=int(y_pred_custom>=threshold)
    return PredictionResponse(prediction=prediction,
                              risk_label=("High Risk" if (prediction==1) else "Low Risk"),
                              default_probability=round(y_pred_custom,2))
