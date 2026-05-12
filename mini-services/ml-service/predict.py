#!/usr/bin/env python3
"""ML prediction script called by the Next.js API routes.

Usage:
  echo '{"key": "value"}' | python3 predict.py supervised
  echo '{"key": "value"}' | python3 predict.py unsupervised
  python3 predict.py feature_importance
"""
import sys
import os
import json
import joblib
import numpy as np
import warnings
import traceback

warnings.filterwarnings('ignore')

DATA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')

# Load models lazily
_models = {}

def get_models():
    if _models:
        return _models
    try:
        _models['rf'] = joblib.load(os.path.join(DATA_PATH, 'supervised', 'random_forest.joblib'))
        _models['feature_columns'] = joblib.load(os.path.join(DATA_PATH, 'supervised', 'feature_columns.joblib'))
        _models['scaler_unsup'] = joblib.load(os.path.join(DATA_PATH, 'unsupervised', 'scaler_unsupervised.joblib'))
        _models['kmeans'] = joblib.load(os.path.join(DATA_PATH, 'unsupervised', 'kmeans_model.joblib'))
        _models['pca'] = joblib.load(os.path.join(DATA_PATH, 'unsupervised', 'pca_model.joblib'))
        _models['unsup_features'] = list(_models['scaler_unsup'].feature_names_in_)
        _models['xgboost'] = joblib.load(os.path.join(DATA_PATH, 'supervised', 'xgboost_model.joblib'))
        _models['lr'] = joblib.load(os.path.join(DATA_PATH, 'supervised', 'logistic_regression.joblib'))
        _models['scaler_sup'] = joblib.load(os.path.join(DATA_PATH, 'supervised', 'scaler_supervised.joblib'))
    except Exception as e:
        print(json.dumps({"error": f"Model loading failed: {str(e)}"}))
        sys.exit(1)
    return _models

def predict_supervised(inputs):
    models = get_models()
    feature_columns = models['feature_columns']
    rf = models['rf']
    
    X = np.zeros((1, len(feature_columns)))
    for i, feat in enumerate(feature_columns):
        if feat in inputs:
            X[0, i] = float(inputs[feat])
    
    prediction = int(rf.predict(X)[0])
    probabilities = rf.predict_proba(X)[0].tolist()
    
    # Also get XGBoost and LR predictions for comparison
    xgb_pred = int(models['xgboost'].predict(X)[0])
    xgb_proba = models['xgboost'].predict_proba(X)[0].tolist()
    
    lr_X = models['scaler_sup'].transform(X)
    lr_pred = int(models['lr'].predict(lr_X)[0])
    lr_proba = models['lr'].predict_proba(lr_X)[0].tolist()
    
    # Calculate premium score
    premium_score = 0
    for key in ['pkg_premium', 'pkg_visual_score', 'overall_pkg_sensitivity', 'factor_brand_fame']:
        if key in inputs:
            premium_score += inputs[key]
    
    variant = "Variant A (Premium)" if premium_score > 14 else "Variant B (Value)"
    
    # Identify top contributing features (non-zero)
    active_features = []
    for i, feat in enumerate(feature_columns):
        if X[0, i] != 0:
            active_features.append({"feature": feat, "value": float(X[0, i])})
    
    result = {
        "prediction": prediction,
        "prediction_label": "Packaging Influences Purchase" if prediction == 1 else "Packaging Does NOT Influence Purchase",
        "probability_yes": float(probabilities[1]) if len(probabilities) > 1 else 0.0,
        "probability_no": float(probabilities[0]) if len(probabilities) > 0 else 0.0,
        "confidence": float(max(probabilities)),
        "variant_recommendation": variant,
        "business_insight": "This customer is likely to be swayed by packaging design. Invest in premium packaging to capture this segment." if prediction == 1 else "Packaging alone may not drive purchase for this customer. Focus on product quality and taste messaging.",
        "premium_score": float(premium_score),
        "xgboost_prediction": xgb_pred,
        "xgboost_probability_yes": float(xgb_proba[1]) if len(xgb_proba) > 1 else 0.0,
        "lr_prediction": lr_pred,
        "lr_probability_yes": float(lr_proba[1]) if len(lr_proba) > 1 else 0.0,
        "active_features_count": len(active_features),
        "total_features_count": len(feature_columns)
    }
    return result

def predict_unsupervised(inputs):
    models = get_models()
    unsup_features = models['unsup_features']
    
    X = np.zeros((1, len(unsup_features)))
    for i, feat in enumerate(unsup_features):
        if feat in inputs:
            X[0, i] = float(inputs[feat])
    
    X_scaled = models['scaler_unsup'].transform(X)
    cluster = int(models['kmeans'].predict(X_scaled)[0])
    X_pca = models['pca'].transform(X_scaled)
    
    # Distance to each cluster center
    distances = models['kmeans'].transform(X_scaled)[0].tolist()
    
    result = {
        "cluster": cluster,
        "pca_x": float(X_pca[0, 0]),
        "pca_y": float(X_pca[0, 1]),
        "persona": "Premium Seekers" if cluster == 0 else "Value Connoisseurs",
        "persona_thai": "กลุ่มนักสืบคุณภาพ" if cluster == 0 else "กลุ่มผู้บริโภคที่ชื่นชอบคุณค่า",
        "summary": "This customer values premium quality, brand reputation, and packaging aesthetics." if cluster == 0 else "This customer prioritizes taste and value over brand prestige.",
        "marketing": "Target with Variant A (Premium) - emphasize quality, brand heritage, and visual appeal." if cluster == 0 else "Target with Variant B (Value) - emphasize taste, natural ingredients, and practical benefits.",
        "variant_recommendation": "Variant A (Premium)" if cluster == 0 else "Variant B (Value)",
        "cluster_distances": distances
    }
    return result

def get_feature_importance():
    models = get_models()
    rf = models['rf']
    feature_columns = models['feature_columns']
    fi = rf.feature_importances_
    
    sorted_indices = np.argsort(fi)[::-1]
    result = []
    for i in sorted_indices:
        result.append({
            "feature": feature_columns[i],
            "importance": float(fi[i])
        })
    return {"feature_importance": result}

if __name__ == '__main__':
    try:
        mode = sys.argv[1]
        
        if mode == 'supervised':
            # Read JSON from stdin (cross-platform: avoids shell quoting issues on Windows)
            inputs = json.loads(sys.stdin.read())
            result = predict_supervised(inputs)
        elif mode == 'unsupervised':
            inputs = json.loads(sys.stdin.read())
            result = predict_unsupervised(inputs)
        elif mode == 'feature_importance':
            result = get_feature_importance()
        else:
            result = {"error": f"Unknown mode: {mode}"}
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e), "traceback": traceback.format_exc()}))
        sys.exit(1)
