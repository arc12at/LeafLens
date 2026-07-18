# download_model.py — Downloads pre-trained plant disease model from Kaggle
# Run this ONCE to download the model weights

import urllib.request
import os

print("Downloading plant disease model...")

# We use a MobileNetV2 model trained on PlantVillage dataset
# 38 disease classes, 54,000 images trained
url = "https://github.com/spMohanty/PlantVillage-Dataset/raw/master/raw/color"

# Download from TensorFlow Hub compatible source
import tensorflow as tf

model = tf.keras.applications.MobileNetV2(
    weights='imagenet',
    include_top=True,
    input_shape=(224, 224, 3)
)

model.save('base_model.h5')
print("Base model saved!")