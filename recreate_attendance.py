from backend.app import app
from backend.models import db, Attendance
from sqlalchemy import text

with app.app_context():
    db.session.execute(text('DROP TABLE IF EXISTS attendance'))
    db.session.commit()
    Attendance.__table__.create(db.engine)
    print("Successfully dropped and recreated the attendance table with the new schema.")
