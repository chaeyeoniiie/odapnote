# Re:Pill

**알약의 정체를, 근거와 함께.**

Re:Pill은 사진 속 여러 알약을 찾아 **색상·모양·각인·분할선**을 분석하고, 의약품 후보와 비교 근거를 보여주는 웹 서비스입니다.

## 현재 서비스는 활성화 되어있지 않습니다. 

**[서비스 이용하기](https://re-pill.up.railway.app)** · [사용 가이드](docs/USAGE.md) · [운영·배포 안내](docs/DEPLOYMENT.md) · [모델 다운로드](https://github.com/chaeyeoniiie/odapnote/releases/tag/models)
 · [계획서](docs/plan.pdf) · [발표자료](<docs/presentation(RePill).pdf>)

일반 사용자는 별도 설치나 로그인 없이 웹 브라우저에서 이용할 수 있습니다.

## 주요 기능

- **다중 알약 분석:** 한 사진에서 여러 알약을 검출하고 알약별 결과를 확인합니다.
- **특징별 근거 제공:** 색상·모양·각인·분할선을 DB 정보와 비교합니다.
- **후보 비교:** 다른 의약품 후보를 선택해 외형과 각인을 살펴봅니다.
- **수량 확인:** 검출된 알약 수, 후보 품목 수, 판단 보류 수를 표시합니다.
- **검수 지원:** 후보를 수정하거나 판단 보류·확인 표시를 남깁니다.

## 추론 결과 예시

실제 사진 한 장에서 알약 4개를 분석한 검증 화면입니다. 아래 3장은 **같은 사진의 서로 다른 알약을 선택한 결과**이며, 시연용 합성 결과가 아닙니다. 후보 점수는 특징 비교 점수이며 정답 확률을 뜻하지 않습니다.

### 다중 알약 검출과 후보 확인

사진의 알약마다 박스를 표시하고, 선택한 알약의 후보와 비교 근거를 보여줍니다.

![다중 알약 검출과 삐콤씨에프정 후보 비교 화면](docs/images/inference-overview.jpg)

<details>
<summary><strong>다른 알약의 속성별 비교 화면 보기</strong></summary>

선택한 알약의 각인·색상·모양·분할선을 후보의 DB 정보와 비교합니다. 아래는 게보린정이 후보로 제시된 화면입니다.

![게보린정 후보의 각인·색상·모양·분할선 비교 화면](docs/images/inference-attributes.jpg)

</details>

<details>
<summary><strong>판단 보류 결과 화면 보기</strong></summary>

외형이 비슷해도 읽은 각인이 후보와 다르면 확정하지 않고 판단 보류로 표시합니다. 아래 화면의 뮤테란캡슐은 확정된 정답이 아닌 비교 후보입니다.

![각인 불일치로 후보를 확정하지 않은 판단 보류 화면](docs/images/inference-hold.jpg)

</details>

위 캡처의 **샘플 사진 불러오기**는 이전 검증 화면의 버튼입니다. 현재 홈페이지에서는 **테스트 사진 1·2**를 선택해 직접 분석할 수 있습니다.

## 홈페이지 테스트 사진

사진을 준비하지 않아도 [홈페이지](https://re-pill.up.railway.app)에서 **테스트 사진 1·2 선택 → 알약 분석 시작**으로 직접 추론해 볼 수 있습니다. 각 사진에는 서로 다른 알약 4개가 들어 있습니다.

사진을 선택하면 원본 사진이 입력되고, 일반 업로드와 같은 전처리·분석 API를 사용해 실제 모델이 다시 추론합니다. **선택한 사진의 정답 품목 보기**에서 원본 라벨과 비교할 수 있으며, 이 정답 목록은 모델에 전달하지 않습니다.

예제는 잘 분석되는 사진을 시연용으로 선별한 것으로 전체 모델의 정답률을 나타내지는 않습니다. 모델의 판단 보류 결과도 그대로 표시합니다. 사진별 확인 결과는 [테스트 사진 안내](docs/SAMPLE_PHOTOS.md)를 참고해 주세요.

## 사용 방법

1. [Re:Pill](https://re-pill.up.railway.app)에 접속합니다.
2. **테스트 사진 1·2**를 선택하거나, **사진 올리기** 또는 **카메라 켜기 → 촬영하기**로 사진을 준비합니다.
3. **식별 AI 연결됨**을 확인하고 **알약 분석 시작**을 누릅니다.
4. 사진의 박스나 알약 번호를 눌러 **후보와 특징별 근거**를 확인합니다.
5. 필요하면 후보를 수정하거나 **판단 보류**로 남깁니다.

**지원 형식:** JPG·PNG·WebP, 최대 8MB. 알약이 겹치지 않고 각인이 선명하게 보이도록 촬영해 주세요.

결과 읽는 법, 촬영 요령, 자주 묻는 질문은 [사용 가이드](docs/USAGE.md)에 정리했습니다.

## 구성과 기술

```text
브라우저 → 웹 UI · API 중계 → 별도 추론 서버
                           → 알약 검출 → 개별 크롭 → 특징 분석 → DB 검색
브라우저 ← 후보 · 비교 근거 · 크롭 이미지 ← 분석 결과
```

| 구분 | 사용 기술 |
|---|---|
| 웹 UI | HTML, CSS, JavaScript |
| API 중계 | Python, FastAPI, HTTPX |
| 서버 실행 | Uvicorn |
| 배포 | Docker, Railway |

이 저장소는 **웹 UI와 API 중계 서버**를 제공합니다. 실제 모델 실행과 품목 DB 검색은 별도 추론 서버에서 수행합니다. 모델 학습 코드와 추론 서버 전체 구현은 이 저장소에 포함되어 있지 않습니다.

## 코드 구조

```text
odapnote/
├── server/
│   ├── gateway.py             # 추론 API 중계, 인증, 허용 경로·업로드 크기 제한
│   └── static/
│       ├── index.html         # 촬영·업로드·후보 비교 UI
│       ├── integration.js     # 분석 요청, 진행 상태 조회, 결과 연결
│       ├── test-photos.js     # 테스트 사진 선택·정답 품목 안내
│       └── samples/           # 시연용 사진과 목록
├── tests/
│   └── test_gateway.py        # 인증 전달·연결 실패·중계 경로 테스트
├── docs/
│   ├── images/                # 실제 추론 결과 화면
│   ├── USAGE.md               # 사용자 안내와 FAQ
│   └── DEPLOYMENT.md          # 운영·배포·추론 서버 연결 안내
├── pill-identify/             # 기존 UI와 응답 예제 보관
├── run_gateway.py             # 중계 서버 실행 진입점
├── requirements-gateway.txt   # Python 의존성
├── Dockerfile                # 배포 이미지 정의
├── .env.example              # 환경 변수 예시
├── LICENSE                   # Apache License 2.0
├── NOTICE                    # 저작권 고지
└── README.md
```

## 개발 환경에서 실행하기

### 준비 사항

- Python 3.13
- Git
- 실행 중인 추론 서버의 기본 주소와 공유 인증키

아래는 Windows PowerShell 예시입니다. macOS·Linux에서는 `.venv/Scripts/python.exe` 대신 `.venv/bin/python`을 사용합니다.

```powershell
git clone https://github.com/chaeyeoniiie/odapnote.git
cd odapnote
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-gateway.txt

$env:INFERENCE_BACKEND_URL="https://your-inference-server.example"
$env:INFERENCE_API_KEY="replace-with-your-server-key"

.venv\Scripts\python.exe run_gateway.py --host 127.0.0.1 --port 8013
```

주소와 인증키는 실제 추론 서버의 값으로 바꿔 주세요. 실행 후 `http://127.0.0.1:8013`에 접속합니다. 추론 서버가 연결되어야 사진 분석 기능을 사용할 수 있습니다.

### 환경 변수

| 변수 | 필수 | 설명 |
|---|---|---|
| `INFERENCE_BACKEND_URL` | 예 | 추론 서버의 기본 주소. `/api` 같은 경로 없이 입력 |
| `INFERENCE_API_KEY` | 예 | 추론 서버와 공유하는 인증키. 브라우저·Git에 공개하지 않음 |
| `PORT` | 아니요 | 서버 포트. 기본값 8002이며 `--port` 옵션이 우선 |

원격 추론 서버에는 HTTPS를 사용합니다. 로컬 시험에는 `http://127.0.0.1:8012` 같은 localhost 주소를 사용할 수 있습니다. `.env.example`은 참고용이며 `.env` 파일을 자동으로 읽지는 않습니다.

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/ready` | 추론 서버 준비 여부 |
| GET | `/api/identify/status` | 모델·추론 서버 상태 |
| POST | `/api/identify/jobs` | 비동기 분석 작업 생성. multipart 필드: `image` |
| GET | `/api/identify/jobs/{job_id}` | 작업 진행·분석 결과 조회 |
| POST | `/api/identify` | 동기 분석 |
| GET | `/api/results/{request_id}/pill_001.png` | 개별 알약 크롭 조회 |
| GET | `/api/drugs?q=검색어` | 품목 DB 검색 |

사진 분석에는 비동기 작업 API 사용을 권장합니다. 생성 응답의 `status_url`을 조회하면 진행 상황과 최종 결과를 확인할 수 있습니다.

## 모델 가중치

가중치는 [모델 Release](https://github.com/chaeyeoniiie/odapnote/releases/tag/models)에서 별도로 내려받을 수 있습니다.

| 역할 | 모델 | 파일 |
|---|---|---|
| 알약 검출 | YOLO11s · VAIPE 파인튜닝 | `pill_detector.pt` |
| 색상 | ResNet18 · From scratch | `color.pt` |
| 모양 | ResNet18 · From scratch | `shape.pt` |
| 각인 | PARSeq v12 · 사전학습 PARSeq 기반의 지식증류를 포함한 다단계 도메인 적응 학습 | `parseq_v12.pt` |
| 분할선 | ConvNeXt-Tiny · From scratch| `score.pt` |

가중치만으로 이 저장소에서 전체 모델 추론을 실행할 수 있는 구성은 아닙니다. 중계 서버와 모델 추론 서버의 역할·연결 방법은 [운영·배포 안내](docs/DEPLOYMENT.md)를 참고해 주세요.

## 테스트

중계 서버의 인증 전달, 연결 실패 처리, 허용 경로를 확인하는 테스트를 제공합니다.

```powershell
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

이 테스트는 중계 동작을 검증하며 모델의 식별 정확도를 평가하지 않습니다.

## 이용 시 참고 사항

- 분석 결과는 **식별 후보**이며 책임자의 최종 확인이 필요합니다. 종합 일치도는 정답 확률이 아닙니다.
- 후보 수정과 확인 표시는 현재 화면에서만 유지되며, 새로고침하면 초기화됩니다.
- 사진은 분석 서버로 전송·저장됩니다. 현재 자동 삭제 기능은 없으므로 개인정보가 포함되지 않게 촬영해 주세요.

## 기여하기

버그 제보와 개선 제안은 [Issues](https://github.com/chaeyeoniiie/odapnote/issues)에 남겨 주세요. 재현 순서, 브라우저·운영체제, 개인정보와 인증키를 제외한 오류 내용을 함께 적어 주시면 확인에 도움이 됩니다.

Pull Request에는 변경 목적과 확인 방법을 설명해 주세요.

## 라이선스

이 프로젝트의 자체 작성 코드와 문서는 **[Apache License 2.0](LICENSE)**으로 배포합니다. 저작권 고지는 [NOTICE](NOTICE)를 참고해 주세요.

외부 구성요소·모델 가중치·데이터·예제 사진에는 각 원본의 라이선스와 이용 조건이 적용됩니다. Apache 2.0 표기는 해당 자료의 이용 조건을 변경하지 않습니다.
