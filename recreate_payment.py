import os
from backend.app import app
from backend.models import db, Payment

# Force instance path to be absolute just in case
print("Instance path:", app.instance_path)
with app.app_context():
    print("Database URI:", app.config['SQLALCHEMY_DATABASE_URI'])
    Payment.__table__.drop(db.engine, checkfirst=True)
    Payment.__table__.create(db.engine)
    print("Payment table dropped and recreated successfully.")
