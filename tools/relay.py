"""Forward one ESP32 TCP stream to a local Studio browser. No remote arming."""
import argparse
import asyncio
import binascii
from websockets.asyncio.server import serve


def valid(data):
    return (isinstance(data, bytes) and 6 <= len(data) <= 54 and
            data[0] == 165 and data[3] == len(data) - 6 and
            binascii.crc_hqx(data[1:-2], 65535) == int.from_bytes(data[-2:], 'little'))


async def relay(ws, host, port=9123):
    reader, writer = await asyncio.open_connection(host, port)

    async def forward():
        while True:
            await reader.readuntil(b'\xa5')
            head = await reader.readexactly(3)
            if head[2] > 48:
                continue
            data = b'\xa5' + head + await reader.readexactly(head[2]+2)
            if valid(data) and data[1] in (1, 3):
                await ws.send(data)

    async def stop_only():
        async for data in ws:
            if valid(data) and data[1] == 2 and data[3] == 0:
                writer.write(data)
                await writer.drain()

    tasks = [asyncio.create_task(f()) for f in (forward, stop_only)]
    try:
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        writer.close()
        await writer.wait_closed()


async def main(host):
    async with serve(lambda ws: relay(ws, host), '127.0.0.1', 9124,
                     origins=['http://localhost:8000', 'http://127.0.0.1:8000'],
                     max_size=54) as server:
        await server.serve_forever()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('esp_ip')
    asyncio.run(main(parser.parse_args().esp_ip))
