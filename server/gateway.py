"""Public UI/API gateway. No torch imports or model execution on Railway."""
import os, re
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urlsplit
import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles

HERE=Path(__file__).resolve().parent
MAX_BODY=9*1024*1024
ROUTES={
    'GET':re.compile(r'(?:health|ready|identify/status|identify/jobs/[0-9a-f]{32}|results/[0-9a-f]{32}/pill_\d{3}\.png|drugs)'),
    'POST':re.compile(r'identify(?:/jobs)?'),
}

def backend_url():
    raw=os.environ.get('INFERENCE_BACKEND_URL','').rstrip('/')
    url=urlsplit(raw)
    local=url.hostname in {'localhost','127.0.0.1','::1'}
    if not url.netloc or url.username or url.password or url.query or url.fragment or url.path not in {'','/'}:
        raise ValueError('INFERENCE_BACKEND_URL must be an origin URL without credentials or a path')
    if url.scheme!='https' and not (local and url.scheme=='http'):
        raise ValueError('Remote GPU backend requires HTTPS')
    if not os.environ.get('INFERENCE_API_KEY'):
        raise ValueError('INFERENCE_API_KEY is required')
    return raw

@asynccontextmanager
async def lifespan(app):
    backend_url()
    async with httpx.AsyncClient(timeout=httpx.Timeout(1800,connect=10),
                                limits=httpx.Limits(max_connections=10,max_keepalive_connections=5),
                                follow_redirects=False,trust_env=False) as client:
        app.state.backend_client=client
        yield

app=FastAPI(lifespan=lifespan,title='Pill수확인 · RTX 5080 gateway')

async def forward(request,path):
    try:origin=backend_url()
    except ValueError:
        return JSONResponse({'ready':False,'detail':'GPU backend is not configured'},status_code=503)
    chunks=[];size=0
    async for chunk in request.stream():
        size+=len(chunk)
        if size>MAX_BODY:return JSONResponse({'detail':'Upload too large'},status_code=413)
        chunks.append(chunk)
    headers={'Authorization':'Bearer '+os.environ['INFERENCE_API_KEY']}
    if content_type:=request.headers.get('content-type'):headers['Content-Type']=content_type
    url=httpx.URL(origin+'/api/'+path).copy_with(query=request.scope.get('query_string',b''))
    try:
        upstream=await request.app.state.backend_client.request(request.method,url,content=b''.join(chunks),headers=headers)
    except httpx.HTTPError:
        return JSONResponse({'ready':False,'detail':'RTX 5080 server is unavailable'},status_code=503)
    media=upstream.headers.get('content-type','application/json')
    return Response(upstream.content,status_code=upstream.status_code,
                    headers={'Content-Type':media,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})

@app.api_route('/api/{path:path}',methods=['GET','POST'])
async def proxy(request:Request,path:str):
    rule=ROUTES.get(request.method)
    if rule is None or not rule.fullmatch(path):return JSONResponse({'detail':'Not found'},status_code=404)
    return await forward(request,path)

app.mount('/',StaticFiles(directory=HERE/'static',html=True))
