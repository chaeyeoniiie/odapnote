# Re:Pill · RTX 5080 알약 식별

공개 서비스: [Re:Pill 열기](https://odapnote-gateway-production.up.railway.app)

Railway에서 사진 업로드 UI와 API 중계를 제공하고, 실제 추론은 별도의 로컬 RTX 5080 서버에서 수행합니다.

```text
브라우저 → Railway UI/API → 인증된 HTTPS 터널 → RTX 5080 → 결과·크롭 → 브라우저
```

## 추론 모델

YOLO11s(VAIPE 파인튜닝)로 알약을 검출한 뒤 개별 크롭을 색상 ResNet50, 모양 ResNet18, 각인 PARSeq v12, 분할선 ConvNeXt-Tiny에 넣고 DB에서 품목 후보를 검색합니다. OCR은 4개 회전각 × 전체/ROI 2개 뷰를 사용합니다.

이 저장소의 Railway 컨테이너는 GPU 모델을 로딩하지 않습니다. 모델 가중치·품목 DB·업로드 원본·실제 샘플 사진·인증키는 로컬 추론 서버에 유지하며 Git에 포함하지 않습니다. 기존 `pill-identify/` 자료는 보존했습니다.

## Railway 배포

1. 저장소 루트의 Dockerfile을 사용합니다.
2. 서비스 Variables에 아래 두 값을 설정합니다.

| 변수 | 설명 |
|---|---|
| `INFERENCE_BACKEND_URL` | 로컬 GPU API에 연결되는 HTTPS 터널의 기본 주소. 경로 없이 입력 |
| `INFERENCE_API_KEY` | 로컬 GPU 서버와 공유하는 비밀키. 브라우저 코드·Git에는 넣지 않음 |

3. 시작 명령은 `python run_gateway.py --host 0.0.0.0`입니다. Railway가 주는 `PORT`를 사용합니다.
4. Healthcheck는 `/api/ready`, 대기 시간은 600초로 설정합니다.
5. Generate Domain으로 공개 HTTPS 주소를 만듭니다.

Railway에는 모델용 Volume이나 CUDA 설치가 필요하지 않습니다. 로컬 GPU worker는 1 프로세스로 유지합니다. 모델·DB·캐시·사진 결과는 로컬 PC에 저장합니다. 기존 로컬 통합 추론 패키지의 `start_gpu.ps1`로 RTX 5080 서버를 실행하고 HTTPS 터널을 해당 서버에 연결합니다. 이 저장소만으로 로컬 모델 서버를 재구성하는 학습·배포 패키지는 제공하지 않습니다.

## 상태 확인

`GET /api/identify/status`에서 `ready: true`, `device: cuda:0`, `gpu_name: NVIDIA GeForce RTX 5080`을 확인합니다. `/api/ready`는 모델 준비 시 200, 준비 중/연결 실패 시 503, 서버 간 키가 틀리면 401을 반환합니다. CPU 대체 추론은 사용하지 않습니다.

## API

| 메서드 | 경로 | 용도 |
|---|---|---|
| POST | `/api/identify/jobs` | multipart `image`로 비동기 분석 생성 |
| GET | `/api/identify/jobs/{job_id}` | 진행·결과 조회 |
| POST | `/api/identify` | 동기 분석 |
| GET | `/api/results/{request_id}/pill_001.png` | 알약 크롭 |
| GET | `/api/drugs?q=검색어` | DB 검색 |

JPG·PNG·WebP, 이미지 최대 8MB를 지원합니다. UI는 긴 변 1600px로 조정해 전송합니다. 공개 UI는 로그인 없이 사용하며 서버 간 인증키는 Railway에서만 붙입니다. 후보 점수는 정답 확률이 아니며 보류 결과도 표시합니다.

## 운영

- 로컬 RTX 5080 PC와 GPU 서버·터널이 계속 실행돼 있어야 합니다.
- 현재 Cloudflare Quick Tunnel은 임시 백엔드 주소입니다. 해당 터널 프로세스가 종료되면 새 주소를 Railway `INFERENCE_BACKEND_URL`에 반영해야 합니다. 지속 운영에는 고정 호스트명을 가진 관리형 터널을 사용하세요.
- 외부 사용자 사진은 Railway·터널을 거쳐 로컬 서버에 전달됩니다. 사진·결과의 자동 삭제 기능은 없으므로 운영자가 보관 기간과 디스크 사용량을 관리해야 합니다.
- 실제 약품 선택은 후보와 보류 근거를 확인해 판단합니다.

## 로컬 중계 테스트

```powershell
python -m pip install -r requirements-gateway.txt
$env:INFERENCE_BACKEND_URL="http://127.0.0.1:8012"
$env:INFERENCE_API_KEY="로컬에서_설정한_키"
python run_gateway.py --host 127.0.0.1 --port 8013
```

HTTP 백엔드는 localhost 시험에만 허용하며 원격은 HTTPS를 요구합니다.
