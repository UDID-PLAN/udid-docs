# udid-docs

외부 공유용 최종본 기획서 모음. 버전 1개 = 단일 HTML 파일 1개.

- 인덱스: https://udid-plan.github.io/udid-docs/
- 문서 주소: `https://udid-plan.github.io/udid-docs/docs/<slug>/<slug>_<버전>.html`

## 폴더 구조

```
udid-docs/
├─ index.html          # 공유용 인덱스 (빌드로 생성 — 직접 수정하지 않음)
├─ site.json           # 인덱스 제목·설명, 프로젝트 이름·태그 색
├─ docs.json           # 공유 중인 문서 목록 — 문서(slug) 1개에 버전 여러 개 (add 도구가 갱신)
├─ docs/<slug>/<slug>_<버전>.html   # 최종본 (단일 파일, CSS·이미지 내장)
├─ src/
│  ├─ doc.css          # 디자인 시스템 — UDID-PLAN/udid 의 src/doc.css 와 동일 파일. 원본이 바뀌면 복사해서 맞춘다(인덱스용)
│  ├─ share.css        # 이 인덱스에만 필요한 보강 규칙
│  └─ index-frame.html # 인덱스 틀
└─ tools/
   ├─ add.mjs          # 최종본 등록 (파일 복사 + docs.json 갱신 + 인덱스 빌드)
   ├─ build.mjs        # 인덱스 빌드 (CSS 규격 린트 포함)
   └─ lint-css.mjs
```

## 문서 올리는 방법

```bash
node tools/add.mjs <최종본.html> --title "제목" --project 블로그페이 --version v1.0 [--slug 영문-slug] [--date 2026.12.29]
git add -A && git commit -m "…" && git push
```

- `--slug`를 생략하면 파일명에서 만듭니다. 한글 파일명이면 영문 slug를 직접 지정합니다.
- slug가 같으면 같은 문서로 보고 버전을 추가합니다. 인덱스에는 문서 1행에 버전별 링크가 쌓이고, 이전 버전 링크도 계속 열립니다.
- 같은 slug·같은 버전으로 다시 등록하면 파일을 덮어쓰고 공유일을 갱신합니다(링크는 그대로 유지).
- 등록 시 검사: 외부 스타일 링크가 있으면 중단합니다(단일 파일이 아님). 기존 기획서의 `doc.css` 링크는 문서가 링크한 원본 `doc.css`(작성자가 보던 그대로)를 내장 스타일로 바꿉니다. 이 저장소의 `src/doc.css`가 원본과 다르면 경고합니다.
- 프로젝트 이름은 `site.json`의 `projects`에 있는 이름과 같아야 태그 색이 적용됩니다.
- 공유를 중단하려면 `docs.json`에서 문서 또는 버전 항목을 지우고 해당 파일을 삭제한 뒤 `node tools/build.mjs`를 실행합니다.

## 규칙

- 인덱스의 CSS는 토큰만 사용합니다(px·hex 리터럴 금지). 빌드 때 자동 검사합니다.
