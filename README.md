# SocialCMS — AI-Powered Social Media Content Management Platform

## Overview

SocialCMS is a full-stack social media content management platform built with React (frontend) and Flask/Python (backend), with PostgreSQL for data storage and Claude AI for content generation.

## Live URL
**http://68.183.191.208:8080**

---

## Features

### Frontend (React)
- **Top Navigation**: Platform switcher (Facebook, RedNote, Reddit, Twitter, LinkedIn)
- **Sidebar Tools**:
  - 📅 Content Planning Calendar — Visual calendar with drag-to-schedule
  - ✨ AI Content Generator — Claude-powered multi-platform content generation
  - 📊 Analytics — Charts, metrics, platform comparison
  - ⏰ Scheduling — Queue posts with status management
  - 📝 Drafts — Save & manage content drafts
- **JWT Authentication** — Register/Login with persistent sessions

### Backend (Flask/Python)
- REST API with JWT authentication
- Multi-platform content management (posts, drafts, scheduled)
- LLM content generation (Claude Sonnet)
- PostgreSQL with SQLAlchemy ORM
- Analytics with seeded demo data

---

## Project Structure

```
/root/socialcms/
├── backend/
│   ├── app.py              # Flask app factory
│   ├── wsgi.py             # Gunicorn entry point
│   ├── config.py           # Configuration
│   ├── app_extensions.py   # Flask extensions
│   ├── .env                # Environment variables
│   ├── models/
│   │   ├── user.py
│   │   ├── post.py
│   │   ├── draft.py
│   │   ├── scheduled_post.py
│   │   └── analytics.py
│   └── routes/
│       ├── auth.py         # /api/auth/*
│       ├── posts.py        # /api/posts/*
│       ├── drafts.py       # /api/drafts/*
│       ├── scheduled.py    # /api/scheduled/*
│       ├── analytics.py    # /api/analytics/*
│       └── generate.py     # /api/generate/*
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── hooks/useAuth.js
│   │   ├── services/api.js
│   │   ├── utils/platforms.js
│   │   ├── pages/
│   │   │   ├── LoginPage.js
│   │   │   └── Dashboard.js
│   │   └── components/
│   │       ├── Layout/      (TopNav, Sidebar)
│   │       ├── Calendar/
│   │       ├── Generator/
│   │       ├── Analytics/
│   │       ├── Scheduler/
│   │       └── Drafts/
│   └── build/              # Production build
├── gunicorn.conf.py
├── start.sh
└── README.md
```

---

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/me` | Update profile |

### Posts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/posts/` | List posts (filter by platform) |
| POST | `/api/posts/` | Create post |
| GET | `/api/posts/:id` | Get post |
| PUT | `/api/posts/:id` | Update post |
| DELETE | `/api/posts/:id` | Delete post |
| GET | `/api/posts/stats` | Post count by platform |

### Drafts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/drafts/` | List drafts |
| POST | `/api/drafts/` | Create draft |
| GET | `/api/drafts/:id` | Get draft |
| PUT | `/api/drafts/:id` | Update draft |
| DELETE | `/api/drafts/:id` | Delete draft |

### Scheduling
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/scheduled/` | List scheduled posts |
| POST | `/api/scheduled/` | Schedule a post |
| GET | `/api/scheduled/:id` | Get scheduled post |
| PUT | `/api/scheduled/:id` | Update scheduled post |
| DELETE | `/api/scheduled/:id` | Cancel scheduled post |
| GET | `/api/scheduled/calendar` | Calendar view (date range) |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/overview` | Overall metrics |
| GET | `/api/analytics/by-platform` | Metrics by platform |
| GET | `/api/analytics/top-posts` | Top performing posts |

### AI Generation
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generate/content` | Generate post content |
| POST | `/api/generate/hashtags` | Generate hashtags |
| POST | `/api/generate/improve` | Improve existing content |

---

## Configuration

Edit `/root/socialcms/backend/.env`:

```env
DATABASE_URL=postgresql://socialcms:socialcms_pass_2024@localhost:5432/socialcms
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
ANTHROPIC_API_KEY=your-api-key-here   # Required for real AI generation
```

---

## Deployment

### Start (manual)
```bash
# Ensure PostgreSQL is running
pg_isready

# Start backend
cd /root/socialcms/backend
gunicorn wsgi:application --bind 127.0.0.1:5000 --workers 2 --daemon

# Start nginx
/usr/sbin/nginx
```

### Using the startup script
```bash
/root/socialcms/start.sh
```

### Rebuild frontend
```bash
cd /root/socialcms/frontend
npm run build
```

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, React Router 7, Recharts, React Hot Toast |
| Backend | Flask 3, SQLAlchemy, Flask-JWT-Extended |
| Database | PostgreSQL 16 |
| AI | Anthropic Claude (claude-sonnet-4-5) |
| Server | Gunicorn + Nginx |
| Styling | Custom CSS (Sprout Social inspired) |
