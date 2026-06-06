import eventlet
eventlet.monkey_patch()

from flask import Flask, request, jsonify, send_from_directory
from flask_socketio import SocketIO, emit
from flask_cors import CORS
import json
import os
import time
import random

app = Flask(__name__)
app.config["SECRET_KEY"] = "iron-dome-2024"
CORS(app, origins="*")
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="eventlet")

SCORES_FILE = os.path.join(os.path.dirname(__file__), "scores.json")

# --------------- score helpers ---------------

def load_scores():
    if os.path.exists(SCORES_FILE):
        with open(SCORES_FILE) as f:
            return json.load(f)
    return []


def save_scores(scores):
    with open(SCORES_FILE, "w") as f:
        json.dump(scores, f, indent=2)


# --------------- active sessions ---------------
# { sid: { active, score, level, city_health, intercept_count, spawn_interval } }
sessions = {}


def missile_spawner(sid):
    """Background greenlet – spawns missiles for a session."""
    while sid in sessions and sessions[sid]["active"]:
        s = sessions[sid]
        interval_sec = s["spawn_interval"] / 1000.0
        eventlet.sleep(interval_sec)

        if sid not in sessions or not sessions[sid]["active"]:
            break

        s = sessions[sid]
        # At higher levels, sometimes send two missiles
        count = 1
        if s["level"] >= 4 and random.random() < (s["level"] - 3) * 0.12:
            count = 2

        for i in range(count):
            if i > 0:
                eventlet.sleep(random.uniform(0.3, 0.8))
            if sid not in sessions or not sessions[sid]["active"]:
                break

            missile = {
                "id": f"{int(time.time() * 1000)}_{random.randint(0, 9999)}",
                "startX": random.randint(60, 840),
                "startY": -25,
                "targetX": random.randint(80, 820),
                "targetY": 528,
                "speed": round(
                    1.0 + (s["level"] - 1) * 0.22 + random.uniform(0, 0.35), 2
                ),
            }
            socketio.emit("spawn_missile", missile, to=sid)


# --------------- socket events ---------------

@socketio.on("connect")
def on_connect():
    sid = request.sid
    print(f"[+] Client connected: {sid}")
    emit("connected", {"sid": sid})


@socketio.on("disconnect")
def on_disconnect():
    sid = request.sid
    if sid in sessions:
        sessions[sid]["active"] = False
        del sessions[sid]
    print(f"[-] Client disconnected: {sid}")


@socketio.on("start_game")
def on_start_game():
    sid = request.sid

    # Stop existing session
    if sid in sessions:
        sessions[sid]["active"] = False

    sessions[sid] = {
        "active": True,
        "score": 0,
        "level": 1,
        "city_health": 5,
        "intercept_count": 0,
        "spawn_interval": 2200,  # ms
    }

    emit("game_started", {
        "score": 0,
        "level": 1,
        "city_health": 5,
    })

    # Start background spawner
    eventlet.spawn(missile_spawner, sid)


@socketio.on("interception")
def on_interception(data):
    sid = request.sid
    if sid not in sessions:
        return

    s = sessions[sid]
    s["score"] += 100 * s["level"]
    s["intercept_count"] += 1

    # Level up every 5 successful interceptions
    new_level = (s["intercept_count"] // 5) + 1
    if new_level > s["level"]:
        s["level"] = new_level
        s["spawn_interval"] = max(500, 2200 - (s["level"] - 1) * 220)

    emit("score_update", {
        "score": s["score"],
        "level": s["level"],
        "intercept_count": s["intercept_count"],
    })


@socketio.on("city_hit")
def on_city_hit():
    sid = request.sid
    if sid not in sessions:
        return

    s = sessions[sid]
    s["city_health"] = max(0, s["city_health"] - 1)

    if s["city_health"] <= 0:
        s["active"] = False
        emit("game_over", {
            "score": s["score"],
            "level": s["level"],
        })
    else:
        emit("city_damaged", {"city_health": s["city_health"]})


# --------------- REST: leaderboard ---------------

@app.route("/api/scores", methods=["GET"])
def get_scores():
    scores = load_scores()
    scores.sort(key=lambda x: x["score"], reverse=True)
    return jsonify(scores[:10])


@app.route("/api/scores", methods=["POST"])
def post_score():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "No JSON body"}), 400

    scores = load_scores()
    scores.append({
        "name": str(data.get("name", "Anonymous"))[:20],
        "score": int(data.get("score", 0)),
        "level": int(data.get("level", 1)),
        "date": time.strftime("%Y-%m-%d"),
    })
    save_scores(scores)
    return jsonify({"success": True})


@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


# --------------- Serve React build ---------------
DIST_DIR = os.path.join(os.path.dirname(__file__), "dist")


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_react(path):
    full = os.path.join(DIST_DIR, path)
    if path and os.path.exists(full):
        return send_from_directory(DIST_DIR, path)
    return send_from_directory(DIST_DIR, "index.html")


if __name__ == "__main__":
    print("🚀 Iron Dome Server starting on http://0.0.0.0:5000")
    if not os.path.exists(DIST_DIR):
        print("⚠️  React build not found at backend/dist — run: cd frontend && npm run build")
    socketio.run(app, host="0.0.0.0", port=5000, debug=False)
