from backend.app import app
from backend.models import db, Attendance

with app.app_context():
    try:
        logs = Attendance.query.all()
        print("SUCCESS")
    except Exception as e:
        print("ERROR:", e)
