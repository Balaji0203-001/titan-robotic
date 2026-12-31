import asyncio
import binascii
from websockets.asyncio.client import connect
from websockets.asyncio.server import serve
from relay import relay


def packet(kind, data=b''):
    b = bytes([kind, 0, len(data)]) + data
    return b'\xa5' + b + binascii.crc_hqx(b, 65535).to_bytes(2, 'little')


async def test():
    received = asyncio.Future()

    async def device(r, w):
        w.write(packet(1, bytes(48)))
        received.set_result(await r.readexactly(6))
        w.close()

    async with await asyncio.start_server(device, '127.0.0.1', 0) as tcp:
        port = tcp.sockets[0].getsockname()[1]
        async with serve(lambda ws: relay(ws, '127.0.0.1', port), '127.0.0.1', 0) as server:
            async with connect('ws://127.0.0.1:%d' % server.sockets[0].getsockname()[1]) as ws:
                assert await ws.recv() == packet(1, bytes(48))
                await ws.send(packet(4, bytes(16)))
                await ws.send(packet(2))
                assert await received == packet(2)


asyncio.run(asyncio.wait_for(test(), 5))
print('Relay PASS')
