from backend.app import app
from backend.models import db, Attendance

with app.app_context():
    Attendance.__table__.drop(db.engine, checkfirst=True)
    Attendance.__table__.create(db.engine)
    print("Attendance table dropped and created!")
