import os
import base64
import traceback

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
import numpy as np
import cv2
from tensorflow.keras.applications.efficientnet import preprocess_input

app = Flask(__name__)
CORS(app)

BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model", "model.keras")

print("Loading model...")
model = tf.keras.models.load_model(MODEL_PATH, compile=False)
print("Model loaded successfully.")

class_names      = ["Benign", "Malignant", "Normal"]
IMG_SIZE         = 380
PIXEL_SPACING_MM = 0.15
GRADCAM_LAYER    = "top_conv"


def generate_gradcam(img_array):
    try:
        conv_layer = model.get_layer(GRADCAM_LAYER)
        extractor  = tf.keras.models.Model(
            inputs  = model.inputs,
            outputs = [conv_layer.output, model.output]
        )
        img_var = tf.Variable(tf.cast(img_array, tf.float32))
        with tf.GradientTape() as tape:
            tape.watch(img_var)
            raw_out  = extractor(img_var)
            conv_out = raw_out[0]
            pred_out = raw_out[1]
            pred_np  = pred_out.numpy() if hasattr(pred_out, 'numpy') else np.array(pred_out)
            pred_np  = pred_np.reshape(1, -1)
            cidx     = int(np.argmax(pred_np[0]))
            n_cls    = pred_np.shape[-1]
            one_hot  = tf.one_hot([cidx], depth=n_cls)
            loss     = tf.reduce_sum(pred_out * one_hot)
        grads = tape.gradient(loss, img_var)
        if grads is None:
            print("Grad-CAM: gradients None.")
            return None, None
        conv_np    = conv_out.numpy()[0]
        grads_np   = grads.numpy()[0]
        h, w, _    = conv_np.shape
        importance = np.mean(np.abs(grads_np), axis=-1)
        importance = cv2.resize(importance, (w, h))
        heatmap    = np.sum(conv_np * importance[:, :, np.newaxis], axis=-1)
        heatmap    = np.maximum(heatmap, 0)
        h_max      = heatmap.max()
        if h_max < 1e-8:
            print("Grad-CAM: heatmap all zeros.")
            return None, None
        heatmap     = (heatmap / h_max).astype(np.float32)
        raw_heatmap = cv2.resize(heatmap, (IMG_SIZE, IMG_SIZE))
        heatmap_colour = cv2.applyColorMap(np.uint8(255 * raw_heatmap), cv2.COLORMAP_JET)
        original       = img_array[0].copy().astype(np.float32)
        original       = (original - original.min()) / (original.max() - original.min() + 1e-8)
        original_bgr   = cv2.cvtColor(np.uint8(255 * original), cv2.COLOR_RGB2BGR)
        superimposed   = cv2.addWeighted(original_bgr, 0.6, heatmap_colour, 0.4, 0)
        _, buf      = cv2.imencode(".png", superimposed)
        heatmap_b64 = base64.b64encode(buf).decode("utf-8")
        print(f"Grad-CAM SUCCESS  class={cidx} ({class_names[cidx]})  heatmap=[{raw_heatmap.min():.3f}, {raw_heatmap.max():.3f}]")
        return heatmap_b64, raw_heatmap
    except Exception as e:
        print(f"Grad-CAM ERROR: {e}")
        traceback.print_exc()
        return None, None


def estimate_tumor_size(raw_heatmap, pixel_spacing=PIXEL_SPACING_MM, threshold=0.45):
    try:
        mask   = (raw_heatmap >= threshold).astype(np.uint8) * 255
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
        mask   = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
        mask   = cv2.morphologyEx(mask, cv2.MORPH_OPEN,  kernel, iterations=1)
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not contours:
            return None
        largest = max(contours, key=cv2.contourArea)
        area_px = cv2.contourArea(largest)
        if area_px < 50:
            return None
        x, y, w_px, h_px = cv2.boundingRect(largest)
        shape_regularity = None
        ellipse_axes_mm  = None
        if len(largest) >= 5:
            (_, _), (ma, mi), _ = cv2.fitEllipse(largest)
            if ma > 0 and mi <= ma:
                val = 1 - (mi / ma) ** 2
                if val >= 0:
                    ecc              = float(np.sqrt(val))
                    shape_regularity = round(1 - ecc, 3)
            ellipse_axes_mm = {"major_mm": round(ma * pixel_spacing, 2), "minor_mm": round(mi * pixel_spacing, 2)}
        width_mm    = round(w_px  * pixel_spacing, 2)
        height_mm   = round(h_px  * pixel_spacing, 2)
        area_mm2    = round(area_px * (pixel_spacing ** 2), 2)
        diameter_mm = round(2 * np.sqrt(area_px / np.pi) * pixel_spacing, 2)
        bbox_norm   = {"x": round(x/IMG_SIZE,4), "y": round(y/IMG_SIZE,4), "width": round(w_px/IMG_SIZE,4), "height": round(h_px/IMG_SIZE,4)}
        max_dim = max(width_mm, height_mm)
        if   max_dim < 10: size_category = "Small (< 10 mm)"
        elif max_dim < 20: size_category = "Medium (10-20 mm)"
        elif max_dim < 50: size_category = "Large (20-50 mm)"
        else:              size_category = "Very Large (> 50 mm)"
        _, mbuf  = cv2.imencode(".png", mask)
        mask_b64 = base64.b64encode(mbuf).decode("utf-8")
        contour_img = np.zeros((IMG_SIZE, IMG_SIZE, 3), dtype=np.uint8)
        cv2.drawContours(contour_img, [largest], -1, (255, 255, 255), 2)
        cv2.rectangle(contour_img, (x, y), (x + w_px, y + h_px), (0, 200, 255), 1)
        _, cbuf     = cv2.imencode(".png", contour_img)
        contour_b64 = base64.b64encode(cbuf).decode("utf-8")
        print(f"Tumor size  {width_mm} x {height_mm} mm  area={area_mm2} mm2  [{size_category}]")
        return {"width_mm": width_mm, "height_mm": height_mm, "diameter_mm": diameter_mm,
                "area_mm2": area_mm2, "shape_regularity": shape_regularity,
                "ellipse_axes_mm": ellipse_axes_mm, "size_category": size_category,
                "pixel_spacing_mm": pixel_spacing, "bbox_norm": bbox_norm,
                "segmentation_mask": mask_b64, "contour_overlay": contour_b64}
    except Exception as e:
        print(f"Tumor size ERROR: {e}")
        traceback.print_exc()
        return None


@app.route("/predict", methods=["POST"])
def predict():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files["file"]
    try:
        file_bytes = np.frombuffer(file.read(), np.uint8)
        img        = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
        if img is None:
            return jsonify({"error": "Invalid image"}), 400

        # ── Ultrasound validation ──
        # Reject faces, colour photos, random images before running the model.
        # Ultrasound = near-grayscale (low saturation) + mostly dark pixels
        hsv             = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        mean_saturation = float(np.mean(hsv[:, :, 1]))          # ultrasound < 55
        gray_img        = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        mean_brightness = float(np.mean(gray_img))              # ultrasound < 190
        b, g, r         = cv2.split(img.astype(np.float32))
        rg_diff         = float(np.mean(np.abs(r - g)))         # colour photo > 18
        rb_diff         = float(np.mean(np.abs(r - b)))
        print(f"Image check: sat={mean_saturation:.1f} bright={mean_brightness:.1f} rg={rg_diff:.1f} rb={rb_diff:.1f}")
        if mean_saturation > 55 or rg_diff > 18 or rb_diff > 18:
            return jsonify({"error": "This does not appear to be an ultrasound image. Please upload a breast ultrasound scan only."}), 400
        if mean_brightness > 190:
            return jsonify({"error": "Image is too bright to be an ultrasound scan. Please upload a breast ultrasound image."}), 400
        # ──────────────────────────────────────────────────────────────────
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        img = cv2.resize(img, (IMG_SIZE, IMG_SIZE))
        img = img.astype("float32")
        img = preprocess_input(img)
        img = np.expand_dims(img, axis=0)
        preds       = model.predict(img)
        class_index = int(np.argmax(preds[0]))
        label       = class_names[class_index]
        probs       = preds[0].tolist()
        confidence  = float(np.max(preds[0]))
        try:
            heatmap_b64, raw_heatmap = generate_gradcam(img)
        except Exception as _e:
            print(f"Grad-CAM outer: {_e}")
            heatmap_b64, raw_heatmap = None, None
        tumor_size = None
        if raw_heatmap is not None and label in ("Benign", "Malignant"):
            tumor_size = estimate_tumor_size(raw_heatmap)
        return jsonify({"prediction": label, "confidence": round(confidence, 4),
                        
                        "probabilities": probs,
                        "heatmap": heatmap_b64, "tumor_size": tumor_size})
    except Exception as e:
        print(f"Predict ERROR: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    print("Starting Flask server...")
    app.run(host="127.0.0.1", port=5000, debug=False, use_reloader=False)