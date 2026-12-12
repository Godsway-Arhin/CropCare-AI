import json
import random
from pathlib import Path

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from sklearn.utils.class_weight import compute_class_weight
import numpy as np

# -------------------------------
# 1. Project settings
# -------------------------------
DATA_DIR = Path("dataset/maize")
MODEL_DIR = Path("model")
MODEL_DIR.mkdir(exist_ok=True)

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 32
SEED = 42
EPOCHS = 12

random.seed(SEED)
np.random.seed(SEED)
tf.random.set_seed(SEED)

# -------------------------------
# 2. Read and split the dataset
# -------------------------------
class_names = sorted(
    folder.name for folder in DATA_DIR.iterdir()
    if folder.is_dir()
)

if len(class_names) < 2:
    raise ValueError("Not enough disease folders found.")

extensions = {".jpg", ".jpeg", ".png", ".bmp"}

train_paths, train_labels = [], []
val_paths, val_labels = [], []
test_paths, test_labels = [], []

for label, class_name in enumerate(class_names):
    files = [
        str(file) for file in (DATA_DIR / class_name).rglob("*")
        if file.is_file() and file.suffix.lower() in extensions
    ]

    random.shuffle(files)

    if len(files) < 10:
        raise ValueError(f"Too few images in {class_name}")

    train_end = int(len(files) * 0.70)
    val_end = int(len(files) * 0.85)

    train_paths.extend(files[:train_end])
    train_labels.extend([label] * len(files[:train_end]))

    val_paths.extend(files[train_end:val_end])
    val_labels.extend([label] * len(files[train_end:val_end]))

    test_paths.extend(files[val_end:])
    test_labels.extend([label] * len(files[val_end:]))

print("\nDataset split:")
print("Training:", len(train_paths))
print("Validation:", len(val_paths))
print("Testing:", len(test_paths))
print("Classes:", class_names)

# Save the exact class order for predictions later.
with open(MODEL_DIR / "class_names.json", "w") as file:
    json.dump(class_names, file, indent=4)

# -------------------------------
# 3. Prepare image loading
# -------------------------------
def load_image(path, label):
    image = tf.io.read_file(path)
    image = tf.io.decode_image(
        image, channels=3, expand_animations=False
    )
    image.set_shape([None, None, 3])
    image = tf.image.resize(image, IMAGE_SIZE)
    return image, label

def make_dataset(paths, labels, training=False):
    dataset = tf.data.Dataset.from_tensor_slices(
        (paths, labels)
    )

    if training:
        dataset = dataset.shuffle(
            len(paths), seed=SEED
        )

    dataset = dataset.map(
        load_image,
        num_parallel_calls=tf.data.AUTOTUNE
    )

    dataset = dataset.batch(BATCH_SIZE)
    return dataset.prefetch(tf.data.AUTOTUNE)

train_ds = make_dataset(train_paths, train_labels, True)
val_ds = make_dataset(val_paths, val_labels)
test_ds = make_dataset(test_paths, test_labels)

# -------------------------------
# 4. Balance the classes
# -------------------------------
weights = compute_class_weight(
    class_weight="balanced",
    classes=np.unique(train_labels),
    y=np.array(train_labels)
)

class_weights = {
    int(i): float(weight)
    for i, weight in enumerate(weights)
}

# -------------------------------
# 5. Build the AI model
# -------------------------------
augmentation = keras.Sequential([
    layers.RandomFlip("horizontal"),
    layers.RandomRotation(0.08),
    layers.RandomZoom(0.10),
])

base_model = keras.applications.MobileNetV2(
    input_shape=(224, 224, 3),
    include_top=False,
    weights="imagenet"
)

base_model.trainable = False

inputs = keras.Input(shape=(224, 224, 3))
x = augmentation(inputs)
x = keras.applications.mobilenet_v2.preprocess_input(x)
x = base_model(x, training=False)
x = layers.GlobalAveragePooling2D()(x)
x = layers.Dropout(0.3)(x)
outputs = layers.Dense(
    len(class_names), activation="softmax"
)(x)

model = keras.Model(inputs, outputs)

model.compile(
    optimizer=keras.optimizers.Adam(learning_rate=0.001),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

# -------------------------------
# 6. Train the model
# -------------------------------
callbacks = [
    keras.callbacks.EarlyStopping(
        monitor="val_loss",
        patience=4,
        restore_best_weights=True
    ),
    keras.callbacks.ModelCheckpoint(
        str(MODEL_DIR / "best_maize_model.keras"),
        monitor="val_accuracy",
        save_best_only=True
    ),
    keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss",
        patience=2,
        factor=0.5
    )
]

print("\nStarting maize model training...")

history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=EPOCHS,
    class_weight=class_weights,
    callbacks=callbacks
)

# -------------------------------
# 7. Evaluate on unseen test images
# -------------------------------
print("\nEvaluating on test images...")
test_loss, test_accuracy = model.evaluate(test_ds)

print(f"\nTest accuracy: {test_accuracy * 100:.2f}%")

# Save the trained model.
model.save(MODEL_DIR / "maize_disease_model.keras")

print("\nTRAINING COMPLETED!")
print("Model saved in:", MODEL_DIR)
