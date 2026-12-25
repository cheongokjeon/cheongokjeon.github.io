# cheongokjeon.github.io

전청옥 개인 홈페이지. [Quarto](https://quarto.org) 1.11.10으로 만들고, `main`이 바뀌면 GitHub Actions가 자동으로 게시합니다.

## 소식 추가하기 (작은 승리도 여기에)

GitHub 웹이나 앱에서 [`data/news.yml`](data/news.yml)을 열고, 맨 위에 아래 블록을 추가한 뒤 `main`에 커밋하면 끝입니다.

```yaml
- date: 2027-01
  kind: Milestone
  text: Passed my first-year review.
  link: https://example.org   # 없으면 이 줄은 지웁니다
```

최신 4개는 첫 화면에, 전체는 News 페이지와 RSS에 자동으로 나옵니다. 사진을 넣으려면 `assets/news/`에 올리고 `photo:`와 `alt:` 줄을 추가합니다(News 페이지에만 표시). 날짜는 `2027` 또는 `2027-01` 형식만 됩니다. 문장에 콜론(`:`)이 들어가면 문장 전체를 큰따옴표로 감쌉니다.

## 어디를 고치나

| 바꿀 내용 | 파일 |
|---|---|
| 소식 | `data/news.yml` |
| 논문, 발표 | `data/publications.yml` (`selected: true`면 첫 화면에 표시) |
| 첫 화면 소개와 연구 카드 | `index.qmd` |
| 연구 설명 | `research.qmd` |
| 첫 화면의 로고 줄, 대표 연구 | `index.qmd`의 `venues`, `feature` 부분 |
| 연구 프로젝트 | `research.qmd`에서 `data`, `theory`, `applied` 중 맞는 단계에 `proj` 블록 추가 |
| 학회·저널 로고 | `assets/logos/`에 올리고 논문·발표·소식 항목에 `logo:` 추가 |
| 포스터 PDF | `static/posters/`에 올리고 `data/publications.yml`에 `poster:`와 `image:`(미리보기 그림) 추가 |
| 소개, 연구 분야, 경력 | `about.qmd` |
| 이메일, Scholar, ORCID, GitHub, CV 주소 | `_contact-icons.html`(About)과 `_layout.html`(메뉴, 맨 아래 아이콘) |
| 노트 목록 | `notes.qmd` |
| 사라진 북쪽 시뮬레이션 | `niche-truncation.qmd`, `assets/truncation.js` |
| 색, 글꼴, 간격 | `assets/site.css` |
| 사진과 자료 출처 | `credits.qmd` |

`_site/`, `_generated/`, `assets/search-index.js`, `index.xml`, `sitemap.xml`은 자동 생성되므로 직접 고치지 않습니다.

## 내 컴퓨터에서 미리 보기

```sh
quarto preview
```

R이나 Python은 필요 없습니다.

## 처음 한 번만: 게시 설정

저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿉니다. 되돌리려면 **Deploy from a branch → gh-pages**를 선택합니다. 예전 사이트는 `gh-pages` 브랜치에 그대로 있습니다.
