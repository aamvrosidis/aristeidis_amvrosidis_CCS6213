# Conduit API — RealWorld Backend (Node.js / Express / MongoDB / Redis)

An original, from-scratch implementation of the [RealWorld](https://github.com/gothinkster/realworld)
("Conduit") backend specification: a social blogging platform with JWT authentication, article
CRUD, following, favoriting, comments, Redis caching, and Redis Pub/Sub event messaging.

See **`Technical_Report.md`** for the architecture, database, caching/messaging, and
self-reflection write-up required by the assignment.

## Stack

- **Runtime:** Node.js (>=18) + Express.js
- **Database:** MongoDB via Mongoose
- **Cache / Messaging:** Redis (node-redis v4) — used both for response caching and Pub/Sub
- **Auth:** JSON Web Tokens (`Authorization: Token <jwt>`) + bcrypt password hashing

## Project structure

```
server.js                       # entry point: connects Mongo/Redis, starts subscribers, listens
src/
  app.js                        # Express app: middleware + route mounting
  config/
    db.js                       # Mongoose connection
    redis.js                    # Redis client + subscriber-connection factory
  models/                       # Mongoose schemas (User, Article, Comment)
  middleware/
    auth.js                     # requireAuth / attachUserIfPresent JWT guards
    errorHandler.js             # centralised error -> JSON error mapping
  controllers/                  # business logic per resource
  routes/                       # Express routers per resource, mounted under /api
  services/
    cache.service.js            # cache-aside get/set + pattern invalidation
    pubsub.service.js           # publish/subscribe wrapper
  subscribers/
    notification.subscriber.js  # example event consumer
  utils/                        # ApiError, asyncHandler, slug generator
```

## Setup

```bash
cp .env.example .env      # edit MONGODB_URI / REDIS_URL / JWT_SECRET as needed
npm install
npm run dev                # nodemon, or `npm start` for plain node
```

Requires a running MongoDB instance and a running Redis instance reachable at the URLs in `.env`.

## API overview

All routes are prefixed with `/api`. Auth uses `Authorization: Token <jwt>`.

| Method | Path                              | Auth      | Description                    |
|--------|-----------------------------------|-----------|---------------------------------|
| POST   | /users                            | none      | Register                        |
| POST   | /users/login                      | none      | Login                           |
| GET    | /user                             | required  | Current user                    |
| PUT    | /user                             | required  | Update current user             |
| GET    | /profiles/:username               | optional  | View profile                    |
| POST   | /profiles/:username/follow        | required  | Follow user                     |
| DELETE | /profiles/:username/follow        | required  | Unfollow user                   |
| GET    | /articles                         | optional  | List articles (filter/paginate) |
| GET    | /articles/feed                    | required  | Articles by followed users      |
| GET    | /articles/:slug                   | optional  | Get one article                 |
| POST   | /articles                         | required  | Create article                  |
| PUT    | /articles/:slug                   | required  | Update own article              |
| DELETE | /articles/:slug                   | required  | Delete own article              |
| POST   | /articles/:slug/favorite          | required  | Favorite article                |
| DELETE | /articles/:slug/favorite          | required  | Unfavorite article               |
| GET    | /articles/:slug/comments          | optional  | List comments                   |
| POST   | /articles/:slug/comments          | required  | Add comment                     |
| DELETE | /articles/:slug/comments/:id      | required  | Delete own comment              |
| GET    | /tags                             | none      | List distinct tags              |

This matches the official RealWorld API spec, so the published Postman/Insomnia collections for
the spec can be pointed at this server directly.

## Caching & messaging at a glance

- `GET /articles`, `GET /articles/feed`, and `GET /tags` are cached in Redis (cache-aside) and
  respond with an `X-Cache: HIT|MISS` header so the behaviour is observable.
- Mutations (create/update/delete article, favorite/unfavorite) invalidate the relevant cached
  keys via a `SCAN`-based pattern delete.
- Creating an article publishes `article:created`; following a user publishes `user:followed`.
  `src/subscribers/notification.subscriber.js` shows a decoupled consumer of both events.

Full rationale for TTLs, key design, and the publisher/subscriber structure is in
`Technical_Report.md`.
