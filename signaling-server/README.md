# WebRTC Signaling Server & Real-Time Chat

A Node.js WebSocket signaling server for WebRTC voice calls and real-time chat messaging using Socket.IO.

## Overview

This signaling server handles:
1. **WebRTC Signaling**: Exchange of SDP offers/answers and ICE candidates between call participants
2. **Real-Time Chat**: Instant message delivery, typing indicators, read receipts
3. **Online Status**: Real-time online/offline status tracking

**Important:** This server handles ONLY real-time communication. All business logic (messages storage, call history) is handled by the PHP backend.

## Features

### Chat Features
- ✅ Real-time message delivery via WebSocket
- ✅ Typing indicators ("User is typing...")
- ✅ Read receipts (double tick)
- ✅ Online/offline status tracking
- ✅ Multiple conversation rooms

### Call Features
- ✅ WebRTC signaling (SDP offer/answer)
- ✅ ICE candidate relay
- ✅ Call room management
- ✅ P2P audio (direct browser-to-browser)

## Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                            HRMS Architecture                            │
├────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────┐         PHP REST API           ┌─────────────────┐   │
│  │   React     │  ◄──── (Shared Hosting) ────►  │   MySQL DB      │   │
│  │   Frontend  │  Call lifecycle, Auth          │   Call Records  │   │
│  └──────┬──────┘                                └─────────────────┘   │
│         │                                                               │
│         │ Socket.IO (WebSocket)                                        │
│         │                                                               │
│         ▼                                                               │
│  ┌─────────────┐                                                       │
│  │   Node.js   │  ◄──── (VPS) ────►  Signaling Only                   │
│  │   Server    │  No DB access, No business logic                      │
│  └─────────────┘                                                       │
│                                                                         │
│  ┌─────────────┐         P2P Audio             ┌─────────────┐        │
│  │  Browser A  │  ◄───── (WebRTC) ─────►       │  Browser B  │        │
│  │  (Caller)   │         Direct                │  (Receiver) │        │
│  └─────────────┘                               └─────────────┘        │
│                                                                         │
└────────────────────────────────────────────────────────────────────────┘
```

## Requirements

- Node.js 18+
- npm or yarn
- A VPS with open port (default: 8080)

## Installation

1. Upload the `signaling-server` folder to your VPS

2. Install dependencies:
```bash
cd signaling-server
npm install
```

3. Create `.env` file from example:
```bash
cp .env.example .env
```

4. Configure the server (edit `.env`):
- `JWT_SECRET` - **MUST** match your PHP backend's JWT secret
- `CORS_ORIGINS` - Add your frontend domains
- `PORT` - Default is 8080

5. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## Running as a Service (systemd)

Create `/etc/systemd/system/signaling-server.service`:

```ini
[Unit]
Description=WebRTC Signaling Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/signaling-server
ExecStart=/usr/bin/node /path/to/signaling-server/server.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Then enable and start:
```bash
sudo systemctl enable signaling-server
sudo systemctl start signaling-server
```

## Running with PM2 (Recommended)

Install PM2 globally:
```bash
npm install -g pm2
```

Start the server:
```bash
cd /path/to/signaling-server
pm2 start server.js --name "signaling-server"
pm2 save
pm2 startup
```

## Running with Supervisor

Create `/etc/supervisor/conf.d/signaling-server.conf`:

```ini
[program:signaling-server]
command=/usr/bin/node /path/to/signaling-server/server.js
directory=/path/to/signaling-server
autostart=true
autorestart=true
stderr_logfile=/var/log/signaling-server.err.log
stdout_logfile=/var/log/signaling-server.out.log
user=www-data
environment=NODE_ENV="production"
```

Then:
```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start signaling-server
```

## Using with SSL/TLS (WSS)

For production, you need WSS (WebSocket Secure). Options:

### Option 1: Nginx Reverse Proxy (Recommended)

```nginx
server {
    listen 443 ssl;
    server_name signaling.yourdomain.com;

    ssl_certificate /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400;
    }
}
```

### Option 2: Native Node.js SSL

Set these environment variables in `.env`:

```
SSL_ENABLED=true
SSL_CERT_PATH=/path/to/fullchain.pem
SSL_KEY_PATH=/path/to/privkey.pem
```

## Frontend Configuration

Set the environment variable in your frontend `.env`:

```
VITE_SIGNALING_URL=https://signaling.yourdomain.com
```

For local development:
```
VITE_SIGNALING_URL=http://localhost:8080
```

## Message Flow

### Complete Call Flow

1. **Caller initiates call** via PHP API → Call record created in DB
2. **Receiver polls** PHP API → Sees incoming call notification
3. **Receiver accepts** via PHP API → Call status updated to "ongoing"
4. **Both users connect** to Node.js signaling server
5. **Caller sends offer** → Relayed to receiver
6. **Receiver sends answer** → Relayed to caller
7. **ICE candidates exchanged** → P2P connection established
8. **Audio flows directly** between browsers (WebRTC)
9. **Either user ends call** → PHP API updates record, signaling notifies peer

```
  Caller                  PHP API                  Node.js                Receiver
    │                        │                        │                        │
    │─── initiateCall() ────►│                        │                        │
    │◄── call_id ───────────│                        │                        │
    │                        │                        │                        │
    │                        │◄─ checkIncomingCall ──│                        │
    │                        │── incoming call ──────►│                        │
    │                        │                        │                        │
    │                        │◄─── acceptCall() ─────│                        │
    │                        │                        │                        │
    │─── connect(token) ────────────────────────────►│                        │
    │◄── auth_success ──────────────────────────────│                        │
    │                        │                        │◄── connect(token) ────│
    │                        │                        │─── auth_success ──────►│
    │                        │                        │                        │
    │─── join_call ─────────────────────────────────►│                        │
    │                        │                        │◄── join_call ─────────│
    │◄── call_connected ────────────────────────────│── call_connected ─────►│
    │                        │                        │                        │
    │─── offer ─────────────────────────────────────►│── offer ──────────────►│
    │◄── answer ────────────────────────────────────│◄── answer ─────────────│
    │                        │                        │                        │
    │◄────────────── ICE candidates ────────────────────────────────────────►│
    │                        │                        │                        │
    │◄═══════════════════ P2P Audio (WebRTC) ══════════════════════════════►│
    │                        │                        │                        │
```

## Socket.IO Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `auth` | Client → Server | Authenticate with JWT token |
| `auth_success` | Server → Client | Authentication successful |
| `auth_error` | Server → Client | Authentication failed |
| `join_call` | Client → Server | Join a call room |
| `joined_call` | Server → Client | Confirm joined call |
| `peer_joined` | Server → Client | Other participant joined |
| `call_connected` | Server → Clients | Both participants joined |
| `offer` | Client ↔ Server | SDP offer relay |
| `answer` | Client ↔ Server | SDP answer relay |
| `ice_candidate` | Client ↔ Server | ICE candidate relay |
| `busy` | Client → Server | User is busy |
| `user_busy` | Server → Client | Other user is busy |
| `leave_call` | Client → Server | Leave the call |
| `call_ended` | Server → Clients | Call has ended |
| `error` | Server → Client | Error message |

## Health Check

The server exposes a health check endpoint:

```
GET http://localhost:8080/health
```

Response:
```json
{
  "status": "ok",
  "connections": 2,
  "activeRooms": 1,
  "uptime": 3600
}
```

## Troubleshooting

### Connection refused
- Check if the server is running: `pm2 status` or `sudo systemctl status signaling-server`
- Check firewall: `sudo ufw allow 8080/tcp`
- Verify Node.js is installed: `node --version`

### Authentication failed
- Verify `JWT_SECRET` in `.env` matches your PHP backend's secret exactly
- Check token expiration
- Ensure the token payload has `user_id`, `id`, or `sub` field

### WebRTC connection failed
- Check browser console for ICE candidate errors
- Ensure STUN servers are reachable (try different STUN servers)
- For symmetric NAT or restrictive firewalls, you may need TURN servers

### CORS errors
- Add your frontend domain to `CORS_ORIGINS` in `.env`
- Restart the signaling server after changing configuration

## Security Notes

1. Always use HTTPS/WSS in production (via Nginx reverse proxy or native SSL)
2. JWT tokens are validated on every connection
3. Users can only signal within their authorized call rooms (scoped by callId, callerId, receiverId)
4. No database access from signaling server - all business logic stays in PHP
5. Audio data never passes through the server (P2P only)
4. Call rooms are scoped by call_id, caller_id, and receiver_id
