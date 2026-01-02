# WhatsApp Feedback Collection System

A comprehensive WhatsApp feedback collection system using n8n orchestration, Twilio for WhatsApp/SMS, Node.js/TypeScript backend, and MongoDB. The system handles OTP authentication, multi-type question responses, conversation state management, and file handling.

## Features

- **OTP Authentication**: Secure authentication via SMS OTP codes
- **Multiple Question Types**: Support for 8 different question types:
  - Multi-select radio (single choice)
  - Checkbox (multiple selections)
  - Single-word text input
  - Multi-line text input
  - Rating (numeric scale)
  - Yes/No (boolean)
  - Date/Time picker
  - Numeric input
- **State Management**: Per-phone conversation state with timeout handling
- **File Handling**: Media uploads, config file management, report exports
- **Validation**: Type-specific response validation with error messages
- **Session Management**: Automatic session timeout and cleanup
- **n8n Integration**: Workflow orchestration for complex conversation flows

## Tech Stack

- **Backend**: Node.js with TypeScript and Express
- **Database**: MongoDB with Mongoose
- **WhatsApp/SMS**: Twilio API
- **Orchestration**: n8n workflows
- **File Upload**: Multer
- **Validation**: Joi
- **Logging**: Winston

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- Twilio account with WhatsApp API access
- n8n instance (optional, for advanced workflows)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd automation
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp config/env.example .env
```

Edit `.env` and fill in your configuration:
- MongoDB connection string
- Twilio credentials (Account SID, Auth Token)
- Twilio phone numbers (WhatsApp and SMS)
- OTP and session configuration
- File upload settings

4. Build the project:
```bash
npm run build
```

5. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## Configuration

### Question Configuration

Questions are defined in `config/questions.json`. You can load questions via the API:

```bash
# Load questions from JSON body
curl -X POST http://localhost:3000/api/config/questions \
  -H "Content-Type: application/json" \
  -d @config/questions.json

# Or load from file path
curl -X POST http://localhost:3000/api/config/questions/file \
  -H "Content-Type: application/json" \
  -d '{"filePath": "./config/questions.json"}'
```

### Question Types

Each question supports the following configuration:

```json
{
  "type": "question-type",
  "text": "Question text",
  "options": ["Option 1", "Option 2"],  // Required for multi-select-radio and checkbox
  "order": 0,  // Order in the survey
  "required": true,  // Whether answer is required
  "validation": {
    "min": 1,  // For rating and numeric
    "max": 5,  // For rating and numeric
    "minLength": 10,  // For text inputs
    "maxLength": 500,  // For text inputs
    "pattern": "^[A-Za-z]+$"  // Regex pattern for text
  },
  "config": {}  // Additional configuration
}
```

## API Endpoints

### Webhooks

- `POST /webhook/whatsapp` - Receive WhatsApp messages from Twilio
- `POST /webhook/otp-verify` - Verify OTP code (for n8n)

### API Routes

- `GET /api/questions/:sessionId` - Get next question for user session
- `POST /api/responses` - Store user response
- `GET /api/responses/:sessionId` - Get all responses for a session
- `GET /api/sessions/:phone` - Get user session state
- `GET /api/questions` - Get all questions (admin)
- `POST /api/config/questions` - Load questions from JSON config
- `POST /api/config/questions/file` - Load questions from file
- `POST /api/files/upload` - Upload file
- `GET /api/files/:fileId` - Download file
- `GET /api/files/session/:sessionId` - Get all files for a session

### Health Check

- `GET /health` - Server health check

## Twilio Setup

1. Create a Twilio account and get your Account SID and Auth Token
2. Set up a WhatsApp Sandbox or get approved for WhatsApp Business API
3. Configure webhook URL in Twilio Console:
   - WhatsApp webhook: `https://your-domain.com/webhook/whatsapp`
4. Add your Twilio credentials to `.env`

## n8n Workflows

The system includes n8n workflow templates in `n8n-workflows/`:

- `otp-authentication.json` - OTP request and verification flow
- `feedback-collection.json` - Main feedback conversation flow
- `file-handling.json` - Media upload and file management
- `session-management.json` - State management and timeouts

Import these workflows into your n8n instance and configure webhook URLs.

## Usage Flow

1. User sends a WhatsApp message to your Twilio WhatsApp number
2. System checks if user exists and is authenticated
3. If not authenticated, OTP is sent via SMS
4. User verifies OTP via WhatsApp
5. System starts asking questions in order
6. User responds to each question
7. Responses are validated and stored
8. After all questions, user receives completion message

## Database Schema

### Users
- `phoneNumber` (unique)
- `isAuthenticated`
- `otpCode`, `otpExpiry`
- `sessionId` (unique)
- `currentQuestionIndex`
- `conversationState`
- `lastActivity`

### Questions
- `questionId` (unique)
- `type`
- `text`
- `options`
- `validation`
- `order`
- `required`
- `config`

### Responses
- `responseId` (unique)
- `sessionId`
- `phoneNumber`
- `questionId`
- `answer`
- `timestamp`

### Files
- `fileId` (unique)
- `sessionId`
- `phoneNumber`
- `fileName`
- `fileType`
- `fileUrl`
- `fileSize`
- `uploadedAt`

## Session Management

- Sessions expire after 30 minutes of inactivity (configurable)
- Expired sessions are automatically cleaned up every 5 minutes
- Users can restart by sending a new message

## Error Handling

- Comprehensive error handling throughout the application
- User-friendly error messages sent via WhatsApp
- Detailed logging with Winston
- Graceful degradation on failures

## Development

```bash
# Run in development mode
npm run dev

# Build for production
npm run build

# Run production build
npm start

# Lint code
npm run lint
```

## Testing

The system includes validation for all question types and error scenarios. Test the endpoints using:

```bash
# Health check
curl http://localhost:3000/health

# Get session
curl http://localhost:3000/api/sessions/+1234567890
```

## Security Considerations

- OTP codes expire after 10 minutes
- Session timeouts prevent unauthorized access
- File uploads are validated by type and size
- Input validation on all user responses
- Environment variables for sensitive data

## Troubleshooting

1. **MongoDB connection issues**: Check `MONGODB_URI` in `.env`
2. **Twilio errors**: Verify credentials and WhatsApp number format
3. **OTP not received**: Check Twilio SMS logs and phone number format
4. **Session expired**: Increase `SESSION_TIMEOUT_MINUTES` in `.env`

## License

ISC

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

