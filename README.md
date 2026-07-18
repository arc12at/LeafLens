# LeafLens

LeafLens is a premium IOT and AI-powered smart agriculture surveillance platform with real-time IoT monitoring and crop disease intelligence.

## Frontend

```bash
npm start
```

Routes:
- `/` dashboard
- `/envirosense` live Arduino sensor monitoring
- `/cropsense` AI crop disease detection

## Flask Backend

```bash
cd agri-ml-backend
pip install -r requirements-flask.txt
cp .env.example .env
python flask_app.py
```

APIs:
- `GET /api/sensors`
- `POST /api/detect-disease`
- `GET /api/history`
- `GET /api/history/<id>`
- `POST /api/save-detection`
- `DELETE /api/history/<id>`
- `GET /api/alerts`
- `POST /api/create-alert`
- `DELETE /api/alerts/<id>`
- `GET /api/sensor-history`
- `POST /api/save-sensor-data`

Socket.IO events:
- `sensor_update`
- `notification`

MongoDB Atlas is the primary database. Configure `MONGO_URI=mongodb+srv://...` in `agri-ml-backend/.env`.
