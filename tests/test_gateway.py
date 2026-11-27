import asyncio,json,os,sys,unittest
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
import httpx
from starlette.requests import Request
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import gateway

class GatewayTests(unittest.TestCase):
    def test_remote_http_and_embedded_credentials_rejected(self):
        for url in ['http://remote.example','https://user:password@remote.example','https://remote.example/api']:
            with patch.dict(os.environ,{'INFERENCE_BACKEND_URL':url,'INFERENCE_API_KEY':'test-secret'}):
                with self.assertRaises(ValueError):gateway.backend_url()
    def test_proxy_forwards_server_key_and_preserves_query_and_status(self):
        async def check():
            def respond(req):
                self.assertEqual(req.headers['authorization'],'Bearer server-secret')
                self.assertEqual(req.url.query,b'q=K-123')
                self.assertEqual(req.content,b'file-bytes')
                return httpx.Response(429,json={'detail':'busy'})
            async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
                app=SimpleNamespace(state=SimpleNamespace(backend_client=client))
                async def receive():return {'type':'http.request','body':b'file-bytes','more_body':False}
                request=Request({'type':'http','method':'POST','path':'/api/identify/jobs','query_string':b'q=K-123',
                    'headers':[(b'authorization',b'Bearer browser-secret'),(b'content-type',b'application/octet-stream')],'app':app},receive)
                result=await gateway.forward(request,'identify/jobs')
                self.assertEqual(result.status_code,429)
                self.assertNotIn(b'server-secret',result.body)
                self.assertNotIn('authorization',result.headers)
        with patch.dict(os.environ,{'INFERENCE_BACKEND_URL':'https://gpu.example','INFERENCE_API_KEY':'server-secret'}):asyncio.run(check())
    def test_disconnected_worker_returns_503(self):
        async def check():
            def respond(req):raise httpx.ConnectError('offline')
            async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
                async def receive():return {'type':'http.request','body':b'','more_body':False}
                request=Request({'type':'http','method':'GET','path':'/api/ready','query_string':b'','headers':[],
                    'app':SimpleNamespace(state=SimpleNamespace(backend_client=client))},receive)
                self.assertEqual((await gateway.forward(request,'ready')).status_code,503)
        with patch.dict(os.environ,{'INFERENCE_BACKEND_URL':'http://127.0.0.1:8012','INFERENCE_API_KEY':'test-secret'}):asyncio.run(check())
    def test_only_known_api_routes_are_forwarded(self):
        self.assertFalse(gateway.ROUTES['GET'].fullmatch('../secret'))
        self.assertFalse(gateway.ROUTES['POST'].fullmatch('results/abc/file'))
        self.assertTrue(gateway.ROUTES['GET'].fullmatch('ready'))

if __name__=='__main__':unittest.main()
