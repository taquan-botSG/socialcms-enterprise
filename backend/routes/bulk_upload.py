import csv
import io
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.draft import Draft
from models.bulk_upload import BulkUpload
from models.user import User

bulk_bp = Blueprint("bulk", __name__, url_prefix="/api/bulk")


def get_current_user():
    return User.query.get(int(get_jwt_identity()))


VALID_PLATFORMS = {"twitter", "facebook", "instagram", "linkedin", "rednote", "reddit"}


@bulk_bp.route("/upload", methods=["POST"])
@jwt_required()
def upload_csv():
    """Upload CSV/TSV with bulk content"""
    user = get_current_user()
    
    if "file" not in request.files:
        # Try JSON body for direct data upload
        data = request.get_json() or {}
        if "rows" not in data:
            return jsonify({"error": "File or rows data required"}), 400
        rows = data["rows"]
        filename = "manual_upload"
    else:
        file = request.files["file"]
        filename = file.filename
        content = file.read().decode("utf-8", errors="replace")
        
        # Detect delimiter
        sniffer = csv.Sniffer()
        try:
            dialect = sniffer.sniff(content[:1024])
        except Exception:
            dialect = csv.excel
        
        reader = csv.DictReader(io.StringIO(content), dialect=dialect)
        rows = list(reader)
    
    # Create bulk upload record
    upload = BulkUpload(
        user_id=user.id,
        filename=filename,
        status="processing",
        total_rows=len(rows),
    )
    db.session.add(upload)
    db.session.flush()
    
    processed = 0
    failed = 0
    errors = []
    created_ids = []
    
    for i, row in enumerate(rows):
        try:
            # Flexible column names
            content_text = (
                row.get("content") or row.get("text") or 
                row.get("post_content") or row.get("body") or ""
            ).strip()
            
            if not content_text:
                errors.append({"row": i + 1, "error": "Empty content"})
                failed += 1
                continue
            
            # Parse platforms
            platforms_raw = (
                row.get("platforms") or row.get("platform") or 
                row.get("channels") or "twitter"
            ).strip()
            platforms = [p.strip().lower() for p in platforms_raw.split(",") if p.strip()]
            platforms = [p for p in platforms if p in VALID_PLATFORMS]
            if not platforms:
                platforms = ["twitter"]
            
            # Parse hashtags
            hashtags_raw = (row.get("hashtags") or row.get("tags") or "").strip()
            hashtags = [h.strip().lstrip("#") for h in hashtags_raw.split(",") if h.strip()]
            
            title = (row.get("title") or row.get("name") or content_text[:50]).strip()
            
            # Parse scheduled time if present
            scheduled_raw = (row.get("scheduled_at") or row.get("schedule") or "").strip()
            
            draft = Draft(
                user_id=user.id,
                platforms=platforms,
                title=title,
                content=content_text,
                hashtags=hashtags,
                approval_status="draft",
            )
            db.session.add(draft)
            db.session.flush()
            created_ids.append(draft.id)
            processed += 1
            
        except Exception as e:
            errors.append({"row": i + 1, "error": str(e)})
            failed += 1
    
    upload.processed_rows = processed
    upload.failed_rows = failed
    upload.errors = errors
    upload.created_posts = created_ids
    upload.status = "completed"
    upload.completed_at = datetime.now(timezone.utc)
    
    db.session.commit()
    return jsonify(upload.to_dict()), 201


@bulk_bp.route("/template", methods=["GET"])
@jwt_required()
def get_template():
    """Return a CSV template for bulk uploads"""
    template = "title,content,platforms,hashtags,scheduled_at\n"
    template += '"Product Launch","Exciting news! Our new product is here. Get yours today!","twitter,facebook","newproduct,launch,excited","2024-02-01 10:00"\n'
    template += '"Tips Post","5 tips to improve your workflow. Thread 👇","twitter","productivity,tips,workflow",""\n'
    template += '"Promotion","Limited time offer! 20% off this weekend only.","facebook,instagram","sale,discount,weekend","2024-02-03 09:00"\n'
    
    return jsonify({
        "template": template,
        "columns": [
            {"name": "title", "required": False, "description": "Post title/name"},
            {"name": "content", "required": True, "description": "Post content/text"},
            {"name": "platforms", "required": False, "description": "Comma-separated platforms (twitter, facebook, instagram, linkedin, rednote, reddit)"},
            {"name": "hashtags", "required": False, "description": "Comma-separated hashtags (without #)"},
            {"name": "scheduled_at", "required": False, "description": "Schedule datetime (YYYY-MM-DD HH:MM)"},
        ]
    })


@bulk_bp.route("/history", methods=["GET"])
@jwt_required()
def get_history():
    user = get_current_user()
    uploads = BulkUpload.query.filter_by(user_id=user.id).order_by(BulkUpload.created_at.desc()).limit(20).all()
    return jsonify([u.to_dict() for u in uploads])
