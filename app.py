import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from asyncio_mqtt import Client

MQTT_HOST = "localhost"
MQTT_PORT = 1883

async def mqtt_listener():

    async with Client(
        hostname=MQTT_HOST,
        port=MQTT_PORT
    ) as client:

        await client.subscribe("washroom/#")

        async with client.unfiltered_messages() as messages:

            async for msg in messages:

                print(
                    f"TOPIC={msg.topic}"
                )

                print(
                    f"PAYLOAD={msg.payload.decode()}"
                )

@asynccontextmanager
async def lifespan(app: FastAPI):

    task = asyncio.create_task(
        mqtt_listener()
    )

    yield

    task.cancel()

app = FastAPI(
    lifespan=lifespan
)

@app.get("/health")
async def health():

    return {
        "status": "healthy"
    }
