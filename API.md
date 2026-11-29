# AERIS AI — REST API Reference

Base URL: `http://localhost:4000/api`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health check |
| `GET` | `/profile` | Fetch household profile & adaptive preferences |
| `PUT` | `/profile` | Update household profile, family members, or adaptive weights |
| `POST` | `/profile/demo/:cityId` | Switch between `delhi`, `pune`, `mumbai`, `bengaluru`, or `live` |
| `GET` | `/environment` | Fetch current environmental snapshot, forecast, stations & safety rules |
| `GET` | `/planner` | Fetch LifeSync AI daily routine |
| `POST` | `/planner/regenerate` | Regenerate LifeSync AI routine from current profile & AQI |
| `PATCH` | `/planner/:id/status` | Update status (`pending`, `completed`, `skipped`) & trigger adaptive learning |
| `POST` | `/planner/custom` | Add custom household activity |
| `POST` | `/airshield/assess` | Assess room-level indoor air risk & ventilation timing |
| `GET` | `/ecoswitch` | List personalised EcoSwitch alternatives with emission factors |
| `POST` | `/ecoswitch/adopt` | Log an adopted EcoSwitch action to ImpactX |
| `POST` | `/copilot/chat` | Send contextual query to AERIS Copilot |
| `GET` | `/impact` | Fetch ImpactX totals and verified action ledger |
| `GET` | `/community` | Fetch Community Pulse challenges & anonymised leaderboard |
| `POST` | `/community/:id/toggle` | Join or leave a community challenge |
| `GET` | `/alerts` | Fetch intelligent alerts |
| `PATCH` | `/alerts/:id/read` | Mark an alert as read |
