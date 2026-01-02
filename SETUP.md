# Setup Guide - WhatsApp Feedback System

## Quick Start Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Copy the environment template and configure it:

```bash
cp config/env.example .env
```

Edit `.env` and fill in:
- **MongoDB URI**: Your MongoDB connection string (local or cloud)
- **Twilio Credentials**: Account SID, Auth Token, WhatsApp number, Phone number
- **Other settings**: Adjust timeouts, file sizes, etc. as needed

### 3. Start MongoDB

Make sure MongoDB is running:

```bash
# If using local MongoDB
sudo systemctl start mongod
# OR
mongod

# If using MongoDB Atlas, just ensure your connection string is correct
```

### 4. Build the Project

```bash
npm run build
```

### 5. Load Question Configuration

Before starting the server, load your questions:

```bash
# Option 1: Using curl (after server starts)
curl -X POST http://localhost:3000/api/config/questions \
  -H "Content-Type: application/json" \
  -d @config/questions.json

# Option 2: Using the file endpoint
curl -X POST http://localhost:3000/api/config/questions/file \
  -H "Content-Type: application/json" \
  -d '{"filePath": "./config/questions.json"}'
```

### 6. Start the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on port 3000 (or your configured PORT).

### 7. Configure Twilio Webhook

1. Go to your Twilio Console
2. Navigate to WhatsApp Sandbox (or WhatsApp Business API)
3. Set the webhook URL to: `https://your-domain.com/webhook/whatsapp`
   - For local testing, use ngrok: `ngrok http 3000`
   - Then use: `https://your-ngrok-url.ngrok.io/webhook/whatsapp`

### 8. Test the System

**Health Check:**
```bash
curl http://localhost:3000/health
```

**Test OTP Request (simulate via API):**
```bash
# This would normally be triggered by WhatsApp, but you can test the endpoint
curl -X POST http://localhost:3000/webhook/whatsapp \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=whatsapp:+1234567890&Body=start"
```

## Optional: n8n Workflow Setup

1. Install n8n (if not already installed):
```bash
npm install -g n8n
n8n start
```

2. Import workflows from `n8n-workflows/` directory:
   - Open n8n UI (usually http://localhost:5678)
   - Click "Import from File"
   - Import each workflow JSON file
   - Configure environment variables in n8n:
     - `BACKEND_URL`: Your backend URL
     - `TWILIO_API_URL`: https://api.twilio.com/2010-04-01/Accounts/{AccountSid}
     - `TWILIO_WHATSAPP_NUMBER`: Your Twilio WhatsApp number
   - Update webhook URLs in Twilio to point to n8n webhooks

## Testing Checklist

- [ ] MongoDB connection successful
- [ ] Server starts without errors
- [ ] Health check endpoint responds
- [ ] Questions loaded successfully
- [ ] Twilio webhook configured
- [ ] Can send WhatsApp message and receive OTP
- [ ] OTP verification works
- [ ] Questions are sent in sequence
- [ ] Responses are saved correctly
- [ ] File upload works (if testing file features)

## Troubleshooting

**MongoDB Connection Issues:**
- Check if MongoDB is running: `mongosh` or `mongo`
- Verify connection string format
- Check firewall/network settings

**Twilio Errors:**
- Verify Account SID and Auth Token
- Check WhatsApp number format (should start with `whatsapp:+`)
- Ensure webhook URL is publicly accessible (use ngrok for local dev)

**OTP Not Received:**
- Check Twilio SMS logs in console
- Verify phone number format (E.164 format)
- Check account balance/credits

**Questions Not Loading:**
- Verify JSON format in `config/questions.json`
- Check API endpoint: `GET /api/questions`
- Ensure questions have unique `order` values

## Next Steps After Setup

1. Customize questions in `config/questions.json`
2. Set up monitoring/logging
3. Configure production environment variables
4. Set up SSL/HTTPS for production
5. Implement rate limiting if needed
6. Add analytics/dashboard for responses

