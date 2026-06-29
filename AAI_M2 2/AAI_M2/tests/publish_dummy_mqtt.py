import asyncio
import json
import os
from datetime import datetime, timezone
import aiomqtt
import sys
import asyncio


async def publish_messages():
    mqtt_host = os.getenv("MQTT_HOST", "localhost")
    print(f"Connecting to local MQTT broker on {mqtt_host}:1883...")
        # CHANGE THIS LINE IN YOUR SCRIPT:
    async with aiomqtt.Client(mqtt_host, 1883, username="admin", password="public") as client:


        # Helper to create telemetry payload dict

        def make_payload(device_id: str, raw_whi: float, terminal: str, washroom_id: str):
            return {
                "device_id": device_id,
                "time": datetime.now(timezone.utc).isoformat(),
                "timestamp": datetime.now(timezone.utc).isoformat(), # Keeps both variations safe
                "terminal": terminal,
                "washroom_id": washroom_id,
                "avg_nh3_ppm": 5.0,
                "peak_nh3_ppm": 10.0,
                "avg_temperature_c": 23.5,
                "avg_humidity_percent": 58.0,
                "throughput": 4,
                "occupancy_inside": 2,
                "abandon_rate_percent": 0.0,
                "raw_whi": raw_whi
            }


        # 1. Send 3 critical messages for L2_WashroomA
        print("\nPublishing 3 critical telemetry readings for L2_WashroomA...")
        for i in range(3):
            topic = "washroom/T1/L2_WashroomA/telemetry"
            payload = make_payload("device_washroom_a", 15.0, "T1", "L2_WashroomA")
            await client.publish(topic, payload=json.dumps(payload))
            print(f"  Published critical message {i+1} to {topic}")
            await asyncio.sleep(0.5)

        # 2. Send 3 critical messages for L2_WashroomB
        print("\nPublishing 3 critical telemetry readings for L2_WashroomB...")
        for i in range(3):
            topic = "washroom/T1/L2_WashroomB/telemetry"
            payload = make_payload("device_washroom_b", 15.0, "T1", "L2_WashroomB")
            await client.publish(topic, payload=json.dumps(payload))
            print(f"  Published critical message {i+1} to {topic}")
            await asyncio.sleep(0.5)

        # Wait a moment
        await asyncio.sleep(1.0)
        
        # 3. Recover L2_WashroomA by sending a normal reading
        print("\nPublishing 1 normal telemetry reading to recover L2_WashroomA...")
        topic = "washroom/T1/L2_WashroomA/telemetry"
        payload = make_payload("device_washroom_a", 85.0, "T1", "L2_WashroomA")
        await client.publish(topic, payload=json.dumps(payload))
        print(f"  Published normal message to {topic}")
        
        print("\nDone publishing dummy MQTT telemetry messages!")

if __name__ == "__main__":
    if sys.platform == 'win32':
        # Modern Python 3.14 method to set the Selector loop natively
        with asyncio.Runner(loop_factory=asyncio.SelectorEventLoop) as runner:
            runner.run(publish_messages())
    else:
        asyncio.run(publish_messages())



       