from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_bcrypt import Bcrypt
from backend.models import db
import os

app = Flask(__name__, static_folder='../frontend', static_url_path='')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///hostel.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = 'super-secret-key-hostel-hive' # Change in production

CORS(app)
db.init_app(app)
jwt = JWTManager(app)
bcrypt = Bcrypt(app)

@app.route('/')
def index():
    return app.send_static_file('index.html')

with app.app_context():
    db.create_all()

from backend.routes import api
app.register_blueprint(api, url_prefix='/api')

if __name__ == '__main__':
    app.run(debug=True, port=5000)

