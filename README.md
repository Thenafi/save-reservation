# Hospitable Webhook to Supabase

A Deno webhook service that receives Hospitable message webhooks and saves reservation-conversation mappings to Supabase. Automatically handles duplicate messages by checking for existing records before insertion.

## 🚀 Features

- ✅ Receives Hospitable `message.created` webhooks
- ✅ Extracts `reservation_id` and `conversation_id` from webhook payloads
- ✅ Stores mappings in Supabase database
- ✅ Automatically prevents duplicates (checks before inserting)
- ✅ Health check endpoint for monitoring
- ✅ Deployed on Deno Deploy

## 📋 Prerequisites

- [Deno](https://deno.land/) runtime installed
- Supabase account and project
- Hospitable account with webhook access

## 🔧 Environment Variables

Create a `.env` file in the root directory:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-or-service-key
PORT=8000
```

## 📊 Database Schema

The Supabase table `uuid_uuid` should have the following structure:

| Column       | Type | Description                    |
|--------------|------|--------------------------------|
| id           | int  | Primary key (auto-increment)   |
| reservation  | uuid | Hospitable reservation ID      |
| conversation | uuid | Hospitable conversation ID     |

## 🏃 Running Locally

### Option 1: Using Deno tasks
```bash
deno task dev
```

### Option 2: Direct command
```bash
deno run --allow-net --allow-env --allow-read main.ts
```

The server will start on `http://localhost:8000`

## 🌐 API Endpoints

### Health Check
```bash
GET /health
```
**Response:**
```json
{"status": "ok"}
```

### Webhook Endpoint
```bash
POST /
POST /webhook
```

**Expected Payload:**
```json
{
  "id": "webhook-id",
  "action": "message.created",
  "data": {
    "conversation_id": "uuid-here",
    "reservation_id": "uuid-here",
    // ... other fields
  }
}
```

**Success Response (New Record):**
```json
{
  "status": "success",
  "message": "new record created",
  "data": [
    {
      "id": 1,
      "reservation": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      "conversation": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
    }
  ]
}
```

**Success Response (Duplicate):**
```json
{
  "status": "success",
  "message": "record already exists",
  "data": {
    "id": 1,
    "reservation": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    "conversation": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
  }
}
```

## 🚢 Deployment

### Deploy to Deno Deploy

1. Install Deno CLI
2. Run the deployment command:
```bash
deno deploy --prod
```

### Production URL
```
https://hospitable-webhook-tosupabase.thenafi.deno.net/
```

## 🧪 Testing

You can test the webhook with curl:

```bash
curl -X POST https://hospitable-webhook-tosupabase.thenafi.deno.net/ \
  -H "Content-Type: application/json" \
  -d '{
    "id": "test-123",
    "action": "message.created",
    "data": {
      "conversation_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "reservation_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      "platform": "airbnb",
      "platform_id": 12345,
      "content_type": "text",
      "body": "Test message",
      "sender_type": "guest",
      "sender": {
        "first_name": "Test",
        "full_name": "Test User",
        "locale": "en"
      },
      "created_at": "2026-01-16T12:00:00Z",
      "source": "api"
    },
    "created": "2026-01-16T12:00:00Z",
    "version": "1.0"
  }'
```

## 📝 How It Works

1. **Webhook Reception**: Receives POST requests from Hospitable
2. **Action Filtering**: Only processes `message.created` actions
3. **Validation**: Skips webhooks without a `reservation_id`
4. **Duplicate Check**: Queries database to see if the reservation+conversation pair exists
5. **Conditional Insert**: 
   - If exists → Returns existing record
   - If new → Inserts and returns new record

## 🔍 Monitoring

Check the health endpoint:
```bash
curl https://hospitable-webhook-tosupabase.thenafi.deno.net/health
```

View deployment logs in the [Deno Deploy Console](https://console.deno.com/thenafi/hospitable-webhook-tosupabase)

## 📄 License

MIT

## 🤝 Contributing

Feel free to submit issues and enhancement requests!
