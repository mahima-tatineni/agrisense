from flask import Flask, request, jsonify
import torch
from torchvision import transforms
from PIL import Image
import io

from model import ResNet9

app = Flask(__name__)

# ---- CONFIG ----
NUM_CLASSES = 5          # change to your number
IN_CHANNELS = 3          # 3 for RGB, 1 for grayscale
MODEL_PATH = "model.pth"
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

CLASS_NAMES = [
    "Disease_A",
    "Disease_B",
    "Disease_C",
    "Disease_D",
    "Healthy"
]
# ----------------

# Load model once at startup
model = ResNet9(IN_CHANNELS, NUM_CLASSES)
model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
model.to(DEVICE)
model.eval()

# Image preprocessing (must match training)
transform = transforms.Compose([
    transforms.Resize((256, 256)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return jsonify({"error": "No image provided"}), 400

    file = request.files["image"]

    try:
        image = Image.open(io.BytesIO(file.read())).convert("RGB")
    except Exception:
        return jsonify({"error": "Invalid image"}), 400

    x = transform(image).unsqueeze(0).to(DEVICE)

    with torch.no_grad():
        logits = model(x)
        probs = torch.softmax(logits, dim=1)
        confidence, pred = torch.max(probs, dim=1)

    return jsonify({
        "prediction": CLASS_NAMES[pred.item()],
        "confidence": round(confidence.item(), 4)
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
