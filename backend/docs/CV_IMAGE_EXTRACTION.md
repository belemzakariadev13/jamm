# CV Image Extraction (PyMuPDF + OpenCV + Cloudinary)

Overview
- A Python helper script at `scripts/extract_cv_images.py` extracts images from PDF CVs (or accepts single-image files), filters out small images (likely logos), optionally runs a lightweight face detector (Haar cascade), and uploads images to Cloudinary if credentials are set.

Environment
- Add Cloudinary credentials to `backend/.env` (see `.env.example`):
  - `CLOUDINARY_CLOUD_NAME`
  - `CLOUDINARY_API_KEY`
  - `CLOUDINARY_API_SECRET`
  - `CLOUDINARY_UPLOAD_PRESET` (optional)
- Toggle extraction: `ENABLE_CV_IMAGE_EXTRACTION=true`
- Optional face detection: `CV_FILTER_FACE_DETECTION=true`
- Adjust minimum image size: `CV_IMAGE_MIN_WIDTH` and `CV_IMAGE_MIN_HEIGHT`

Install Python deps
- In the `backend/` folder run:

  python3 -m pip install -r scripts/requirements.txt

Usage (CLI)
- Extract images from file and print JSON output:

  python3 scripts/extract_cv_images.py --input /path/to/cv.pdf --json-output --min-width 120 --min-height 120 --face-detection

Integration
- The job worker (`QueueService`) will run the script automatically when `ENABLE_CV_IMAGE_EXTRACTION=true` and will persist extracted images to the DB (`CvImages` model) linked to the created `Application` record.

Notes and troubleshooting
- The script will fall back to returning local file URLs (`file://...`) when Cloudinary credentials are not provided or upload fails.
- Haar cascade (`haarcascade_frontalface_default.xml`) is included with `opencv-python` packages (used when face detection is enabled).
- If you run into binary/library issues on Linux containers, prefer `opencv-python-headless` and ensure system packages (libjpeg, zlib) are available.
