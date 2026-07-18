import os

from PIL import Image

try:
    import torch
    import torch.nn as nn
    import torch.nn.functional as F
    import torchvision.transforms.functional as TF
except ImportError:
    torch = None
    nn = None
    F = None
    TF = None


CLASS_NAMES = {
    0: "Apple___Apple_scab",
    1: "Apple___Black_rot",
    2: "Apple___Cedar_apple_rust",
    3: "Apple___healthy",
    4: "Background_without_leaves",
    5: "Blueberry___healthy",
    6: "Cherry___Powdery_mildew",
    7: "Cherry___healthy",
    8: "Corn___Cercospora_leaf_spot Gray_leaf_spot",
    9: "Corn___Common_rust",
    10: "Corn___Northern_Leaf_Blight",
    11: "Corn___healthy",
    12: "Grape___Black_rot",
    13: "Grape___Esca_(Black_Measles)",
    14: "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)",
    15: "Grape___healthy",
    16: "Orange___Haunglongbing_(Citrus_greening)",
    17: "Peach___Bacterial_spot",
    18: "Peach___healthy",
    19: "Pepper,_bell___Bacterial_spot",
    20: "Pepper,_bell___healthy",
    21: "Potato___Early_blight",
    22: "Potato___Late_blight",
    23: "Potato___healthy",
    24: "Raspberry___healthy",
    25: "Soybean___healthy",
    26: "Squash___Powdery_mildew",
    27: "Strawberry___Leaf_scorch",
    28: "Strawberry___healthy",
    29: "Tomato___Bacterial_spot",
    30: "Tomato___Early_blight",
    31: "Tomato___Late_blight",
    32: "Tomato___Leaf_Mold",
    33: "Tomato___Septoria_leaf_spot",
    34: "Tomato___Spider_mites Two-spotted_spider_mite",
    35: "Tomato___Target_Spot",
    36: "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    37: "Tomato___Tomato_mosaic_virus",
    38: "Tomato___healthy",
}


MODEL_FILENAMES = (
    "plant_disease_model_1_latest.pt",
    "plant_disease_model_1.pt",
)

_model = None
_model_error = None
_model_path = None


if nn is not None:
    class CNN(nn.Module):
        def __init__(self, class_count):
            super().__init__()
            self.conv_layers = nn.Sequential(
                nn.Conv2d(in_channels=3, out_channels=32, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(32),
                nn.Conv2d(in_channels=32, out_channels=32, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(32),
                nn.MaxPool2d(2),
                nn.Conv2d(in_channels=32, out_channels=64, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(64),
                nn.Conv2d(in_channels=64, out_channels=64, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(64),
                nn.MaxPool2d(2),
                nn.Conv2d(in_channels=64, out_channels=128, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(128),
                nn.Conv2d(in_channels=128, out_channels=128, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(128),
                nn.MaxPool2d(2),
                nn.Conv2d(in_channels=128, out_channels=256, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(256),
                nn.Conv2d(in_channels=256, out_channels=256, kernel_size=3, padding=1),
                nn.ReLU(),
                nn.BatchNorm2d(256),
                nn.MaxPool2d(2),
            )
            self.dense_layers = nn.Sequential(
                nn.Dropout(0.4),
                nn.Linear(50176, 1024),
                nn.ReLU(),
                nn.Dropout(0.4),
                nn.Linear(1024, class_count),
            )

        def forward(self, x):
            out = self.conv_layers(x)
            out = out.view(-1, 50176)
            return self.dense_layers(out)
else:
    CNN = None


def _candidate_model_paths():
    configured = os.getenv("PLANT_DISEASE_MODEL_PATH")
    if configured:
        yield configured

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for filename in MODEL_FILENAMES:
        yield os.path.join(root, filename)


def _load_model():
    global _model, _model_error, _model_path

    if _model is not None or _model_error is not None:
        return _model

    if torch is None or CNN is None:
        _model_error = "PyTorch/torchvision is not installed"
        return None

    for path in _candidate_model_paths():
        if not os.path.exists(path):
            continue
        try:
            loaded_model = CNN(len(CLASS_NAMES))
            state_dict = torch.load(path, map_location=torch.device("cpu"))
            loaded_model.load_state_dict(state_dict)
            loaded_model.eval()
            _model = loaded_model
            _model_path = path
            return _model
        except Exception as exc:
            _model_error = f"Could not load model from {path}: {exc}"
            return None

    _model_error = "Model file not found"
    return None


def model_status():
    _load_model()
    return {
        "available": _model is not None,
        "path": _model_path,
        "error": _model_error,
    }


def _format_label(raw_label):
    if raw_label == "Background_without_leaves":
        return "Unknown", "Background without leaves"

    if "___" not in raw_label:
        return "Unknown", raw_label.replace("_", " ")

    crop, disease = raw_label.split("___", 1)
    crop = crop.replace("_", " ").replace(",", "")
    disease = disease.replace("_", " ")
    disease = disease.replace("(", " (").replace("  ", " ").strip()
    return crop, disease.title() if disease.lower() != "healthy" else "Healthy"


def _severity_for(label):
    normalized = label.lower()
    if "healthy" in normalized or "background" in normalized:
        return "None"
    if any(term in normalized for term in ["late_blight", "black_rot", "esca", "yellow_leaf_curl", "haunglongbing"]):
        return "High"
    if any(term in normalized for term in ["early_blight", "bacterial_spot", "common_rust", "northern_leaf_blight", "leaf_blight"]):
        return "Medium"
    return "Low"


def _recommendations(crop, disease, severity):
    if severity == "None":
        return {
            "symptoms": ["Leaf appears healthy", "No major disease symptoms detected"],
            "cause": "No visible disease pattern was detected by the CNN model.",
            "medicines": ["No medicine required"],
            "organic_treatments": ["Continue regular monitoring", "Maintain clean field hygiene"],
            "chemical_treatments": ["No chemical treatment required"],
            "precautions": ["Inspect plants weekly", "Avoid overwatering", "Keep leaves dry when possible"],
        }

    return {
        "symptoms": ["Visible leaf discoloration or lesions", "Pattern matches trained PlantVillage disease class"],
        "cause": f"{disease} detected from the uploaded {crop} leaf image.",
        "medicines": ["Copper Fungicide", "Mancozeb"],
        "organic_treatments": ["Remove infected leaves", "Use neem oil where appropriate", "Improve airflow around plants"],
        "chemical_treatments": ["Use crop-safe fungicide as per label dosage", "Repeat only according to local agronomy guidance"],
        "precautions": ["Avoid overhead irrigation", "Sanitize pruning tools", "Do not compost infected leaves"],
    }


def predict_plant_disease(image):
    loaded_model = _load_model()
    if loaded_model is None:
        return None

    image = image.convert("RGB").resize((224, 224))
    input_data = TF.to_tensor(image).view((-1, 3, 224, 224))

    with torch.no_grad():
        logits = loaded_model(input_data)
        probabilities = F.softmax(logits, dim=1)[0]

    top_probs, top_indices = torch.topk(probabilities, k=3)
    top3 = []
    for probability, index in zip(top_probs.tolist(), top_indices.tolist()):
        label = CLASS_NAMES[index]
        crop, disease = _format_label(label)
        top3.append({
            "label": label,
            "crop": crop,
            "disease": disease,
            "confidence": round(probability * 100, 2),
        })

    best = top3[0]
    severity = _severity_for(best["label"])
    recommendations = _recommendations(best["crop"], best["disease"], severity)

    return {
        "crop": best["crop"],
        "crop_name": best["crop"],
        "disease": best["disease"],
        "raw_label": best["label"],
        "confidence": best["confidence"],
        "severity": severity,
        "spread_risk": "High" if severity in ["High", "Medium"] else "Low",
        "top3": top3,
        "model": "PlantVillage CNN",
        "model_path": _model_path,
        "dataset": "PlantVillage 39 classes",
        "irrigation": ["Water at soil level", "Irrigate early morning only"],
        "fertilizer": ["Use balanced NPK", "Avoid excessive nitrogen during active infection"],
        "mitigation_plan": [
            "Confirm symptoms with a close visual inspection.",
            "Remove heavily infected leaves or plants where needed.",
            "Apply crop-safe treatment using label-safe dosage.",
            "Improve airflow and reduce leaf wetness.",
            "Monitor nearby plants for spread.",
        ],
        **recommendations,
    }
