#!/usr/bin/env python3
"""Local Little English server with a server-side Azure pronunciation proxy."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from pathlib import Path
import os, json, base64, urllib.parse, threading, socket, webbrowser
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,fmt,*args): print('[LittleEnglish]',fmt%args)
    def _json(self,code,obj):
        body=json.dumps(obj,ensure_ascii=False).encode();self.send_response(code);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(body)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(body)
    def do_POST(self):
        if urllib.parse.urlparse(self.path).path!='/api/pronunciation-assessment': return self._json(404,{'error':'Not found'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if length<=0 or length>10*1024*1024: return self._json(413,{'error':'录音大小不合适，请重新录制。'})
            payload=json.loads(self.rfile.read(length))
            text=str(payload.get('referenceText','')).strip()
            if not text or len(text)>80 or any(ord(c)<32 for c in text): return self._json(400,{'error':'目标单词无效。'})
            key=os.environ.get('AZURE_SPEECH_KEY','').strip(); region=os.environ.get('AZURE_SPEECH_REGION','').strip()
            if not key or not region: return self._json(503,{'error':'尚未配置 Azure Speech。请家长按 docs/PRONUNCIATION_SETUP.md 配置服务密钥和区域。'})
            encoded=payload.get('audioBase64','')
            if not isinstance(encoded,str) or len(encoded)>9*1024*1024: return self._json(400,{'error':'录音数据无效或过大。'})
            audio=base64.b64decode(encoded,validate=True)
            if len(audio)<2000: return self._json(400,{'error':'录音太短，请再试一次。'})
            assessment={'ReferenceText':text,'GradingSystem':'HundredMark','Granularity':'Phoneme','Dimension':'Comprehensive','EnableMiscue':True,'PhonemeAlphabet':'IPA','NBestPhonemeCount':3}
            header=base64.b64encode(json.dumps(assessment,separators=(',',':')).encode()).decode()
            url=f'https://{region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed'
            req=Request(url,data=audio,headers={'Ocp-Apim-Subscription-Key':key,'Pronunciation-Assessment':header,'Content-Type':'audio/wav; codecs=audio/pcm; samplerate=16000','Accept':'application/json'},method='POST')
            with urlopen(req,timeout=35) as resp: raw=resp.read()
            result=json.loads(raw.decode('utf-8-sig'));best=(result.get('NBest') or [{}])[0];pa=best.get('PronunciationAssessment') or {};words=best.get('Words') or [];phonemes=[]
            for word in words:
                for ph in word.get('Phonemes') or []:
                    pscore=(ph.get('PronunciationAssessment') or {}).get('AccuracyScore')
                    phonemes.append({'phoneme':ph.get('Phoneme',''),'accuracyScore':pscore})
            accuracy=pa.get('AccuracyScore')
            if accuracy is None: return self._json(422,{'error':'没有得到可用的发音评分。请尝试更清晰、完整地说一次。'})
            return self._json(200,{'assessment':{'accuracyScore':accuracy,'completenessScore':pa.get('CompletenessScore'),'fluencyScore':pa.get('FluencyScore')},'phonemes':phonemes,'recognizedText':best.get('Display','')})
        except HTTPError as e:
            detail=e.read(1000).decode('utf-8','replace')
            self._json(502,{'error':'语音评估服务返回错误，请检查 Azure Speech 配置。','providerStatus':e.code,'detail':detail})
        except (URLError,TimeoutError) as e: self._json(502,{'error':'无法连接发音评分服务，请检查网络后重试。'})
        except (ValueError,KeyError) as e: self._json(400,{'error':'录音数据格式无效。'})
        except Exception as e: self._json(500,{'error':'本地评分服务发生错误：'+str(e)[:180]})
def create_server(host='0.0.0.0', start_port=8765, attempts=40):
    last_error=None
    for port in range(start_port, start_port+attempts):
        try:
            return ThreadingHTTPServer((host, port), Handler)
        except OSError as exc:
            last_error=exc
            if getattr(exc, 'errno', None) not in (48, 98, 10048):
                raise
    raise RuntimeError(f'端口 {start_port}-{start_port+attempts-1} 均不可用，请关闭旧版 Little English 服务后重试。') from last_error

if __name__=='__main__':
    server=create_server()
    port=server.server_address[1]
    print('============================================')
    print(' Little English 本地服务已启动')
    print(f' 本机访问：http://localhost:{port}/')
    try:
        lan_ip=socket.gethostbyname(socket.gethostname())
        if lan_ip and not lan_ip.startswith('127.'):
            print(f' iPad 局域网访问：http://{lan_ip}:{port}/')
    except OSError:
        pass
    if port != 8765:
        print(f' 注意：默认端口 8765 已被占用，当前自动切换到 {port}，请使用上面的新地址。')
    print(' 麦克风权限：iPad Safari 通常需要 HTTPS；本机 localhost 可使用安全上下文。')
    print(' 按 Ctrl+C 停止服务。')
    print('============================================', flush=True)
    if os.environ.get('LE_NO_BROWSER') != '1':
        try: webbrowser.open(f'http://localhost:{port}/')
        except Exception: pass
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
