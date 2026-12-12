
from pathlib import Path
import io
import json

import numpy as np
import tensorflow as tf
from PIL import Image, UnidentifiedImageError
from flask import Flask, request, jsonify, send_from_directory

# ============================================
# PROJECT CONFIGURATION
# ============================================

ROOT = Path(__file__).resolve().parent.parent

FRONTEND = ROOT / "frontend"
MODEL_PATH = ROOT / "model" / "maize_disease_model.keras"
CLASS_PATH = ROOT / "model" / "class_names.json"

app = Flask(__name__, static_folder=str(FRONTEND))

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

# ============================================
# LOAD MAIZE AI MODEL
# ============================================

print("Loading maize disease detection model...")

model = tf.keras.models.load_model(MODEL_PATH)

with open(CLASS_PATH, "r") as file:
    class_names = json.load(file)

if isinstance(class_names, dict):
    class_names = list(class_names.values())

print("AI model loaded successfully!")


# ============================================
# BASIC TEXT RESPONSE SYSTEM
# ============================================

def answer_text_question(message):

    text = message.lower()

    # Questions about yellow leaves
    if any(word in text for word in [
        "yellow", "turning yellow", "yellowing"
    ]):
        return (
            "Yellow maize leaves can have several possible causes. "
            "These include nutrient deficiencies, water stress, "
            "root problems, pests and some diseases. Check whether "
            "the yellowing affects older leaves, younger leaves or "
            "the whole plant. Also inspect the roots and surrounding "
            "soil. A clear photograph will help us investigate further."
        )

    # Questions about brown spots
    if any(word in text for word in [
        "brown spot", "brown spots", "brown marks", "rust spots"
    ]):
        return (
            "Brown spots on maize leaves may be caused by fungal "
            "diseases or other forms of leaf damage. Some maize "
            "diseases produce rust-coloured spots, while others "
            "produce larger or longer lesions. Please upload a "
            "clear photograph of the affected leaf so the maize "
            "disease model can check for possible disease symptoms."
        )

    # Questions about wilting
    if any(word in text for word in [
        "wilting", "wilt", "drying", "dry leaves"
    ]):
        return (
            "Wilting or drying maize leaves can be associated with "
            "insufficient water, excessive heat, root damage, pests "
            "or disease. Check the soil moisture and inspect the "
            "stem and roots. If several plants are affected, seek "
            "advice from an agricultural extension officer. A "
            "photograph can help us investigate the visible symptoms."
        )

    # Questions about prevention
    if any(word in text for word in [
        "prevent", "prevention", "protect", "avoid disease"
    ]):
        return (
            "To help prevent crop diseases, use healthy seeds, "
            "plant suitable resistant varieties where available, "
            "maintain proper spacing, practise crop rotation, "
            "manage infected crop residues and inspect your farm "
            "regularly. Good farm sanitation and early detection "
            "are important."
        )

    # Questions about treatment
    if any(word in text for word in [
        "treat", "treatment", "cure", "medicine", "spray"
    ]):
        return (
            "The correct treatment depends on the actual cause of "
            "the crop problem. Not every leaf symptom is caused "
            "by a fungus, so spraying without identifying the "
            "problem may waste money or damage the crop. Upload "
            "a clear picture and consult an agricultural extension "
            "officer before applying any crop-protection product."
        )

    # Questions about cassava
    if "cassava" in text:
        return (
            "Cassava disease support is not yet enabled in this "
            "version of CropCare AI. The current trained image "
            "model supports maize diseases. We plan to add cassava "
            "after preparing and training its dataset."
        )

    # Greeting
    if any(word in text for word in [
        "hello", "hi", "good morning", "good afternoon", "good evening"
    ]):
        return (
            "Hello! Welcome to CropCare AI. I can help you investigate "
            "maize leaf problems. You can ask a question, upload a "
            "leaf photograph, or do both together. What is happening "
            "to your crops?"
        )

    # General response
    return (
        "Thank you for your message. I can currently provide basic "
        "guidance about common maize crop problems. Please describe "
        "the symptoms in more detail, such as the colour of the "
        "leaves, the appearance of spots, and when the problem "
        "started. You can also upload a clear leaf photograph for "
        "AI disease analysis."
    )


# ============================================
# FRONTEND ROUTES
# ============================================

@app.route("/")
def home():
    return send_from_directory(FRONTEND, "index.html")


@app.route("/<path:filename>")
def frontend_files(filename):
    return send_from_directory(FRONTEND, filename)


# ============================================
# IMAGE PROCESSING
# ============================================

def analyse_image(uploaded_file):

    image = Image.open(
        io.BytesIO(uploaded_file.read())
    )

    image = image.convert("RGB")
    image = image.resize((224, 224))

    image_array = np.asarray(
        image,
        dtype=np.float32
    )

    image_array = np.expand_dims(
        image_array,
        axis=0
    )

    probabilities = model.predict(
        image_array,
        verbose=0
    )[0]

    predicted_index = int(np.argmax(probabilities))

    prediction = class_names[predicted_index]

    confidence = round(
        float(probabilities[predicted_index]) * 100,
        2
    )

    return prediction, confidence


# ============================================
# MAIN CHAT / PREDICTION ROUTE
# ============================================

@app.route("/predict", methods=["POST"])
def predict():

    message = request.form.get("message", "").strip()

    uploaded_file = request.files.get("image")

    has_image = (
        uploaded_file is not None
        and uploaded_file.filename != ""
    )

    has_message = bool(message)

    # Check that the user sent something
    if not has_image and not has_message:
        return jsonify({
            "error": "Please type a message or attach a crop image."
        }), 400

    # ----------------------------------------
    # TEXT ONLY
    # ----------------------------------------

    if not has_image:
        return jsonify({
            "reply": answer_text_question(message),
            "input_type": "text"
        })

    # ----------------------------------------
    # IMAGE OR IMAGE + TEXT
    # ----------------------------------------

    allowed_mime_types = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]

    if uploaded_file.mimetype not in allowed_mime_types:
        return jsonify({
            "error": "Please upload a JPG, PNG or WEBP image."
        }), 400

    try:

        prediction, confidence = analyse_image(uploaded_file)

        response = {
            "prediction": prediction,
            "confidence": confidence,
            "input_type": "image_and_text" if has_message else "image",
            "farmer_message": message,
            "message": (
                "This is an AI prediction, not a confirmed diagnosis. "
                "Consult an agricultural extension officer for confirmation."
            )
        }

        return jsonify(response)

    except (UnidentifiedImageError, OSError, ValueError):
        return jsonify({
            "error": "The uploaded file could not be processed. Please try another image."
        }), 400

    except Exception as error:
        print("Prediction error:", error)

        return jsonify({
            "error": "An error occurred while analysing the image. Please try again."
        }), 500


# ============================================
# FILE SIZE ERROR
# ============================================

@app.errorhandler(413)
def file_too_large(error):

    return jsonify({
        "error": "Image is too large. Maximum size is 10 MB."
    }), 413


# ============================================
# START APPLICATION
# ============================================

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
