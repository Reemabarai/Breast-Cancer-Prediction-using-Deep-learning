# Breast Cancer Prediction System using Deep Learning

An AI-powered healthcare application for early breast cancer prediction using Deep Learning and Explainable AI techniques.

---

# Overview

This project implements a deep learning-based breast cancer prediction system using breast ultrasound images. The application classifies images into:

* Normal
* Benign
* Malignant

The system also integrates Explainable AI using Grad-CAM visualization to improve prediction interpretability.

---

# Features

* Deep Learning-based image classification
* Breast ultrasound image analysis
* EfficientNetB3 model integration
* Explainable AI using Grad-CAM
* Risk assessment generation
* PDF report generation
* React frontend interface
* Flask backend API
* Real-time prediction system
* Medical image preprocessing

---

# Tech Stack

## Frontend

* React.js
* Vite
* Tailwind CSS

## Backend

* Flask
* Python
* TensorFlow
* Keras
* Scikit-learn

## AI/ML

* EfficientNetB3
* CNN-based classification
* Grad-CAM Explainability

---

# Project Structure

```text
Breast-Cancer-Prediction-using-Deep-learning/
│
├── backend/
│   ├── app.py
│   ├── model/
│   ├── dataset/
│   ├── preprocessing/
│   ├── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│
├── README.md
└── .gitignore
```

---

# System Workflow

1. User uploads breast ultrasound image.
2. Image preprocessing and normalization are performed.
3. EfficientNetB3 model predicts tumor category.
4. Grad-CAM generates explainability heatmap.
5. Risk level and recommendations are generated.
6. Final prediction report is displayed and downloadable as PDF.

---

# Installation Guide

## Clone Repository

```bash
git clone https://github.com/Reemabarai/Breast-Cancer-Prediction-using-Deep-learning.git
```

---

## Backend Setup

```bash
cd backend
python -m venv venv
```

### Activate Environment

### Windows

```bash
venv\Scripts\activate
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

---

## Frontend Setup

```bash
cd frontend
npm install
```

---

# Run the Project

## Backend

```bash
python app.py
```

OR

```bash
streamlit run app.py
```

---

## Frontend

```bash
npm run dev
```

---

# Prediction Categories

| Prediction | Risk Level  |
| ---------- | ----------- |
| Normal     | Low Risk    |
| Benign     | Medium Risk |
| Malignant  | High Risk   |

---

# Explainable AI (Grad-CAM)

Grad-CAM visualization highlights important image regions responsible for prediction.

Benefits:

* Improves transparency
* Helps clinicians understand model decisions
* Builds trust in AI systems

---

# API Endpoints

## Prediction API

```text
POST /predict
```

## Health Check

```text
GET /
```

---

# Common Errors & Fixes

## ModuleNotFoundError

```bash
pip install -r requirements.txt
```

---

## Model File Missing

Place model file inside:

```text
backend/model/
```

---

## npm command not found

Install Node.js properly.

---

## Port Already in Use

Change application port.

---

# Future Enhancements

* Cloud deployment
* Mobile application
* Multi-modal imaging support
* Federated learning
* Hospital integration
* Real-time diagnostics dashboard

---

# Applications

* Early breast cancer detection
* Medical image analysis
* AI-assisted healthcare diagnostics
* Clinical decision support systems

---

# Conclusion

This project demonstrates an end-to-end AI-powered healthcare solution integrating Deep Learning, Explainable AI, Risk Assessment, and Real-Time Prediction.

The system improves early breast cancer screening and provides clinically interpretable AI predictions using modern deep learning architectures.

---

# Author

Reema Barai

GitHub Repository:
[https://github.com/Reemabarai/Breast-Cancer-Prediction-using-Deep-learning](https://github.com/Reemabarai/Breast-Cancer-Prediction-using-Deep-learning)

