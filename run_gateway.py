import argparse, os, sys
from pathlib import Path

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--host',default='0.0.0.0')
    parser.add_argument('--port',type=int,default=int(os.environ.get('PORT','8002')))
    args=parser.parse_args()
    sys.path.insert(0,str(Path(__file__).resolve().parent/'server'))
    import uvicorn
    uvicorn.run('gateway:app',host=args.host,port=args.port,log_level='info')
