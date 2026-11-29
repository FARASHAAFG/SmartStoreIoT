# Phase 4 self-checkout backend

Install the dependencies with the Python interpreter that runs the app. From the repository root in PowerShell:

```powershell
python -m pip install -r Phase4/backend/requirements.txt
```

The self-checkout entry point is `Phase4/backend/SelfCheckout/app.py`. Set `SECRET_KEY` in the environment before starting it.

## Product images

- `POST /api/admin/products/<product_id>/image` requires the existing administrator session. Send one file in the multipart field `image`. The response includes `image_url`.
- `DELETE /api/admin/products/<product_id>/image` requires an administrator session. It removes the uploaded image and returns 204, including when the product already uses the placeholder.
- `GET /api/products/<product_id>/image` is public. It returns a JPEG, or a placeholder JPEG for an existing product without an upload. Unknown product IDs return 404.
- Uploads accept still JPEG, PNG, and WebP files up to 5 MiB and 20 megapixels. Pillow applies EXIF orientation, preserves the aspect ratio within 800 × 800 pixels, and saves a fresh JPEG. A new upload replaces the current image at the same URL.
- By default, images live in `Phase4/backend/SelfCheckout/instance/product_images/`, which is ignored by Git. Include this directory in backups and use persistent storage if deploying the app. Flask's `PRODUCT_IMAGE_DIR` config key can override the directory.
