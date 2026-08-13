# Duik FK Wind

After Effects에서 Duik Ángela의 `FK Overlap` 컨트롤러들에 반복 가능한 바람 움직임을 적용하는 개인용 JSX 스크립트입니다.

> **주의:** 개인용으로 GPT를 사용하여 만들었으며 다른 환경에서 작동하지 않을 수 있습니다.

## 주요 기능

- 선택한 Hair 컨트롤러에서 `FK Overlap` 효과 자동 탐색
- `Wind_CTRL`이 없으면 자동 생성
- 선택한 레이어의 기존 Flexibility, Resistance, Curve 특성 유지
- Seed 기반의 재현 가능한 레이어별 랜덤 편차
- 방향, 강도, 속도, 루프 길이, 난류 조절
- 동일한 Seed와 설정에서 동일한 결과 재현
- 처리 결과와 오류를 UTF-8 로그로 저장

## 사용 방법

1. After Effects에서 Duik Ángela로 만든 Hair FK 컨트롤러 레이어들을 선택합니다.
2. `파일 > 스크립트 > 스크립트 파일 실행`에서 `Duik_FK_Wind_ALL_IN_ONE.jsx`를 실행합니다.
3. 물성 편차와 바람 모션 값을 설정하고 적용합니다.
4. 생성된 `Wind_CTRL`의 효과 컨트롤에서 값을 조절합니다.

## Wind_CTRL 설정

- `Wind Seed`: 레이어별 랜덤 편차 조합
- `Flexibility Random +/-`: Flexibility 편차 범위
- `Resistance Random +/-`: Resistance 편차 범위
- `Curve Random +/-`: Curve 편차 범위
- `Wind On`: 바람 켜기/끄기
- `Wind Direction`: 바람 방향
- `Wind Strength`: 바람 강도
- `Wind Speed (cycles/loop)`: 한 루프 안의 반복 횟수
- `Wind Loop Duration (sec)`: 루프 길이
- `Wind Turbulence (%)`: 난류 정도

## 참고

- Duik Ángela의 `FK Overlap` 효과 구조를 기준으로 제작했습니다.
- After Effects 버전, 언어, Duik 버전 또는 리그 구조에 따라 작동하지 않을 수 있습니다.
- 실행 전 프로젝트를 저장하거나 복사본에서 테스트하는 것을 권장합니다.
- 로그는 프로젝트 폴더 또는 바탕화면의 `Duik_FK_Wind_Logs` 폴더에 저장됩니다.
