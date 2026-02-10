#!/usr/bin/env python3
import argparse
import json
import os
import sys
import tempfile
from pathlib import Path

# External deps: fitz (PyMuPDF), Pillow, numpy, opencv-python-headless, cloudinary

parser = argparse.ArgumentParser(description='Extract images from a CV PDF and optionally upload to Cloudinary')
parser.add_argument('--input', required=True, help='Input file path (PDF or image)')
parser.add_argument('--min-width', type=int, default=100)
parser.add_argument('--min-height', type=int, default=100)
parser.add_argument('--face-detection', action='store_true')
parser.add_argument('--json-output', action='store_true', help='Print JSON array of extracted image metadata to stdout')
args = parser.parse_args()

INPUT = Path(args.input)
MIN_W = args.min_width
MIN_H = args.min_height
FACE = args.face_detection
JSON_OUT = args.json_output

# Lazy imports
try:
    import fitz  # PyMuPDF
    from PIL import Image
    import numpy as np
except Exception as e:
    print(f'Error importing required modules: {e}', file=sys.stderr)
    sys.exit(2)

HAS_CLOUD = False
try:
    import cloudinary
    import cloudinary.uploader
    HAS_CLOUD = True
except Exception:
    HAS_CLOUD = False

HAS_CV2 = False
if FACE:
    try:
        import cv2
        HAS_CV2 = True
    except Exception:
        HAS_CV2 = False

# Simple helper to detect faces if CV2 is available
haar_cascade = None
if FACE and HAS_CV2:
    try:
        haar_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    except Exception:
        haar_cascade = None

out = []

# Helper: upload image (if Cloudinary available and env set), otherwise return local path
def upload_image_local(path: Path):
    if HAS_CLOUD and os.getenv('CLOUDINARY_CLOUD_NAME') and os.getenv('CLOUDINARY_API_KEY') and os.getenv('CLOUDINARY_API_SECRET'):
        try:
            cloudinary.config(cloud_name=os.getenv('CLOUDINARY_CLOUD_NAME'), api_key=os.getenv('CLOUDINARY_API_KEY'), api_secret=os.getenv('CLOUDINARY_API_SECRET'))
            res = cloudinary.uploader.upload(str(path), folder=os.getenv('CLOUDINARY_UPLOAD_PRESET', 'gaya_cv_images'))
            return res.get('secure_url') or res.get('url')
        except Exception as e:
            # Fallback to local path
            print(f'Cloudinary upload failed: {e}', file=sys.stderr)
            return f'file://{path}'
    return f'file://{path}'

# If input is an image (jpg/png), treat as single attachment
if INPUT.suffix.lower() in ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tiff']:
    # Open and check size
    img = Image.open(INPUT)
    w, h = img.size
    if w >= MIN_W and h >= MIN_H:
        is_face = False
        if FACE and HAS_CV2 and haar_cascade is not None:
            arr = np.array(img.convert('RGB'))
            gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
            faces = haar_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4)
            is_face = len(faces) > 0
        url = upload_image_local(INPUT)
        out.append({'filename': INPUT.name, 'url': url, 'width': w, 'height': h, 'is_face': is_face})

else:
    # Assume PDF: extract images using PyMuPDF
    try:
        doc = fitz.open(str(INPUT))
        saved = set()
        for page_index in range(len(doc)):
            page = doc[page_index]
            images = page.get_images(full=True)
            for img_index, img in enumerate(images):
                xref = img[0]
                if xref in saved:
                    continue
                saved.add(xref)
                pix = fitz.Pixmap(doc, xref)
                if pix.n < 4:  # GRAY or RGB
                    mode = "RGB"
                else:
                    mode = "RGBA"
                with tempfile.NamedTemporaryFile(delete=False, suffix='.png') as tf:
                    path = Path(tf.name)
                    if pix.n < 4:
                        # RGB
                        img_pil = Image.frombytes('RGB', [pix.width, pix.height], pix.samples)
                    else:
                        # CMYK/with alpha
                        img_pil = Image.frombytes('RGBA', [pix.width, pix.height], pix.samples)
                    w, h = img_pil.size
                    if w < MIN_W or h < MIN_H:
                        # skip small images (likely logos or decorations)
                        continue
                    img_pil.save(path, format='PNG')
                    is_face = False
                    if FACE and HAS_CV2 and haar_cascade is not None:
                        arr = np.array(img_pil.convert('RGB'))
                        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
                        faces = haar_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4)
                        is_face = len(faces) > 0
                    url = upload_image_local(path)
                    out.append({'filename': path.name, 'url': url, 'width': w, 'height': h, 'is_face': is_face})
    except Exception as e:
        print(f'PDF image extraction error: {e}', file=sys.stderr)
        sys.exit(3)

# Print results
if JSON_OUT:
    print(json.dumps(out))
else:
    for i in out:
        print(f"{i['filename']} -> {i['url']} (w={i['width']} h={i['height']} face={i['is_face']})")

sys.exit(0)
