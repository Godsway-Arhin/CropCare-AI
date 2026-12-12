import sys
import json
import numpy as np
import tensorflow as tf
from PIL import Image

MODEL_PATH = "model/maize_disease_model.keras"
CLASS_PATH = "model/class_names.json"

if len(sys.argv) < 2:
    print('Usage: python training/predict.py "path/to/leaf.jpg"')
    sys.exit(1)

image_path = sys.argv[1]

# Load the trained model and class names
model = tf.keras.models.load_model(MODEL_PATH)

with open(CLASS_PATH, "r") as file:
    class_names = json.load(file)

# Prepare the leaf image
image = Image.open(image_path).convert("RGB")
image = image.resize((224, 224))

image_array = np.array(image, dtype=np.float32)
image_array = np.expand_dims(image_array, axis=0)

# Predict
predictions = model.predict(image_array, verbose=0)[0]
predicted_index = int(np.argmax(predictions))

print("\nMAIZE DISEASE DETECTION RESULT")
print("--------------------------------")
print("Predicted condition:", class_names[predicted_index])
print(f"Confidence: {predictions[predicted_index] * 100:.2f}%")
print("--------------------------------")
print("\nAll class probabilities:")

for name, probability in zip(class_names, predictions):
    print(f"{name}: {probability * 100:.2f}%")
