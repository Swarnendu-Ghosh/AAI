# AAI Intelligent Washroom Monitoring Pipeline

A highly available, fault-tolerant, and horizontally scalable IoT telemetry ingestion and incident management pipeline designed for intelligent washroom monitoring. 

This project processes live sensor data (e.g., NH3 levels, temperature, humidity, occupancy, throughput) via a clustered MQTT broker setup, validates schemas with Pydantic, applies Token Bucket rate limiting via Redis, and stores high-velocity time-series analytics in TimescaleDB.

---

## 🏗️ Architecture Overview

The system is designed with high availability (HA) and horizontal scalability in mind. Below is the system design architecture:

```mermaid
graph TD
    subgraph IoT Edge Sensors
        S1[Sensors: Washroom A] -->|Publish telemetry| VIP[Virtual IP: 172.20.0.10]
        S2[Sensors: Washroom B] -->|Publish telemetry| VIP
    end

    subgraph High Availability Load Balancing
        VIP --> Keepalived[Keepalived Failover Manager]
        Keepalived --> HA1[HAProxy 1 - Master: 172.20.0.100]
        Keepalived -.->|Backup| HA2[HAProxy 2 - Backup: 172.20.0.101]
    end

    subgraph Clustered EMQX MQTT Brokers
        HA1 --> EMQX1[EMQX Node 1]
        HA1 --> EMQX2[EMQX Node 2]
        HA1 --> EMQX3[EMQX Node 3]
        
        EMQX1 <-->|Cluster Sync| EMQX2
        EMQX2 <-->|Cluster Sync| EMQX3
        EMQX3 <-->|Cluster Sync| EMQX1
    end

    subgraph Core Processing Pipeline
        FastAPI[FastAPI Application] -->|Subscribe| HA1
        
        subgraph Workers & Ingestion
            FastAPI --> Subscriber[MQTT Subscriber]
            Subscriber --> RateLimit[Token Bucket Rate Limiter]
            RateLimit --> Q[Redis Priority Queues]
            Q --> PW[Priority Worker]
            Q --> NW[Normal Workers x3]
        end
    end

    subgraph Storage & State Management
        RateLimit <--> Redis[Washroom Redis - Cache & State]
        PW --> Batcher[Telemetry Batcher]
        NW --> Batcher
        Batcher --> TS[TimescaleDB - Time-Series Analytics]
    end
```

### Key Infrastructure Components:
* **Clustered EMQX MQTT Broker (v5.8):** A 3-node cluster sharing topic states and connection data, allowing massive MQTT connections.
* **Dual HAProxy Load Balancers:** Distributes connections across the EMQX cluster.
* **Keepalived Failover Manager:** Monitors HAProxy health and provides a Virtual IP (VIP) failover (`172.20.0.10`) for the sensor devices.
* **FastAPI Pipeline:** Asynchronous Python ingestion service using `aiomqtt` and executing concurrent background worker tasks.
* **Redis Cache:** Acts as a low-latency state machine for tracking incident states and managing sliding-window token bucket rate limits.
* **PostgreSQL + TimescaleDB:** Optimized database using automatic partitioning (hypertables) to store time-series telemetry metrics and event logs.

---

## 📁 Repository Structure

```text
AAI_M2/
├── app/
│   ├── __init__.py           # Package initializer
│   ├── main.py               # Application entry point with FastAPI Lifespan
│   ├── core/
│   │   ├── config.py         # Pydantic Settings & Env setup
│   │   └── logger.py         # Structured logging configuration
│   ├── db/
│   │   ├── postgres.py       # Async TimescaleDB driver connection manager
│   │   └── redis.py          # Async Redis connection pool setup
│   ├── models/
│   │   ├── domain.py         # Domain models and status definitions
│   │   └── schemas.py        # Pydantic schemas for Telemetry payload validation
│   ├── services/
│   │   ├── batcher.py        # Database write-batcher for high throughput
│   │   ├── escalation.py     # Floor escalation & alert severity engine
│   │   ├── incident.py       # Incident state machine and lifecycle manager
│   │   ├── mqtt.py           # Subscribes and parses MQTT payload topics
│   │   ├── queue.py          # Asynchronous routing to priority queues
│   │   └── rate_limit.py     # Token Bucket rate limiter using Redis
│   └── workers/
│       ├── normal.py         # Standard processing worker
│       └── priority.py       # High-priority alert processing worker
├── db_init/
│   └── 01-init.sql           # Database schema & TimescaleDB hypertables initialization
├── haproxy/
│   └── haproxy.cfg           # HAProxy TCP configuration for MQTT load balancing
├── tests/
│   ├── publish_dummy_mqtt.py # Script to publish simulated telemetry to MQTT
│   ├── simulate_escalation.py# Script to simulate high load and critical alerts
│   ├── test_batcher.py       # Unit tests for database batch writes
│   └── test_escalation.py    # Unit tests for incident state escalation
├── Dockerfile                # Multi-stage production build for FastAPI app
├── docker-compose.yml        # Orchestrates the entire multi-node cluster stack
└── requirements.txt          # Python application dependencies
```

> [!NOTE]
> Runtime caching directories like `__pycache__` and local `.venv` (virtual environment) folders are automatically excluded from the Git repository structure by the [`.gitignore`](file:///c:/Users/SAYANI/Downloads/AAI_M2%202/.gitignore) file to prevent tracking built cache binaries.

---

## 📋 Data Schemas

### 1. Telemetry Payload
The sensors publish structured JSON payloads. These are validated against the `TelemetryPayload` Pydantic model:

| Field | Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `device_id` | `string` | min_length = 1 | Unique identifier of the sensor device |
| `timestamp` | `datetime` | ISO 8601 | UTC timestamp of when data was recorded |
| `avg_nh3_ppm` | `float` | `0.0` to `100.0` | Average Ammonia gas levels in ppm |
| `peak_nh3_ppm` | `float` | `0.0` to `100.0` | Peak Ammonia gas levels in ppm |
| `avg_temperature_c` | `float` | `-10.0` to `80.0` | Ambient temperature in Celsius |
| `avg_humidity_percent` | `float` | `0.0` to `100.0` | Humidity percentage |
| `throughput` | `integer` | `>= 0` | Washroom footfall throughput count |
| `occupancy_inside` | `integer` | `>= 0` | Live occupancy inside the washroom |
| `abandon_rate_percent` | `float` | `0.0` to `100.0` | Exit without usage rate percentage |
| `raw_whi` | `float` | `0.0` to `100.0` | Computed Washroom Hygiene Index |

### 2. MQTT Topic Structure
The pipeline subscribes to dynamic topics to infer context:
* **Telemetry Data:** `washroom/{terminal}/{washroom_id}/telemetry`
* **Alert Events:** `washroom/{terminal}/{washroom_id}/alerts`

*Example:* A message on `washroom/T1/L2_WashroomA/telemetry` indicates a telemetry reading for **Terminal 1, Washroom L2_WashroomA**.

---

## 🚀 Getting Started

### Prerequisites
Make sure you have the following installed on your machine:
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)
* [Python 3.11+](https://www.python.org/downloads/) (if running code/tests locally)

### Step 1: Environment Variables
Create a `.env` file inside the `AAI_M2` directory. Here is a baseline configuration:
```env
PROJECT_NAME="AAI Intelligent Washroom Monitoring"
MQTT_HOST="localhost"
MQTT_PORT=1883
MQTT_USER="admin"
MQTT_PASSWORD="public"
REDIS_URL="redis://127.0.0.1:6379/0"
POSTGRES_URL="postgresql+asyncpg://postgres:postgres@127.0.0.1:5433/washroom_db"
RATE_LIMIT_MESSAGES=2
RATE_LIMIT_WINDOW_SECONDS=60
DEBOUNCE_THRESHOLD=3
WHI_CRITICAL_THRESHOLD=30.0
WHI_WARNING_THRESHOLD=50.0
```

### Step 2: Spin Up the Stack
Run the docker-compose orchestrator to start the database, Redis cache, MQTT brokers, load balancers, and the FastAPI application:
```bash
cd AAI_M2
docker compose up -d --build
```
This spins up:
- Clustered MQTT brokers (`emqx1`, `emqx2`, `emqx3`)
- Load balancers (`haproxy1`, `haproxy2`)
- VIP failover controllers (`keepalived1`, `keepalived2`)
- Ingestion pipeline (`fastapi`)
- Rate limiting cache (`redis`)
- Time-series database (`timescaledb` on local port `5433`)

Verify that the health check endpoint returns success:
```bash
curl http://localhost:8000/health
# {"status":"ok"}
```

---

## 🧪 Simulation and Testing

You can use the simulation scripts provided in the `tests` directory to publish dummy telemetry and watch how the pipeline reacts.

### Install local development dependencies:
```bash
pip install -r requirements.txt
```

### Run Telemetry Publisher Simulation:
This script publishes a mix of critical and normal messages to check rate-limiting, queuing, and TimescaleDB storage.
```bash
python tests/publish_dummy_mqtt.py
```

### Run Integration Tests:
Run the escalation and database batcher tests to verify end-to-end functionality:
```bash
python -m pytest tests/test_batcher.py
python -m pytest tests/test_escalation.py
```
*(Ensure Pytest is installed: `pip install pytest`)*

---

## 🛡️ Scalability Features
1. **TimescaleDB Hypertables:** Automatically shards tables (like `washroom_telemetry`, `incident_events`) into time-based chunks.
2. **Database Batching:** The FastAPI ingestion engine aggregates telemetry data in memory and batches writes every few seconds to optimize PostgreSQL disk I/O.
3. **Queue Prioritization:** Sensor alerts are pushed to a priority Redis queue, ensuring critical alerts bypass standard occupancy updates.
4. **Token Bucket Rate Limiting:** Implemented in Redis to prevent malicious or malfunctioning sensors from flooding the data pipeline.
