# RevelAi Journey Engine

A backend engine for orchestrating patient care journeys using TypeScript and Node.js. This system executes long-running, AI-driven patient journeys with support for conditional branching, delays, and message delivery.

## 🚀 Features

- **Journey Orchestration**: Execute complex patient care workflows with multiple node types
- **Conditional Logic**: Branch journeys based on patient data (age, language, condition)
- **Async Processing**: Handle delays and long-running processes with proper state management
- **RESTful API**: Clean, well-documented endpoints for journey management
- **Type Safety**: Full TypeScript implementation with strict type checking
- **Comprehensive Testing**: Unit and E2E tests covering all scenarios

## 📋 Node Types

- **MESSAGE**: Send messages to patients (stubbed with console.log)
- **DELAY**: Wait for a specified duration before continuing
- **CONDITIONAL**: Branch logic based on patient context evaluation

## 🛠 Tech Stack

- **Language**: TypeScript
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: In-memory store (easily extensible to PostgreSQL/MongoDB)
- **Testing**: Jest with Supertest
- **Development**: ts-node-dev for hot reloading

## 📦 Installation & Setup

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Quick Start

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd revelai_exercise
   npm install
   ```

2. **Run in development mode**:
   ```bash
   npm run dev
   ```
   The server will start on `http://localhost:3000`

3. **Run tests**:
   ```bash
   npm test
   ```

4. **Build for production**:
   ```bash
   npm run build
   npm start
   ```

5. **Run the demo example** (in a separate terminal):
   ```bash
   npm run example
   ```

## 🔌 API Endpoints

### Base URL: `http://localhost:3000/api`

### 1. Create Journey
**POST** `/journeys`

Creates and stores a new journey definition.

**Request Body**:
```json
{
  "name": "Welcome Journey",
  "start_node_id": "welcome",
  "nodes": [
    {
      "id": "welcome",
      "type": "MESSAGE",
      "message": "Welcome to your care journey!",
      "next_node_id": "age_check"
    },
    {
      "id": "age_check",
      "type": "CONDITIONAL",
      "condition": {
        "field": "age",
        "operator": ">=",
        "value": 65
      },
      "on_true_next_node_id": "senior_care",
      "on_false_next_node_id": "standard_care"
    },
    {
      "id": "senior_care",
      "type": "MESSAGE",
      "message": "Senior care instructions",
      "next_node_id": null
    },
    {
      "id": "standard_care",
      "type": "MESSAGE",
      "message": "Standard care instructions",
      "next_node_id": null
    }
  ]
}
```

**Response** (201 Created):
```json
{
  "journeyId": "uuid-string"
}
```

### 2. Trigger Journey
**POST** `/journeys/:journeyId/trigger`

Starts a new execution run of a journey for a patient.

**Request Body**:
```json
{
  "id": "patient-123",
  "age": 72,
  "language": "en",
  "condition": "hip_replacement"
}
```

**Response** (202 Accepted):
```json
{
  "runId": "uuid-string"
}
```

**Headers**:
- `Location: /journeys/runs/{runId}`

### 3. Monitor Journey Run
**GET** `/journeys/runs/:runId`

Returns the current status of a journey run.

**Response** (200 OK):
```json
{
  "runId": "uuid-string",
  "status": "in_progress",
  "currentNodeId": "age_check",
  "patientContext": {
    "id": "patient-123",
    "age": 72,
    "language": "en",
    "condition": "hip_replacement"
  },
  "createdAt": "2025-09-21T12:00:00.000Z",
  "updatedAt": "2025-09-21T12:00:05.000Z"
}
```

**Status Values**:
- `in_progress`: Journey is currently executing
- `completed`: Journey finished successfully
- `failed`: Journey encountered an error

### 4. Health Check
**GET** `/health`

Returns service health status.

## 📝 Usage Examples

### Using cURL

1. **Create a simple journey**:
```bash
curl -X POST http://localhost:3000/api/journeys \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Simple Welcome",
    "start_node_id": "welcome",
    "nodes": [
      {
        "id": "welcome",
        "type": "MESSAGE",
        "message": "Welcome to your care journey!",
        "next_node_id": null
      }
    ]
  }'
```

2. **Trigger the journey**:
```bash
curl -X POST http://localhost:3000/api/journeys/{journeyId}/trigger \
  -H "Content-Type: application/json" \
  -d '{
    "id": "patient-123",
    "age": 65,
    "language": "en",
    "condition": "hip_replacement"
  }'
```

3. **Monitor progress**:
```bash
curl http://localhost:3000/api/journeys/runs/{runId}
```

### Demo Script

The project includes a comprehensive demo script (`example-usage.js`) that demonstrates all API endpoints:

```bash
# Start the server in one terminal
npm run dev

# Run the demo in another terminal
npm run example
```

The demo script will:
- Create a complex journey with conditional branching and delays
- Trigger the journey for two different patient profiles
- Monitor the progress in real-time
- Show the final results

### Complex Journey Example

Here's a more complex journey with all node types:

```json
{
  "name": "Complete Care Journey",
  "start_node_id": "welcome",
  "nodes": [
    {
      "id": "welcome",
      "type": "MESSAGE",
      "message": "Welcome! We'll guide you through your recovery.",
      "next_node_id": "initial_delay"
    },
    {
      "id": "initial_delay",
      "type": "DELAY",
      "duration_seconds": 5,
      "next_node_id": "language_check"
    },
    {
      "id": "language_check",
      "type": "CONDITIONAL",
      "condition": {
        "field": "language",
        "operator": "=",
        "value": "es"
      },
      "on_true_next_node_id": "spanish_instructions",
      "on_false_next_node_id": "english_instructions"
    },
    {
      "id": "spanish_instructions",
      "type": "MESSAGE",
      "message": "Instrucciones en español para su recuperación.",
      "next_node_id": null
    },
    {
      "id": "english_instructions",
      "type": "MESSAGE",
      "message": "English recovery instructions.",
      "next_node_id": null
    }
  ]
}
```

## 🧪 Testing

The project includes comprehensive test coverage:

### Run All Tests
```bash
npm test
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Test Coverage

- **Unit Tests**: Journey executor logic, condition evaluation, node processing
- **E2E Tests**: Full API workflow testing
- **Edge Cases**: Error handling, validation, invalid data

**Test Scenarios Covered**:
- ✅ Linear journey execution (MESSAGE nodes)
- ✅ Conditional branching (age, language, condition)
- ✅ Delay node processing with async handling
- ✅ API validation and error responses
- ✅ Complete journey workflows
- ✅ Error handling and recovery

## 🏗 Architecture & Design Choices

### Project Structure
```
src/
├── api/                    # API layer
│   ├── journeys.controller.ts
│   ├── runs.controller.ts
│   └── routes.ts
├── engine/                 # Core business logic
│   ├── executor.ts         # Journey execution engine
│   ├── models.ts           # TypeScript interfaces
│   └── state.ts            # State management
├── db/                     # Data layer
│   └── memory.ts           # In-memory database
└── index.ts               # Application entry point

tests/
├── api.test.ts            # E2E API tests
└── executor.test.ts       # Unit tests
```

### Key Design Decisions

1. **In-Memory Database**: Chosen for simplicity and quick setup. Easily replaceable with PostgreSQL/MongoDB by implementing the same interface.

2. **Async Processing**: Uses `setTimeout` for delays with proper cleanup. In production, this would be replaced with a job queue like BullMQ.

3. **State Management**: Journey runs maintain state throughout execution, allowing for monitoring and recovery.

4. **Type Safety**: Strict TypeScript configuration ensures type safety and catches errors at compile time.

5. **Modular Architecture**: Clear separation of concerns between API, business logic, and data layers.

6. **Error Handling**: Comprehensive error handling with proper HTTP status codes and meaningful error messages.

### Condition Operators

The system supports multiple condition operators:
- `>`, `gt`: Greater than
- `<`, `lt`: Less than  
- `>=`, `gte`: Greater than or equal
- `<=`, `lte`: Less than or equal
- `=`, `eq`: Equal to
- `!=`, `ne`: Not equal to

### Patient Context Fields

Currently supported patient context fields:
- `id`: Patient identifier
- `age`: Patient age (number)
- `language`: Patient language (`'en'` | `'es'`)
- `condition`: Medical condition (`'hip_replacement'` | `'knee_replacement'`)

## 🚧 Known Limitations

1. **Message Delivery**: Currently stubbed with `console.log`. In production, would integrate with SMS/email/push notification services.

2. **Persistence**: Uses in-memory storage. Data is lost on server restart.

3. **Scalability**: Single-process architecture. Would need clustering and external job queue for production scale.

4. **Authentication**: No authentication/authorization implemented. Would need JWT or similar for production.

5. **Monitoring**: Basic logging only. Would benefit from structured logging and monitoring tools.

6. **Field Access**: Simple field access only. Could be extended to support nested object paths.

## 🔮 Future Enhancements

- [ ] PostgreSQL/MongoDB integration
- [ ] Redis-based job queue for delays
- [ ] Real message delivery integrations
- [ ] Journey templates and versioning
- [ ] Advanced monitoring and analytics
- [ ] Patient journey history and audit logs
- [ ] Webhook support for external integrations
- [ ] Journey scheduling and recurring journeys

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Built with ❤️ for RevelAi Health**
