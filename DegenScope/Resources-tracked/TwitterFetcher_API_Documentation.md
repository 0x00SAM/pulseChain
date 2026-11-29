# TwitterFetcher API Documentation

> TwitterFetcher API is a scalable and reliable API that provides user profile monitoring and webhook notifications for Twitter (X). The service implements a SocialData-compatible interface, allowing you to retrieve user profiles, follower/following lists, community memberships, list timelines, and receive real-time notifications when monitored users or monitored lists emit new tweets. This ensures seamless integration with your application while maintaining compatibility with SocialData API clients.

> Scope note: this is the **shared downstream API** used by TwitGram and DegenScope customers. It is intentionally broader than the customer-only `/customer/docs` OpenAPI surface and includes shared monitor lifecycle routes such as `/monitors/list-tweets`, shared launchpad endpoints, default-webhook management, and billing-intent lookup.

## README

### How to Use This Documentation

This documentation is intended for:

- **Backend engineers** maintaining or integrating with the TwitterFetcher service
- **SDK implementers** building client libraries
- **Integrators** (e.g., TwitGram team) connecting applications to the API

### Documentation Structure

- **Getting Started**: Quick authentication guide and basic usage
- **Differences from SocialData**: Key behavioral differences from SocialData API
- **Authentication & Rate Limits**: Security and usage policies
- **Data API Endpoints**: User profile, relationship data, and community membership retrieval
- **Monitor Lifecycle**: Creating and managing user/list tweet monitoring webhooks
- **Shared Customer Convenience Routes**: Default webhook management and billing-intent lookup
- **Webhooks**: Real-time notification payload structure
- **Models**: Pydantic model schemas for requests and responses
- **Examples**: Runnable code samples in multiple languages

### Filing Issues

If you encounter issues or have questions:

- Email support at: support@twitgram.xyz
- Include relevant request/response details
- Reference specific endpoint paths and error codes

## Table of Contents

1. [Getting Started](#getting-started)
2. [Scope and Audience](#scope-and-audience)
3. [Differences from SocialData](#differences-from-socialdata)
4. [Authentication](#authentication)
5. [Rate Limits](#rate-limits)
6. [Errors](#errors)
7. [Data API Endpoints](#data-api-endpoints)
8. [Monitor Lifecycle Endpoints](#monitor-lifecycle-endpoints)
9. [Webhooks](#webhooks)
10. [Models](#models)
11. [Examples](#examples)
12. [Test and Validation](#test-and-validation)
13. [Changelog & Stability](#changelog--stability)

---

## Getting Started

### Base URL

Production: `https://data.twitgram.xyz`

All API endpoints are relative to this base URL.

## Scope and Audience

Use this document when you are integrating a downstream product against the shared runtime contract, especially for:

- TwitGram production integrations
- DegenScope production integrations
- Internal/operator-managed customers using the wider shared API surface

If you need the narrower customer-only docs experience, use the runtime `/customer/docs` surface instead. That customer OpenAPI intentionally excludes some shared routes, including `/monitors/list-tweets`, even though the runtime route still exists here for downstream products.

### Quick Start

To make your first API call:

1. Obtain an API key from your account dashboard
2. Include it in the `Authorization` header as `Bearer YOUR_API_KEY`
3. Make a request to any endpoint

#### Example: Get a user profile

```bash
curl "https://data.twitgram.xyz/twitter/user/44196397" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Accept: application/json"
```

#### Example: Create a tweet monitor

```bash
curl -X POST "https://data.twitgram.xyz/monitors/user-tweets" \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{
      "user_id": 44196397,
      "tier": "pro",
      "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/tweets"}]
    }'
```

#### Example: Create a list tweets monitor

```bash
curl -X POST "https://data.twitgram.xyz/monitors/list-tweets" \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{
      "list_id": "1663952574850953216",
      "tier": "pro",
      "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/list-tweets"}]
    }'
```

#### Example: Get user's community memberships

```bash
curl "https://data.twitgram.xyz/twitter/user/44196397/communities/memberships-timeline?count=5" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

#### Example: Get list details and members

```bash
# Get list metadata
curl "https://data.twitgram.xyz/twitter/lists/show?id=1663952574850953216" \
    -H "Authorization: Bearer YOUR_API_KEY"

# Get list members (paginated)
curl "https://data.twitgram.xyz/twitter/lists/members?id=1663952574850953216" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

## Differences from SocialData

TwitterFetcher implements a SocialData-compatible interface with the following key differences:

### Required `tier` Field for Monitors

- **SocialData**: `tier` is optional; defaults to a standard polling interval
- **TwitterFetcher**: `tier` is **required** when creating monitors
  - Prevents accidental downgrade of high-tier users to slower polling
  - Shared downstream/customer Bearer ingress currently normalizes monitor create/update requests to `pro`; send `pro` in new integrations unless you are intentionally using an older internal flow.
  - Launchpad polling cadence is runtime-managed separately from the classic user/list polling tiers.

### Poll Interval Calculation

- **SocialData**: Uses fixed intervals configured per deployment
- **TwitterFetcher**: Poll intervals are dynamically calculated from tier + settings
  - `free`: 90 seconds
  - `basic`: 30 seconds
  - `tester`: 7 seconds
  - `standard`: 1.75 seconds
  - `advanced`: 1.75 seconds
  - `enterprise`: 1.75 seconds

### Batch vs Single User Lookup Behavior

- **POST /twitter/users-by-id** (batch): Always returns HTTP 200, omits deleted/suspended users
- **GET /twitter/user/{user_id}** (single): Returns HTTP 404 for deleted/suspended users
- TwitGram detects account deletions by comparing requested vs returned user IDs

### Limited Endpoint Coverage

TwitterFetcher currently implements:

- User profile endpoints (single + batch lookup, followers, following)
- Communities memberships timeline endpoints (single user communities)
- Monitor management endpoints (create, get, update tier/destinations, delete)
- Tweet search endpoints (advanced search with all Twitter operators)
- List tweet monitoring endpoints and real-time list timeline webhook delivery

**Not implemented** (compared to SocialData):

- Individual tweet retrieval
- Tweet comments/quotes/retweeters
- User mentions, highlights, lists
- Spaces

### Webhook Meta Structure

- **TwitterFetcher** includes `monitored_id_str` in webhook `meta` field
- Useful for correlating webhook events with monitors across `user_tweets`, `list_tweets`, and `community_memberships`
- `PATCH /monitors/{monitor_id}` supports partial updates using `tier` and/or `destinations`

---

## Authentication

### Overview

TwitterFetcher uses Bearer token authentication. All API requests must include an `Authorization` header with your API key.

### Obtaining Your API Key

1. Sign up or log in at the TwitGram dashboard
2. Navigate to API settings
3. Generate an API key
4. **Keep it confidential** - treat it like a password

### Using Your API Key

Include your API key in the `Authorization` header with the `Bearer` prefix:

```
Authorization: Bearer YOUR_API_KEY
```

**Example:**

```bash
curl "https://data.twitgram.xyz/twitter/user/elonmusk" \
    -H "Authorization: Bearer your_api_key_here" \
    -H "Accept: application/json"
```

### API Key Management

- **API keys do not expire** unless manually revoked
- You can generate new keys at any time
- Revoking a key immediately blocks all requests using it
- **For customers**: You'll receive a single API key
  - TwitterFetcher tracks usage per API key for billing purposes
  - Multiple API keys (primary, polling, status) are used internally by TwitGram for bill tracking, following SocialData's pattern

### Security Notes

- **Never expose your API key publicly** (e.g., in client-side code, public repositories)
- Use environment variables or secure vaults to store keys
- Rotate keys periodically for enhanced security

---

## Rate Limits

### Rate Limit Policy

Each API key is limited to **120 requests per minute**, shared across all endpoints.

### How It Works

TwitterFetcher uses a **token bucket algorithm**:

- Each API key starts with 120 tokens
- Each request consumes 1 token
- Tokens refill at a rate of **2 per second** (120/60)
- Requests without available tokens receive HTTP 429

### Exceeding the Limit

If you exceed the rate limit, you'll receive:

**HTTP 429 Too Many Requests**

```json
{
  "detail": "Rate limit exceeded"
}
```

**Recommended**: Implement exponential backoff when you receive a 429 response.

### Increasing Your Rate Limit

Contact support@twitgram.xyz if you need higher rate limits. Rate limit increases are provided at no extra charge for high-volume applications.

---

## Errors

TwitterFetcher uses conventional HTTP response codes to indicate success or failure.

### HTTP Status Code Summary

| Code | Status                | Description                                     |
| ---- | --------------------- | ----------------------------------------------- |
| 200  | OK                    | Request succeeded                               |
| 401  | Unauthorized          | Invalid or missing API key                      |
| 404  | Not Found             | Resource doesn't exist (user, monitor)          |
| 422  | Unprocessable Content | Validation error (e.g., missing required field) |
| 429  | Too Many Requests     | Rate limit exceeded                             |
| 502  | Bad Gateway           | Upstream service error (retry recommended)      |

### Error Response Format

Error responses include a `detail` field with a human-readable message:

```json
{
  "detail": "Error description here"
}
```

### Common Errors

**401 Unauthorized**

- Missing `Authorization` header
- Malformed header (missing `Bearer ` prefix)
- Invalid API key

**404 Not Found**

- User profile not found or suspended (single user endpoint only)
- Monitor ID doesn't exist

**422 Unprocessable Content**

- Missing required fields (e.g., `tier` when creating a monitor)
- Neither `user_id` nor `user_screen_name` provided

**429 Too Many Requests**

- Exceeded 120 requests per minute
- Implement exponential backoff

**502 Bad Gateway**

- Upstream Rettiwt-API service timeout or error
- Retry the request after a short delay

---

## Data API Endpoints

These endpoints retrieve user profile information and social relationships.

### POST /twitter/users-by-id

Batch lookup of users by ID. Maximum 100 IDs per request.

#### Request

- **Method**: `POST`
- **Path**: `/twitter/users-by-id`
- **Headers**:
  - `Authorization`: Bearer token (required)
  - `Content-Type`: application/json

**Body**:

```json
{
  "ids": [44196397, 1319287761048723458]
}
```

| Field | Type  | Required | Description                |
| ----- | ----- | -------- | -------------------------- |
| ids   | array | Yes      | Twitter user IDs (max 100) |

#### Response

**Status**: 200 OK (always, even if all users are deleted/suspended)

```json
{
  "users": [
    {
      "id": 44196397,
      "id_str": "44196397",
      "name": "Elon Musk",
      "screen_name": "elonmusk",
      "followers_count": 166213974,
      ...
    }
  ]
}
```

#### Critical Behavior

- **Always returns HTTP 200**, even if all users are deleted/suspended
- Deleted/suspended users are **silently omitted** from the response
- Empty `users` array is a valid response
- TwitGram detects deletions by comparing requested IDs vs returned IDs

#### Example

```bash
curl -X POST "https://data.twitgram.xyz/twitter/users-by-id" \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"ids": [44196397, 1319287761048723458]}'
```

---

### GET /twitter/user/{user_id}

Look up a single user by numeric user ID.

#### Request

- **Method**: `GET`
- **Path**: `/twitter/user/{user_id}`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| user_id | integer | Yes | Numeric Twitter user ID |

#### Response

**Status**: 200 OK

```json
{
  "id": 44196397,
  "id_str": "44196397",
  "name": "Elon Musk",
  "screen_name": "elonmusk",
  "location": "𝕏Ð",
  "url": null,
  "description": "",
  "protected": false,
  "verified": true,
  "followers_count": 166213974,
  "friends_count": 506,
  "listed_count": 149577,
  "favourites_count": 37987,
  "statuses_count": 34934,
  "created_at": "2009-06-02T20:12:29.000000Z",
  "profile_banner_url": "https://pbs.twimg.com/profile_banners/44196397/1690621312",
  "profile_image_url_https": "https://pbs.twimg.com/profile_images/1683325380441128960/yRsRRjGO_normal.jpg",
  "can_dm": false
}
```

#### Critical Behavior Difference

- Single user endpoint returns **HTTP 404** for deleted/suspended users
- This is **different** from batch endpoint which returns 200

#### Example

```bash
curl "https://data.twitgram.xyz/twitter/user/44196397" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### GET /twitter/followers/list

Get paginated list of users who follow a specific account.

#### Request

- **Method**: `GET`
- **Path**: `/twitter/followers/list`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| user_id | integer | Yes | Target user's numeric ID |
| cursor | string | No | Pagination cursor from previous response |

#### Response

**Status**: 200 OK

```json
{
  "next_cursor": "DAACCgACGC12FhmAJxAKAAMYLXYWGX...",
  "users": [
    {
      "id": 123456789,
      "id_str": "123456789",
      "name": "Example User",
      "screen_name": "exampleuser",
      ...
    }
  ]
}
```

| Field       | Type         | Description                                  |
| ----------- | ------------ | -------------------------------------------- |
| next_cursor | string\|null | Cursor for next page, `null` if no more data |
| users       | array        | List of user objects (up to 100)             |

#### Pagination

1. **First request**: Omit `cursor` parameter
2. **Subsequent requests**: Use `next_cursor` from previous response
3. **End of data**: `next_cursor` is `null`

**Important**: Cursor values are opaque strings. Pass through unchanged - do not parse or modify.

#### Example

```bash
# First page
curl "https://data.twitgram.xyz/twitter/followers/list?user_id=44196397" \
    -H "Authorization: Bearer YOUR_API_KEY"

# Next page
curl "https://data.twitgram.xyz/twitter/followers/list?user_id=44196397&cursor=DAACCgACGC12FhmAJxAKAAMYLXYWGX..." \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### GET /twitter/friends/list

Get paginated list of users that a specific account follows.

**Note**: "friends" is Twitter's term for "following" (accounts the user follows).

#### Request

- **Method**: `GET`
- **Path**: `/twitter/friends/list`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| user_id | integer | Yes | Target user's numeric ID |
| cursor | string | No | Pagination cursor from previous response |

#### Response

Same structure as `/twitter/followers/list`:

```json
{
  "next_cursor": "DAACCgACGC12FhmAJxAKAAMYLXYWGX...",
  "users": [ ... ]
}
```

Pagination pattern is identical to the followers endpoint.

#### Example

```bash
curl "https://data.twitgram.xyz/twitter/friends/list?user_id=44196397" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### GET /twitter/lists/show

Get list details by list ID.

#### Request

- **Method**: `GET`
- **Path**: `/twitter/lists/show`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Target list ID (numeric string, e.g. "1663952574850953216") |

#### Response

**Status**: 200 OK

```json
{
  "id": 1663952574850953216,
  "id_str": "1663952574850953216",
  "name": "AI Builders",
  "description": "Curated list of AI researchers and builders",
  "created_at": "2023-05-31T14:23:45.000000Z",
  "created_by_user_id_str": "44196397",
  "member_count": 128,
  "subscriber_count": 42,
  "is_following": false,
  "is_member": false
}
```

| Field                  | Type    | Description                                         |
| ---------------------- | ------- | --------------------------------------------------- |
| id                     | integer | Numeric list identifier                             |
| id_str                 | string  | List ID as string - use for storage                 |
| name                   | string  | Display name of the list                            |
| description            | string  | List description (may be empty string)              |
| created_at             | string  | ISO 8601 timestamp of list creation                 |
| created_by_user_id_str | string  | User ID of list creator (as string)                 |
| member_count           | integer | Number of users in the list                         |
| subscriber_count       | integer | Number of users subscribed to the list              |
| is_following           | boolean | Whether authenticated user follows this list        |
| is_member              | boolean | Whether authenticated user is a member of this list |

**Note**: All fields use snake_case for consistency with other SocialData endpoints (users, communities, tweets).

#### Caching Behavior

- **Cache TTL**: 300 seconds (5 minutes)
- **Cache key**: `list_details:{id}`
- Cache is transparent to caller - responses are identical whether from cache or upstream

#### Pricing

- **Cost**: $0.0002 per request (flat rate, regardless of cache hit)

#### Error Responses

| Status | Description                                  |
| ------ | -------------------------------------------- |
| 400    | Bad Request - invalid input from upstream    |
| 401    | Unauthorized - invalid or missing API key    |
| 404    | List not found                               |
| 429    | Rate limited                                 |
| 502    | Bad Gateway - upstream server error          |
| 503    | Service Unavailable - API capacity exhausted |
| 504    | Gateway Timeout                              |

#### Example

```bash
curl "https://data.twitgram.xyz/twitter/lists/show?id=1663952574850953216" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### GET /twitter/lists/members

Get paginated list members by list ID.

#### Request

- **Method**: `GET`
- **Path**: `/twitter/lists/members`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Target list ID (numeric string, e.g. "1663952574850953216") |
| cursor | string | No | Pagination cursor from previous response |

#### Response

**Status**: 200 OK

```json
{
  "next_cursor": "DAABCgAB...",
  "users": [
    {
      "id": 44196397,
      "id_str": "44196397",
      "name": "Elon Musk",
      "screen_name": "elonmusk",
      "location": "𝕏Ð",
      "description": "",
      "protected": false,
      "verified": true,
      "followers_count": 166213974,
      "friends_count": 506,
      "listed_count": 149577,
      "favourites_count": 37987,
      "statuses_count": 34934,
      "created_at": "2009-06-02T20:12:29.000000Z",
      "profile_banner_url": "https://pbs.twimg.com/profile_banners/44196397/...",
      "profile_image_url_https": "https://pbs.twimg.com/profile_images/...",
      "can_dm": false
    }
  ]
}
```

| Field       | Type         | Description                                                                      |
| ----------- | ------------ | -------------------------------------------------------------------------------- |
| next_cursor | string\|null | Cursor for next page, `null` if no more data                                     |
| users       | array        | List of SocialDataUser objects (see single user endpoint for full field details) |

#### Pagination

1. **First request**: Omit `cursor` parameter
2. **Subsequent requests**: Pass `next_cursor` from previous response as `cursor`
3. **End of data**: `next_cursor` is `null`

**Important**: Cursor values are opaque strings. Pass through unchanged - do not parse or modify.

#### Caching Behavior

- **First page only**: Cache TTL 120 seconds (2 minutes)
- **Cache key**: `list_members:first_page:{id}`
- **Paginated requests**: Cursor-based requests bypass cache and always hit upstream
- Cache is transparent to caller - responses are identical whether from cache or upstream

#### Pricing

- **Cost**: $0.0002 per user returned (metered per response)

#### Error Responses

| Status | Description                                  |
| ------ | -------------------------------------------- |
| 400    | Bad Request - invalid input from upstream    |
| 401    | Unauthorized - invalid or missing API key    |
| 404    | List not found                               |
| 429    | Rate limited                                 |
| 502    | Bad Gateway - upstream server error          |
| 503    | Service Unavailable - API capacity exhausted |
| 504    | Gateway Timeout                              |

#### Example

```bash
# First page
curl "https://data.twitgram.xyz/twitter/lists/members?id=1663952574850953216" \
    -H "Authorization: Bearer YOUR_API_KEY"

# Next page
curl "https://data.twitgram.xyz/twitter/lists/members?id=1663952574850953216&cursor=DAABCgAB..." \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### GET /twitter/user/{user_id}/communities/memberships-timeline

Get communities associated with a user by numeric user ID.

#### Request

- **Method**: `GET`
- **Path**: `/twitter/user/{user_id}/communities/memberships-timeline`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| user_id | string | Yes | Numeric Twitter user ID |

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| count | integer | No | Number of communities per page (1-50, default 20) |
| cursor | string | No | Pagination cursor from previous response |
| include_raw | boolean | No | Include raw GraphQL data (default false) |

#### Response

**Status**: 200 OK

```json
{
  "next_cursor": null,
  "communities": [
    {
      "id": 12345678,
      "id_str": "12345678",
      "name": "AI Builders",
      "description": "A community for AI enthusiasts",
      "created_at": "2024-05-15T12:34:56.000000Z",
      "member_count": 1500,
      "moderator_count": 10,
      "is_nsfw": false,
      "primary_topic": "Technology",
      "search_tags": ["AI", "Tech"],
      "banner_image_url": "https://pbs.twimg.com/...",
      "relationship_to_target": "moderator",
      "viewer_role": "NonMember",
      "admins": [
        {
          "id_str": "12345",
          "screen_name": "johndoe",
          "name": "John Doe"
        }
      ],
      "moderators": [
        {
          "id_str": "44196397",
          "screen_name": "elonmusk",
          "name": "Elon Musk"
        }
      ]
    }
  ]
}
```

#### Response Fields

| Field                                  | Type         | Description                                                                                                                                               |
| -------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `next_cursor`                          | string\|null | Pagination cursor for next page. `null` if no more data available. Use this value in subsequent requests to continue pagination.                          |
| `communities`                          | array        | Array of community membership objects                                                                                                                     |
| `communities[].relationship_to_target` | string       | Target user's role in the community: `"admin"` (community creator), `"moderator"` (has moderation privileges), or `"unknown"` (no specific role)          |
| `communities[].viewer_role`            | string       | Viewer's role from Twitter GraphQL (e.g., `"NonMember"`). Values may vary based on community privacy settings and viewer's relationship to the community. |

#### Pagination

1. **First request**: Omit `cursor` parameter
2. **Subsequent requests**: Use `next_cursor` from previous response
3. **End of data**: `next_cursor` is `null`

#### Include Raw Data

When `include_raw=true` is specified, the response includes an additional `raw` field containing the original GraphQL response data for debugging and advanced use cases:

```json
{
  "next_cursor": "DAAC...",
  "communities": [
    {
      "id": 12345678,
      "id_str": "12345678",
      "name": "AI Builders",
      "...": "...",
      "raw": {
        "rest_id": "12345678",
        "legacy": { "...": "..." }
      }
    }
  ]
}
```

#### Example

```bash
curl "https://data.twitgram.xyz/twitter/user/44196397/communities/memberships-timeline?count=5" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### GET /twitter/user/communities/memberships-timeline

Get communities associated with a user by username or ID.

#### Request

- **Method**: `GET`
- **Path**: `/twitter/user/communities/memberships-timeline`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| user_id | string | No* | User ID (takes precedence over screen_name) |
| screen_name | string | No* | Username without @ |
| count | integer | No | Number of communities per page (1-50, default 20) |
| cursor | string | No | Pagination cursor from previous response |
| include_raw | boolean | No | Include raw GraphQL data (default false) |

\* Either `user_id` or `screen_name` must be provided.

#### Response

Same structure as `/twitter/user/{user_id}/communities/memberships-timeline`.

#### Example

```bash
curl "https://data.twitgram.xyz/twitter/user/communities/memberships-timeline?screen_name=elonmusk" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### GET /twitter/search

Advanced search for tweets using Twitter's search operators.

#### Request

- **Method**: `GET`
- **Path**: `/twitter/search`
- **Headers**:
  - `Authorization`: Bearer token (required)

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| query | string | Yes | Twitter advanced search query (URL-encoded) |
| cursor | string | No | Pagination cursor from previous response |
| type | string | No | Search result type: `Latest` (default) or `Top` |

#### Supported Search Operators

The `query` parameter supports all Twitter advanced search operators:

**User Operators:**
| Operator | Description | Example |
|----------|-------------|---------|
| `from:` | Tweets from specific user | `from:elonmusk` |
| `to:` | Replies to specific user | `to:elonmusk` |
| `@username` | Mentions of user | `@elonmusk` |

**Content Filters:**
| Operator | Description | Example |
|----------|-------------|---------|
| `-filter:replies` | Exclude replies | `from:elonmusk -filter:replies` |
| `filter:replies` | Only replies | `from:elonmusk filter:replies` |
| `filter:media` | Only tweets with media | `filter:media` |
| `filter:links` | Only tweets with links | `filter:links` |
| `filter:images` | Only tweets with images | `filter:images` |
| `filter:videos` | Only tweets with videos | `filter:videos` |

**Time Operators:**
| Operator | Description | Example |
|----------|-------------|---------|
| `since:YYYY-MM-DD` | Tweets after date | `since:2024-01-01` |
| `until:YYYY-MM-DD` | Tweets before date | `until:2024-12-31` |
| `since_id:` | Tweets after ID | `since_id:1734810168053956719` |
| `max_id:` | Tweets before ID | `max_id:1734810168053956719` |

**Engagement Filters:**
| Operator | Description | Example |
|----------|-------------|---------|
| `min_faves:N` | Minimum likes | `min_faves:100` |
| `min_retweets:N` | Minimum retweets | `min_retweets:50` |
| `min_replies:N` | Minimum replies | `min_replies:10` |

**Other:**
| Operator | Description | Example |
|----------|-------------|---------|
| `lang:XX` | Language code | `lang:en` |
| `conversation_id:` | Thread replies | `conversation_id:1734810168053956719` |

#### Response

**Status**: 200 OK

```json
{
  "next_cursor": "DAACCgABGC12FhmAJxAKAAMYLXYWGX_Y8AgABAAAAAILAAUAAADo...",
  "tweets": [
    {
      "id": 1734810168053956719,
      "id_str": "1734810168053956719",
      "tweet_created_at": "2023-12-13T05:39:09.000000Z",
      "full_text": "@TeslaHype Pace of Progress",
      "user": {
        "id": 44196397,
        "id_str": "44196397",
        "name": "Elon Musk",
        "screen_name": "elonmusk",
        "followers_count": 166213974,
        ...
      },
      "quote_count": 11,
      "reply_count": 156,
      "retweet_count": 78,
      "favorite_count": 977,
      "views_count": 32377,
      "entities": { ... },
      ...
    }
  ]
}
```

| Field       | Type           | Description                                         |
| ----------- | -------------- | --------------------------------------------------- |
| next_cursor | string \| null | Cursor for next page, `null` if no more results     |
| tweets      | array          | Array of SocialDataTweet objects matching the query |

#### Pagination

Use cursor-based pagination to retrieve large result sets:

1. Make initial request without `cursor` parameter
2. Check `next_cursor` in response
3. If not `null`, pass it as `cursor` in next request
4. Repeat until `next_cursor` is `null`

For very large datasets, use `since_id` and `max_id` operators:

```
# First request
GET /twitter/search?query=from:elonmusk

# Subsequent requests (use lowest tweet ID from previous batch)
GET /twitter/search?query=from:elonmusk%20max_id:1734809984674693445
```

#### Known Limitations

1. **Shadow-banned users**: Searches for tweets from shadow-banned users return empty results
2. **Query length**: Keep queries under 4300 characters
3. **Indexing lag**: Recent tweets may not appear immediately (seconds to minutes)
4. **Cursor exhaustion**: Very large datasets may stop providing cursors; use `max_id`/`since_id` as workaround

#### Error Responses

| Status | Description                                      |
| ------ | ------------------------------------------------ |
| 400    | Bad Request - `query` parameter missing or empty |
| 401    | Unauthorized - invalid or missing API key        |
| 422    | Validation Error - invalid `type` parameter      |
| 429    | Rate limited                                     |
| 502    | Bad Gateway - upstream server error              |
| 503    | Service Unavailable - API capacity exhausted     |
| 504    | Gateway Timeout                                  |

#### Examples

**Basic search:**

```bash
curl "https://data.twitgram.xyz/twitter/search?query=from%3Aelonmusk" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

**Search with filters (exclude replies, only media):**

```bash
curl "https://data.twitgram.xyz/twitter/search?query=from%3Aelonmusk%20-filter%3Areplies%20filter%3Amedia" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

**Search with date range:**

```bash
curl "https://data.twitgram.xyz/twitter/search?query=from%3Aelonmusk%20since%3A2024-01-01%20until%3A2024-06-30" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

**Pagination:**

```bash
# First page
curl "https://data.twitgram.xyz/twitter/search?query=from%3Aelonmusk" \
    -H "Authorization: Bearer YOUR_API_KEY"

# Next page (use next_cursor from previous response)
curl "https://data.twitgram.xyz/twitter/search?query=from%3Aelonmusk&cursor=DAACCgABGC12..." \
    -H "Authorization: Bearer YOUR_API_KEY"
```

**Top results instead of Latest:**

```bash
curl "https://data.twitgram.xyz/twitter/search?query=from%3Aelonmusk&type=Top" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

## Monitor Lifecycle Endpoints

These endpoints manage monitor lifecycle for both user tweet and list tweet webhook notifications.

### POST /monitors/user-tweets

Create or retrieve a monitor for a user's tweets. If a monitor already exists for the user, returns the existing monitor (idempotent).

#### Request

**Method**: `POST`  
**Path**: `/monitors/user-tweets`  
**Headers**:

- `Authorization`: Bearer token (required)
- `Content-Type`: application/json

**Body**:

```json
{
  "user_id": 44196397,
  "tier": "basic",
  "destinations": [
    {
      "customer_id": "twitgram",
      "url": "https://your-app.com/webhooks/tweets"
    }
  ]
}
```

| Field            | Type    | Required | Description                                                                        |
| ---------------- | ------- | -------- | ---------------------------------------------------------------------------------- |
| user_id          | integer | No\*     | Target user's numeric ID                                                           |
| user_screen_name | string  | No\*     | Target username (without @)                                                        |
| tier             | string  | **Yes**  | Subscription tier: `free`, `basic`, `tester`, `standard`, `advanced`, `enterprise` |
| destinations     | array   | No       | List of destinations: `[{"customer_id": "...", "url": "..."}]`                     |

\* Either `user_id` or `user_screen_name` must be provided.

#### Response

**Status**: 200 OK

```json
{
  "status": "success",
  "data": {
    "id": "01jm2569nf8jnn50zd8302vnpr",
    "created_at": "2025-12-03T11:30:00.000000Z",
    "monitor_type": "user_tweets",
    "destinations": [
      {
        "customer_id": "twitgram",
        "url": "https://your-app.com/webhooks/tweets"
      }
    ],
    "webhook_url": "https://your-app.com/webhooks/tweets",
    "parameters": {
      "user_screen_name": "elonmusk",
      "user_name": "Elon Musk",
      "user_id_str": "44196397"
    },
    "tier": "pro"
  }
}
```

| Field         | Type    | Description                                                |
| ------------- | ------- | ---------------------------------------------------------- |
| id            | string  | Monitor ID (ULID format, 26 chars) - **save for deletion** |
| created_at    | string  | ISO 8601 timestamp with microseconds                       |
| monitor_type  | string  | Always `"user_tweets"`                                     |
| destinations  | array   | List of webhook destinations for this monitor              |
| parameters    | object  | Monitored user details                                     |
| tier          | string  | Customer monitor tier (`pro` for customer-access monitor flows) |

#### Critical: `tier` Field is Required

- **Required** for request validation and policy enforcement
- No silent defaults
- Customer-access monitor flows normalize to `pro`

#### Cadence Contract

- Monitor API responses do not expose cadence fields.
- Webhook delivery timing is not part of the monitor JSON contract.
- Internal worker cadence is configuration-driven and operator-managed.

#### Monitor Reuse (Idempotency)

If a monitor already exists for the `user_id`:

- Returns existing monitor
- Updates tier if different from existing tier
- Does **not** create a duplicate

#### Example

```bash
curl -X POST "https://data.twitgram.xyz/monitors/user-tweets" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 44196397,
    "tier": "pro",
    "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/tweets"}]
  }'
```

---

### POST /monitors/list-tweets

Create or retrieve a monitor for list timeline tweets. If a monitor already exists for the `list_id`, returns the existing monitor (idempotent) and attaches your customer destinations.

#### Request

**Method**: `POST`  
**Path**: `/monitors/list-tweets`  
**Headers**:

- `Authorization`: Bearer token (required)
- `Content-Type`: application/json

**Body**:

```json
{
  "list_id": "1663952574850953216",
  "tier": "pro",
  "destinations": [
    {
      "customer_id": "twitgram",
      "url": "https://your-app.com/webhooks/list-tweets"
    }
  ]
}
```

| Field        | Type   | Required | Description                                                                        |
| ------------ | ------ | -------- | ---------------------------------------------------------------------------------- |
| list_id      | string | **Yes**  | Target Twitter list ID (numeric string)                                            |
| tier         | string | **Yes**  | Send `pro` for shared downstream/customer Bearer flows. Older internal values may be normalized to `pro` at ingress. |
| destinations | array  | No       | List of destinations: `[{"customer_id": "...", "url": "https://..."}]`             |

#### Response

**Status**: 200 OK

```json
{
  "status": "success",
  "data": {
    "id": "01jm2569nf8jnn50zd8302vnpr",
    "created_at": "2026-03-25T09:30:00.000000Z",
    "monitor_type": "list_tweets",
    "destinations": [
      {
        "customer_id": "twitgram",
        "url": "https://your-app.com/webhooks/list-tweets"
      }
    ],
    "webhook_url": "https://your-app.com/webhooks/list-tweets",
    "parameters": {
      "list_id_str": "1663952574850953216"
    },
    "tier": "pro"
  }
}
```

#### Validation and Errors

- **422 Unprocessable Content**: Invalid `list_id`, invalid destination URLs, or tier not enabled for list monitoring.
- **404 Not Found**: List not found.
- **401 Unauthorized**: Missing or invalid API key.

#### Behavior

- List monitor creation is idempotent per `list_id`.
- If a monitor already exists, your destinations are added to the existing shared monitor.
- List tweet webhooks are emitted only for tweets authored by users currently present in the list membership snapshot.
- First successful cycle establishes baseline anchors (`last_tweet_id`) without emitting historical webhook events.

#### Example

```bash
curl -X POST "https://data.twitgram.xyz/monitors/list-tweets" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "list_id": "1663952574850953216",
    "tier": "pro",
    "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/list-tweets"}]
  }'
```

---

### Default Webhook and Billing Convenience Endpoints

The shared downstream surface also exposes a few customer-scoped convenience routes that are intentionally absent from some narrower docs surfaces:

- `GET /monitors/default-webhook`
- `PUT /monitors/default-webhook`
- `DELETE /monitors/default-webhook`
- `GET /customer/billing/intents/{intent_id}`

Use these when your downstream product wants to reuse a caller-level default destination or poll NOWPayments-backed top-up state without embedding billing internals in the client.

---

### POST /monitors/search-printr, /monitors/search-fourdotmeme, /monitors/search-pump-fun, /monitors/search-bags-app, /monitors/search-pump-tires

Create or retrieve the shared launchpad monitor for the requested launchpad identity. These routes are idempotent by launchpad key and attach customer destinations to the same logical monitor.

#### Request

**Method**: `POST`  
**Paths**:

- `/monitors/search-printr`
- `/monitors/search-fourdotmeme`
- `/monitors/search-pump-fun`
- `/monitors/search-bags-app`
- `/monitors/search-pump-tires`

**Headers**:

- `Authorization`: Bearer token (required)
- `Content-Type`: application/json

**Body**:

```json
{
  "destinations": [
    {
      "customer_id": "twitgram",
      "url": "https://your-app.com/webhooks/crypto"
    }
  ]
}
```

| Field        | Type  | Required | Description                                                        |
| ------------ | ----- | -------- | ------------------------------------------------------------------ |
| destinations | array | No       | Destination list: `[{"customer_id": "...", "url": "https://..."}]` |

#### Response

**Status**: 200 OK

```json
{
  "status": "success",
  "data": {
    "id": "01launchpadtestmonitor00000001",
    "created_at": "2026-04-30T08:30:00.000000Z",
    "monitor_type": "search_printr",
    "destinations": [
      {
        "customer_id": "twitgram",
        "url": "https://your-app.com/webhooks/crypto"
      }
    ],
    "webhook_url": "https://your-app.com/webhooks/crypto",
    "parameters": [],
    "tier": null
  }
}
```

#### Launchpad route gating and validation

- **503 Service Unavailable** if `monitoring.launchpads.enabled` is `false` or `monitoring.launchpads.worker_enabled` is `false`.
- **503 Service Unavailable** if the specific launchpad toggle under `monitoring.launchpads.launchpads.<launchpad_id>.enabled` is `false`.
- **503 Service Unavailable** if the launchpad configuration is not found in settings.
- **403 Forbidden** if the calling customer is not in `monitoring.launchpads.allowed_customers`.
- **422 Unprocessable Content** on invalid destination payload/URL validation failures.

#### Launchpad cadence note

Launchpad monitors have no tier concept and return `tier: null`. Runtime cadence is managed by internal launchpad worker configuration and is not exposed as a monitor response field.

---

### GET /monitors/{monitor_id}

Get monitor details by ID.

#### Request

**Method**: `GET`  
**Path**: `/monitors/{monitor_id}`  
**Headers**:

- `Authorization`: Bearer token (required)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| monitor_id | string | Yes | Monitor ULID from creation response |

#### Response

**Status**: 200 OK

```json
{
  "status": "success",
  "data": {
    "id": "01jm2569nf8jnn50zd8302vnpr",
    "created_at": "2025-12-03T11:30:00.000000Z",
    "monitor_type": "user_tweets",
    "destinations": [
      {
        "customer_id": "twitgram",
        "url": "https://your-app.com/webhooks/tweets"
      }
    ],
    "webhook_url": "https://your-app.com/webhooks/tweets",
    "parameters": {
      "user_screen_name": "elonmusk",
      "user_name": "Elon Musk",
      "user_id_str": "44196397"
    },
    "tier": "pro"
  }
}
```

#### Example

```bash
curl "https://data.twitgram.xyz/monitors/01jm2569nf8jnn50zd8302vnpr" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

### PATCH /monitors/{monitor_id}

Update a monitor's subscription tier or destinations. This endpoint supports partial updates; provide `tier`, `destinations`, or both. At least one field must be provided.

#### Request

**Method**: `PATCH`  
**Path**: `/monitors/{monitor_id}`  
**Headers**:

- `Authorization`: Bearer token (required)
- `Content-Type`: application/json

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| monitor_id | string | Yes | Monitor ULID |

**Body (examples)**:
Update tier only:

```json
{
  "tier": "standard"
}
```

Update destinations (multi-customer):

```json
{
  "destinations": [
    { "customer_id": "twitgram", "url": "https://your-app.com/webhooks/v2" }
  ]
}
```

| Field        | Type   | Required | Description                                                               |
| ------------ | ------ | -------- | ------------------------------------------------------------------------- |
| tier         | string | No       | New tier: `free`, `basic`, `tester`, `standard`, `advanced`, `enterprise` |
| destinations | array  | No       | New destinations list: `[{"customer_id": "...", "url": "https://..."}]`   |

At least one field must be provided.

#### Validation and Errors

- **422 Unprocessable Content**: Returned when validation fails, including invalid `tier` values, disabled tiers for `list_tweets` monitors, or invalid destination URLs.
- **422 Unprocessable Content**: Returned for launchpad monitors when `tier` is provided (`tier` updates are not supported for launchpad monitor types).
- **404 Not Found**: Returned if the `monitor_id` does not exist.
- **401 Unauthorized**: Missing or invalid API key.

#### Response

**Status**: 200 OK

Returns updated monitor details (same structure as GET /monitors/{monitor_id}) for both `user_tweets` and `list_tweets` monitors.

#### Behavior

- Updates are persisted to Redis and SQLite backup storage.
- Partial updates are supported: updating `tier` does not alter `destinations`, and vice-versa.
- Destination updates are customer-scoped: only the calling customer's destinations are replaced.

#### Why This Matters

- Changing the tier updates the polling frequency (see Poll Interval Calculation).
- Updating `destinations` allows customers to rotate webhook endpoints without recreating monitors.

#### Examples

Update tier only:

```bash
curl -X PATCH "https://data.twitgram.xyz/monitors/01jm2569nf8jnn50zd8302vnpr" \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"tier": "standard"}'
```

Update destinations only:

```bash
curl -X PATCH "https://data.twitgram.xyz/monitors/01jm2569nf8jnn50zd8302vnpr" \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/v2"}]}'
```

Update both fields:

```bash
curl -X PATCH "https://data.twitgram.xyz/monitors/01jm2569nf8jnn50zd8302vnpr" \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"tier": "standard", "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/v2"}]}'
```

---

### DELETE /monitors/{monitor_id}

Delete an existing monitor (`user_tweets`, `list_tweets`, or launchpad monitor type). This endpoint is customer-aware and detaches only your customer destinations.

#### Request

**Method**: `DELETE`  
**Path**: `/monitors/{monitor_id}`  
**Headers**:

- `Authorization`: Bearer token (required)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| monitor_id | string | Yes | Monitor ULID |

#### Response

**Status**: 200 OK

```json
{
  "status": "success"
}
```

#### What Gets Deleted

- Monitor configuration (Redis + SQLite)
- Deduplication sets (Redis)
- Removes your customer destinations from the monitor
- If this was the last destination across all customers, deletes the monitor record
- For `user_tweets`: removes user from `monitored_users` if no monitors remain
- For `list_tweets`: removes reverse index entries and list membership snapshot when no monitors remain for the list

#### Example

```bash
curl -X DELETE "https://data.twitgram.xyz/monitors/01jm2569nf8jnn50zd8302vnpr" \
    -H "Authorization: Bearer YOUR_API_KEY"
```

---

## Webhooks

TwitterFetcher sends HTTP POST webhooks to your specified URL when monitored users post new tweets, monitored lists emit new member tweets, or monitored users' community memberships change. The `event` field indicates the event type.

### Webhook Payload Structure

```json
{
  "event": "new_tweet",
  "data": {
    "id": 1734810168053956719,
    "id_str": "1734810168053956719",
    "tweet_created_at": "2023-12-13T05:39:09.000000Z",
    "full_text": "Tweet content here...",
    "user": {
      "id_str": "44196397",
      "screen_name": "elonmusk",
      "name": "Elon Musk",
      ...
    },
    "entities": { ... },
    "quote_count": 11,
    "reply_count": 156,
    "retweet_count": 78,
    "favorite_count": 977,
    ...
  },
  "meta": {
    "monitor_id": "01jm2569nf8jnn50zd8302vnpr",
    "monitor_type": "user_tweets",
    "monitored_id_str": "44196397"
  }
}
```

### Webhook Fields

**Fields for `new_tweet` event (user/account monitors):**

| Field                                           | Type   | Description                                                                                            |
| ----------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| event                                           | string | Event type: `"new_tweet"`                                                                              |
| data                                            | object | Complete tweet object                                                                                  |
| meta                                            | object | Monitor metadata                                                                                       |
| meta.monitor_id                                 | string | Monitor ULID                                                                                           |
| meta.monitor_type                               | string | Always `"user_tweets"`                                                                                  |
| meta.monitored_id_str                           | string | Twitter user ID (`user_tweets`)                                                                         |

**Fields for `new_launchpad_tweet` event (launchpad monitors):**

| Field                                           | Type   | Description                                                                                            |
| ----------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| event                                           | string | Event type: `"new_launchpad_tweet"`                                                                    |
| data                                            | object | Complete tweet object                                                                                  |
| meta                                            | object | Monitor metadata                                                                                       |
| meta.monitor_id                                 | string | Monitor ULID                                                                                           |
| meta.monitor_type                               | string | Launchpad monitor type (`search_printr`, `search_fourdotmeme`, `search_pump_fun`, `search_bags_app`, `search_pump_tires`) |
| meta.monitored_id_str                           | string | Launchpad key (`printr`, `fourdotmeme`, `pump_fun`, `bags_app`, `pump_tires`)                                       |
| meta.crypto                                     | object | Present for launchpad deliveries                                                                       |
| meta.crypto.launchpad_id                        | string | Launchpad ID: `printr`, `fourdotmeme`, `pump_fun`, `bags_app`, `pump_tires`                                          |
| meta.crypto.match_kind                          | string | Match source: `url`, `expanded_url_token`, `text`                                                      |
| meta.crypto.matches                             | array  | Matched token objects (`token_address`, optional `expanded_url`)                                       |
| meta.crypto.author_history                      | object | Author history metadata (see below for full structure)                                                 |
| meta.crypto.author_history.hits_12h             | int    | Number of launchpad hits by this author in last 12 hours                                               |
| meta.crypto.author_history.hits_24h             | int    | Number of launchpad hits by this author in last 24 hours                                               |
| meta.crypto.author_history.hits_7d              | int    | Number of launchpad hits by this author in last 7 days                                                 |
| meta.crypto.author_history.hits_30d             | int    | Number of launchpad hits by this author in last 30 days                                                |
| meta.crypto.author_history.last_seen_at         | string | ISO 8601 timestamp of most recent hit (null if no history)                                             |
| meta.crypto.author_history.first_seen_in_30d_at | string | ISO 8601 timestamp of first hit within 30-day window (null if no history)                              |
| meta.crypto.author_history.historical_tokens    | array  | Sorted list of all unique token addresses this author has mentioned for this launchpad (30-day window) |
| meta.crypto.author_history.historical_urls      | array  | Sorted list of all unique expanded URLs this author has mentioned for this launchpad (30-day window)   |

**Fields for `new_list_tweet` event:**

| Field                 | Type   | Description                     |
| --------------------- | ------ | ------------------------------- |
| event                 | string | Event type: `"new_list_tweet"`  |
| data                  | object | Complete tweet object           |
| meta                  | object | Monitor metadata                |
| meta.monitor_id       | string | Monitor ULID                    |
| meta.monitor_type     | string | Always `"list_tweets"`          |
| meta.monitored_id_str | string | Twitter list ID being monitored |

**Fields for `community_memberships.changed` event:**

| Field                 | Type   | Description                                                        |
| --------------------- | ------ | ------------------------------------------------------------------ |
| event                 | string | Event type: `"community_memberships.changed"`                      |
| data                  | object | Community membership change data                                   |
| data.user_id          | string | Twitter user ID of the monitored user                              |
| data.screen_name      | string | Twitter username (at monitor creation time; may be stale or empty) |
| data.added            | array  | Array of community objects for newly detected memberships          |
| meta                  | object | Monitor metadata                                                   |
| meta.monitor_id       | string | Monitor ULID                                                       |
| meta.monitor_type     | string | Always `"community_memberships"`                                   |
| meta.monitored_id_str | string | Twitter user ID being monitored                                    |

### Webhook Delivery

- **Method**: HTTP POST
- **Content-Type**: application/json
- **Timeout**: 10 seconds
- **Retry Policy**: No retries (TwitGram handles retry logic)
- **Failure Handling**: Logged but does not crash worker

### Event Types

Supported events:

- `new_tweet`: Detected new tweet from monitored user/account monitors
- `new_launchpad_tweet`: Detected launchpad (`search_*`) match with additive `meta.crypto`
- `new_list_tweet`: Detected new tweet in monitored list timeline from a current list member
- `community_memberships.changed`: Detected new community membership for monitored user. Emitted when the current membership snapshot contains community IDs not present in the stored baseline. Join vs create is not explicitly signaled. No event is emitted on the first check (baseline establishment) or when no new communities are detected.

### Launchpad Author History

For launchpad monitor webhooks (`search_printr`, `search_fourdotmeme`, `search_pump_fun`, `search_bags_app`, `search_pump_tires`), the `meta.crypto.author_history` object provides comprehensive tracking of the tweet author's historical activity with the launchpad:

**Hit Counts** - Rolling window counters showing how many times this author has mentioned tokens from this launchpad:

- `hits_12h`: Last 12 hours
- `hits_24h`: Last 24 hours
- `hits_7d`: Last 7 days
- `hits_30d`: Last 30 days

**Timestamps** - Track when the author was first and last seen:

- `last_seen_at`: ISO 8601 timestamp of most recent launchpad mention (null if this is the first)
- `first_seen_in_30d_at`: ISO 8601 timestamp of first mention within the 30-day retention window (null if this is the first)

**Historical Data** - Complete lists of all unique tokens and URLs this author has mentioned for this launchpad within the 30-day retention window:

- `historical_tokens`: Sorted array of unique token addresses (e.g., `["TokenAddr1...", "TokenAddr2..."]`)
- `historical_urls`: Sorted array of unique expanded URLs (e.g., `["https://pump.fun/coin/abc", "https://pump.fun/coin/xyz"]`)

**Use Cases:**

- **Spam Detection**: High hit counts may indicate promotional accounts
- **Influencer Identification**: Track which authors consistently mention new tokens
- **Pattern Analysis**: Use `historical_tokens` to identify authors who promote multiple tokens
- **Reputation Scoring**: Combine hit counts with author metadata (followers, verified status) for trust scoring

**Example:**

```json
"author_history": {
  "hits_12h": 1,
  "hits_24h": 3,
  "hits_7d": 8,
  "hits_30d": 15,
  "last_seen_at": "2026-04-30T08:30:00.000000Z",
  "first_seen_in_30d_at": "2026-04-15T10:20:00.000000Z",
  "historical_tokens": [
    "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
    "9vMJfxuKxXBoEa7rM12mYLMwTacLMLDJqHozw96pump"
  ],
  "historical_urls": [
    "https://pump.fun/coin/7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
    "https://pump.fun/coin/9vMJfxuKxXBoEa7rM12mYLMwTacLMLDJqHozw96pump"
  ]
}
```

### Polling Behavior

**Customer monitor contract**:

- Customer monitor responses do not include cadence fields.
- Customer monitor tier is policy-normalized to `pro`.
- Actual delivery timing depends on worker scheduling and upstream availability.

**Launchpad Cadence** (feature-gated):

Launchpad monitors (`search_printr`, `search_fourdotmeme`, `search_pump_fun`, `search_bags_app`, `search_pump_tires`) are polled on a **separate, shared cycle** governed by `monitoring.launchpads.polling_interval_seconds` (default: `10.0` seconds). This value is **independent of subscription tier** and applies to all launchpad monitors collectively. The launchpad worker is only active when both `monitoring.launchpads.enabled` and `monitoring.launchpads.worker_enabled` are `true` in server configuration. Actual delivery cadence may additionally depend on upstream search availability, pagination, and per-launchpad `enabled` toggles.

**Additional Details**:

- **Jitter**: ±2 seconds (prevents thundering herd)
- **Max Concurrent Polls**: 100 (configurable)
- **First Poll**: Establishes baseline without sending webhooks
- **Deduplication**: Customer-scoped Redis sorted sets with 24h effective window (48h key expiry) prevent duplicate deliveries

### Deduplication

- Uses customer-scoped Redis sorted sets to track sent IDs
- User tweets key pattern: `sent:user_tweets:{customer_id}:{user_id}`
- List tweets key pattern: `sent:list_tweets:{customer_id}:{list_id}`
- Launchpad key pattern: `sent:launchpad_tweets:{customer_id}:{launchpad_id}`
- Effective dedup window: 24h (old scores pruned); key expiry: 48h
- Prevents duplicate webhook deliveries per customer across restarts/errors

### Responding to Webhooks

Your webhook endpoint should:

1. Return HTTP 200-299 to acknowledge receipt
2. Process asynchronously (don't block the response)
3. Handle idempotency (same tweet may arrive twice)

### List Tweet Webhook

When a `list_tweets` monitor is active, TwitterFetcher polls the list timeline and emits `new_list_tweet` events for tweets authored by accounts that are currently members in the list membership snapshot.

**Payload Example:**

```json
{
  "event": "new_list_tweet",
  "data": {
    "id": 1902233445566778899,
    "id_str": "1902233445566778899",
    "tweet_created_at": "2026-03-25T08:55:10.000000Z",
    "full_text": "Building in public with list monitoring",
    "user": {
      "id_str": "44196397",
      "screen_name": "elonmusk",
      "name": "Elon Musk"
    }
  },
  "meta": {
    "monitor_id": "01jm2569nf8jnn50zd8302vnpr",
    "monitor_type": "list_tweets",
    "monitored_id_str": "1663952574850953216"
  }
}
```

**Important Notes:**

- **Membership-safe filtering**: Only tweets from users in the active list membership snapshot are delivered.
- **No historical replay on baseline**: The first successful cycle establishes `last_tweet_id` anchors without emitting backfill events.
- **Per-customer deduplication**: Use `meta.monitor_id` + `data.id_str` for idempotency on your side.
- **Event ordering**: Newly detected tweets are delivered oldest-to-newest within a processing cycle.

### Community Membership Webhook

When a monitored user's current membership snapshot contains new community IDs (not present in the stored baseline), TwitterFetcher emits a `community_memberships.changed` webhook event. This allows customers to receive real-time notifications about membership changes without polling the communities endpoint. Join vs create is not explicitly signaled; consumers may infer the distinction using payload fields and their own logic.

**Payload Example:**

```json
{
  "event": "community_memberships.changed",
  "data": {
    "user_id": "123456789",
    "screen_name": "example_user",
    "added": [
      {
        "id": 1986819277186306556,
        "id_str": "1986819277186306556",
        "name": "AI Builders",
        "description": "A space for AI builders and enthusiasts",
        "created_at": "2024-01-15T10:30:00.000000Z",
        "member_count": 1234,
        "moderator_count": 3,
        "is_nsfw": false,
        "primary_topic": "Technology",
        "search_tags": ["ai", "ml", "builders"],
        "banner_image_url": "https://pbs.twimg.com/semantic_core_img/123456/banner",
        "relationship_to_target": "unknown",
        "viewer_role": "NonMember",
        "admins": [],
        "moderators": [],
        "raw": null
      }
    ]
  },
  "meta": {
    "monitor_id": "01jm2569nf8jnn50zd8302vnpr",
    "monitor_type": "community_memberships",
    "monitored_id_str": "123456789"
  }
}
```

**Field Descriptions:**

| Field                               | Type         | Description                                                       |
| ----------------------------------- | ------------ | ----------------------------------------------------------------- |
| event                               | string       | Always `"community_memberships.changed"`                          |
| data.user_id                        | string       | Twitter user ID of the monitored user                             |
| data.screen_name                    | string       | Twitter username at monitor creation time (may be stale or empty) |
| data.added                          | array        | Array of newly detected memberships since last check              |
| data.added[].id                     | integer      | Numeric community ID                                              |
| data.added[].id_str                 | string       | Community ID as string — use for storage/diffing                  |
| data.added[].name                   | string       | Community name                                                    |
| data.added[].description            | string       | Community description                                             |
| data.added[].created_at             | string       | Community creation (ISO 8601 with microseconds)                   |
| data.added[].member_count           | integer      | Number of members                                                 |
| data.added[].moderator_count        | integer      | Number of moderators                                              |
| data.added[].is_nsfw                | boolean      | NSFW flag                                                         |
| data.added[].primary_topic          | string\|null | Primary community topic label                                     |
| data.added[].search_tags            | array        | Search tags                                                       |
| data.added[].banner_image_url       | string\|null | Banner image URL                                                  |
| data.added[].relationship_to_target | string       | Target user's role: `"admin"`, `"moderator"`, or `"unknown"`      |
| data.added[].viewer_role            | string       | Viewer's role from Twitter GraphQL (e.g., `"NonMember"`)          |
| data.added[].admins                 | array        | List of admin users                                               |
| data.added[].moderators             | array        | List of moderator users                                           |
| data.added[].raw                    | null         | Always `null` in webhook events                                   |
| meta.monitor_id                     | string       | Monitor ULID                                                      |
| meta.monitor_type                   | string       | Always `"community_memberships"`                                  |
| meta.monitored_id_str               | string       | Twitter user ID being monitored                                   |

**Important Notes:**

- **Format compatibility**: The `added[]` entries use the identical format as the `communities[]` array from the pull endpoints (`GET /twitter/user/{user_id}/communities/memberships-timeline`). Existing parsing code can be reused without modification.

- **`raw` is always `null`**: The `raw` field is only populated when `include_raw=true` is passed to the pull API. Webhook events never include raw data.

- **No event on first snapshot**: When a monitor is first created or when the webhook feature is deployed onto an existing system, the first community membership check establishes a baseline. No event is emitted at this time; subsequent checks will compare against this baseline.

- **No event when unchanged**: If no new communities are detected in a check cycle, no event is emitted.

- **Join vs create**: The webhook does not explicitly distinguish whether the user joined vs created a community. Consumers that need this distinction should infer it from the payload fields and their own logic.

- **Idempotency**: For customer-side idempotency, use `meta.monitored_id_str` combined with the sorted list of `added[].id_str` values. This combination uniquely identifies the membership change event.

- **Tier eligibility**: Community membership webhooks are available for all monitor tiers. Note that community-only posts monitoring (tweets posted exclusively within communities) remains available only for `standard`, `advanced`, and `enterprise` tier monitors.

---

## Models

### SocialDataUser

User profile object. All 18 fields are required for TwitGram compatibility.

**Key Fields**:

| Field                   | Type         | Description                                    |
| ----------------------- | ------------ | ---------------------------------------------- |
| id                      | integer      | Numeric user ID                                |
| id_str                  | string       | **User ID as string - ALWAYS use for storage** |
| name                    | string       | Display name                                   |
| screen_name             | string       | Username without @                             |
| location                | string       | User-defined location                          |
| url                     | string\|null | Profile URL from bio                           |
| description             | string       | Bio text                                       |
| protected               | boolean      | Always `false` (API limitation)                |
| verified                | boolean      | Blue/gold checkmark status                     |
| followers_count         | integer      | Number of followers                            |
| friends_count           | integer      | Number following                               |
| listed_count            | integer      | Number of lists user is on                     |
| favourites_count        | integer      | Number of tweets liked                         |
| statuses_count          | integer      | Number of tweets posted                        |
| created_at              | string       | Account creation (ISO 8601 with microseconds)  |
| profile_banner_url      | string\|null | Banner image URL                               |
| profile_image_url_https | string       | Profile picture URL                            |
| can_dm                  | boolean      | Can receive DMs                                |

**Important**: Use `id_str` for storage, not `id`. JavaScript and other languages may lose precision with large 64-bit integers.

---

### SocialDataTweet

Complete tweet object. Handles all 4 tweet types:

- **Original**: No nested objects
- **Reply**: Has `in_reply_to_*` fields
- **Retweet**: Has `retweeted_status` (nested tweet)
- **Quote**: Has `quoted_status` and/or `quoted_status_permalink`

**Key Fields**:

| Field                     | Type          | Description                                      |
| ------------------------- | ------------- | ------------------------------------------------ |
| id                        | integer       | Numeric tweet ID                                 |
| id_str                    | string        | **Tweet ID as string - use for deduplication**   |
| tweet_created_at          | string        | Tweet timestamp (ISO 8601 with microseconds)     |
| conversation_id_str       | string\|null  | Thread root tweet ID                             |
| text                      | string\|null  | Legacy field, **always null**                    |
| full_text                 | string        | **Complete tweet text - PRIMARY CONTENT**        |
| source                    | string        | Client used to post                              |
| truncated                 | boolean       | True for retweets (top-level text truncated)     |
| lang                      | string        | Detected language code                           |
| user                      | object        | Tweet author (`SocialDataUser`)                  |
| in_reply_to_status_id_str | string\|null  | Parent tweet ID (for replies)                    |
| in_reply_to_user_id_str   | string\|null  | Parent tweet author ID                           |
| in_reply_to_screen_name   | string\|null  | Parent tweet author username                     |
| quoted_status_id_str      | string\|null  | Quoted tweet ID                                  |
| is_quote_status           | boolean       | True if quote tweet                              |
| quoted_status             | object\|null  | Full quoted tweet object                         |
| retweeted_status          | object\|null  | Full original tweet for retweets                 |
| quote_count               | integer       | Number of quote-tweets                           |
| reply_count               | integer       | Number of replies                                |
| retweet_count             | integer       | Number of retweets                               |
| favorite_count            | integer       | Number of likes                                  |
| views_count               | integer\|null | View count (may be null)                         |
| bookmark_count            | integer       | Number of bookmarks                              |
| entities                  | object        | Tweet entities (hashtags, URLs, mentions, media) |

**Note**: TwitGram exclusively uses `full_text`, not `text`. The `text` field is always null.

---

### SocialDataCommunity

Community membership object representing a user's membership in a Twitter community.

| Field                  | Type         | Description                                                                                                                     |
| ---------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| id                     | integer      | Numeric community ID                                                                                                            |
| id_str                 | string       | **Community ID as string - use for storage/diffing**                                                                            |
| name                   | string       | Community name                                                                                                                  |
| description            | string       | Community description                                                                                                           |
| created_at             | string       | Community creation (ISO 8601 with microseconds)                                                                                 |
| member_count           | integer      | Number of members                                                                                                               |
| moderator_count        | integer      | Number of moderators                                                                                                            |
| is_nsfw                | boolean      | NSFW flag                                                                                                                       |
| primary_topic          | string\|null | Primary community topic label                                                                                                   |
| search_tags            | list[string] | Search tags                                                                                                                     |
| banner_image_url       | string\|null | Banner image URL                                                                                                                |
| relationship_to_target | string       | Target user's role: `"admin"` (community creator), `"moderator"` (has moderation privileges), or `"unknown"` (no specific role) |
| viewer_role            | string       | Viewer's role from Twitter GraphQL (e.g., `"NonMember"`). Values vary based on community privacy and viewer relationship        |
| admins                 | array        | List of `SocialDataCommunityUser` representing community administrators                                                         |
| moderators             | array        | List of `SocialDataCommunityUser` representing community moderators                                                             |
| raw                    | object\|null | Raw GraphQL response data (only present when `include_raw=true` query parameter is used)                                        |

---

### SocialDataCommunityUser

Minimal user representation for community governance.

| Field       | Type   | Description        |
| ----------- | ------ | ------------------ |
| id_str      | string | User ID as string  |
| screen_name | string | Username without @ |
| name        | string | Display name       |

---

### MonitorData

Monitor configuration returned in API responses.

| Field                       | Type         | Description                                                                    |
| --------------------------- | ------------ | ------------------------------------------------------------------------------ |
| id                          | string       | Monitor ID (ULID, 26 chars) - **store for deletion**                           |
| created_at                  | string       | ISO 8601 timestamp with microseconds                                           |
| monitor_type                | string       | `"user_tweets"`, `"list_tweets"`, or launchpad type                            |
| destinations                | array        | List of WebhookDestination objects                                             |
| parameters                  | object/array | Monitor parameters object (`user_tweets`/`list_tweets`) or `[]` for launchpads |
| parameters.user_screen_name | string       | Present for `user_tweets` monitors                                             |
| parameters.user_name        | string       | Present for `user_tweets` monitors                                             |
| parameters.user_id_str      | string       | Present for `user_tweets` monitors                                             |
| parameters.list_id_str      | string       | Present for `list_tweets` monitors                                             |
| tier                        | string/null  | Subscription tier (`user_tweets`/`list_tweets`) or `null` for launchpads       |

---

### MonitorType

Monitor type enum used in monitor lifecycle responses.

Valid values:

- `"user_tweets"`
- `"list_tweets"`
- `"search_printr"`
- `"search_fourdotmeme"`
- `"search_pump_fun"`
- `"search_bags_app"`
- `"search_pump_tires"`

---

### CreateListMonitorRequest

Request body for `POST /monitors/list-tweets`.

| Field        | Type   | Required | Description                                                           |
| ------------ | ------ | -------- | --------------------------------------------------------------------- |
| list_id      | string | Yes      | Target list ID (must be numeric string)                               |
| tier         | string | Yes      | Tier: `free`, `basic`, `tester`, `standard`, `advanced`, `enterprise` |
| destinations | array  | No       | Destinations list: `[{"customer_id": "...", "url": "https://..."}]`   |

---

### CreateLaunchpadMonitorRequest

Request body for launchpad monitor routes:

- `POST /monitors/search-printr`
- `POST /monitors/search-fourdotmeme`
- `POST /monitors/search-pump-fun`
- `POST /monitors/search-bags-app`
- `POST /monitors/search-pump-tires`

| Field        | Type  | Required | Description                                                         |
| ------------ | ----- | -------- | ------------------------------------------------------------------- |
| destinations | array | No       | Destinations list: `[{"customer_id": "...", "url": "https://..."}]` |

---

### UpdateMonitorRequest

This request body is used by `PATCH /monitors/{monitor_id}` to update a monitor's tier and/or destinations. Both fields are optional, but at least one must be provided. If provided, `tier` must be one of `free`, `basic`, `tester`, `standard`, `advanced`, `enterprise`. If provided, `destinations` must contain valid HTTP/HTTPS URLs.

| Field        | Type   | Required      | Description                                                                |
| ------------ | ------ | ------------- | -------------------------------------------------------------------------- |
| tier         | string | No (optional) | New tier: `free`, `basic`, `tester`, `standard`, `advanced`, `enterprise`  |
| destinations | array  | No (optional) | New webhook destinations: `[{"customer_id": "...", "url": "https://..."}]` |

Note: For backward compatibility, the model `UpdateMonitorTierRequest` is still available as an alias in the codebase. The `UpdateMonitorRequest` model supports partial updates and validates destination URLs.

### WebhookPayload

Incoming webhook payload structure. The payload shape depends on the `event` field value.

**For `new_tweet` events (user/account monitors):**

| Field                 | Type   | Description                     |
| --------------------- | ------ | ------------------------------- |
| event                 | string | Event type: `"new_tweet"`       |
| data                  | object | Complete tweet object           |
| meta                  | object | Monitor metadata                |
| meta.monitor_id       | string | Monitor ULID                    |
| meta.monitor_type     | string | Always `"user_tweets"`          |
| meta.monitored_id_str | string | Twitter user ID being monitored |

**For `new_launchpad_tweet` events (launchpad monitors):**

| Field                 | Type   | Description                                                                                                  |
| --------------------- | ------ | ------------------------------------------------------------------------------------------------------------ |
| event                 | string | Event type: `"new_launchpad_tweet"`                                                                          |
| data                  | object | Complete tweet object                                                                                        |
| meta                  | object | Monitor metadata                                                                                             |
| meta.monitor_id       | string | Monitor ULID                                                                                                 |
| meta.monitor_type     | string | Launchpad monitor type (`search_printr`, `search_fourdotmeme`, `search_pump_fun`, `search_bags_app`, `search_pump_tires`)       |
| meta.monitored_id_str | string | Launchpad key (`printr`, `fourdotmeme`, `pump_fun`, `bags_app`, `pump_tires`)                                             |
| meta.crypto           | object | Launchpad metadata (`launchpad_id`, `match_kind`, `matches[]`, `author_history`)                            |

**For `new_list_tweet` events:**

| Field                 | Type   | Description                     |
| --------------------- | ------ | ------------------------------- |
| event                 | string | Event type: `"new_list_tweet"`  |
| data                  | object | Complete tweet object           |
| meta                  | object | Monitor metadata                |
| meta.monitor_id       | string | Monitor ULID                    |
| meta.monitor_type     | string | Always `"list_tweets"`          |
| meta.monitored_id_str | string | Twitter list ID being monitored |

**For `community_memberships.changed` events:**

| Field                 | Type   | Description                                               |
| --------------------- | ------ | --------------------------------------------------------- |
| event                 | string | Event type: `"community_memberships.changed"`             |
| data                  | object | Community membership change data                          |
| data.user_id          | string | Twitter user ID of the monitored user                     |
| data.screen_name      | string | Twitter username (may be stale or empty)                  |
| data.added            | array  | Array of community objects for newly detected memberships |
| meta                  | object | Monitor metadata                                          |
| meta.monitor_id       | string | Monitor ULID                                              |
| meta.monitor_type     | string | Always `"community_memberships"`                          |
| meta.monitored_id_str | string | Twitter user ID being monitored                           |

See the [Community Membership Webhook](#community-membership-webhook) section for the complete payload example and field descriptions.

---

### Tier Enum

Subscription tier enumeration.

Valid values:

- `"free"`: 90-second polling
- `"basic"`: 30-second polling
- `"tester"`: 7-second polling
- `"standard"`: 1.75-second polling
- `"advanced"`: 1.75-second polling
- `"enterprise"`: 1.75-second polling (identical to `advanced`)

#### Multi-Customer Interaction (Critical)

A single Twitter account can be monitored by multiple customers concurrently.

- **Creation**: If another customer is already monitoring the user, your `POST` will attach your destination to the shared monitor.
- **Deletion**: `DELETE /monitors/{monitor_id}` only detaches _your_ customer's destinations. The monitor itself is only fully removed from the system when no more customers are watching it.

---

## Examples

### Python Example: Create Monitor and Handle Webhooks

```python
import requests
from flask import Flask, request

API_KEY = "your_api_key_here"
BASE_URL = "https://data.twitgram.xyz"

# Create a monitor
def create_monitor(user_id: int, tier: str, webhook_url: str):
    response = requests.post(
        f"{BASE_URL}/monitors/user-tweets",
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        },
        json={
            "user_id": user_id,
            "tier": tier,
            "destinations": [{"customer_id": "twitgram", "url": webhook_url}]
        }
    )

    if response.status_code == 200:
        data = response.json()
        print(f"Monitor created: {data['data']['id']}")
        return data['data']['id']
    else:
        print(f"Error: {response.status_code} - {response.text}")
        return None

# Webhook receiver
app = Flask(__name__)

@app.route("/webhooks/tweets", methods=["POST"])
def handle_webhook():
    payload = request.json

    event = payload.get("event")

    # Handle all tweet-style events, including launchpad matches.
    # For launchpad events, additional crypto metadata may be available under meta["crypto"].
    if event in {"new_tweet", "new_list_tweet", "new_launchpad_tweet"}:
        tweet = payload["data"]
        meta = payload["meta"]

        print(f"Event: {event}")
        print(f"Monitor ID: {meta['monitor_id']}")
        print(f"Monitor Type: {meta['monitor_type']}")
        print(f"Monitored ID: {meta['monitored_id_str']}")
        print(f"Tweet: {tweet['full_text']}")

    return "", 200

if __name__ == "__main__":
    # Create monitor for Elon Musk
    monitor_id = create_monitor(
        user_id=44196397,
        tier="basic",
        webhook_url="https://your-app.com/webhooks/tweets"
    )

    # Start webhook server
    app.run(port=5000)
```

---

### Bash Example: Create and Patch List Monitor

```bash
API_KEY="your_api_key_here"
BASE_URL="https://data.twitgram.xyz"

# Create list monitor
curl -X POST "$BASE_URL/monitors/list-tweets" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "list_id": "1663952574850953216",
    "tier": "basic",
    "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/list-tweets"}]
  }'

# Patch tier + destinations
curl -X PATCH "$BASE_URL/monitors/01jm2569nf8jnn50zd8302vnpr" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "tier": "standard",
    "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/list-tweets/v2"}]
  }'
```

---

### Bash Example: Create Launchpad Monitor

```bash
API_KEY="your_api_key_here"
BASE_URL="https://data.twitgram.xyz"

# Create pump.tires launchpad monitor
curl -X POST "$BASE_URL/monitors/search-pump-tires" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "destinations": [{"customer_id": "twitgram", "url": "https://your-app.com/webhooks/crypto"}]
  }'

# Response includes launchpad-specific fields:
# {
#   "status": "success",
#   "data": {
#     "id": "01launchpadmonitor000000001",
#     "monitor_type": "search_pump_tires",
#     "parameters": [],
#     "tier": null
#   }
# }

# Webhook payload will include meta.crypto with matched tokens:
# {
#   "event": "new_launchpad_tweet",
#   "data": { ... tweet object ... },
#   "meta": {
#     "monitor_type": "search_pump_tires",
#     "monitored_id_str": "pump_tires",
#     "crypto": {
#       "launchpad_id": "pump_tires",
#       "match_kind": "url",
#       "matches": [{"token_address": "...", "expanded_url": "https://pump.tires/launch/..."}],
#       "author_history": {
#         "hits_12h": 1,
#         "hits_24h": 2,
#         "hits_7d": 5,
#         "hits_30d": 12,
#         "last_seen_at": "2026-04-30T08:30:00.000000Z",
#         "first_seen_in_30d_at": "2026-04-15T10:20:00.000000Z",
#         "historical_tokens": ["TokenAddr1...", "TokenAddr2..."],
#         "historical_urls": ["https://pump.tires/launch/abc", "https://pump.tires/launch/xyz"]
#       }
#     }
#   }
# }
```

---

### JavaScript Example: Fetch User Profile

```javascript
const API_KEY = "your_api_key_here";
const BASE_URL = "https://data.twitgram.xyz";

async function getUserProfile(userId) {
  const response = await fetch(`${BASE_URL}/twitter/user/${userId}`, {
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      Accept: "application/json",
    },
  });

  if (response.ok) {
    const user = await response.json();
    console.log(`User: ${user.name} (@${user.screen_name})`);
    console.log(`Followers: ${user.followers_count}`);
    return user;
  } else if (response.status === 404) {
    console.log("User not found or suspended");
    return null;
  } else {
    console.error(`Error: ${response.status}`);
    return null;
  }
}

// Usage
getUserProfile(44196397);
```

---

### Bash Example: Paginate Through Followers

```bash
#!/bin/bash

API_KEY="your_api_key_here"
BASE_URL="https://data.twitgram.xyz"
USER_ID=44196397

CURSOR=""
PAGE=1

while true; do
    echo "Fetching page $PAGE..."

    if [ -z "$CURSOR" ]; then
        URL="$BASE_URL/twitter/followers/list?user_id=$USER_ID"
    else
        URL="$BASE_URL/twitter/followers/list?user_id=$USER_ID&cursor=$CURSOR"
    fi

    RESPONSE=$(curl -s "$URL" -H "Authorization: Bearer $API_KEY")

    # Extract users and next_cursor
    USERS=$(echo "$RESPONSE" | jq '.users | length')
    CURSOR=$(echo "$RESPONSE" | jq -r '.next_cursor')

    echo "  Fetched $USERS users"

    # Stop if no more pages
    if [ "$CURSOR" == "null" ]; then
        echo "Done!"
        break
    fi

    PAGE=$((PAGE + 1))
done
```

---

### Python Example: Fetch User Communities

```python
import requests

API_KEY = "your_api_key_here"
BASE_URL = "https://data.twitgram.xyz"

def get_user_communities(screen_name: str):
    response = requests.get(
        f"{BASE_URL}/twitter/user/communities/memberships-timeline",
        headers={"Authorization": f"Bearer {API_KEY}"},
        params={"screen_name": screen_name, "count": 20}
    )

    if response.status_code == 200:
        data = response.json()
        print(f"Found {len(data['communities'])} communities for @{screen_name}")
        for comm in data['communities']:
            print(f"- {comm['name']} ({comm['relationship_to_target']})")
        return data
    else:
        print(f"Error: {response.status_code}")
        return None

# Usage
get_user_communities("elonmusk")
```

---

## Integration Testing

To verify your integration with the TwitterFetcher API, you can use the following consumer-facing examples.

### 1. Authentication Check

Verify that your API key is correctly configured and that you can reach the API.

```bash
API_KEY="your_api_key_here"
BASE_URL="https://data.twitgram.xyz"

curl -s -X GET "$BASE_URL/twitter/user/44196397" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Accept: application/json"
```

A successful response (HTTP 200) confirms your credentials and network connectivity are functional.

### 2. Monitor Lifecycle Validation

Test the end-to-end flow by creating a test monitor and verifying the response structure.

```bash
API_KEY="your_api_key_here"
BASE_URL="https://data.twitgram.xyz"
WEBHOOK_URL="https://your-app.com/webhooks/test"

curl -X POST "$BASE_URL/monitors/user-tweets" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"user_id\": 44196397,
    \"tier\": \"free\",
    \"destinations\": [{\"customer_id\": \"test_client\", \"url\": \"$WEBHOOK_URL\"}]
  }"
```

**Validation Checklist:**
- [ ] Receive a `200 OK` response with a valid monitor ULID in `data.id`.
- [ ] Confirm `data.tier` is present (`pro` for customer monitor flows).
- [ ] Confirm `poll_interval` is not present in `data`.
- [ ] Verify that your webhook endpoint receives a baseline check (if applicable) or subsequent events.


---

## Changelog & Stability

### Current Version

**Version**: 0.1.6  
**Released**: 2026-04-30

### Stable Endpoints

All documented endpoints are stable and ready for production use:

- ✅ POST /twitter/users-by-id
- ✅ GET /twitter/user/{user_id}
- ✅ GET /twitter/followers/list
- ✅ GET /twitter/friends/list
- ✅ GET /twitter/lists/show
- ✅ GET /twitter/lists/members
- ✅ POST /monitors/user-tweets
- ✅ POST /monitors/list-tweets
- ✅ POST /monitors/search-printr
- ✅ POST /monitors/search-fourdotmeme
- ✅ POST /monitors/search-pump-fun
- ✅ POST /monitors/search-bags-app
- ✅ POST /monitors/search-pump-tires
- ✅ GET /monitors/{monitor_id}
- ✅ PATCH /monitors/{monitor_id} — supports updating `tier` and `destinations` (partial updates supported)
- ✅ DELETE /monitors/{monitor_id}
- ✅ GET /twitter/user/{user_id}/communities/memberships-timeline
- ✅ GET /twitter/user/communities/memberships-timeline
- ✅ GET /twitter/search

### Planned Features

The following endpoints are **not yet implemented** but may be added in future versions:

- Individual tweet retrieval
- Tweet comments/quotes/retweeters
- User mentions, highlights, lists
- Spaces API

### Breaking Changes

No breaking changes are planned for existing endpoints.

### Version History

- **0.1.7** (2026-05-10): pump.tires Launchpad Monitoring
  - Added `POST /monitors/search-pump-tires`
  - Added `search_pump_tires` to MonitorType and webhook metadata enums
  - Added `pump_tires` launchpad config wiring in `monitoring.launchpads.launchpads`
  - Added Ethereum `0x...` extraction for `pump.tires` URL-path and text fallback matching
- **0.1.6** (2026-04-30): Launchpad Monitoring
  - Added launchpad monitor create endpoints: `POST /monitors/search-printr`, `POST /monitors/search-fourdotmeme`, `POST /monitors/search-pump-fun`, `POST /monitors/search-bags-app`, `POST /monitors/search-pump-tires`
  - Added launchpad monitor response contract: `parameters: []` and `tier: null`
  - Added launchpad gating via `monitoring.launchpads` (`enabled`, `worker_enabled`, per-launchpad `enabled`, and `allowed_customers`)
  - Added launchpad webhook enrichment under `meta.crypto` with launchpad event type `event="new_launchpad_tweet"`
  - Added customer+launchpad dedup keyspace and launchpad author-history retention/pruning behavior
- **0.1.5** (2026-03-25): List Tweets Real-Time Monitoring
  - Added `POST /monitors/list-tweets` for idempotent list timeline monitor creation
  - Added `new_list_tweet` webhook event with `monitor_type="list_tweets"` and `meta.monitored_id_str=list_id`
  - Added list membership-safe filtering before delivery (only current list members)
  - Added customer-scoped destination updates via `PATCH /monitors/{monitor_id}` using `destinations`
  - Added list monitor lifecycle documentation, payload schemas, and integration examples
- **0.1.4** (2026-03-23): List Polling Endpoints
  - Added `GET /twitter/lists/show` endpoint (SocialData snake_case response mapping)
  - Added `GET /twitter/lists/members` endpoint with cursor pagination
  - Added first-page cache-aside behavior for list members and list details
  - Added usage metering/pricing hooks for list polling endpoints
  - Added resilient timestamp fallback for malformed upstream list `createdAt` values (epoch ISO fallback)
- **0.1.3** (2026-03-18): Community Membership Webhooks
  - Added `community_memberships.changed` webhook event type for real-time community membership notifications
  - Event emitted when monitored users join or create new communities
  - Full community objects included in webhook payload for seamless parsing
  - Community membership webhooks available for all monitor tiers (community-only posts monitoring remains gated to `standard`, `advanced`, and `enterprise` tiers)
- **0.1.2** (2026-01-23): Advanced Search Implementation
  - Added `GET /twitter/search` endpoint for advanced tweet search
  - Supports all Twitter search operators (from:, to:, filter:, since:, until:, etc.)
  - Cursor-based pagination with `next_cursor` field
  - Added `SearchTweetsResponse` model with SocialDataTweet array
- **0.1.1** (2026-01-19): Communities Implementation
  - Added Communities memberships timeline endpoints
  - Added `SocialDataCommunity` and `SocialDataCommunityUser` models
  - Integrated rate limiting and usage metering for community data
  - Enhanced API documentation with detailed field explanations, pagination behavior, and `include_raw` parameter semantics
- **0.1.0** (2025-12-03): Initial release
  - User profile endpoints (single, batch, followers, friends)
  - Monitor management endpoints
  - Webhook delivery system with tier-based polling
  - `PATCH /monitors/{monitor_id}` supports partial monitor updates

---

## Support

For technical support, reach out to:

- **Email**: support@twitgram.xyz
- **Documentation Issues**: Include endpoint path, request/response details, and error codes

---
